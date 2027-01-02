//! DXF planning parameters consumed by both 2D pocket strategies. Explicit
//! islands are current wire identities. Never infer them for legacy projects.
use super::*;
use crate::document::rings::catalogue;
use crate::imports::{trig, Path};
use std::f64::consts::TAU;

const SELECT: &str = "Selecione um perfil fechado do DXF.";
const OPEN: &str = "O perfil DXF está aberto ou ramificado.";
const AMBIGUOUS: &str =
    "Selecione um perfil fechado sem cruzamentos ou toques. Clique longe das ilhas.";

pub(super) fn contains(q: Point, wire: &[Point]) -> bool {
    let mut hit = false;
    let mut j = wire.len() - 2;
    for i in 0..wire.len() - 1 {
        let (a, b) = (wire[i], wire[j]);
        if (a[1] > q[1]) != (b[1] > q[1])
            && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]
        {
            hit = !hit;
        }
        j = i;
    }
    hit
}

pub(super) fn seed(wire: &[Point], holes: &[Vec<Point>]) -> Plan<Point> {
    for pair in wire.windows(2) {
        let (a, b) = (pair[0], pair[1]);
        let length = distance(a, b);
        let mut inset = (length / 4.).min(0.001);
        while inset >= 1e-10 {
            let q = [
                (a[0] + b[0]) / 2. - (b[1] - a[1]) / length * inset,
                (a[1] + b[1]) / 2. + (b[0] - a[0]) / length * inset,
            ];
            if contains(q, wire) && !holes.iter().any(|h| contains(q, h)) {
                return Ok(q);
            }
            inset /= 10.;
        }
    }
    Err("O contorno não tem uma região interna válida.".into())
}

pub(super) fn circle(center: Point, r: f64) -> Plan<Vec<Point>> {
    if !(r > 0.001 && r <= 12000.) {
        return Err("O offset eliminou o perfil circular.".into());
    }
    let n = 48.max((PI / (-1_f64).max(1. - 0.001 / r).acos()).ceil() as usize);
    let mut points = Vec::with_capacity(n + 1);
    for i in 0..n {
        let (s, co) = trig(i as f64 * TAU / n as f64);
        points.push([center[0] + r * co, center[1] + r * s]);
    }
    points.push(points[0]);
    Ok(points)
}

fn wire(path: &Path, size: Pose, vector: bool) -> Plan<Vec<Point>> {
    if path.kind != "closed" {
        return Err(OPEN.into());
    }
    let mut points;
    if let Some(c) = path
        .circle
        .as_ref()
        .filter(|_| vector || path.segment_ids.len() == 1)
    {
        points = circle(c.center, c.radius)?;
    } else {
        points = path.chains[0].clone();
        if !(3..=160000).contains(&points.len()) {
            return Err("Contorno inválido.".into());
        }
        if distance(points[0], points[points.len() - 1]) > 1e-8 {
            points.push(points[0]);
        }
        let area = points
            .windows(2)
            .fold(0., |sum, p| sum + p[0][0] * p[1][1] - p[1][0] * p[0][1])
            / 2.;
        if area.abs() < 1e-8 {
            return Err("O contorno projetado não tem área.".into());
        }
        if area < 0. {
            points.reverse();
        }
        seed(&points, &[])?;
        let flags =
            oficina_parity::drawing_topology(&[(&points, false)], 0.002).ok_or(UNSUPPORTED)?;
        if flags[0] != 0 {
            return Err(
                "Contornos da cavidade se cruzam ou se tocam. Selecione outra altura.".into(),
            );
        }
    }
    for point in &mut points {
        for i in 0..2 {
            point[i] = point[i].max(0.).min(size[i]);
        }
    }
    Ok(points)
}

