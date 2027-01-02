//! contours-2d.js: height of one pass of the 2D contours and where it came
//! from. A drawing or a CAD pocket brings its own levels and never reads
//! `contourHeight`.
use super::*;
use crate::machining::setup::{origin_json, setup};
use crate::machining::{area, cavity};

const MODE: &str = "Escolha a referência de altura dos contornos.";
const LEVEL: &str = concat!(
    "Altura automática exige faces horizontais na mesma altura. ",
    "Selecione uma face plana ou escolha Linha inferior."
);
const CAVITY: &str = "Selecione a silhueta da cavidade para usar a altura da abertura.";
const RANGE: &str = concat!(
    "A altura do acabamento com sobremetal está fora das linhas superior e inferior. ",
    "Ajuste as alturas."
);

/// Where the height of an operation without layers comes from.
pub(super) struct Reference {
    lower: bool,
    previous: Option<f64>,
    /// The selection itself gives the height.
    pub automatic: bool,
    pub source: Value,
}

pub(super) fn reference(p: &Value) -> Plan<Reference> {
    let mode = if p["contourHeight"].is_null() {
        "previous"
    } else {
        p["contourHeight"].as_str().ok_or(MODE)?
    };
    if !matches!(mode, "previous" | "surface" | "lower") {
        return Err(MODE.into());
    }
    let previous = (mode == "previous")
        .then(|| p["contourPreviousZ"].as_f64())
        .flatten();
    let automatic = mode != "lower" && previous.is_none();
    let source = match previous {
        Some(z) => {
            let name = &p["contourPreviousName"];
            let name = if name.is_null() {
                json!("")
            } else {
                name.clone()
            };
            json!({"mode":"previous","previousZ":z,"previousName":name})
        }
        None if automatic && mode == "previous" => json!({"mode":"surface-fallback"}),
        None => json!({"mode":mode}),
    };
    Ok(Reference {
        lower: mode == "lower",
        previous,
        automatic,
        source,
    })
}

/// The height of one pass: the one of its layer, or the one of the operation.
pub(super) fn pass(job: &Job, planning: &Value, cut: Option<f64>) -> Plan<(f64, Value)> {
    let Some(target) = cut else {
        let cavity = if area::mode(planning) == "cavity" {
            let list = cavity::selected(planning)?;
            list.first().and_then(|c| c["planeZ"].as_f64())
        } else {
            None
        };
        return resolve(job.input, &job.origin, &job.limits, cavity);
    };
    let oz = job.origin.position[2];
    let z = oz + ((target - oz) * 1000. - 1e-8).ceil() / 1000.;
    if z < n(&job.limits, "bottom") - 1e-8 || z > n(&job.limits, "top") + 1e-8 {
        return Err(RANGE.into());
    }
    Ok((z, json!({"mode":"lower"})))
}

/// `cavity` is the opening of the only selected cavity. With several of them
/// and an automatic height, the caller must ask for one at a time.
fn resolve(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    cavity: Option<f64>,
) -> Plan<(f64, Value)> {
    let p = &input["p"];
    let Reference {
        lower,
        previous,
        automatic,
        source,
    } = reference(p)?;
    let (top, bottom) = (n(limits, "top"), n(limits, "bottom"));
    let allowance = n(p, "allowance");
    let in_cavity = automatic && p["areaMode"] == "cavity";
    let mut surface = 0.;
    if automatic && p["areaMode"] == "faces" {
        let corner = |face: &Value, k: usize| {
            let face = face.as_u64().and_then(|i| usize::try_from(i).ok());
            face.and_then(|i| input["model"]["triangles"][i][k].as_f64())
        };
        let faces = p["areaFaces"].as_array().ok_or(LEVEL)?;
        surface = faces.first().and_then(|f| corner(f, 2)).ok_or(LEVEL)?;
        let level = |f: &Value, k: usize| corner(f, k).is_some_and(|z| (z - surface).abs() <= 1e-5);
        if !faces.iter().all(|f| [2, 5, 8].iter().all(|&k| level(f, k))) {
            return Err(LEVEL.into());
        }
    }
    if in_cavity {
        surface = cavity.filter(|z| z.is_finite()).ok_or(CAVITY)?;
    }
    let oz = origin.position[2];
    let target = match previous {
        Some(z) => bottom.max(top.min(z + allowance)),
        None if lower => bottom + allowance,
        None => surface + allowance,
    };
    let inside = oz + ((top - oz) * 1000. + 1e-8).floor() / 1000.;
    let mut z = oz + ((target - oz) * 1000. - 1e-8).ceil() / 1000.;
    if previous.is_some() && z > top {
        z = inside;
    }
    // An opening at the upper limit may straddle the grid of the program.
    if in_cavity && z > inside && z - inside <= 0.001 + 1e-8 {
        z = inside;
    }
    if z < bottom - 1e-8 || z > top + 1e-8 {
        return Err(RANGE.into());
    }
    Ok((z, source))
}

/// Comparison with the reference. No path is made here.
pub(in crate::machining) fn probe(input: &Value) -> Plan<Value> {
    let (origin, limits) = setup(input)?;
    let cavity = input["cavityZ"].as_f64();
    let (z, source) = resolve(input, &origin, &limits, cavity)?;
    Ok(json!({"z":z,"heightSource":source,"origin":origin_json(&origin),"limits":limits}))
}
