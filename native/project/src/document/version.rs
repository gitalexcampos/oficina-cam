//! Reader barriers. An unknown wrapper or a feature missing its wrapper is
//! never equivalent to the inner job. See projectReadData in project.js.
use super::{check, Error, Result, Value};

fn present(v: &Value) -> bool {
    v.as_array().is_some_and(|a| !a.is_empty())
}
fn lead(p: &Value, assembly: bool) -> u64 {
    let op = p["operation"].as_str().unwrap_or("");
    let sides = present(&p["chamferSides"]);
    let lines = present(&p["profileLines"]);
    let l = &p["leads"];
    if p.get("dxfPocketIslands").is_some() {
        return 49;
    }
    if op == "chamfer" {
        if assembly
            && p.get("assemblyIds").is_some()
            && (sides || lines || p["areaMode"] == "model-lines")
        {
            return 47;
        }
        if sides || p["areaMode"] == "cad-profile" && lines {
            return 46;
        }
        if p["chamferAutoSide"] == true
            || p["chamferAutoChain"] == true
            || p["profileLines"]
                .as_array()
                .is_some_and(|a| a.iter().any(|line| line["arc"].is_object()))
        {
            return 45;
        }
    }
    if p["scallopRefine"] == true {
        return 44;
    }
    if l["enabled"] != true {
        return 0;
    }
    match op {
        "scallop" | "zContour" | "parallel"
            if l["optimizeTransfers"] == true || l["reduceFragments"] == true =>
        {
            43
        }
        "scallop" | "zContour" | "parallel" => 42,
        "adaptive3d" => 41,
        "adaptive2d" => 40,
        _ if ["entry", "exit"]
            .iter()
            .any(|k| present(&l[k]["additional"])) =>
        {
            39
        }
        _ => 38,
    }
}

fn unwrap(
    doc: &Value,
    v: &mut u64,
    feature: bool,
    wrapper: bool,
    key: &str,
    range: std::ops::RangeInclusive<u64>,
) -> Result<()> {
    if wrapper != feature || wrapper != doc.get(key).is_some() {
        return Err(Error::Version);
    }
    if wrapper {
        *v = doc[key]
            .as_u64()
            .filter(|n| range.contains(n))
            .ok_or(Error::Version)?;
    }
    Ok(())
}

