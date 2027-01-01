//! Ordered, unrefined XY isolines of the *discrete* rectangular field only.
//! No clearance query, link, pilot, tool motion or selection verdict.
use super::*;
use std::collections::BTreeMap;

type Vertex = (usize, usize);

#[derive(Default)]
struct Ring {
    points: BTreeMap<Vertex, [f64; 2]>,
    neighbors: BTreeMap<Vertex, Vec<Vertex>>,
    first: Option<[Vertex; 2]>,
}

impl Ring {
    fn connect(&mut self, a: Vertex, b: Vertex) -> Checked<()> {
        if a == b {
            return Ok(());
        }
        let [x, y] = self.points[&a];
        let [u, v] = self.points[&b];
        if (x - u).hypot(y - v) < 1e-12 {
            return Err(OUTSIDE.into());
        }
        self.first.get_or_insert([a, b]);
        self.neighbors.entry(a).or_default().push(b);
        self.neighbors.entry(b).or_default().push(a);
        Ok(())
    }

    // Only a single closed component is in scope. Keep the first edge and
    // its orientation in scan order, even at exact sample/level coincidences.
    fn cycle(&self, cancelled: &dyn Fn() -> bool) -> Checked<Vec<[f64; 2]>> {
        let [start, first] = self.first.ok_or(OUTSIDE)?;
        let n = self.neighbors.len();
        if n < 3 || self.neighbors.values().any(|v| v.len() != 2) {
            return Err(OUTSIDE.into());
        }
        let mut points = Vec::with_capacity(n + 1);
        let (mut here, mut next) = (start, first);
        for i in 0..=n {
            if i % 256 == 0 {
                check(cancelled)?;
            }
            if (here == start) != (i == 0 || i == n) {
                return Err(OUTSIDE.into());
            }
            points.push(self.points[&here]);
            let pair = &self.neighbors[&next];
            let other = if pair[0] == here { pair[1] } else { pair[0] };
            (here, next) = (next, other);
        }
        Ok(points)
    }
}

#[cfg(feature = "geometry-review")]
pub(super) fn summary(
    g: &Grid,
    field: &[f64],
    level: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let points = trace(g, field, level, cancelled)?;
    let mut bytes = Sha256::new();
    bytes.update((points.len() as f64).to_le_bytes());
    for v in points.iter().flatten() {
        bytes.update(v.to_le_bytes());
    }
    Ok(json!({"level":level,"points":points.len(),"ordered":format!("{:x}",bytes.finalize())}))
}

pub(super) fn trace(
    g: &Grid,
    field: &[f64],
    level: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<[f64; 2]>> {
    let mut ring = Ring::default();
    for y in 0..g.ny - 1 {
        check(cancelled)?;
        for x in 0..g.nx - 1 {
            let k = y * g.nx + x;
            let corners = [k, k + 1, k + 1 + g.nx, k + g.nx];
            let mut hits = [(0, 0); 2];
            let mut count = 0;
            for edge in 0..4 {
                let a = corners[edge];
                let b = corners[(edge + 1) % 4];
                let (va, vb) = (field[a], field[b]);
                if (va >= level) == (vb >= level) {
                    continue;
                }
                if count == 2 {
                    return Err(OUTSIDE.into());
                }
                let t = (level - va) / (vb - va);
                let key = if t < 1e-12 {
                    (a, a)
                } else if t > 1. - 1e-12 {
                    (b, b)
                } else {
                    (a.min(b), a.max(b))
                };
                let xy = |i: usize, j: usize, origin: f64| {
                    let q = i as f64 + t * (j as f64 - i as f64);
                    origin + g.h / 2. + q * g.h
                };
                ring.points.entry(key).or_insert_with(|| {
                    [xy(a % g.nx, b % g.nx, g.x0), xy(a / g.nx, b / g.nx, g.y0)]
                });
                hits[count] = key;
                count += 1;
            }
            if count == 2 {
                ring.connect(hits[0], hits[1])?;
            }
        }
    }
    ring.cycle(cancelled)
}
