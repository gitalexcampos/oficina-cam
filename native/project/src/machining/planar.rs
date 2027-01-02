//! Single-operation XY planners. Bound to the current drawing or to the
//! worker's resolved model-line sources. Never recover a path from a document.
use crate::imports::{drawing_paths, drawing_size};
use oficina_parity::cam::work_origin::Origin;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::f64::consts::PI;
mod carve;
mod chamfer;
mod circle;
mod closed;
mod form_lateral;
mod joint;
mod lateral;
mod lateral_leads;
mod lead_chains;
mod line_passes;
mod lines;
mod pocket;
#[cfg(feature = "geometry-review")]
pub(super) mod selection_rings;
mod validate;
use super::active;
use super::cutter::{self, Cutter};
use super::holes::slope_for_angle;
use super::leads::{self, options::Leads};
pub(super) use closed::rings;
pub(super) use pocket::pocket;
use validate::Job;

type Point = [f64; 2];
type Pose = [f64; 3];
type Plan<T> = Result<T, String>;
const INVALID: &str = "Operação inválida.";
const NUMERIC: &str = "Parâmetros devem ser números positivos até 1000000.";
const UNSUPPORTED: &str = "unsupported planar context";
const DISTINCT: &str = "Selecione um ou mais traços DXF distintos.";
const VERTICAL: &str = concat!(
    "A descida vertical exige um perfil fechado, fresa de topo plana e uma peça XYZ, ",
    "sem largura adicional nem entradas e saídas."
);
const BRANCH: &str = "Selecione traços abertos ou fechados sem ramificações.";

fn check(cancelled: &dyn Fn() -> bool) -> Plan<()> {
    if cancelled() {
        return Err("cancelled".into());
    }
    Ok(())
}
fn num(v: &Value) -> Plan<f64> {
    v.as_f64().ok_or_else(|| NUMERIC.into())
}

fn finite<const N: usize>(q: &Value, message: &str) -> Plan<[f64; N]> {
    let q = q.as_array().filter(|v| v.len() == N).ok_or(message)?;
    let mut out = [0.; N];
    for (x, v) in out.iter_mut().zip(q) {
        *x = v.as_f64().ok_or(message)?;
    }
    Ok(out)
}

// Same scaling and evaluation order as Math.hypot(a,b).
fn distance(a: Point, b: Point) -> f64 {
    let x = (a[0] - b[0]).abs();
    let y = (a[1] - b[1]).abs();
    let m = x.max(y);
    if m == 0. {
        return 0.;
    }
    let (u, v) = (x / m, y / m);
    m * (u * u + v * v).sqrt()
}

fn ceil_z(z: f64, oz: f64) -> f64 {
    oz + ((z - oz) * 1000. - 1e-8).ceil() / 1000.
}

// Sign-aware variant of native/src/render/view_cube.rs for G54 coordinates.
fn fixed3(x: f64) -> f64 {
    let lower = (x.abs() * 1000.).floor();
    let n = if x.abs().mul_add(1000., -(lower + 0.5)) >= 0. {
        lower + 1.
    } else {
        lower
    };
    (n / 1000.).copysign(x)
}

fn margins(p: &Value) -> Plan<Point> {
    let read = |key: &str| {
        if !p[key].is_null() {
            num(&p[key])
        } else if !p["margin"].is_null() {
            num(&p["margin"])
        } else {
            Ok(0.)
        }
    };
    Ok([read("marginX")?, read("marginY")?])
}

struct Edge {
    id: String,
    points: Vec<Point>,
    closed: bool,
    circle: Option<(Point, f64)>,
}