pub(super) fn base(doc: &Value, mut v: u64) -> Result<u64> {
    let operations = doc["operations"].as_array().ok_or(Error::Invalid)?;
    let live = std::iter::once(&doc["draft"]).chain(operations);
    let rows: Vec<_> = live.clone().map(|r| &r["parameters"]).collect();
    let any = |predicate: fn(&Value) -> bool| rows.iter().any(|p| predicate(p));
    for (outer, feature, key) in [
        (
            53,
            live.clone().any(|r| r.get("coolant").is_some()),
            "coolantBaseVersion",
        ),
        (
            52,
            any(|p| p.get("profileDirection").is_some()),
            "contourBaseVersion",
        ),
        (
            51,
            any(|p| p["adaptive2dFinish"] == true),
            "wallBaseVersion",
        ),
        (
            50,
            doc["setup"].get("originGeometry").is_some(),
            "originBaseVersion",
        ),
    ] {
        let wrapped = v == outer;
        unwrap(doc, &mut v, feature, wrapped, key, 2..=outer - 1)?;
    }
    let protection = rows
        .iter()
        .map(|p| lead(p, doc["assembly"].is_object()))
        .max()
        .unwrap_or(0);
    let wrapped = matches!(v, 38..=47 | 49);
    if wrapped && protection != v {
        return Err(Error::Version);
    }
    unwrap(
        doc,
        &mut v,
        protection != 0,
        wrapped,
        "leadBaseVersion",
        2..=33,
    )?;
    if protection == 49 {
        let mut picks = vec![];
        for (i, p) in rows.iter().enumerate() {
            if let Some(list) = p.get("dxfPocketIslands") {
                let mut ids = vec![Value::from(i)];
                for island in list.as_array().ok_or(Error::Invalid)? {
                    ids.push(island["id"].clone());
                }
                picks.push(Value::Array(ids));
            }
        }
        check(doc["protectedVectorPicks"] == Value::Array(picks))?;
    } else {
        check(doc.get("protectedVectorPicks").is_none())?;
    }
    let joint = v == 33;
    unwrap(
        doc,
        &mut v,
        any(|p| p["jointType"] == "male" || p["areaMode"] == "model-lines"),
        joint,
        "operationVersion",
        2..=32,
    )?;
    let sides = v == 32;
    unwrap(
        doc,
        &mut v,
        any(|p| p.get("rotarySides").is_some()),
        sides,
        "rotaryVersion",
        26..=31,
    )?;
    let mut all = rows.clone();
    all.extend(
        doc["drafts"]
            .as_array()
            .into_iter()
            .flatten()
            .map(|r| &r["parameters"]),
    );
    let finish = all.iter().any(|p| p.get("rotaryFinish").is_some());
    let trace = all.iter().any(|p| p.get("cylinderTrace").is_some());
    let assembly = doc.get("assembly").is_some();
    let drawing = doc.get("drawing").is_some();
    let rotary = doc.get("rotary").is_some();
    check(
        matches!(v, 24 | 25) == assembly
            && matches!(v, 26 | 27) == rotary
            && (v == 28) == trace
            && matches!(v, 29..=31) == finish,
    )?;
    if finish {
        let regions = all
            .iter()
            .any(|p| p["rotaryFinish"].get("regions").is_some());
        let stock = all
            .iter()
            .any(|p| p["rotaryFinish"]["roughing"] == true || p["rotaryFinish"]["useRest"] == true);
        check(
            v == if regions {
                31
            } else if stock {
                30
            } else {
                29
            },
        )?;
    }
    if rotary {
        check((v == 27) == doc["machine"]["rotaryA"].is_object())?;
    }
    if (24..=31).contains(&v) {
        check(trace == drawing)?;
        v = doc["modelVersion"]
            .as_u64()
            .filter(|n| (2..=23).contains(n))
            .ok_or(Error::Version)?;
        check(!trace || matches!(v, 15 | 16 | 22))?;
    } else {
        check(doc.get("modelVersion").is_none())?;
    }
    if protection == 40 {
        check(v == 20 && doc.get("baseVersion").is_some())?;
    }
    if protection >= 41 {
        let strategy = if any(|p| p.get("adaptive2dStrategy").is_some()) {
            20
        } else if any(|p| p["adaptiveEngagement"] == true) {
            if any(|p| p.get("adaptiveStrategy").is_some()) {
                19
            } else {
                18
            }
        } else {
            0
        };
        check(
            (strategy != 0) == doc.get("baseVersion").is_some() && (strategy == 0 || strategy == v),
        )?;
    }
    let source = &doc["source"];
    let photo = any(|p| p["operation"] == "photo" && p["photo"].get("finish").is_some());
    if matches!(v, 18..=20) {
        v = match doc.get("baseVersion") {
            Some(base) => base.as_u64().ok_or(Error::Version)?,
            None => v + 3,
        };
    }
    if !matches!(v,1..=17|21..=23) {
        return Err(Error::Version);
    }
    check((v == 23) == photo && (!photo || !drawing))?;
    check((v == 22) == source.get("vectorEditor").is_some() && (v != 22 || drawing))?;
    check((v == 21) == source.get("reliefEditor").is_some() && (v != 21 || !drawing))?;
    if v == 11 && drawing {
        v = 16
    }
    if v == 12 && source["format"] == "image" {
        v = 17
    }
    check(matches!(v, 13 | 23) || (v == 17) == (source["format"] == "image"))?;
    check(!matches!(v, 6 | 14 | 15 | 22) || drawing)?;
    check(!drawing || matches!(v,6..=8|14..=16|22))?;
    check(v != 3 || present(&doc["fixtures"]))?;
    if v <= 4 {
        check((v == 4) == (source["format"] == "step"))?;
    }
    Ok(v)
}
