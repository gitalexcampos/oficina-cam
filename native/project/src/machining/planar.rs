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
mod lateral;
mod lines;
mod pocket;
#[cfg(feature = "geometry-review")]
pub(super) mod selection_rings;
use super::holes::slope_for_angle;
pub(super) use pocket::pocket;

type Point = [f64; 2];
type Pose = [f64; 3];
type Plan<T> = Result<T, String>;
const INVALID: &str = "Operação inválida.";
const NUMERIC: &str = "Parâmetros devem ser números positivos até 1000000.";
const UNSUPPORTED: &str = "unsupported planar context";
const DISTINCT: &str = "Selecione um ou mais traços DXF distintos.";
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

fn validate_tool(p: &Value) -> Plan<()> {
    if p["tool"] == "vbit" {
        if ["flute", "diameter"]
            .iter()
            .any(|k| p[k].as_f64().is_none_or(|x| x <= 0. || x > 2000.))
        {
            return Err("Confira o diâmetro máximo e o corte útil da fresa em V.".into());
        }
        if p["vAngle"].as_f64().is_none_or(|x| x <= 0. || x >= 180.) {
            return Err(
                "O ângulo total do V deve estar entre 0 e 180 graus, sem incluir os extremos."
                    .into(),
            );
        }
        if p["tipDiameter"]
            .as_f64()
            .is_none_or(|x| x < 0. || x >= p["diameter"].as_f64().unwrap_or(0.))
        {
            return Err(
                "O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo."
                    .into(),
            );
        }
    }
    if !p["reach"].is_null() && p["reach"] != "" {
        let reach=p["reach"].as_f64().filter(|&x|x>0. && x<=2000.)
            .ok_or("Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm.")?;
        if reach + 1e-9 < num(&p["flute"])? {
            return Err("O Comprimento livre não pode ser menor que o Corte útil da fresa.".into());
        }
    }
    Ok(())
}

struct Edge {
    id: String,
    points: Vec<Point>,
    closed: bool,
    circle: Option<(Point, f64)>,
}

