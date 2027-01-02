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

fn inspect(input: &Value, part: Option<&Source>, declared_step: bool) -> Binding {
    let setup = &input["setup"];
    let r = &setup["originGeometry"];
    if r.get("stale").is_some() || r.get("instance").is_some() || input.get("originGeometry").is_some() {
        return Err(REVIEW);
    }
    crate::document::origin(setup, r).map_err(|_| REVIEW)?;
    if r["kind"] != "hole" {
        return Err(UNSUPPORTED);
    }
    let point: [f64; 3] = serde_json::from_value(r["point"].clone()).map_err(|_| REVIEW)?;
    let [radius] = serde_json::from_value::<[f64; 1]>(r["support"].clone()).map_err(|_| REVIEW)?;
    let xy = [point[0], point[1]];
    if r["key"] != "rim" || !on_axis(setup, xy) {
        return Err(REVIEW);
    }
    let model = &input["model"];
    if model.get("assemblyParts").is_some() || model.get("assemblyIssues").is_some()
        || model.get("dxf").is_some() || model["assemblyLimited"] == true
    {
        return Err(REVIEW);
    }
    // originHoles uses the mesh only for a single part without STEP evidence.
    // A missing or unreadable declared STEP must never take this branch.
    if !declared_step {
        return match mesh::confirmed(model, point, radius) {
            Some(true) => Ok(xy),
            _ => Err(REVIEW),
        };
    }
    let part = part.filter(|part| part.original_matches(model)).ok_or(REVIEW)?;
    let profiles = assembly::origin_rims(&part.project, model).map_err(|_| REVIEW)?;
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
