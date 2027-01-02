//! rotary.js::toggleExtra, parametersAt, calculateBatch, batchRows and repeat.
//! No pose borrows a previous pose's geometry or the result of another cut.
use super::*;
use crate::machining::holes;
use session::Session;

fn repeatable(p: &Value) -> bool {
    matches!(p["areaMode"].as_str(), Some("stock" | "silhouette"))
        && !crate::machining::active(&p["profileTabs"])
        && !crate::machining::active(&p["zRegion"])
        && !crate::machining::active(&p["cadProfile"])
        && p["cadProfiles"].as_array().is_none_or(Vec::is_empty)
        && p["drillHoles"]
            .as_array()
            .is_some_and(|holes| holes.iter().all(|h| h["kind"] == "manual"))
}

fn at(session: &Session<'_>, p: &Value, angle: f64, stop: &dyn Fn() -> bool) -> Checked<Value> {
    poll(stop)?;
    let mut result = session.at(p, angle, stop)?;
    let q = &mut result["parameters"];
    let origin = [number(&q["originX"])?, number(&q["originY"])?];
    for hole in q["drillHoles"].as_array_mut().ok_or("invalid")? {
        let [x, y]: [f64; 2] = serde_json::from_value(hole["xy"].clone()).map_err(|_| "invalid")?;
        hole["xy"] = json!([
            x - number(&p["originX"])? + origin[0],
            y - number(&p["originY"])? + origin[1]
        ]);
    }
    Ok(result)
}

fn add_angles(session: &Session<'_>, input: &Value, count: usize) -> Checked<Vec<f64>> {
    let state = &input["state"];
    let mut angles = vec![session.angle];
    // The panel compared each extra angle with the pose shown at that moment.
    // The navigator can turn the part later without a new comparison (B32).
    let mut compared = if input["toggled"] == true {
        vec![]
    } else {
        angles.clone()
    };
    let key = |angle: f64| ((angle * 1000.).round() as i64).rem_euclid(360000);
    for v in input["extra"].as_array().ok_or("chooseAngles")? {
        if state["busy"] == true || state["pendingRotation"] == true {
            return Err("busy".into());
        }
        let a = v.as_f64().ok_or("badAngle")?;
        if a.abs() > 360. || ((a * 1000.).round() - a * 1000.).abs() > 1e-7 {
            return Err("badAngle".into());
        }
        session.check_angle(a)?;
        if compared.iter().any(|&existing| key(existing) == key(a)) {
            return Err("sameAngle".into());
        }
        if count + angles.len() + 1 > 20 {
            return Err("batchLimit".into());
        }
        angles.push(a);
        compared.push(a);
    }
    Ok(angles)
}

// Number(value.toFixed(5)) rounds the original double, not the scaled
// intermediate. Reuse the exact residual for the tie.
fn clean(value: f64) -> f64 {
    let a = value.abs();
    let low = (a * 100000.).floor();
    let up = a.mul_add(100000., -(low + 0.5)) >= 0.;
    ((low + f64::from(u8::from(up))) / 100000.).copysign(value)
}
fn repeat(
    session: &Session<'_>,
    input: &Value,
    p: &Value,
    entries: &[Value],
    stop: &dyn Fn() -> bool,
) -> Checked<Vec<Value>> {
    let state = &input["state"];
    if state["editing"] == true || state["draft"] == true || state["busy"] == true {
        return Err("busy".into());
    }
    if entries.iter().any(|v| v["selected"] != false) || !repeatable(p) {
        return Err("only".into());
    }
    let count = number(&input["count"])?;
    let pitch = number(&input["pitch"])?;
    if count.fract() != 0. || count < 2. || entries.len() as f64 + count > 20. || pitch == 0. {
        return Err("invalid".into());
    }
    let modulo = |v: f64| ((v % 360.) + 360.) % 360.;
    let mut seen = vec![modulo(session.angle)];
    let mut copies = Vec::new();
    for i in 1..count as usize {
        let angle = clean(session.angle + i as f64 * pitch);
        let k = clean(modulo(angle));
        if seen.contains(&k) {
            return Err("badAngle".into());
        }
        seen.push(k);
        copies.push(at(session, p, angle, stop)?["parameters"].take());
    }
    Ok(copies)
}

fn drill(session: &Session<'_>, mut prepared: Value, stop: &dyn Fn() -> bool) -> Checked<Value> {
    poll(stop)?;
    let axis = session.axis();
    // Configured solids require the independent physical verification stage.
    if !axis["chuck"].is_null() || !axis["tailstock"].is_null() {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    let request = json!({"model":prepared["view"]["model"].take(),"p":prepared["parameters"].take(),"machine":session.machine});
    let result = holes::calculate(&request, stop)?;
    if number(&result["limits"]["bottom"])? < number(&result["origin"]["position"][2])? {
        return Err("depthTool".into());
    }
    poll(stop)?;
    Ok(result)
}

pub(super) fn plan(
    session: &Session<'_>,
    action: &str,
    input: &Value,
    entries: &[Value],
    reply: &mut Value,
    stop: &dyn Fn() -> bool,
) -> Checked<()> {
    let p = &input["p"];
    if p["operation"] != "drill"
        || crate::machining::active(&p["cylinderTrace"])
        || crate::machining::active(&p["rotaryFinish"])
    {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    let mut initial = session.at(p, session.angle, stop)?;
    let sides = |key: &str| -> Checked<f64> {
        match p["rotarySides"].get(key) {
            None => Ok(session.minimum),
            Some(v) => v.as_f64().ok_or("badSides".into()),
        }
    };
    let (left, right) = (sides("left")?, sides("right")?);
    if left < session.minimum
        || right < session.minimum
        || left + right >= number(&session.config["length"])?
    {
        return Err("badSides".into());
    }
    initial["parameters"]["rotarySides"] = json!({"left":left,"right":right});
    let params = &initial["parameters"];
    if action == "repeat" {
        reply["copies"] = Value::Array(repeat(session, input, params, entries, stop)?);
    } else if action == "drill" {
        reply["results"] = Value::Array(vec![drill(session, initial, stop)?]);
    } else {
        let angles = add_angles(session, input, entries.len())?;
        if input["state"]["editing"] == true || !repeatable(params) {
            return Err("batchArea".into());
        }
        if angles.len() < 2 || crate::machining::active(&input["unapplied"]) {
            return Err("chooseAngles".into());
        }
        if entries.len() + angles.len() > 20 {
            return Err("batchLimit".into());
        }
        let first = input["nextId"]
            .as_u64()
            .filter(|n| *n > 0 && *n <= 9007199254740991 - angles.len() as u64 + 1)
            .ok_or("invalid")?;
        let mut results = Vec::new();
        let mut ids = Vec::new();
        for (i, &angle) in angles.iter().enumerate() {
            let result = at(session, params, angle, stop)
                .and_then(|q| drill(session, q, stop))
                .map_err(|e| {
                    if e == "cancelled" || e == "UNSUPPORTED_OPERATION" {
                        e
                    } else {
                        format!(
                            "{}/{} · {} {}° · {}",
                            i + 1,
                            angles.len(),
                            session.letter(),
                            angle,
                            e
                        )
                    }
                })?;
            ids.push(first + i as u64);
            results.push(result);
        }
        reply["results"] = Value::Array(results);
        reply["ids"] = json!(ids);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::clean;

    #[test]
    fn an_angle_rounds_as_to_fixed_just_below_a_tie() {
        assert_eq!(clean(0.000155), 0.00015);
        assert_eq!(clean(-0.000155), -0.00015);
        assert_eq!(clean(0.000145), 0.00015);
    }
}
