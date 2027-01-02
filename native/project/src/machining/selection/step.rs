//! V-IMP. Resolve a projected click against current OCCT candidates, including
//! their depth. The host supplies the same projection as the drawing.
use super::*;
use crate::machining::rotary::norm;
type P = [f64; 3];
type View = [[f64; 4]; 3];
const MISS: &str =
    "Não foi possível identificar a aresta. Aproxime a vista e clique longe dos vértices.";
const EPS: f64 = 1e-7;

fn project(view: &View, [x, y, z]: P) -> P {
    view.map(|[a, b, c, d]| a * x + b * y + c * z + d)
}
struct Hit {
    index: usize,
    point: P,
    distance: f64,
}
fn occluded(triangles: &[[f64; 9]], draw: &dyn Fn(P) -> P, [x, y, z]: P) -> bool {
    triangles.iter().any(|t| {
        let [a, b, c] = [0, 3, 6].map(|i| draw([t[i], t[i + 1], t[i + 2]]));
        if a[2].max(b[2]).max(c[2]) <= z + EPS {
            return false;
        }
        let det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if det.abs() < 1e-9 {
            return false;
        }
        let u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
        let v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
        u >= -1e-9
            && v >= -1e-9
            && u + v <= 1. + 1e-9
            && u * a[2] + v * b[2] + (1. - u - v) * c[2] > z + EPS
    })
}

fn hits(lines: &[Value], draw: &dyn Fn(P) -> P, [x, y]: Point) -> Result<Vec<Hit>, String> {
    let mut candidates = vec![];
    for (index, line) in lines.iter().enumerate() {
        let mut a = draw(point(&line["a"])?);
        let mut best: Option<Hit> = None;
        let mut length = 0.;
        let tail = match line["points"].as_array() {
            Some(v) => v.get(1..).ok_or(INVALID)?,
            None => std::slice::from_ref(&line["b"]),
        };
        for q in tail {
            let b = draw(point(q)?);
            let dx = b[0] - a[0];
            let dy = b[1] - a[1];
            let square = dx * dx + dy * dy;
            if square > 0. {
                length += square.sqrt();
                let t = (((x - a[0]) * dx + (y - a[1]) * dy) / square).clamp(0., 1.);
                let pt = [a[0] + t * dx, a[1] + t * dy, a[2] + t * (b[2] - a[2])];
                let d = norm([x - pt[0], y - pt[1], 0.]);
                if d <= 10.
                    && best
                        .as_ref()
                        .is_none_or(|b| d < b.distance || d == b.distance && pt[2] > b.point[2])
                {
                    best = Some(Hit {
                        index,
                        point: pt,
                        distance: d,
                    });
                }
            }
            a = b;
        }
        if length >= 1. {
            candidates.extend(best);
        }
    }
    candidates.sort_by(|a, b| {
        a.distance
            .total_cmp(&b.distance)
            .then(b.point[2].total_cmp(&a.point[2]))
    });
    Ok(candidates)
}
fn point(v: &Value) -> Result<P, String> {
    serde_json::from_value(v.clone()).map_err(|_| INVALID.into())
}

fn component(lines: &[Value], index: usize, kind: &str) -> Result<Value, String> {
    if kind == "edge" {
        return Ok(json!([lines[index]]));
    }
    let key = lines[index]["id"].as_str().ok_or(INVALID)?;
    let prefix = key
        .split_once(':')
        .map(|(name, _)| format!("{name}:"))
        .unwrap_or_default();
    let mut seed = None;
    let mut local = vec![];
    for (i, v) in lines.iter().enumerate() {
        if v["id"].as_str().is_some_and(|s| s.starts_with(&prefix)) {
            if i == index {
                seed = Some(local.len());
            }
            local.push(v);
        }
    }
    let seed = seed.ok_or(INVALID)?;
    let request = json!({"lines":local,"seed":seed,"closedOnly":kind=="loop"});
    Ok(pick(&request)?["picked"].take())
}

fn select(input: &Value, triangles: &[[f64; 9]], query: &Value) -> Result<Value, String> {
    let view: View = serde_json::from_value(query["view"].clone()).map_err(|_| INVALID)?;
    let click: Point = serde_json::from_value(query["click"].clone()).map_err(|_| INVALID)?;
    let kind = input["kind"].as_str().ok_or(INVALID)?;
    let lines = input["lines"].as_array().ok_or(INVALID)?;
    let loops = input["loops"].as_array().ok_or(INVALID)?;
    projected(triangles, &|p| project(&view, p), click, kind, lines, loops)
}

