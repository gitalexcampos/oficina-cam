//! Vector branch of chamfer.js. A mesh or workholding context requires
//! collision checks beyond the two-dimensional edge sweep.
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::{acos, atan2};
use std::f64::consts::TAU;
#[path = "chamfer_clearance.rs"]
mod clearance;

const DIM:&str="Confira a largura ou profundidade, o deslocamento da ponta, o sobremetal e as passadas do chanfro.";
const OPTIONS: &str = "Confira o lado, a direção e os parâmetros de corte do Chanfro 2D.";
const HEIGHT:&str="A cota da aresta e o curso da ponta devem respeitar os limites de altura e o alcance da ferramenta.";
const EDGE: &str = "Escolha arestas horizontais válidas no mesmo nível do limite superior.";
const OFFSET: &str =
    "A compensação do chanfro não cabe ou cruza outra aresta. Revise o lado e as dimensões.";
const SIZE:&str="A entrada ou o perfil do chanfro excede o limite de movimentos. Reduza a seleção ou as passadas.";
const SIDE: &str = "Confira o lado de corte de cada aresta selecionada.";
const INVALID_EDGE: &str = "Selecione arestas válidas para o Chanfro 2D.";

struct Dimensions {
    radius: f64,
    offset: f64,
    levels: Vec<f64>,
    report: Value,
}

fn valid(v: &Value, min: f64, max: f64) -> bool {
    v.as_f64().is_some_and(|x| (min..=max).contains(&x))
}

fn dimensions(p: &Value, limits: &Value, oz: f64) -> Plan<Dimensions> {
    if p["tool"] == "form" || p["tool"] == "tapered-flat" {
        return Err(UNSUPPORTED.into());
    }
    if p["tool"] != "vbit" {
        return Err(
            "Use uma fresa em V, cônica de topo reto ou de perfil cônico reto no Chanfro 2D."
                .into(),
        );
    }
    let (tip, slope, cone_height) = cone(p)?;
    let flute = num(&p["flute"])?;
    let height = flute.min(cone_height);
    let passes = p["chamferPasses"]
        .as_u64()
        .filter(|n| (1..=100).contains(n))
        .ok_or(DIM)?;
    let tip_offset = p["chamferTipOffset"].as_f64().ok_or(DIM)?;
    let allowance = p
        .get("allowance")
        .map(|v| v.as_f64().ok_or(DIM))
        .transpose()?
        .unwrap_or(0.);
    if !matches!(p["chamferMode"].as_str(), Some("sharp" | "existing"))
        || !(0.0..=2000.).contains(&tip_offset)
        || !(0.0..=2000.).contains(&allowance)
    {
        return Err(DIM.into());
    }
    let width = match p["chamferDimension"].as_str() {
        Some("width") if valid(&p["chamferWidth"], 0.001, 2000.) => num(&p["chamferWidth"])?,
        Some("depth") if valid(&p["chamferDepth"], 0.001, 2000.) => {
            num(&p["chamferDepth"])? * slope
        }
        _ => return Err(DIM.into()),
    };
    let cut_width = width - allowance;
    let cut_depth = cut_width / slope;
    if !(0.001 - 1e-9..=2000.).contains(&cut_width)
        || !(0.001 * passes as f64 - 1e-9..=2000.).contains(&cut_depth)
    {
        return Err(DIM.into());
    }
    if cut_depth + tip_offset > height + 1e-9 {
        return Err(
            "O chanfro e o deslocamento da ponta ultrapassam a parte cônica de corte.".into(),
        );
    }
    let wall = tip + tip_offset * slope;
    let radius = wall + cut_width;
    let offset = wall
        + if p["chamferMode"] == "existing" {
            width
        } else {
            0.
        };
    for key in ["chamferAutoSide", "chamferAutoChain"] {
        if p.get(key).is_some_and(|v| !v.is_boolean()) {
            return Err(OPTIONS.into());
        }
    }
    for key in ["shankDiameter", "holderDiameter", "holderLength"] {
        if !p[key].is_null() && p[key] != "" && p[key].as_f64().is_none_or(|n| n <= 0. || n > 2000.)
        {
            return Err(OPTIONS.into());
        }
    }
    if let Some(sides) = p.get("chamferSides") {
        let mut ids = HashSet::new();
        for pick in sides.as_array().ok_or(OPTIONS)? {
            let id = pick["id"]
                .as_str()
                .filter(|s| !s.is_empty())
                .ok_or(OPTIONS)?;
            if !ids.insert(id)
                || !matches!(
                    pick["side"].as_str(),
                    Some("inside" | "outside" | "left" | "right")
                )
            {
                return Err(OPTIONS.into());
            }
        }
    }
    if p["blankConfirmed"] != true {
        return Err(
            "Confirme a preparação da aresta e o espaço livre para a ponta antes de chanfrar."
                .into(),
        );
    }
    if !matches!(p["millDirection"].as_str(), Some("climb" | "conventional"))
        || !valid(&p["feed"], 0.001, 1e6)
        || !valid(&p["plunge"], 0.001, 1e6)
        || !valid(&p["rpm"], 1., 1e6)
        || !valid(&p["meshTolerance"], 0.001, 10.)
    {
        return Err(OPTIONS.into());
    }
    let top = num(&limits["top"])?;
    let stock = num(&p["top"])?;
    if top > stock + 0.001
        || num(&p["safe"])? <= stock.max(top) + 0.002
        || limits.get("spoilboardTop").is_some()
        || top - cut_depth - tip_offset < num(&limits["bottom"])? - 1e-9
        || stock - top + cut_depth + tip_offset > p["reach"].as_f64().unwrap_or(flute) + 1e-9
    {
        return Err(HEIGHT.into());
    }
    let mut levels = Vec::new();
    let mut last = top - tip_offset;
    for i in 1..=passes {
        let z = ceil_z(top - tip_offset - cut_depth * i as f64 / passes as f64, oz);
        if z >= last - 1e-9 {
            return Err(DIM.into());
        }
        last = z;
        levels.push(z);
    }
    let report = json!({"width":width,"depth":width/slope,"cutWidth":cut_width,"cutDepth":cut_depth,
        "tipOffset":tip_offset,"passes":passes,"slope":slope,"angle":p["vAngle"],"tipRadius":tip,
        "radius":radius,"offset":offset,"levels":levels});
    Ok(Dimensions {
        radius,
        offset,
        levels,
        report,
    })
}

