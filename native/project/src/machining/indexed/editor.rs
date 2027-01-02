//! Indexed editor commands. Read the complete current editor snapshot and
//! publish a replacement only after machine, geometry and command checks.
use super::*;
use crate::machining::active;
use session::Session;

fn access(input: &Value, entries: &[Value]) -> Checked<()> {
    let state = &input["state"];
    let source = &state["source"];
    if active(&state["assembly"])
        || !input["model"]["dxf"].is_null()
        || !input["model"]["assemblyParts"].is_null()
        || active(&source["photo"])
        || active(&source["reliefEditor"])
        || source["format"] == "image"
        || input["p"]["operation"] == "photo"
    {
        return Err("single".into());
    }
    if physical_fixtures(input) || state["postIndexed"] == false {
        return Err("post".into());
    }
    if state["busy"] == true || state["editing"] == true || state["pendingRotation"] == true {
        return Err("busy".into());
    }
    if !entries.is_empty() {
        return Err("locked".into());
    }
    if state["draft"] == true {
        return Err("busy".into());
    }
    Ok(())
}

fn physical_fixtures(input: &Value) -> bool {
    input
        .get("fixtures")
        .is_some_and(|v| v.as_array().is_none_or(|items| !items.is_empty()))
}

fn read_stock(current: &Session<'_>, fields: &Value) -> Checked<Value> {
    let mut config = current.config.clone();
    // The shape selector proposes the enclosing diameter before a manual
    // diameter entered in the same form replaces that suggestion.
    if fields["shape"] == "cylinder" && config["shape"] != "cylinder" {
        let diagonal = hypot(number(&config["width"])?, number(&config["height"])?);
        config["width"] = json!((diagonal * 1000.).ceil() / 1000.);
    }
    // A stored offset is already signed in local coordinates. Convert the
    // operator's new field only, so a height-only edit preserves the pivot.
    for (key, v) in fields.as_object().ok_or("invalid")? {
        match key.as_str() {
            "offsetY" => config[key] = json!(session::offset(current.axis(), number(v)?)),
            "width" | "height" | "length" | "offsetZ" | "fixtureRadius" | "clearance"
            | "degreesPerMinute" | "shape" | "reverse" => {
                config[key] = v.clone();
            }
            _ => return Err("invalid".into()),
        }
    }
    if config["shape"] == "cylinder" {
        config["height"] = config["width"].clone();
    }
    Ok(config)
}

fn rotation(v: &Value) -> Checked<Point> {
    serde_json::from_value(v.clone()).map_err(|_| "invalid".into())
}

/// updateAccess. The same refusal as Apply, without resolving the geometry.
pub fn indexed_access(input: &Value) -> Checked<()> {
    let entries = input["entries"].as_array().map_or(&[][..], Vec::as_slice);
    access(input, entries)
}

pub(in crate::machining) fn poses(input: &Value, stop: &dyn Fn() -> bool) -> Checked<Value> {
    poll(stop)?;
    let state = &input["state"];
    let entries = match input.get("entries") {
        None => &[][..],
        Some(v) => v.as_array().ok_or("invalid")?.as_slice(),
    };
    let busy = state["busy"] == true || state["pendingRotation"] == true;
    let can_orient = state["busy"] != true
        && state["example"] != true
        && state["stockEdited"] != true
        && state["editing"] != true
        && state["draft"] != true
        && entries.is_empty();
    let action = input["action"].as_str().ok_or("invalid")?;
    let machine = &input["machine"];
    let model = &input["model"];
    let original = rotation(&input["rotation"])?;
    let axis = &machine["rotaryA"];
    let (config, angle) = if action == "configure" {
        access(input, entries)?;
        let mut config = session::fit(model, original, axis, false)?;
        if let Some(max) = axis["maxFeed"].as_f64() {
            config["degreesPerMinute"] = json!(360_f64.min(max));
        }
        (config, 0.)
    } else {
        (
            input["config"].clone(),
            input["angle"].as_f64().ok_or("badAngle")?,
        )
    };
    if model.get("assemblyIssues").is_some() {
        return Err("single".into());
    }
    let mut current = Session::new(model, original, machine, config, angle, stop)?;
    match action {
        "edit" => {
            access(input, entries)?;
            let c = read_stock(&current, &input["fields"])?;
            current = Session::new(model, original, machine, c, angle, stop)?;
        }
        "change" => {
            if busy {
                return Err("busy".into());
            }
            let next = &input["nextMachine"];
            if !axis.is_null() && next["rotaryA"].is_null() {
                return Err("disabled".into());
            }
            current = Session::new(model, original, next, current.config, angle, stop)?;
            for entry in entries {
                let params = entry
                    .get("parameters")
                    .filter(|v| !v.is_null())
                    .unwrap_or(&entry["result"]["p"]);
                current.check_angle(number(&params["rotaryAngle"])?)?;
            }
        }
        "reorient" => {
            if !can_orient {
                return Err("busy".into());
            }
            let next = rotation(&input["nextRotation"])?;
            let config = if input["fitOnOrientation"] == true {
                session::fit(model, next, axis, current.config["shape"] == "cylinder")?
            } else {
                current.config
            };
            current = Session::new(model, next, machine, config, angle, stop)?;
        }
        "configure" | "preview" | "drill" | "batch" | "repeat" => (),
        _ => return Err("invalid".into()),
    }
    let mut reply = current.summary(can_orient)?;
    if matches!(action, "drill" | "batch" | "repeat") {
        if input["needsAreaReview"] == true {
            return Err("GEOMETRY_REVIEW_REQUIRED".into());
        }
        if physical_fixtures(input) || state["postIndexed"] == false || active(&state["assembly"]) {
            return Err("post".into());
        }
        if matches!(action, "drill" | "batch") && state["pendingRotation"] == true {
            return Err("busy".into());
        }
        if [
            "job",
            "jobContext",
            "rotaryRange",
            "previousOperations",
            "futureDrills",
        ]
        .iter()
        .any(|k| input.get(*k).is_some())
        {
            return Err("UNSUPPORTED_OPERATION".into());
        }
        if input
            .get("pending")
            .is_some_and(|v| v.as_f64() != Some(angle))
        {
            return Err("pending".into());
        }
        batch::plan(&current, action, input, entries, &mut reply, stop)?;
    }
    poll(stop)?;
    Ok(reply)
}