fn groups(d: &Value, paths: &[Path], p: &Value, ids: &[Value]) -> Plan<HashMap<usize, Vec<usize>>> {
    let mut groups = HashMap::new();
    let Some(rows) = p.get("dxfPocketIslands") else {
        return Ok(groups);
    };
    let rows = rows
        .as_array()
        .filter(|v| !v.is_empty() && v.len() <= ids.len())
        .ok_or(AMBIGUOUS)?;
    let read = |id: &Value| {
        id.as_u64()
            .filter(|&x| x < 40000)
            .map(|x| x as usize)
            .ok_or(AMBIGUOUS)
    };
    let selected = ids.iter().map(read).collect::<Result<HashSet<_>, _>>()?;
    if selected.len() != ids.len() {
        return Err(AMBIGUOUS.into());
    }
    if d.get("vectorPaths").is_some() && paths.iter().any(|path| path.kind == "open") {
        return Err(UNSUPPORTED.into());
    }
    let rings = catalogue(d, paths, true)
        .map_err(|_| "Simplifique o desenho para identificar as ilhas com segurança.")?;
    for row in rows {
        let id = read(&row["id"])?;
        let holes = row["islands"]
            .as_array()
            .filter(|v| !v.is_empty() && v.len() <= 40000)
            .ok_or(AMBIGUOUS)?;
        let children = holes.iter().map(read).collect::<Result<Vec<_>, _>>()?;
        if !selected.contains(&id) || groups.insert(id, children).is_some() {
            return Err(AMBIGUOUS.into());
        }
    }
    for id in selected.iter().copied() {
        let root = rings.iter().find(|r| r.id == id).ok_or(AMBIGUOUS)?;
        if root.invalid || root.parents.iter().any(|a| selected.contains(a)) {
            return Err(AMBIGUOUS.into());
        }
        let children = rings
            .iter()
            .filter(|r| r.parents.first() == Some(&id))
            .map(|r| r.id);
        let stored = groups.get(&id).into_iter().flatten().copied();
        if !children.eq(stored) {
            return Err(AMBIGUOUS.into());
        }
    }
    Ok(groups)
}

pub(crate) fn pocket(input: &Value) -> Plan<Value> {
    let model = &input["model"];
    let p = &input["p"];
    let d = &model["dxf"];
    if !matches!(p["operation"].as_str(), Some("contours2d" | "adaptive2d"))
        || p["areaMode"] != "dxf-profile"
    {
        return Err(SELECT.into());
    }
    let size = finite::<3>(&model["size"], SELECT)?;
    if drawing_size(d).map_err(|_| SELECT)? != size {
        return Err(SELECT.into());
    }
    let paths = drawing_paths(d).map_err(|_| SELECT)?;
    let ids = p["dxfProfileIds"]
        .as_array()
        .filter(|ids| !ids.is_empty())
        .ok_or(SELECT)?;
    let groups = groups(d, &paths, p, ids)?;
    // SVG vectorPaths can carry exact circles made from several arcs.
    // A DXF arc chain alone is only a drillCircle for the JS picker.
    let vector = d["vectorPaths"].is_array();
    let index = paths
        .iter()
        .map(|path| (path.id, path))
        .collect::<HashMap<_, _>>();
    let mut cavities = Vec::new();
    let mut used = HashSet::new();
    for item in ids {
        let id = usize::try_from(item.as_u64().ok_or(OPEN)?).map_err(|_| OPEN)?;
        if !used.insert(id) {
            return Err(AMBIGUOUS.into());
        }
        let outer = wire(index.get(&id).ok_or(OPEN)?, size, vector)?;
        let mut loops = vec![outer];
        if let Some(children) = groups.get(&id) {
            for child in children {
                loops.push(wire(index.get(child).ok_or(OPEN)?, size, vector)?);
            }
        }
        let q = seed(&loops[0], &loops[1..])?;
        let mut min = [f64::INFINITY; 2];
        let mut max = [f64::NEG_INFINITY; 2];
        for v in &loops[0] {
            for k in 0..2 {
                min[k] = min[k].min(v[k]);
                max[k] = max[k].max(v[k]);
            }
        }
        for row in &mut loops {
            row.pop();
        }
        cavities.push(json!({"loops":loops,"bounds":{"min":min,"max":max},"seed":q,"planeZ":0}));
    }
    let mut result = p.clone();
    result["areaMode"] = json!("cavity");
    result["areaCavities"] = Value::Array(cavities);
    Ok(result)
}
