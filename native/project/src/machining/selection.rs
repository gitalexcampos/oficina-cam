//! Selection on the current model. IDs and inclusive member ranges are kept
//! in selection order as in edge-chains.js and selection-geometry.js.
mod picking;
mod sides;
pub(super) use sides::sides;
mod step;
pub(super) use picking::{pick, toggle};
pub(super) use step::{projected, restored};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
pub(super) use step::step;

const INVALID: &str = "Escolha arestas horizontais válidas no mesmo nível do limite superior.";
const DUPLICATE: &str = "Selecione arestas distintas, sem segmentos repetidos.";
const BRANCH: &str = "Selecione arestas sem ramificações.";
const SIDE: &str = "Confira o lado de corte das arestas da mesma cadeia.";
type Point = [f64; 2];
type Port = (usize, usize);

fn bits(v: f64) -> u64 {
    if v == 0. {
        0
    } else {
        v.to_bits()
    }
}
fn same(a: Point, b: Point, r: f64) -> bool {
    let scale = a
        .into_iter()
        .chain(b)
        .map(f64::abs)
        .fold(r.max(1.), f64::max);
    super::rotary::norm([a[0] - b[0], a[1] - b[1], 0.]) <= 1e-9_f64.min(8. * f64::EPSILON * scale)
}
fn radius(v: &Value) -> f64 {
    v["arc"]["radius"].as_f64().unwrap_or_default()
}
fn cell([x, y]: Point) -> [i64; 2] {
    [(x * 1e9).floor() as i64, (y * 1e9).floor() as i64]
}

struct Part<'a> {
    raw: &'a Value,
    id: Value,
    z: Option<u64>,
    points: Vec<Point>,
    closed: bool,
    mates: [Option<Port>; 2],
}

fn linked(edges: &[Value]) -> Result<Vec<Part<'_>>, String> {
    let mut ids = HashSet::new();
    let mut segments = HashSet::new();
    let mut circles = HashSet::new();
    let mut interior = HashSet::new();
    let mut parts = Vec::new();
    for (i, edge) in edges.iter().enumerate() {
        let id = edge.get("id").cloned().unwrap_or(json!(i));
        if !id.is_string() && !id.is_number() {
            return Err(INVALID.into());
        }
        let z = edge
            .get("z")
            .map(|v| v.as_f64().map(bits).ok_or(INVALID))
            .transpose()?;
        let closed = edge["closed"].as_bool().ok_or(INVALID)?;
        if !ids.insert(id.clone()) {
            return Err(DUPLICATE.into());
        }
        let circle = &edge["circle"];
        if !circle.is_null() {
            let c: Point = serde_json::from_value(circle["center"].clone()).map_err(|_| INVALID)?;
            let r = circle["radius"].as_f64().ok_or(INVALID)?;
            if !closed || r <= 0. {
                return Err(INVALID.into());
            }
            if !circles.insert((z, c.map(bits), bits(r))) {
                return Err(DUPLICATE.into());
            }
        }
        let points: Vec<Point> = match edge.get("points") {
            None if !circle.is_null() => vec![],
            v => {
                let row: Vec<Point> =
                    serde_json::from_value(v.ok_or(INVALID)?.clone()).map_err(|_| INVALID)?;
                if row.len() < 2 + usize::from(closed) {
                    return Err(INVALID.into());
                }
                let close = closed && !same(row[0], row[row.len() - 1], 0.);
                for k in 1..row.len() + usize::from(close) {
                    let a = row[k - 1];
                    let b = row[k % row.len()];
                    if same(a, b, 0.) {
                        return Err(INVALID.into());
                    }
                    let mut pair = [a.map(bits), b.map(bits)];
                    pair.sort_unstable();
                    if !segments.insert((z, pair)) {
                        return Err(DUPLICATE.into());
                    }
                    if !closed && k < row.len() - 1 && !interior.insert((z, b.map(bits))) {
                        return Err(BRANCH.into());
                    }
                }
                row
            }
        };
        parts.push(Part {
            raw: edge,
            id,
            z,
            points,
            closed,
            mates: [None; 2],
        });
    }
    let mut cells: HashMap<_, Vec<(Port, Point)>> = HashMap::new();
    for i in 0..parts.len() {
        if parts[i].closed {
            continue;
        }
        let points = &parts[i].points;
        let z = parts[i].z;
        for (end, q) in [points[0], points[points.len() - 1]]
            .into_iter()
            .enumerate()
        {
            if interior.contains(&(z, q.map(bits))) {
                return Err(BRANCH.into());
            }
            let [x, y] = cell(q);
            for dx in -1..=1 {
                for dy in -1..=1 {
                    let key = (z, x.saturating_add(dx), y.saturating_add(dy));
                    for &((j, k), p) in cells.get(&key).into_iter().flatten() {
                        if !same(q, p, radius(&edges[i]).max(radius(&edges[j]))) {
                            continue;
                        }
                        if parts[i].mates[end].is_some() || parts[j].mates[k].is_some() {
                            return Err(BRANCH.into());
                        }
                        parts[i].mates[end] = Some((j, k));
                        parts[j].mates[k] = Some((i, end));
                    }
                }
            }
            cells.entry((z, x, y)).or_default().push(((i, end), q));
        }
    }
    Ok(parts)
}