fn drawing_edges(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Vec<Edge>> {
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
            if lateral::undercut(p)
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
            if lateral::undercut(p) && !d["segments"][n]["c"].is_null() {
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
    }
    Ok(edges)
}

fn cone(p: &Value) -> Plan<(f64, f64, f64)> {
    let tip = num(&p["tipDiameter"])? / 2.;
    let slope = slope_for_angle(num(&p["vAngle"])?);
    Ok((tip, slope, (num(&p["diameter"])? / 2. - tip) / slope))
}

fn trace(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    let top = num(&p["top"])?;
    let depth = num(&p["depth"])?;
    let oz = origin.position[2];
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
    if !lateral::slot(p) && depth > num(&p["flute"])? + 1e-9 {
        return Err("A profundidade do traço excede o corte útil.".into());
    }
    if p["tool"] == "vbit" && depth > cone(p)?.2 + 1e-9 {
        return Err("A profundidade excede o diâmetro máximo da parte em V.".into());
    }
    if lateral::undercut(p) {
        return lateral::generate(input, z, cancelled);
    }
    let chains = if p["areaMode"] == "model-lines" {
        lines::verified(input, cancelled)?
            .into_iter()
            .map(|line| line.xy.to_vec())
            .collect::<Vec<_>>()
    } else {
        drawing_edges(input, cancelled)?
            .into_iter()
            .map(|edge| edge.points)
            .collect()
    };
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

// engine.js checks the actual lowest rounded point after all rows are ready.
// The flute is a conservative fallback only when free reach was not supplied.
pub(super) fn check_reach(p: &Value, result: &Value, cancelled: &dyn Fn() -> bool) -> Plan<()> {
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
    let intent = choices
        .authorize(&input["p"], number, operation)
        .map_err(|denied| denied.message(Language::Pt))?;
    run(input, cancelled, intent == Some(Intent::VerticalProfile))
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
            return Err(concat!(
                "A descida vertical exige um perfil fechado, fresa de topo plana e uma peça XYZ, ",
                "sem largura adicional nem entradas e saídas."
            )
            .into());
        }
    }
    if !input["job"]["fixtures"].is_null()
        && !input["job"]["fixtures"]
            .as_array()
            .is_some_and(Vec::is_empty)
        || input["job"]["assemblyProfile"] == true
        || !input["job"]["machine"].is_null()
        || p.get("leads")
            .is_some_and(|v| !(authorized && v["enabled"] == false))
        || p["smoothPath"] == true
        || p["restMachining"] == true
        || p["rotaryFinish"] == true
        || !p["rotaryAngle"].is_null()
        || !p["cylinderTrace"].is_null()
        || !p["assemblyIds"].is_null()
        || !m["assemblyParts"].is_null()
    {
        return Err(UNSUPPORTED.into());
    }
    if p["tool"] == "vbit" && op == "profile2d" {
        return Err("Use a fresa em V na Gravação em Linha.".into());
    }
    if op == "trace" {
        if p["areaMode"] == "model-lines" {
            if dxf
                || p["dxfProfileIds"].as_array().is_some_and(|a| !a.is_empty())
                || p["profileOffsetEnabled"] == true
                || p["profileWidth"].as_f64().is_some_and(|w| w != 0.)
                || p["profileTabs"] == true
                || !p["profileLineSide"].is_null() && p["profileLineSide"] != "center"
            {
                return Err("Área de usinagem inválida.".into());
            }
        } else if !dxf || p["areaMode"] != "dxf-profile" {
            return Err("Importe um desenho DXF e selecione seus traços.".into());
        }
    }
    if op == "vcarve" && (!dxf || p["areaMode"] != "dxf-profile" || p["tool"] != "vbit") {
        return Err("Selecione uma região fechada e uma fresa em V.".into());
    }
    if lateral::undercut(p) && matches!(op, "trace" | "profile2d") {
        lateral::validate(p)?;
    }
    validate_tool(p)?;
    let [mx, my] = margins(p)?;
    let top = num(&p["top"])?;
    let bottom_margin = if p["bottomMargin"].is_null() {
        0.
    } else {
        num(&p["bottomMargin"])?
    };
    let invalid_stock = [mx, my, top, bottom_margin]
        .iter()
        .any(|x| !(0.0..=10000.).contains(x));
    if op == "chamfer" {
        if invalid_stock {
            return Err("Margens e topo do bloco inválidos.".into());
        }
        let result = chamfer::generate(input, cancelled)?;
        check_reach(p, &result, cancelled)?;
        return Ok(result);
    }
    if p.get("flutes").is_some_and(|n| {
        n.as_f64()
            .is_none_or(|x| x.fract() != 0. || !(1.0..=12.).contains(&x))
    }) {
        return Err("Número de cortes: inteiro de 1 a 12.".into());
    }
    if !p["pathControl"].is_null()
        && !matches!(p["pathControl"].as_str(), Some("continuous" | "exact"))
    {
        return Err("Modo de movimento Mach3 inválido.".into());
    }
    if op == "profile2d"
        && p.get("silhouetteSide")
            .is_some_and(|v| !matches!(v.as_str(), Some("inside" | "outside")))
    {
        return Err("Escolha o lado interno ou externo da silhueta.".into());
    }
    if !p["meshMode"].is_null() && !matches!(p["meshMode"].as_str(), Some("fixed" | "adaptive")) {
        return Err("Modo de resolução geométrica inválido.".into());
    }
    if p["meshMode"] == "adaptive"
        && !p["meshTolerance"].is_null()
        && p["meshTolerance"]
            .as_f64()
            .is_none_or(|x| !(0.005..=5.).contains(&x))
    {
        return Err("Tolerância adaptativa: use um valor entre 0,005 e 5 mm.".into());
    }
    if p["tool"] == "drill" {
        return Err("Brocas só podem ser usadas em operações de furação.".into());
    }
    if !lateral::undercut(p) && !matches!(p["tool"].as_str(), Some("vbit" | "flat" | "ball")) {
        return Err(UNSUPPORTED.into());
    }
    for k in [
        "diameter",
        "resolution",
        "feed",
        "plunge",
        "rpm",
        "safe",
        "depth",
        "flute",
    ] {
        if k == "depth"
            && op == "profile2d"
            && matches!(p["profilePassMode"].as_str(), Some("single" | "continuous"))
        {
            continue;
        }
        if p[k].as_f64().is_none_or(|x| x <= 0. || x > 1_000_000.) {
            return Err(NUMERIC.into());
        }
    }
    if op == "profile2d"
        && p["profileWidth"].as_f64().is_some_and(|w| w > 0.)
        && p["step"].as_f64().is_none_or(|x| x <= 0. || x > 1e6)
    {
        return Err(NUMERIC.into());
    }
    let allowance = num(&p["allowance"])?;
    if invalid_stock || !(0.0..=10000.).contains(&allowance) {
        return Err("Margem, topo e sobremetal devem estar entre 0 e 10000 mm.".into());
    }
    if op == "profile2d"
        && p["step"]
            .as_f64()
            .is_some_and(|x| x > num(&p["diameter"]).unwrap_or(0.) * 0.8)
    {
        return Err("Passo lateral máximo: 80% do diâmetro.".into());
    }
    if p.get("parallelMultiLayer").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação de múltiplas camadas inválida.".into());
    }
    if p["parallelMultiLayer"] == true {
        return Err("Múltiplas camadas estão disponíveis no Paralelo 3D.".into());
    }
    let (origin, mut limits) = super::setup(input)?;
    if num(&p["safe"])? <= top.max(allowance + 0.002) {
        return Err("Z seguro deve ficar acima do bloco e do sobremetal.".into());
    }
    if !matches!(p["direction"].as_str(), Some("x" | "y")) {
        return Err(INVALID.into());
    }
    let mut result = match op {
        "trace" => trace(input, &origin, &limits, cancelled),
        "vcarve" => carve::generate(input, &origin, &limits, cancelled),
        "profile2d" if p["areaMode"] == "model-lines" => {
            lines::generate(input, &origin, &limits, cancelled)
        }
        "profile2d" if dxf && p["areaMode"] == "dxf-profile" => {
            circle::generate(input, &origin, &limits, cancelled)
        }
        _ => Err(UNSUPPORTED.into()),
    }?;
    check(cancelled)?;
    if op != "profile2d" || p["areaMode"] == "model-lines" {
        limits["stockTop"] = p["top"].clone();
        limits["assumesClearedAbove"] = json!(false);
    }
    result["limits"] = limits;
    result["origin"] = super::origin_json(&origin);
    result["modelSize"] = m["size"].clone();
    check_reach(p, &result, cancelled)?;
    Ok(result)
}
