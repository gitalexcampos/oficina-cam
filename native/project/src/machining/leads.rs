//! Entries and exits: options.js and lead-motion.js of src/cam/leads.
//! The positions are in model coordinates, never in the work offset.
//!
//! Finishing of surfaces, adaptive roughing in 3D and the strategies of the
//! adaptive pocket have leads of their own, not covered here. They are refused.
use super::active;
use serde_json::{json, Value};

pub(super) mod motion;
pub(super) mod options;
pub(super) mod pocket;
mod probe;
pub(super) mod selection;
mod stamp;
use options::{normalize, Leads};
pub(super) use probe::run as probe;
pub(super) use stamp::{certify, fingerprint, geometry_key};

type Point = [f64; 2];
type Pose = [f64; 3];
type Plan<T> = Result<T, String>;
pub(super) const INVALID: &str = "Confira as posições e as medidas de entrada e saída.";
pub(super) const REQUIRED: &str =
    "Não foi possível respeitar a posição obrigatória de entrada ou saída. Selecione novamente.";
pub(super) const UNSAFE: &str =
    "Sem folga comprovada para a entrada ou saída. Revise o lado, as medidas e os obstáculos.";
pub(super) const INCOMPATIBLE: &str =
    "Esta combinação de ferramenta e percurso não permite as entradas e saídas escolhidas.";
pub(super) const STALE: &str =
    "A referência de entrada ou saída mudou. Selecione novamente na geometria atual.";

/// checkedLeadParameters. Every planner reads the normalized option, or none.
/// Holes and the vertical contour answer first about the choice to plunge, so
/// both keep an active option as it was sent and refuse it themselves.
pub(super) fn prepare(input: &mut Value) -> Plan<()> {
    let (p, model) = (&input["p"], &input["model"]);
    let Some(sent) = p.get("leads") else {
        return Ok(());
    };
    let op = p["operation"].as_str().unwrap_or_default();
    let holes = matches!(op, "drill" | "bore" | "thread" | "screwSeat" | "tap");
    let vertical = op == "profile2d" && p["profilePassMode"] == "vertical";
    if (holes || vertical) && sent["enabled"] != false {
        return Ok(());
    }
    let Some(leads) = normalize(sent, op)? else {
        if let Some(p) = input["p"].as_object_mut() {
            p.shift_remove("leads");
        }
        return Ok(());
    };
    let strategy = matches!(
        p["adaptive2dStrategy"].as_str(),
        Some("engagement" | "trochoidal" | "auto")
    );
    let elsewhere = match op {
        "parallel" | "zContour" | "scallop" | "adaptive3d" => true,
        "adaptive2d" => strategy && p["tool"] == "flat",
        _ => false,
    };
    if elsewhere {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    if !matches!(op, "profile2d" | "trace" | "contours2d")
        || active(&p["cylinderTrace"])
        || active(&p["rotaryFinish"])
        || p.get("rotaryAngle").is_some()
        || active(&p["assemblyIds"])
        || active(&model["assemblyParts"])
    {
        return Err(INCOMPATIBLE.into());
    }
    let read = Leads::read(&leads)?;
    let mut ids = read.entries.iter().chain(&read.exits);
    if ids.any(|spot| spot.id.is_some()) {
        let key = geometry_key(p);
        let mut ids = read.entries.iter().chain(&read.exits);
        if ids.any(|spot| spot.id.as_ref().is_some_and(|id| *id != key)) {
            return Err(STALE.into());
        }
    }
    let shaped = [true, false].iter().any(|&on| read.shape(on).active());
    if matches!(p["tool"].as_str(), Some("form" | "roundover")) && shaped {
        return Err(INCOMPATIBLE.into());
    }
    input["p"]["leads"] = leads;
    Ok(())
}