fn extend(parts: &[Part<'_>], used: &mut [bool], seed: usize, end: usize) -> Vec<(usize, bool)> {
    let mut result = vec![];
    let mut port = parts[seed].mates[end];
    while let Some((i, k)) = port {
        if used[i] {
            break;
        }
        used[i] = true;
        result.push((i, k == end));
        port = parts[i].mates[1 - k];
    }
    result
}

pub(crate) fn chain(edges: &[Value]) -> Result<Vec<Value>, String> {
    let parts = linked(edges)?;
    let mut used = vec![false; parts.len()];
    let mut result = vec![];
    for (i, seed) in parts.iter().enumerate() {
        if used[i] {
            continue;
        }
        used[i] = true;
        let after = extend(&parts, &mut used, i, 1);
        let closed = seed.closed || seed.mates[0].is_some_and(|(j, _)| used[j]);
        let mut ordered = if closed {
            vec![]
        } else {
            extend(&parts, &mut used, i, 0)
        };
        ordered.reverse();
        ordered.push((i, false));
        ordered.extend(after);
        let mut points: Vec<Point> = vec![];
        let mut members = vec![];
        for &(j, reversed) in &ordered {
            let part = &parts[j];
            let row = &part.points;
            let from = points.len().saturating_sub(1);
            for k in usize::from(!points.is_empty())..row.len() {
                points.push(row[if reversed { row.len() - 1 - k } else { k }]);
            }
            let mut m = json!({"id":part.id,"reversed":reversed,"from":from,"to":points.len().saturating_sub(1)});
            if let Some(arc) = part.raw.get("arc") {
                m["arc"] = arc.clone();
            }
            members.push(m);
        }
        if closed && !seed.closed {
            if points.len() < 4 {
                return Err(DUPLICATE.into());
            }
            let last = points.len() - 1;
            points[last] = points[0];
        }
        let mut area = 0.;
        if closed && !points.is_empty() {
            let [x, y] = points[0];
            for pair in points[1..].windows(2) {
                let [a, b] = [pair[0], pair[1]];
                area += (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
            }
        }
        let mut side = None;
        for &(j, reversed) in &ordered {
            let Some(value) = edges[j].get("side") else {
                continue;
            };
            let s = match value.as_str().ok_or(SIDE)? {
                "auto" => {
                    side.get_or_insert("auto");
                    continue;
                }
                dir @ ("left" | "right") => {
                    let left = (dir == "left") != reversed;
                    if closed && area == 0. {
                        return Err(SIDE.into());
                    }
                    if closed {
                        if left == (area > 0.) {
                            "inside"
                        } else {
                            "outside"
                        }
                    } else if left {
                        "left"
                    } else {
                        "right"
                    }
                }
                dir @ ("inside" | "outside") if closed => dir,
                _ => return Err(SIDE.into()),
            };
            if side.is_some_and(|old| old != "auto" && old != s) {
                return Err(SIDE.into());
            }
            side = Some(s);
        }
        let mut chain = seed.raw.clone();
        chain["closed"] = json!(closed);
        chain["members"] = Value::Array(members);
        if ordered.len() > 1 {
            chain.as_object_mut().unwrap().shift_remove("arc");
        }
        if !points.is_empty() {
            chain["points"] = json!(points);
        }
        if let Some(s) = side {
            chain["side"] = json!(s);
        }
        result.push(chain);
    }
    Ok(result)
}

pub(super) fn cad_faces(input: &Value) -> Result<Value, String> {
    cad_faces_for(&input["model"], &input["ids"])
}

pub(super) fn cad_faces_for(model: &Value, ids: &Value) -> Result<Value, String> {
    const BAD: &str = "Seleção de faces CAD inválida.";
    const LOST: &str =
        "Uma face CAD selecionada não está disponível neste modelo. Selecione novamente.";
    let ids = ids.as_array().ok_or(BAD)?;
    if ids.iter().any(|v| !v.is_string()) {
        return Err(BAD.into());
    }
    let mut ranges = HashMap::new();
    for r in model["cadFaceRanges"].as_array().into_iter().flatten() {
        if let Some(id) = r["id"].as_str() {
            ranges
                .entry(id)
                .and_modify(|old| *old = None)
                .or_insert(Some(r));
        }
    }
    let mut seen = HashSet::new();
    let mut indices = vec![];
    let mut projection = vec![];
    let mut visible = vec![];
    let mut vertical = vec![];
    let mesh = model["triangles"].as_array().ok_or(LOST)?;
    for id in ids {
        let name = id.as_str().ok_or(BAD)?;
        if !seen.insert(name) {
            continue;
        }
        let r = ranges.get(name).copied().flatten().ok_or(LOST)?;
        let first = r["first"].as_u64().ok_or(LOST)?;
        let last = r["last"].as_u64().ok_or(LOST)?;
        if first > last || last >= mesh.len() as u64 {
            return Err(LOST.into());
        }
        let before = projection.len();
        for i in first..=last {
            let t: [f64; 9] = serde_json::from_value(mesh[i as usize].clone()).map_err(|_| LOST)?;
            let [ax, ay, az] = [t[3] - t[0], t[4] - t[1], t[5] - t[2]];
            let [bx, by, bz] = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
            let z = ax * by - ay * bx;
            let normal = [ay * bz - az * by, az * bx - ax * bz, z];
            if z.abs() > super::rotary::norm(normal) * 1e-10 {
                projection.push(i);
            }
            indices.push(i);
        }
        if before == projection.len() {
            vertical.push(id);
        } else {
            visible.push(id);
        }
    }
    Ok(
        json!({"indices":indices,"projectedIndices":projection,"projectedIds":visible,"zeroAreaIds":vertical}),
    )
}
