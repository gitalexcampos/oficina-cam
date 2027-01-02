//! P31–32. Isolated toolpath calculations for the F5 comparison harness.
//! No persisted motion, fixture certification, simulation or NC authority.
mod adaptive;
pub(super) mod arc;
mod engagement;
mod finish;
mod floor_scope;
#[path = "surface/level_inputs.rs"]
mod levels;
pub(super) mod links;
pub(super) mod loops;
mod photo;
pub(super) mod raster;
mod rough;
#[cfg(feature = "geometry-review")]
pub(super) mod rough_queries;
mod scallop;
mod slot;
mod validate;

use super::cutter;
use oficina_parity::cam::work_origin::Origin;
use serde_json::{json, Value};

type Point = [f64; 3];
type Paths = Vec<Vec<Point>>;
type Checked<T> = Result<T, String>;

const OUTSIDE: &str = "UNSUPPORTED_OPERATION";
const PRECLEAR: &str =
    "Na aba Geometria, marque a opção Região já desbastada para acabamento antes de calcular.";

fn check(cancelled: &dyn Fn() -> bool) -> Checked<()> {
    if cancelled() {
        return Err("cancelled".into());
    }
    Ok(())
}

fn number(v: &Value) -> f64 {
    v.as_f64().unwrap_or(f64::NAN)
}

fn field(p: &Value, key: &str, fallback: f64) -> f64 {
    if p[key].is_null() {
        fallback
    } else {
        number(&p[key])
    }
}

fn margins(p: &Value) -> [f64; 2] {
    ["marginX", "marginY"].map(|key| field(p, key, field(p, "margin", 0.)))
}

// Number(v.toFixed(3)). A single rounding keeps the sign of the distance from
// the original double to the tie, which goes away from zero.
fn round3(v: f64) -> f64 {
    let lower = (v.abs() * 1000.).floor();
    let up = v.abs().mul_add(1000., -(lower + 0.5)) >= 0.;
    ((lower + f64::from(u8::from(up))) / 1000.).copysign(v)
}

pub(super) fn length<const N: usize>(v: [f64; N]) -> f64 {
    let max = v.iter().fold(0f64, |a, b| a.max(b.abs()));
    if max == 0. {
        return 0.;
    }
    let mut sum = 0.;
    let mut error = 0.;
    for coord in v {
        let u = coord / max;
        let term = u * u - error;
        let next = sum + term;
        error = (next - sum) - term;
        sum = next;
    }
    max * sum.sqrt()
}

fn size(model: &Value) -> Checked<Point> {
    let dims: Point = serde_json::from_value(model["size"].clone()).map_err(|_| OUTSIDE)?;
    if !dims.iter().all(|&v| v.is_finite() && v > 0.) {
        return Err(OUTSIDE.into());
    }
    Ok(dims)
}

fn triangles(model: &Value) -> Checked<&Vec<Value>> {
    model["triangles"]
        .as_array()
        .filter(|a| !a.is_empty())
        .ok_or_else(|| OUTSIDE.into())
}

fn triangle(data: &Value) -> Checked<[Point; 3]> {
    let coords = data.as_array().filter(|a| a.len() == 9).ok_or(OUTSIDE)?;
    let t = std::array::from_fn(|i| std::array::from_fn(|j| number(&coords[i * 3 + j])));
    if !t.iter().flatten().all(|v| v.is_finite()) {
        return Err(OUTSIDE.into());
    }
    Ok(t)
}

