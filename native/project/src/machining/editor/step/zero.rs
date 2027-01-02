//! P17. Recheck a geometry-bound XY on the current immutable model at open.
//! A manual selection or a saved path cannot substitute for source evidence.
use super::*;
mod mesh;

const REVIEW: &str = "O ponto do zero mudou ou não pôde ser confirmado. Escolha o zero novamente ou edite XY.";
const UNSUPPORTED: &str = "UNSUPPORTED_OPERATION";
pub(in crate::machining::editor) type Binding = Result<[f64; 2], &'static str>;

fn on_axis(p: &Value, [x, y]: [f64; 2]) -> bool {
    p["originRef"] == "custom" && p["originX"].as_f64() == Some(x) && p["originY"].as_f64() == Some(y)
}

// rotateModel re-creates an orientation from the unmodified import.
// Require the complete rotated snapshot, even if the stored XY looks valid.
fn matches_part(part: &Source, model: &Value) -> bool {
    if part.original_matches(model) {
        return true;
    }
    let original = &part.original;
    if !part.original_matches(original)
        || original.get("orientation").is_some_and(|a| a.as_array().is_none_or(|v| {
            v.len() != 3 || v.iter().any(|n| n.as_f64() != Some(0.))
        }))
        || ["dxf", "assemblyParts", "assemblyIssues", "assemblyLimited"].iter().any(|k| original.get(k).is_some())
        || original["cadFaceRanges"].as_array().is_none_or(Vec::is_empty)
        || model["cadFaceRanges"] != original["cadFaceRanges"]
        || model["cadTessellationToleranceMM"] != original["cadTessellationToleranceMM"]
    {
        return false;
    }
    let Ok(angles) = serde_json::from_value::<[f64; 3]>(model["orientation"].clone()) else {
        return false;
    };
    // Only absolute Z rotation of a single, upright part in this increment.
    if angles[0] != 0. || angles[1] != 0. || !(-180.0..180.0).contains(&angles[2]) {
        return false;
    }
    let Ok(expected) = crate::machining::indexed::oriented_part(original, angles) else {
        return false;
    };
    let equal = |a: &Value, b: &Value, n: usize| {
        a.as_array().zip(b.as_array()).is_some_and(|(u, v)| {
            u.len() == n && v.len() == n && u.iter().zip(v).all(|(x, y)| {
                x.as_f64().zip(y.as_f64()).is_some_and(|(x, y)| x == y)
            })
        })
    };
    equal(&expected["size"], &model["size"], 3)
        && equal(&expected["orientation"], &model["orientation"], 3)
        && expected["triangles"].as_array().zip(model["triangles"].as_array()).is_some_and(|(a, b)| {
            !a.is_empty() && a.len() == b.len() && a.iter().zip(b).all(|(x, y)| equal(x, y, 9))
        })
}

fn inspect(input: &Value, part: Option<&Source>, declared_step: bool) -> Binding {
    let setup = &input["setup"];
    let r = &setup["originGeometry"];
    if r.get("stale").is_some() || r.get("instance").is_some() || input.get("originGeometry").is_some() {
        return Err(REVIEW);
    }
    crate::document::origin(setup, r).map_err(|_| REVIEW)?;
    let point: [f64; 3] = serde_json::from_value(r["point"].clone()).map_err(|_| REVIEW)?;
    let xy = [point[0], point[1]];
    if !on_axis(setup, xy) {
        return Err(REVIEW);
    }
    let model = &input["model"];
    if model.get("assemblyParts").is_some() || model.get("assemblyIssues").is_some()
        || model.get("dxf").is_some() || model["assemblyLimited"] == true
    {
        return Err(REVIEW);
    }
    if r["kind"] != "hole" {
        if !declared_step || !matches!(r["kind"].as_str(), Some("vertex" | "midpoint" | "circle" | "arc")) {
            return Err(UNSUPPORTED);
        }
        let part = part.filter(|part| matches_part(part, model)).ok_or(REVIEW)?;
        assembly::origin_mark(&part.project, &part.original, model, r).map_err(|_| REVIEW)?;
        return Ok(xy);
    }
    if r["key"] != "rim" {
        return Err(REVIEW);
    }
    let [radius] = serde_json::from_value::<[f64; 1]>(r["support"].clone()).map_err(|_| REVIEW)?;
    // originHoles uses the mesh only for a single part without STEP evidence.
    // A missing or unreadable declared STEP must never take this branch.
    if !declared_step {
        return match mesh::confirmed(model, point, radius) {
            Some(true) => Ok(xy),
            _ => Err(REVIEW),
        };
    }
    let part = part.filter(|part| matches_part(part, model)).ok_or(REVIEW)?;
    let profiles = assembly::origin_rims(&part.project, &part.original, model).map_err(|_| REVIEW)?;
    let close = |a: &Value, b: f64| a.as_f64().is_some_and(|v| (v - b).abs() <= 1e-6);
    let mut matches = profiles.iter().filter(|profile| {
        let c = &profile["circle"];
        close(&c["center"][0], point[0]) && close(&c["center"][1], point[1])
            && close(&profile["z"], point[2]) && close(&c["radius"], radius)
    });
    if matches.next().is_none() || matches.next().is_some() {
        return Err(REVIEW);
    }
    Ok(xy)
}

pub(in crate::machining::editor) fn binding(
    input: &Value,
    part: Option<&Source>,
    declared_step: bool,
) -> Option<Binding> {
    (input.get("originGeometry").is_some() || input["setup"].get("originGeometry").is_some())
        .then(|| inspect(input, part, declared_step))
}

impl Editor {
    /// Always check the live row, including edits after a successful review.
    pub fn origin_issue(&self) -> Option<&'static str> {
        let p = self.parameters().or_else(|| self.saved().map(|r| &r["parameters"]))?;
        if p.get("originGeometry").is_some() {
            return Some(REVIEW);
        }
        let xy = match self.bound_origin? {
            Ok(xy) => xy,
            Err(reason) => return Some(reason),
        };
        if !self.setup_available() || p.get("workbench").is_some_and(|v| v != "xyz") || p["operation"] != "drill" {
            return Some(UNSUPPORTED);
        }
        if !on_axis(p, xy) || self.program.ordered().any(|row| {
            let q = &row["parameters"];
            q.get("originGeometry").is_some() || !on_axis(q, xy)
        }) {
            return Some(REVIEW);
        }
        None
    }

    pub(in crate::machining::editor) fn result_origin_matches(&self, data: &Value) -> bool {
        match self.bound_origin {
            None => true,
            Some(Err(_)) => false,
            Some(Ok(xy)) => {
                let pos = &data["origin"]["position"];
                self.origin_issue().is_none() && on_axis(&data["p"], xy)
                    && pos[0].as_f64() == Some(xy[0]) && pos[1].as_f64() == Some(xy[1])
            }
        }
    }
}