/// The selected chains. A cutter that enters from the side only takes one
/// open chain of straight segments for each choice.
fn drawing_edges(input: &Value, sideways: bool, cancelled: &dyn Fn() -> bool) -> Plan<Vec<Edge>> {
    let (p, d) = (&input["p"], &input["model"]["dxf"]);
    let ids = p["dxfProfileIds"]
        .as_array()
        .filter(|ids| !ids.is_empty())
        .ok_or(DISTINCT)?;
    let selected = ids.iter().collect::<HashSet<_>>();
    if selected.len() != ids.len() {
        return Err(DISTINCT.into());
    }
    let paths = drawing_paths(d).map_err(|_| BRANCH)?;
    let by_id = paths
        .iter()
        .map(|path| (path.id, path))
        .collect::<HashMap<_, _>>();
    let mut parents = HashMap::new();
    for path in &paths {
        if path.segment_ids.len() > 1 {
            for &i in &path.segment_ids {
                parents.insert(i, path.id);
            }
        }
    }
    let mut edges = Vec::new();
    for id in ids {
        check(cancelled)?;
        if let Some(n) = id.as_u64() {
            let n = usize::try_from(n).map_err(|_| BRANCH)?;
            let path = by_id.get(&n).ok_or(BRANCH)?;
            if path.kind == "branched" || (p["operation"] == "chamfer" && path.chains.len() != 1) {
                return Err(BRANCH.into());
            }
            if sideways
                && (path.kind != "open"
                    || path.chains.len() != 1
                    || path
                        .segment_ids
                        .iter()
                        .any(|&i| !d["segments"][i]["c"].is_null()))
            {
                return Err(lateral::LINE.into());
            }
            for points in &path.chains {
                edges.push(Edge {
                    id: format!("dxf-{n}"),
                    points: points.clone(),
                    closed: path.kind == "closed",
                    circle: path.circle.as_ref().map(|c| (c.center, c.radius)),
                });
            }
        } else {
            let name = id.as_str().ok_or(BRANCH)?;
            let n = name
                .strip_prefix('s')
                .and_then(|s| s.parse::<usize>().ok())
                .ok_or(BRANCH)?;
            if name != format!("s{n}")
                || selected.contains(&json!(parents.get(&n).ok_or(BRANCH)?))
            {
                return Err(BRANCH.into());
            }
            if sideways && !d["segments"][n]["c"].is_null() {
                return Err(lateral::LINE.into());
            }
            let points = crate::imports::drawing_segment(d, n).map_err(|_| BRANCH)?;
            edges.push(Edge {
                id: format!("dxf-{name}"),
                points,
                closed: false,
                circle: None,
            });
        }
        if let Some(edge) = edges.last().filter(|_| sideways) {
            lateral::as_channel(edge)?;
        }
    }
    Ok(edges)
}

fn cone(p: &Value) -> Plan<(f64, f64, f64)> {
    let tip = num(&p["tipDiameter"])? / 2.;
    let slope = slope_for_angle(num(&p["vAngle"])?);
    Ok((tip, slope, (num(&p["diameter"])? / 2. - tip) / slope))
}

/// A line always starts with the physical stock above it.
fn from_stock(limits: &mut Value, p: &Value) {
    limits["stockTop"] = p["top"].clone();
    limits["assumesClearedAbove"] = json!(false);
}

fn trace(input: &Value, job: &Job, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    let p = &input["p"];
    let (limits, cutter) = (&job.limits, job.cutter.as_ref());
    let form = cutter.and_then(Cutter::lateral);
    let top = num(&p["top"])?;
    let depth = num(&p["depth"])?;
    let oz = job.origin.position[2];
    let z = ceil_z(top - depth, oz);
    if oz + fixed3(num(&p["safe"])? - oz) <= top {
        return Err("O Z seguro arredondado deve ficar acima do bloco.".into());
    }
    if depth < 0.001
        || z < num(&limits["bottom"])? - 1e-9
        || z > num(&limits["top"])? + 1e-9
        || z >= top
    {
        return Err("A profundidade do traço deve caber nos limites da peça e da usinagem.".into());
    }
    if !lateral::slot(p) && form.is_none() && depth > num(&p["flute"])? + 1e-9 {
        return Err("A profundidade do traço excede o corte útil.".into());
    }
    if p["tool"] == "vbit" && depth > cone(p)?.2 + 1e-9 {
        return Err("A profundidade excede o diâmetro máximo da parte em V.".into());
    }
    if lateral::undercut(p) {
        return lateral::generate(input, job, z, cancelled);
    }
    if let Some(form) = form {
        return form_lateral::generate(input, form, cutter, z, cancelled);
    }
    let chains = if p["areaMode"] == "model-lines" {
        let rows = lines::verified(input, cutter, z, cancelled)?;
        lines::check_top(p, cutter)?;
        rows.into_iter()
            .map(|line| line.xy.to_vec())
            .collect::<Vec<_>>()
    } else {
        drawing_edges(input, false, cancelled)?
            .into_iter()
            .map(|edge| edge.points)
            .collect()
    };
    let shaped = matches!(p["tool"].as_str(), Some("roundover" | "form"));
    if let Some(leads) = Leads::of(p)? {
        let chains: Vec<_> = chains.iter().map(Vec::as_slice).collect();
        let planner = |rows: &[Vec<Point>]| {
            let moves = line_passes::edge(rows, p, &job.origin, &[z], cancelled)?;
            Ok((moves, vec![z]))
        };
        let planner: Option<&dyn Fn(&[Vec<Point>]) -> Plan<lead_chains::Planned>> =
            if shaped { Some(&planner) } else { None };
        let (mut result, levels) = lead_chains::plan(&chains, p, &leads, z, planner, cancelled)?;
        if shaped {
            result["levels"] = json!(levels);
        }
        return Ok(result);
    }
    if shaped {
        let moves = line_passes::edge(&chains, p, &job.origin, &[z], cancelled)?;
        let mut result = moves.into_json();
        result["levels"] = json!([z]);
        return Ok(result);
    }
    let mut paths = Vec::new();
    for chain in chains {
        let mut row = Vec::new();
        for [x, y] in chain {
            if row.len() % 128 == 0 {
                check(cancelled)?;
            }
            row.push([x, y, z]);
        }
        paths.push(row);
    }
    Ok(json!({"paths":paths}))
}