pub fn calculate(input: &Value, cancelled: &dyn Fn() -> bool) -> Checked<Value> {
    check(cancelled)?;
    let (model, p) = (&input["model"], &input["p"]);
    let dims = size(model)?;
    validate::parameters(p, model)?;
    let (origin, mut limits) = super::setup(input)?;
    validate::operation(p, &limits, dims)?;
    // Only the planner of a fixed grid builds the area of CAD faces so far.
    let grid = matches!(p["operation"].as_str(), Some("parallel" | "rough"))
        && p["meshMode"] != "adaptive";
    if p.get("rotaryAngle").is_some()
        || super::active(&p["cylinderTrace"])
        || !grid && (p.get("cadParallelFaces").is_some() || p.get("cadFaces").is_some())
        || input.get("parallelCAD").is_some()
        || input.get("jobContext").is_some()
        || input.get("machine").is_some()
        || input.get("futureDrills").is_some()
        || p.get("assemblyIds").is_some()
        || model.get("assemblyIssues").is_some()
        || model.get("assemblyParts").is_some()
        || p["smoothPath"] == true
        || p.get("leads").is_some()
        || input
            .get("fixtures")
            .is_some_and(|a| a.as_array().is_none_or(|v| !v.is_empty()))
    {
        return Err(OUTSIDE.into());
    }
    let mut data = json!({});
    let paths = match p["operation"].as_str() {
        Some("rough") if p["meshMode"] == "adaptive" => {
            rough::calculate(input, &origin, &limits, &mut data, cancelled)?
        }
        Some("parallel" | "rough") => {
            let (paths, area) =
                raster::calculate(model, p, &origin, &limits, &mut data, cancelled)?;
            let scene = loops::Scene {
                p,
                origin: &origin,
                limits: &limits,
                size: dims,
                frame: raster::scan(p, &origin),
                area: area.as_ref(),
            };
            links::apply(model, &scene, &paths, &mut data, cancelled)?;
            if let Some(area) = &area {
                data["area"] = area.json();
            }
            paths
        }
        Some("photo") => photo::calculate(model, p, &origin, &mut limits, &mut data, cancelled)?,
        Some("scallop" | "zContour") => {
            let paths = finish::calculate(model, p, &origin, &limits, &mut data, cancelled)?;
            if p["operation"] == "scallop" {
                links::scallop(model, p, &origin, &limits, &paths, &mut data, cancelled)?;
            }
            paths
        }
        Some("adaptive3d") => {
            adaptive::calculate(input, p, &origin, &limits, &mut data, cancelled)?
        }
        _ => return Err(OUTSIDE.into()),
    };
    check(cancelled)?;
    let zero = origin.position[2];
    let lowest = paths
        .iter()
        .flatten()
        .map(|q| zero + round3(q[2] - zero))
        .fold(f64::INFINITY, f64::min);
    let top = number(&limits["stockTop"]);
    let ceiling = if limits["assumesClearedAbove"] == true {
        top.max(number(&p["allowance"]))
    } else {
        top
    };
    let required = (ceiling - lowest).max(0.);
    let reach = p["reach"].as_f64().unwrap_or(number(&p["flute"]));
    if reach + 1e-9 < required {
        let (avail, need) = (round3(reach), round3(required));
        if p["reach"].is_number() {
            return Err(format!(concat!("Comprimento livre insuficiente. Alcance disponível de {:.3} mm. ",
                "Alcance necessário de {:.3} mm. Reduza a profundidade ou confira a medida real da ponta até a fixação."), avail, need));
        }
        return Err(format!(
            concat!(
                "Comprimento livre não informado. A operação requer {:.3} mm de alcance. ",
                "O corte útil de {:.3} mm foi usado como limite conservador. ",
                "Informe o Comprimento livre real, da ponta até a fixação."
            ),
            need, avail
        ));
    }
    data["paths"] = json!(paths);
    data["limits"] = limits;
    data["modelSize"] = json!(dims);
    data["origin"] = super::origin_json(&origin);
    check(cancelled)?;
    Ok(data)
}

/// The answer of a worker to a reopened roughing. The request which the editor
/// kept is calculated again here, with its whole proof, and only the same text
/// is accepted. No point, height, count or sign of a zero may differ.
#[cfg(any(test, target_arch = "wasm32"))]
pub(super) fn confirm(input: &Value, answer: &str) -> Checked<Value> {
    let data = calculate(input, &|| false)?;
    let same = serde_json::to_string(&data).is_ok_and(|text| text == answer);
    same.then_some(data).ok_or_else(|| OUTSIDE.into())
}
