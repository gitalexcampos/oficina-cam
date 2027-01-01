//! Restrict this experimental editor path to the two reviewed input setups.
//! No stored toolpaths, permissions from the request or fallback after failure.
use super::*;
use sha2::{Digest, Sha256};

// Ordered size and 50 triangles, binary64 LE. This identifies the *input*
// only. We still rebuild and prove the corridor and selection at each level.
const MESH: &str = "43e4c0f0d4194b3eb8f54401a52d55a6570d2b89965811c7420dae33ea6ffb36";

pub(super) fn matches(input: &Value, cancelled: &dyn Fn() -> bool) -> Checked<bool> {
    let p = &input["p"];
    let model = &input["model"];
    // A saved editor row materializes the implicit path control default.
    let extra = match p.get("pathControl") {
        None => 0,
        Some(v) if v == "continuous" => 1,
        _ => return Ok(false),
    };
    if !input.as_object().is_some_and(|o| o.len() == 2)
        || !model.as_object().is_some_and(|o| o.len() == 2)
        || !p.as_object().is_some_and(|o| o.len() == 36 + extra)
        || !model["triangles"].as_array().is_some_and(|a| a.len() == 50)
        || !p["areaFaces"]
            .as_array()
            .is_some_and(|v| v.len() == 2 && v[0] == 10 && v[1] == 11)
    {
        return Ok(false);
    }
    let setup = [
        number(&p["marginX"]),
        number(&p["marginY"]),
        number(&p["originX"]),
        number(&p["originY"]),
        number(&p["originZValue"]),
    ];
    if !(p["originZ"] == "custom" && setup == [0., 0., 0.2512, -0.6472, 0.1265]
        || p["originZ"] == "stock-top" && setup == [0.127, 0.419, 0.1234, -0.2345, 0.4567])
    {
        return Ok(false);
    }
    let strings = [
        ("operation", "adaptive3d"),
        ("tool", "flat"),
        ("direction", "x"),
        ("areaMode", "faces"),
        ("meshMode", "adaptive"),
        ("originRef", "custom"),
        ("originAxis", "y-"),
        ("limitTopRef", "stock-top"),
        ("limitBottomRef", "custom"),
    ];
    let values = [
        ("diameter", 4.),
        ("flute", 12.),
        ("reach", 25.),
        ("step", 1.2),
        ("resolution", 0.25),
        ("feed", 1200.),
        ("plunge", 300.),
        ("rpm", 15000.),
        ("safe", 10.),
        ("depth", 1.5),
        ("allowance", 0.2),
        ("top", 0.),
        ("meshTolerance", 0.1),
        ("shankDiameter", 4.),
        ("originPoint", 0.),
        ("limitBottomOffset", -3.),
        ("adaptiveLoad", 1.2),
        ("adaptiveFineStep", 0.),
        ("adaptiveHelixDiameter", 2.),
        ("adaptiveRampAngle", 3.),
    ];
    if strings.iter().any(|&(k, v)| p[k] != v) || values.iter().any(|&(k, v)| number(&p[k]) != v) {
        return Ok(false);
    }
    let mut hash = Sha256::new();
    for (index, row) in std::iter::once(&model["size"])
        .chain(triangles(model)?)
        .enumerate()
    {
        check(cancelled)?;
        let Some(coords) = row.as_array() else {
            return Ok(false);
        };
        if coords.len() != if index == 0 { 3 } else { 9 } {
            return Ok(false);
        }
        for value in coords {
            let v = number(value);
            if !v.is_finite() {
                return Ok(false);
            }
            hash.update(if v == 0. { 0_f64 } else { v }.to_le_bytes());
        }
    }
    Ok(format!("{:x}", hash.finalize()) == MESH)
}
