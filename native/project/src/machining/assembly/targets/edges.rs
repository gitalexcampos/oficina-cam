//! Reconstruct the source-local, horizontal STL lines in the oriented
//! instance. Exact vertex identity, no welding or nearest-neighbor fallback.
use super::*;
use crate::machining::rotary::norm;

fn vertex(row: &[f64; 9], i: usize) -> Point {
    [row[3 * i], row[3 * i + 1], row[3 * i + 2]]
}
fn normal(t: &[f64; 9]) -> Option<Point> {
    let (x, y, z, u, v, w) = (
        t[3] - t[0],
        t[4] - t[1],
        t[5] - t[2],
        t[6] - t[0],
        t[7] - t[1],
        t[8] - t[2],
    );
    let q = [y * w - z * v, z * u - x * w, x * v - y * u];
    let length = norm(q);
    (length > 0.).then(|| q.map(|a| a / length))
}
fn key(p: Point) -> [u64; 3] {
    p.map(|n| if n == 0. { 0 } else { n.to_bits() })
}
fn order(a: Point, b: Point) -> f64 {
    if (a[0] - b[0]).abs() > EPS {
        a[0] - b[0]
    } else {
        a[1] - b[1]
    }
}
fn inside(q: Point, size: Point) -> bool {
    q[0] >= -0.06
        && q[0] <= size[0] + 0.06
        && q[1] >= -0.06
        && q[1] <= size[1] + 0.06
        && q[2] >= -size[2] - 0.06
        && q[2] <= 0.06
}
pub(super) fn pool(scene: &Scene, id: &str) -> Check<HashMap<String, Value>> {
    let part = scene.geometry["parts"]
        .as_array()
        .ok_or(BAD)?
        .iter()
        .find(|row| row["id"] == id)
        .ok_or(BAD)?;
    let source = scene.layout["sources"]
        .as_array()
        .ok_or(BAD)?
        .iter()
        .find(|s| s["id"] == part["sourceId"])
        .ok_or(BAD)?;
    if part["step"] == true || source["source"]["format"] == "step" {
        return Err(UNSUPPORTED.into());
    }
    let start = part["start"].as_u64().ok_or(BAD)? as usize;
    let count = part["count"].as_u64().ok_or(BAD)? as usize;
    let size = vector(&scene.layout["size"], 0.001, 100000., "assembly.size")?;
    let rows = scene.geometry["triangles"]
        .as_array()
        .ok_or(MODEL)?
        .get(start..start + count)
        .ok_or(MODEL)?;
    let mut edges = HashMap::new();
    let crease = trig(20. * PI / 180.).1;
    let read = |i: usize| -> Check<[f64; 9]> {
        serde_json::from_value(rows[i].clone()).map_err(|_| MODEL.into())
    };
    for i in 0..rows.len() {
        let t = read(i)?;
        let n = normal(&t);
        for j in 0..3 {
            let a = vertex(&t, j);
            let b = vertex(&t, (j + 1) % 3);
            if (a[2] - b[2]).abs() > EPS || norm([b[0] - a[0], b[1] - a[1], 0.]) < 0.001 {
                continue;
            }
            let pair = if order(a, b) < 0. {
                (key(a), key(b))
            } else {
                (key(b), key(a))
            };
            let tag = match (n, edges.get(&pair).copied()) {
                (None, _) => 0,
                (Some(_), None) => (3 * i + j + 1) as i32,
                (Some(n), Some(prev)) if prev > 0 => {
                    let other = normal(&read((prev as usize - 1) / 3)?).ok_or(MODEL)?;
                    let dot = n[0] * other[0] + n[1] * other[1] + n[2] * other[2];
                    if dot.abs() < crease {
                        -prev
                    } else {
                        0
                    }
                }
                _ => 0,
            };
            edges.insert(pair, tag);
        }
    }
    let mut result = HashMap::new();
    for tag in edges.into_values().filter(|&v| v != 0) {
        let i = tag.unsigned_abs() as usize - 1;
        let t = read(i / 3)?;
        let mut a = vertex(&t, i % 3);
        let mut b = vertex(&t, (i + 1) % 3);
        if !inside(a, size) || !inside(b, size) {
            continue;
        }
        if order(a, b) > 0. {
            std::mem::swap(&mut a, &mut b);
        }
        let key = format!("{id}:mesh-{i}");
        result.insert(key.clone(), json!({"id":key,"a":a,"b":b}));
    }
    Ok(result)
}

pub(super) fn translated(line: &Value, edge: &Value, delta: [f64; 2]) -> bool {
    ["a", "b"].iter().all(|&k| {
        let Ok(p) = serde_json::from_value::<Point>(line[k].clone()) else {
            return false;
        };
        let Ok(q) = serde_json::from_value::<Point>(edge[k].clone()) else {
            return false;
        };
        (p[0] + delta[0] - q[0]).abs() <= EPS
            && (p[1] + delta[1] - q[1]).abs() <= EPS
            && (p[2] - q[2]).abs() <= EPS
    })
}
