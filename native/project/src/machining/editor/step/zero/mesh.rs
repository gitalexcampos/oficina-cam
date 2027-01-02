//! P17, origin-holes.js. Rebuild candidates in the current XYZ frame.
//! Only a complete opening can identify a saved zero. No path is inferred.
use serde_json::Value;
use std::collections::HashMap;

mod index;
mod rim;

type Point = [f64; 3];
type Triangle = [Point; 3];
type Key = [u64; 3];
const RADIAL: f64 = 1e-5;

fn key(p: Point) -> Key {
    // JS string keys coalesce signed zeros. All other vertices are exact.
    p.map(|v| if v == 0.0 { 0 } else { v.to_bits() })
}

fn triangle(row: &Value) -> Option<Triangle> {
    let values = row.as_array().filter(|v| v.len() == 9)?;
    let mut t = [[0.0; 3]; 3];
    for (dst, n) in t.iter_mut().flatten().zip(values) {
        *dst = n.as_f64().filter(|v| v.is_finite() && v.abs() <= 1e8)?;
    }
    Some(t)
}

struct Candidate {
    center: Point,
    radius: f64,
    faces: Vec<usize>,
}

fn fit(points: &[Point]) -> Option<Candidate> {
    if points.len() < 16 {
        return None;
    }
    let n = points.len() as f64;
    let mx = points.iter().map(|p| p[0]).sum::<f64>() / n;
    let my = points.iter().map(|p| p[1]).sum::<f64>() / n;
    let (mut xx, mut yy, mut xy, mut xr, mut yr) = (0., 0., 0., 0., 0.);
    for &[u, v, _] in points {
        let (x, y) = (u - mx, v - my);
        let r2 = x * x + y * y;
        xx += x * x;
        yy += y * y;
        xy += x * y;
        xr += x * r2;
        yr += y * r2;
    }
    let det = xx * yy - xy * xy;
    if det <= 1e-4 * (xx + yy).powi(2) {
        return None;
    }
    let x = mx + (yy * xr - xy * yr) / (2. * det);
    let y = my + (xx * yr - xy * xr) / (2. * det);
    let distance = |p: &Point| (p[0] - x).hypot(p[1] - y);
    let radius = points.iter().map(distance).sum::<f64>() / n;
    if !radius.is_finite()
        || radius <= 0.
        || points
            .iter()
            .any(|p| (distance(p) - radius).abs() > RADIAL.min(radius * 1e-4))
    {
        return None;
    }
    Some(Candidate {
        center: [x, y, 0.],
        radius,
        faces: Vec::new(),
    })
}

struct Node {
    p: Point,
    links: Vec<usize>,
    seen: bool,
}

fn candidates(rows: &[Value]) -> Option<Vec<Candidate>> {
    let mut nodes = Vec::new();
    let mut ids = HashMap::new();
    for row in rows {
        let t = triangle(row)?;
        if t.iter().filter(|p| p[2] == 0.).count() != 2 {
            continue;
        }
        let low = t.iter().position(|p| p[2] != 0.)?;
        let [a, b] = [t[(low + 1) % 3], t[(low + 2) % 3]].map(|p| {
            *ids.entry(key(p)).or_insert_with(|| {
                let i = nodes.len();
                nodes.push(Node {
                    p,
                    links: Vec::new(),
                    seen: false,
                });
                i
            })
        });
        if nodes.len() > 100_000 {
            return None;
        }
        // The third link already disqualifies this component. Retain all
        // neighbours for traversal so a branch cannot become a separate rim.
        nodes[a].links.push(b);
        nodes[b].links.push(a);
    }
    let mut holes = Vec::new();
    // Follow JS insertion order and stack order for the centroid sums.
    for start in 0..nodes.len() {
        if nodes[start].seen {
            continue;
        }
        let mut points = Vec::new();
        let mut stack = vec![start];
        let mut closed = true;
        while let Some(i) = stack.pop() {
            if nodes[i].seen {
                continue;
            }
            nodes[i].seen = true;
            points.push(nodes[i].p);
            closed &= nodes[i].links.len() == 2;
            for &j in &nodes[i].links {
                if !nodes[j].seen {
                    stack.push(j);
                }
            }
        }
        if let Some(hole) = closed.then(|| fit(&points)).flatten() {
            holes.push(hole);
        }
    }
    Some(holes)
}

/// A failed global budget discards even a match found before exhaustion.
pub(super) fn confirmed(model: &Value, point: Point, radius: f64) -> Option<bool> {
    let rows = model["triangles"].as_array()?;
    let mut holes = candidates(rows)?;
    if holes.is_empty() {
        return Some(false);
    }
    index::assign(rows, &mut holes)?;
    let mut tests = 25_000_000_i64;
    let mut matches = 0;
    for hole in holes {
        let verified = rim::verify(rows, &hole, &mut tests).is_some();
        if tests < 0 {
            return None;
        }
        if verified
            && (radius - hole.radius).abs() <= 1e-6
            && point
                .iter()
                .zip(hole.center)
                .all(|(a, b)| (a - b).abs() <= 1e-6)
        {
            matches += 1;
        }
    }
    Some(matches == 1)
}