/// The lowest rounded point of all rows, and the height of the stock there.
fn extent(p: &Value, result: &Value, cancelled: &dyn Fn() -> bool) -> Plan<(f64, f64)> {
    let oz = num(&result["origin"]["position"][2])?;
    let mut lowest = f64::INFINITY;
    for row in result["paths"].as_array().ok_or(INVALID)? {
        for (i, point) in row.as_array().ok_or(INVALID)?.iter().enumerate() {
            if i % 1024 == 0 {
                check(cancelled)?;
            }
            lowest = lowest.min(fixed3(num(&point[2])? - oz) + oz);
        }
    }
    if !lowest.is_finite() {
        return Err(INVALID.into());
    }
    let limits = &result["limits"];
    let mut ceiling = num(&limits["stockTop"])?;
    if limits["assumesClearedAbove"] == true {
        ceiling = ceiling.max(p["allowance"].as_f64().unwrap_or(0.));
    }
    Ok((lowest, ceiling))
}

/// The cutting length of a special mill, once its real reach is enough.
pub(super) fn check_flute(p: &Value, result: &Value) -> Plan<()> {
    let (lowest, ceiling) = extent(p, result, &|| false)?;
    let shank = p["shankDiameter"].as_f64().unwrap_or(0.);
    let narrow = shank > 0. && shank <= num(&p["diameter"])?;
    let whole = matches!(p["tool"].as_str(), Some("form" | "tapered-flat"));
    if ceiling.max(num(&p["top"])?) - lowest > num(&p["flute"])? + 0.0005 && (whole || !narrow) {
        return Err(
            "A profundidade exige mais comprimento de corte para este perfil de fresa.".into(),
        );
    }
    Ok(())
}

// engine.js checks the actual lowest rounded point after all rows are ready.
// The flute is a conservative fallback only when free reach was not supplied.
pub(super) fn check_reach(p: &Value, result: &Value, cancelled: &dyn Fn() -> bool) -> Plan<()> {
    let (lowest, ceiling) = extent(p, result, cancelled)?;
    let required = (ceiling - lowest).max(0.);
    let measured = p["reach"].as_f64();
    let reach = measured.unwrap_or(num(&p["flute"])?);
    if reach + 1e-9 >= required {
        return Ok(());
    }
    let reach = fixed3(reach);
    let required = fixed3(required);
    if measured.is_some() {
        Err(format!(concat!("Comprimento livre insuficiente. Alcance disponível de {:.3} mm. ",
            "Alcance necessário de {:.3} mm. Reduza a profundidade ou confira a medida real da ponta até a fixação."),
            reach,required))
    } else {
        Err(format!(
            concat!(
                "Comprimento livre não informado. A operação requer {:.3} mm de alcance. ",
                "O corte útil de {:.3} mm foi usado como limite conservador. ",
                "Informe o Comprimento livre real, da ponta até a fixação."
            ),
            required, reach
        ))
    }
}