fn cross(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

fn area(row: &[Point]) -> f64 {
    row[1..]
        .windows(2)
        .map(|pair| cross(row[0], pair[0], pair[1]))
        .sum::<f64>()
        / 2.
}

fn arc_steps(radius: f64, sweep: f64, tolerance: f64) -> usize {
    let step = 2. * acos((-1_f64).max(1. - tolerance / radius));
    (sweep.abs() / (PI / 12.).min(step)).ceil() as usize
}

fn circle_xy([x, y]: Point, r: f64, tolerance: f64) -> Plan<Vec<Point>> {
    if !(0.001..1e5).contains(&r) {
        return Err(OFFSET.into());
    }
    let steps = arc_steps(r, TAU, tolerance);
    if steps > 160000 || steps == 0 {
        return Err(SIZE.into());
    }
    let count = 4 * steps.div_ceil(4);
    let mut row = Vec::with_capacity(count + 1);
    for i in 0..count {
        let (s, c) = trig(i as f64 * TAU / count as f64);
        row.push([x + r * c, y + r * s]);
    }
    row.push(row[0]);
    Ok(row)
}

fn shift_edge(
    points: &[Point],
    closed: bool,
    shift: f64,
    tol: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Point>> {
    if shift == 0. {
        return Ok(points.to_vec());
    }
    let n = points.len() - 1;
    let normals = points
        .windows(2)
        .map(|pair| {
            let (a, b) = (pair[0], pair[1]);
            let length = distance(a, b);
            [(a[1] - b[1]) / length, (b[0] - a[0]) / length]
        })
        .collect::<Vec<_>>();
    let mut out: Vec<Point> = Vec::new();
    for (i, q) in points.iter().enumerate() {
        if i % 128 == 0 {
            check(cancelled)?;
        }
        let u = normals[if i > 0 {
            i - 1
        } else if closed {
            n - 1
        } else {
            0
        }];
        let v = normals[if i < n {
            i
        } else if closed {
            0
        } else {
            n - 1
        }];
        let cos = u[0] * v[0] + u[1] * v[1];
        let sin = u[0] * v[1] - u[1] * v[0];
        if cos < -0.99999999 {
            return Err(OFFSET.into());
        }
        let start = out.len();
        if sin * shift < 0. {
            let sweep = atan2(sin, cos);
            let steps = arc_steps(shift.abs(), sweep, tol);
            if steps == 0 || start + steps > 160000 {
                return Err(SIZE.into());
            }
            let first = if i == 0 { steps } else { 0 };
            for j in first..=steps {
                let (s, c) = trig(sweep * j as f64 / steps as f64);
                out.push([
                    q[0] + shift * (c * u[0] - s * u[1]),
                    q[1] + shift * (s * u[0] + c * u[1]),
                ]);
            }
        } else {
            out.push(std::array::from_fn(|k| {
                q[k] + shift * (u[k] + v[k]) / (1. + cos)
            }));
        }
        if i > 0 {
            let last = out[start - 1];
            let cur = out[start];
            if (cur[0] - last[0]) * u[1] - (cur[1] - last[1]) * u[0] <= 1e-9 {
                return Err(OFFSET.into());
            }
        }
    }
    if closed {
        let n = out.len();
        out[n - 1] = out[0];
    }
    Ok(out)
}

struct Chain {
    source: Vec<Point>,
    xy: Vec<Point>,
    closed: bool,
}

fn chain(
    edge: &Value,
    p: &Value,
    d: &Dimensions,
    origin: &Origin,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Chain> {
    let tol = 0.001_f64.min(num(&p["meshTolerance"])? / 3.);
    let closed = edge["closed"].as_bool().ok_or(EDGE)?;
    let side = edge["side"].as_str().or_else(|| {
        if closed {
            p["silhouetteSide"].as_str()
        } else {
            p["profileLineSide"].as_str()
        }
    });
    let mut left = match (closed, side) {
        (true, Some("inside")) | (false, Some("left")) => true,
        (true, Some("outside")) | (false, Some("right")) => false,
        _ => return Err(OPTIONS.into()),
    };
    let (source, shifted) = if let Some(circle) = edge.get("circle") {
        let center = finite(&circle["center"], EDGE)?;
        let r = num(&circle["radius"])?;
        if !closed || !(0.001..=100000.).contains(&r) {
            return Err(EDGE.into());
        }
        (
            circle_xy(center, r, tol)?,
            circle_xy(center, r + if left { -d.offset } else { d.offset }, tol)?,
        )
    } else {
        let mut row = edge["points"]
            .as_array()
            .ok_or(EDGE)?
            .iter()
            .map(|q| finite::<2>(q, EDGE))
            .collect::<Plan<Vec<_>>>()?;
        if row.len() < 2 || closed && row.len() < 3 || row.len() > 160000 {
            return Err(EDGE.into());
        }
        if closed && distance(row[0], row[row.len() - 1]) > 1e-9 {
            row.push(row[0]);
        }
        if row.windows(2).any(|p| distance(p[0], p[1]) < 1e-9) {
            return Err(EDGE.into());
        }
        for q in row.windows(3) {
            let (a, b, c) = (q[0], q[1], q[2]);
            if cross(a, b, c) == 0.
                && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0.
            {
                return Err(EDGE.into());
            }
        }
        if closed {
            let winding = area(&row);
            if winding.abs() < 1e-8 {
                return Err(EDGE.into());
            }
            if winding < 0. {
                left = !left;
            }
        }
        let shift = if left { d.offset } else { -d.offset };
        let shifted = shift_edge(&row, closed, shift, tol, cancelled)?;
        (row, shifted)
    };
    let mut xy = Vec::new();
    for q in shifted {
        let a = std::array::from_fn(|k| {
            let z = origin.position[k];
            let x = (q[k] - z) * 1000.;
            let lo = x.floor();
            z + (if x - lo >= 0.5 { lo + 1. } else { lo }) / 1000.
        });
        if xy.last().is_none_or(|&last| distance(a, last) > 1e-9) {
            xy.push(a);
        }
    }
    if xy.len() < 2 || closed && (xy.len() < 4 || area(&source) * area(&xy) <= 0.) {
        return Err(OFFSET.into());
    }
    if left != (p["millDirection"] == "climb") {
        xy.reverse();
    }
    Ok(Chain { source, xy, closed })
}

fn edges(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Vec<Value>> {
    let p = &input["p"];
    let mut items = Vec::new();
    let mut by_id = HashMap::new();
    for edge in drawing_edges(input, false, cancelled)? {
        let mut item = json!({"id":edge.id,"points":edge.points,"closed":edge.closed});
        if let Some((center, radius)) = edge.circle {
            item["circle"] = json!({"center":center,"radius":radius});
        }
        if let Some(i) = edge
            .id
            .strip_prefix("dxf-s")
            .and_then(|s| s.parse::<usize>().ok())
        {
            let segment = &input["model"]["dxf"]["segments"][i];
            if !segment["c"].is_null() {
                item["arc"] =
                    json!({"center":segment["c"],"radius":segment["r"],"sweep":segment["s"]});
            }
        }
        by_id.insert(edge.id, items.len());
        items.push(item);
    }
    let mut chosen = HashSet::new();
    if let Some(sides) = p["chamferSides"].as_array() {
        if sides.len() > 40000 {
            return Err(SIDE.into());
        }
        for pick in sides {
            let id = pick["id"].as_str().ok_or(SIDE)?;
            let edge = &mut items[*by_id.get(id).ok_or(SIDE)?];
            let ok = matches!(
                (edge["closed"] == true, pick["side"].as_str()),
                (true, Some("inside" | "outside")) | (false, Some("left" | "right"))
            );
            if !chosen.insert(id) || pick.as_object().is_none_or(|o| o.len() != 2) || !ok {
                return Err(SIDE.into());
            }
            edge["side"] = pick["side"].clone();
        }
    }
    let auto = p["chamferAutoSide"] == true;
    if auto && chosen.len() != items.len() {
        return Err("Não foi possível identificar o lado livre da aresta. Escolha o lado de corte da aresta destacada.".into());
    }
    if p["chamferAutoChain"] != true {
        return Ok(items);
    }
    let left = || match p["profileLineSide"].as_str() {
        Some("left") => Ok(true),
        Some("right") => Ok(false),
        _ => Err(SIDE),
    };
    if !auto && !chosen.is_empty() {
        let mut raw = items.clone();
        for e in &mut raw {
            e.as_object_mut().ok_or(SIDE)?.shift_remove("side");
        }
        for e in crate::machining::selection::chain(&raw)? {
            let members = e["members"].as_array().ok_or(SIDE)?;
            if members.len() < 2
                || !members
                    .iter()
                    .any(|m| m["id"].as_str().is_some_and(|id| chosen.contains(id)))
            {
                continue;
            }
            for m in members {
                let id = m["id"].as_str().ok_or(SIDE)?;
                if !chosen.contains(id) {
                    let member = &mut items[*by_id.get(id).ok_or(SIDE)?];
                    member["side"] = json!(if left()? != (m["reversed"] == true) {
                        "left"
                    } else {
                        "right"
                    });
                }
            }
        }
    }
    let mut edges = crate::machining::selection::chain(&items)?;
    for e in &mut edges {
        if !auto
            && e["side"].is_null()
            && e["closed"] == true
            && e["members"].as_array().is_some_and(|m| m.len() > 1)
        {
            let points = e["points"]
                .as_array()
                .ok_or(EDGE)?
                .iter()
                .map(|q| finite::<2>(q, EDGE))
                .collect::<Plan<Vec<_>>>()?;
            if points.len() < 3 {
                return Err(INVALID_EDGE.into());
            }
            let winding = area(&points) * 2.;
            if winding.abs() < 1e-8 {
                return Err(INVALID_EDGE.into());
            }
            e["side"] = json!(if left().map_err(|_| INVALID_EDGE)? == (winding > 0.) {
                "inside"
            } else {
                "outside"
            });
        }
    }
    Ok(edges)
}

fn selection_key(p: &Value, edges: &[Value], size: &Value) -> Plan<String> {
    let value = json!([
        size,
        p["assemblyIds"],
        null,
        p["areaMode"],
        p["profileLines"],
        p["cadProfile"],
        p["cadProfiles"],
        p["dxfProfileIds"],
        p["areaFaces"],
        p["cadFaces"],
        p["areaCavity"],
        p["areaCavities"],
        p["chamferSides"],
        p["silhouetteSide"],
        p["profileLineSide"],
        p["chamferAutoSide"],
        p["chamferAutoChain"],
        p["formProfile"],
        p["top"],
        p["meshTolerance"],
        edges,
        null
    ]);
    let text = crate::configurations::text(&value).map_err(|_| SIZE)?;
    let mut a = 2166136261_u32;
    let mut b = 5381_u32;
    let mut n = 0;
    for c in text.encode_utf16() {
        n += 1;
        a = (a ^ u32::from(c)).wrapping_mul(16777619);
        b = b.wrapping_mul(33) ^ u32::from(c);
    }
    Ok(format!("{n}-{a}-{b}"))
}

fn ramp(
    chain: &Chain,
    from: f64,
    z: f64,
    oz: f64,
    budget: usize,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Pose>> {
    let xy = &chain.xy;
    // V8 rounds this fixed 3° tangent one ulp above the Windows CRT.
    // Reuse the DXF kernels for both targets at this angle.
    let (sine, cosine) = trig(3. * PI / 180.);
    let required = (from - z) / (sine / cosine);
    let mut row = vec![[xy[0][0], xy[0][1], z]];
    let mut index = 0;
    let mut reverse = chain.closed;
    let mut length = 0.;
    let mut laps = 0;
    while length < required - 1e-9 {
        if row.len() % 128 == 0 {
            check(cancelled)?;
        }
        if index == 0 && reverse && chain.closed {
            index = xy.len() - 1;
        }
        if !chain.closed && (index == 0 && reverse || index + 1 == xy.len() && !reverse) {
            reverse = !reverse;
        }
        let a = xy[index];
        index = if reverse { index - 1 } else { index + 1 };
        let b = xy[index];
        let span = distance(a, b);
        if index == 0 {
            laps += 1;
        }
        if laps > 100 || row.len() >= budget {
            return Err(SIZE.into());
        }
        let t = 1_f64.min((required - length) / span);
        length += span * t;
        if span * t < 0.001 && row.len() > 1 {
            break;
        }
        row.push([
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
            ceil_z(z + (from - z) * length / required, oz),
        ]);
    }
    row.last_mut().ok_or(SIZE)?[2] = from;
    row.reverse();
    Ok(row)
}

pub(super) fn generate(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    let (m, p) = (&input["model"], &input["p"]);
    if m["dxf"].is_null()
        || p["areaMode"] != "dxf-profile"
        || active(&p["profileOffsetEnabled"])
        || active(&p["profileTabs"])
        || !p["adaptive2dStrategy"].is_null()
    {
        return Err(INVALID_EDGE.into());
    }
    if m["triangles"].as_array().is_some_and(|t| !t.is_empty()) {
        return Err(UNSUPPORTED.into());
    }
    let (origin, limits) = super::super::setup(input)?;
    let oz = origin.position[2];
    let d = dimensions(p, &limits, oz)?;
    let edges = edges(input, cancelled)?;
    if edges.is_empty() || edges.len() > 2000 {
        return Err(EDGE.into());
    }
    let mut chains = Vec::new();
    let mut budget = 1_500_000_usize;
    let mut segments = 0;
    for e in &edges {
        check(cancelled)?;
        let chain = chain(e, p, &d, &origin, cancelled)?;
        segments += chain.source.len() + chain.xy.len();
        budget = budget
            .checked_sub(chain.xy.len() * d.levels.len())
            .ok_or(SIZE)?;
        if segments > 350000 {
            return Err(SIZE.into());
        }
        chains.push(chain);
    }
    clearance::verify(&chains, &d, cancelled)?;
    let mut paths = Vec::new();
    let mut feeds = Vec::new();
    let mut ramp_ends = Vec::new();
    let mut continuations = Vec::new();
    let entry = ceil_z(num(&limits["top"])? + 0.002, oz);
    let feed = num(&p["feed"])?;
    let plunge = feed.min(num(&p["plunge"])?);
    for chain in &chains {
        for &z in &d.levels {
            check(cancelled)?;
            let approach = ramp(chain, entry, z, oz, budget, cancelled)?;
            budget = budget.checked_sub(approach.len()).ok_or(SIZE)?;
            ramp_ends.extend([approach.len() - 1, 0]);
            paths.push(approach);
            paths.push(chain.xy.iter().map(|&[x, y]| [x, y, z]).collect());
            feeds.extend([plunge, feed]);
            continuations.extend([false, true]);
        }
    }
    let mut report = d.report;
    report["selectionKey"] = json!(selection_key(p, &edges, &m["size"])?);
    report["edges"] = Value::Array(edges);
    report["autoSide"] = json!(p["chamferAutoSide"] == true);
    report["autoChain"] = json!(p["chamferAutoChain"] == true);
    if p["chamferAutoSide"] != true && p.get("profileLineSide").is_some() {
        report["manualLineSide"] = p["profileLineSide"].clone();
    }
    report["minimumSafe"] = p["safe"].clone();
    report["setup"] = json!([
        p["rpm"],
        p["tool"],
        p["diameter"],
        p["flute"],
        p["reach"],
        p["shankDiameter"],
        p["holderDiameter"],
        p["holderLength"]
    ]);
    check(cancelled)?;
    Ok(
        json!({"origin":super::super::origin_json(&origin),"limits":limits,"modelSize":m["size"],"paths":paths,
        "pathFeeds":feeds,"pathRampEnds":ramp_ends,"pathContinuations":continuations,"chamfer":report}),
    )
}
