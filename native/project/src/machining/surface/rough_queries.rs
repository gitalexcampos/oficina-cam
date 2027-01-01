//! P31. Initial XY queries of generateToleranceSurface, before any height,
//! sweep, certificate or refinement. The editor is opened without starting work.
use super::*;
use crate::machining::editor::Editor;
use oficina_parity::editor::{calculation::Target, preferences::Language};
use sha2::{Digest, Sha256};

#[path = "facet_inputs.rs"]
mod facets;
#[path = "level_inputs.rs"]
mod levels;

fn quant(value: f64, zero: f64) -> f64 {
    let scaled = (value - zero) * 1000.;
    // Math.round breaks ties towards positive infinity.
    let rounded = if scaled.fract() == -0.5 {
        scaled.ceil()
    } else {
        scaled.round()
    };
    zero + rounded / 1000.
}

struct Bands {
    cross_axis: usize,
    origin: [f64; 2],
    low: f64,
    span: f64,
    seeds: [f64; 3],
    rows: usize,
    layers: usize,
}

impl Bands {
    fn new(size: Point, p: &Value, origin: &Origin, limits: &Value) -> Checked<Self> {
        let along_x = (p["direction"] == "x") != matches!(origin.axis_x, "y+" | "y-");
        let cross_axis = usize::from(along_x);
        let axis = 1 - cross_axis;
        let m = margins(p);
        let span = size[cross_axis] + 2. * m[cross_axis];
        let rows = (span / number(&p["step"])).ceil();
        let layers = ((number(&limits["stockTop"]) - number(&limits["bottom"]))
            / number(&p["depth"]))
        .ceil();
        if !(rows >= 1. && layers >= 1. && (rows + 1.) * layers <= 175_000.) {
            return Err(OUTSIDE.into());
        }
        let q = |u| quant(u, origin.position[axis]);
        let start = q(-m[axis]);
        let end = q(size[axis] + m[axis]);
        if !(start < end && start.is_finite() && end.is_finite()) {
            return Err(OUTSIDE.into());
        }
        // sample() quantizes again, then clamps into the closed interval.
        let sample = |u| q(u).clamp(start, end);
        let left = sample(start);
        let right = sample(end);
        let middle = q((left + right) / 2.);
        let mid = sample(middle);
        if !(left < middle && middle < right && left < mid && mid < right) {
            return Err(OUTSIDE.into());
        }
        Ok(Self {
            cross_axis,
            origin: [origin.position[0], origin.position[1]],
            low: -m[cross_axis],
            span,
            seeds: [left, right, mid],
            rows: rows as usize,
            layers: layers as usize,
        })
    }

    // Layered roughing reuses the per-row sample cache. Emit each initial
    // triplet only once, in the order of the first calls to contact().
    fn visit(
        &self,
        cancelled: &dyn Fn() -> bool,
        mut visit: impl FnMut(f64, [[f64; 2]; 3]),
    ) -> Checked<()> {
        for i in 0..=self.rows {
            check(cancelled)?;
            let cross = quant(
                self.low + self.span * i as f64 / self.rows as f64,
                self.origin[self.cross_axis],
            );
            if !cross.is_finite() {
                return Err(OUTSIDE.into());
            }
            let points = self.seeds.map(|along| {
                if self.cross_axis == 1 {
                    [along, cross]
                } else {
                    [cross, along]
                }
            });
            visit(cross, points);
        }
        check(cancelled)
    }
}