pub fn calculate(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    run(input, cancelled, false)
}

/// Called by the host dispatcher after validating the job context. A worker
/// request, project or tool snapshot can never supply this choice.
#[cfg(feature = "host")]
pub(super) fn calculate_with_choice(
    input: &Value,
    cancelled: &dyn Fn() -> bool,
    choices: &mut crate::drafts::plunge::PlungeChoices,
    number: u64,
    operation: Option<u64>,
) -> Plan<Value> {
    use crate::drafts::plunge::Intent;
    use oficina_parity::editor::preferences::Language;
    check(cancelled)?;
    // `input` keeps the option as it was sent. The choice is bound to it.
    let intent = choices
        .authorize(&input["p"], number, operation)
        .map_err(|denied| denied.message(Language::Pt))?;
    let vertical = intent == Some(Intent::VerticalProfile);
    if vertical || input["p"].get("leads").is_none() {
        return run(input, cancelled, vertical);
    }
    let mut input = input.clone();
    leads::prepare(&mut input)?;
    run(&input, cancelled, false)
}

fn run(input: &Value, cancelled: &dyn Fn() -> bool, authorized: bool) -> Plan<Value> {
    check(cancelled)?;
    let (m, p) = (&input["model"], &input["p"]);
    let op = p["operation"].as_str().ok_or(INVALID)?;
    let dxf = !m["dxf"].is_null();
    let size = finite::<3>(&m["size"], INVALID)?;
    if dxf && drawing_size(&m["dxf"]).map_err(|_| INVALID)? != size {
        return Err(INVALID.into());
    }
    if op == "profile2d" && p["profilePassMode"] == "vertical" {
        if !authorized {
            return Err("Para descer na vertical, escolha esse modo com a fresa plana ou reaplique a fresa da biblioteca.".into());
        }
        if m.get("assemblyParts").is_some() || m.get("assemblyIssues").is_some() {
            return Err(VERTICAL.into());
        }
        if p.get("leads").is_some_and(|v| v["enabled"] != false) {
            return Err(VERTICAL.into());
        }
    }
    if !input["job"]["fixtures"].is_null()
        && !input["job"]["fixtures"]
            .as_array()
            .is_some_and(Vec::is_empty)
        || input["job"]["assemblyProfile"] == true
        || !input["job"]["machine"].is_null()
        || active(&p["rotaryFinish"])
        || active(&p["cylinderTrace"])
        // The presence of these fields is enough to change the calculation.
        || p.get("rotaryAngle").is_some()
        || p.get("assemblyIds").is_some()
        || m.get("assemblyParts").is_some()
        || m.get("assemblyIssues").is_some()
    {
        return Err(UNSUPPORTED.into());
    }
    let cutter = validate::family(m, p)?;
    if op == "chamfer" {
        validate::chamfer(p)?;
        let result = chamfer::generate(input, cancelled)?;
        check_reach(p, &result, cancelled)?;
        return Ok(result);
    }
    let job = validate::common(m, p, cutter)?;
    let (origin, mut limits) = (&job.origin, job.limits.clone());
    let mut result = match op {
        "trace" => trace(input, &job, cancelled),
        "vcarve" => carve::generate(input, origin, &limits, cancelled),
        "profile2d" if p["areaMode"] == "model-lines" => lines::generate(input, &job, cancelled),
        "profile2d" => closed::generate(input, &job, cancelled),
        _ => Err(UNSUPPORTED.into()),
    }?;
    check(cancelled)?;
    if op != "profile2d" || p["areaMode"] == "model-lines" {
        from_stock(&mut limits, p);
    }
    result["limits"] = limits;
    result["origin"] = super::origin_json(origin);
    result["modelSize"] = m["size"].clone();
    check_reach(p, &result, cancelled)?;
    if let Some(cutter) = &job.cutter {
        if let Some(form) = cutter.lateral() {
            form_lateral::prove(p, origin, form, &result)?;
        } else {
            check_flute(p, &result)?;
        }
    }
    if !authorized {
        leads::certify(p, &mut result)?;
    }
    Ok(result)
}