pub(in crate::machining) fn projected(
    triangles: &[[f64; 9]],
    draw: &dyn Fn(P) -> P,
    click: Point,
    kind: &str,
    lines: &[Value],
    loops: &[Value],
) -> Result<Value, String> {
    let groups = if kind == "loop" {
        vec![[lines, loops].concat()]
    } else {
        vec![lines.to_vec(), loops.to_vec()]
    };
    for pool in groups {
        let mut hit: Option<Hit> = None;
        let mut connected = None;
        for (i, item) in hits(&pool, draw, click)?.into_iter().enumerate() {
            if hit
                .as_ref()
                .is_some_and(|h| item.distance > h.distance + 0.75)
            {
                break;
            }
            if i >= 12 {
                hit = None;
                break;
            }
            if occluded(triangles, draw, item.point) {
                continue;
            }
            if let Some(h) = &hit {
                let a = &pool[h.index];
                let b = &pool[item.index];
                let same = |key: &str| !a[key].is_null() && !b[key].is_null();
                if (same("arc") || same("profile"))
                    && norm([item.point[0] - h.point[0], item.point[1] - h.point[1], 0.]) <= EPS
                    && (item.point[2] - h.point[2]).abs() > EPS
                {
                    if item.point[2] > h.point[2] {
                        hit = Some(item);
                    }
                    continue;
                }
                if kind == "edge" || !a["profile"].is_null() || !b["profile"].is_null() {
                    return Err(MISS.into());
                }
                if connected.is_none() {
                    connected = Some(component(&pool, h.index, kind)?);
                }
                if !connected
                    .as_ref()
                    .and_then(Value::as_array)
                    .is_some_and(|c| c.contains(b))
                {
                    return Err(MISS.into());
                }
            } else {
                hit = Some(item);
            }
        }
        if let Some(h) = hit {
            if let Some(p) = pool[h.index].get("profile") {
                return Ok(json!({"profile":p}));
            }
            let chosen = match connected {
                Some(v) => v,
                None => component(&pool, h.index, kind)?,
            };
            return Ok(json!({"lines":chosen}));
        }
    }
    Err(MISS.into())
}

fn close(a: P, b: P) -> bool {
    (0..3).all(|j| (a[j] - b[j]).abs() <= EPS)
}
pub(in crate::machining) fn restored(saved: &Value, current: &Value) -> bool {
    let same = |s: &Value, t: &Value| {
        point(s)
            .ok()
            .zip(point(t).ok())
            .is_some_and(|(a, b)| close(a, b))
    };
    if !["a", "b"].iter().all(|&k| same(&saved[k], &current[k])) {
        return false;
    }
    let arc = &current["arc"];
    if arc.is_null() {
        return saved.get("arc").is_none() && saved.get("points").is_none();
    }
    let src = &saved["arc"];
    let near = |a: &Value, b: &Value| {
        a.as_f64()
            .zip(b.as_f64())
            .is_some_and(|(u, v)| (u - v).abs() <= EPS)
    };
    if !(0..2).all(|i| near(&arc["center"][i], &src["center"][i]))
        || src["center"].as_array().is_none_or(|a| a.len() != 2)
        || !["radius", "sweep"].iter().all(|&k| near(&arc[k], &src[k]))
    {
        return false;
    }
    saved.get("points").is_none_or(|pts| {
        pts.as_array()
            .zip(current["points"].as_array())
            .is_some_and(|(s, t)| s.len() == t.len() && s.iter().zip(t).all(|(a, b)| same(a, b)))
    })
}

pub(in crate::machining) fn step(input: &Value, stop: &dyn Fn() -> bool) -> Result<Value, String> {
    let triangles: Vec<[f64; 9]> =
        serde_json::from_value(input["triangles"].clone()).map_err(|_| INVALID)?;
    let mut picked = vec![];
    for query in input["queries"].as_array().ok_or(INVALID)? {
        if stop() {
            return Err("cancelled".into());
        }
        picked.push(select(input, &triangles, query).unwrap_or_else(|e| json!({"error":e})));
    }
    let lines = input["lines"].as_array().ok_or(INVALID)?;
    let mut reopened = vec![];
    for saved in input["saved"].as_array().ok_or(INVALID)? {
        let mut candidates = lines.iter().filter(|line| line["id"] == saved["id"]);
        let found = candidates
            .next()
            .filter(|v| candidates.next().is_none() && restored(saved, v));
        reopened.push(found);
    }
    Ok(json!({"picked":picked,"reopened":reopened}))
}