/// Open the actual draft and report geometry inputs only. No calculation ticket.
pub fn review_surface(input: &Value, cancelled: &dyn Fn() -> bool) -> Checked<Value> {
    check(cancelled)?;
    let id = input["id"].as_u64();
    let number_tool = input["number"].as_u64().ok_or(OUTSIDE)?;
    let mut request = input["request"].clone();
    if input["probe"] != "editor"
        || input.get("id").is_some() != id.is_some()
        || request.as_object().is_none_or(|o| o.len() != 2)
        || request["model"].get("assemblyParts").is_some()
        || request["model"].get("assemblyIssues").is_some()
    {
        return Err(OUTSIDE.into());
    }
    let target = Target {
        project: "editor".into(),
        setup: "1".into(),
        revision: 1,
    };
    let mut editor = Editor::open(request.clone(), target, id, number_tool, Language::Pt)?;
    match (request["p"]["operation"].as_str(), id, input.get("setup")) {
        (Some("rough"), Some(_), None) => (),
        (Some("adaptive3d"), None, Some(edit)) => editor.update_setup(edit)?,
        _ => return Err(OUTSIDE.into()),
    }
    request["p"] = editor.parameters().ok_or(OUTSIDE)?.clone();
    let (model, p) = (&request["model"], &request["p"]);
    if p["meshMode"] != "adaptive"
        || p["smoothPath"] == true
        || [
            "rotaryAngle",
            "assemblyIds",
            "cadFaces",
            "cadParallelFaces",
            "cylinderTrace",
            "leads",
        ]
        .iter()
        .any(|&k| p.get(k).is_some())
    {
        return Err(OUTSIDE.into());
    }
    let dims = size(model)?;
    validate::parameters(p, model)?;
    let (origin, limits) = super::super::setup(&request)?;
    validate::operation(p, &limits, dims)?;
    if let Some(mode) = input.get("geometry") {
        let valid = match p["operation"].as_str() {
            Some("adaptive3d") => {
                mode == "layer-shapes"
                    || mode == "layer-grid"
                    || mode == "floor-distances"
                    || mode == "floor-plan"
            }
            Some("rough") => mode == "facet-inputs",
            _ => false,
        };
        if !valid {
            return Err(OUTSIDE.into());
        }
    }
    if p["operation"] == "adaptive3d" {
        let shapes = input["geometry"] == "layer-shapes";
        let result = levels::review(model, p, &origin, &limits, shapes, cancelled)?;
        if input["geometry"] == "floor-plan" {
            if input.get("queries").is_some() {
                return Err(OUTSIDE.into());
            }
            return levels::inspect(model, p, &origin, &result, cancelled);
        }
        if input["geometry"] == "floor-distances" {
            return levels::replay(model, p, &result, &input["queries"], cancelled);
        }
        if input["geometry"] == "layer-grid" {
            return levels::review_grid(model, p, &result, cancelled);
        }
        return Ok(result);
    }
    if p["operation"] != "rough" || p["areaMode"] != "stock" || p["pathControl"] != "continuous" {
        return Err(OUTSIDE.into());
    }
    let kind = match p["tool"].as_str() {
        Some("flat") => 0,
        Some("ball") => 1,
        Some("tapered-ball") => 2,
        _ => return Err(OUTSIDE.into()),
    };
    let bands = Bands::new(dims, p, &origin, &limits)?;
    let faces = triangles(model)?;
    let profile = raster::profile(p);
    if input["geometry"] == "facet-inputs" {
        return facets::review(faces, &bands, kind, profile, cancelled);
    }
    for face in faces {
        check(cancelled)?;
        triangle(face)?;
    }
    let mut digest = Sha256::new();
    bands.visit(cancelled, |cross, points| {
        digest.update(cross.to_le_bytes());
        for v in points.into_iter().flatten() {
            digest.update(v.to_le_bytes());
        }
    })?;
    Ok(
        json!({"faces":faces.len(),"kind":kind,"profile":profile,"base":-dims[2],"guard":number(&p["allowance"])+0.004,
        "rows":bands.rows+1,"layers":bands.layers,"crossAxis":bands.cross_axis,"ordered":format!("{:x}",digest.finalize())}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn negative_ties_and_interruption() {
        assert_eq!(quant(-0.0025, 0.), -0.002);
        assert_eq!(quant(0.0025, 0.), 0.003);
        let bands = Bands {
            cross_axis: 0,
            origin: [0., 0.],
            low: -1.,
            span: 12.,
            seeds: [0., 2., 1.],
            rows: 10,
            layers: 4,
        };
        let seen = std::cell::Cell::new(0);
        let outcome = bands.visit(&|| seen.get() == 2, |_, _| seen.set(seen.get() + 1));
        assert_eq!(outcome.unwrap_err(), "cancelled");
        assert_eq!(seen.get(), 2);
    }
}
