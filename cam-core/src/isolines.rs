//! Marching squares on the planar pocket field and on 3D roughing levels.
//! Retain scan/insertion order: it decides the start of closed loops, seams
//! and which side is visited first at a saddle.
use crate::stock::js_length;

struct Vertex {
    xy: [f64; 2],
    edges: Vec<usize>,
}

#[derive(Default)]
struct Graph {
    vertices: Vec<Vertex>,
    first_seen: Vec<usize>,
    edges: Vec<[usize; 2]>,
    used: Vec<bool>,
}

impl Graph {
    fn connect(&mut self, a: usize, b: usize, pocket: bool) {
        if !pocket {
            let (p, q) = (self.vertices[a].xy, self.vertices[b].xy);
            if a == b || js_length(p[0] - q[0], p[1] - q[1]) < 1e-12 {
                return;
            }
        }
        let id = self.edges.len();
        self.edges.push([a, b]);
        self.used.push(false);
        for v in [a, b] {
            if self.vertices[v].edges.is_empty() {
                self.first_seen.push(v);
            }
            self.vertices[v].edges.push(id);
        }
    }

    // The sign carries open/closed status for roughing. A pocket is required
    // to close, and retains the duplicated first point of the JS representation.
    fn trace(&mut self, start: usize, first: usize, pocket: bool, out: &mut Vec<f64>) -> bool {
        let head = out.len();
        out.push(0.);
        out.extend(self.vertices[start].xy);
        let (mut current, mut edge) = (start, first);
        while !self.used[edge] {
            self.used[edge] = true;
            let [a, b] = self.edges[edge];
            current = if current == a { b } else { a };
            out.extend(self.vertices[current].xy);
            if current == start {
                break;
            }
            let next = &self.vertices[current].edges;
            if !pocket && next.len() != 2 {
                break;
            }
            let Some(&id) = next.iter().find(|&&id| !self.used[id]) else {
                break;
            };
            edge = id;
        }
        let count = (out.len() - head - 1) / 2;
        let closed = current == start;
        if pocket && !closed {
            return false;
        }
        if pocket && count <= 3 {
            out.truncate(head);
        } else {
            out[head] = if closed {
                count as f64
            } else {
                -(count as f64)
            };
        }
        true
    }
}

#[allow(clippy::too_many_arguments)]
fn extract(
    field: &[f64],
    nx: usize,
    ny: usize,
    h: f64,
    level: f64,
    origin: [f64; 2],
    pocket: bool,
    out: &mut Vec<f64>,
) -> bool {
    out.clear();
    if nx < 2 || ny < 2 {
        return true;
    }
    let mut g = Graph::default();
    // Each crossing belongs to a horizontal or vertical edge, or (in 3D
    // roughing only) a snapped grid node. Reuse the two active scanlines.
    let mut ids = vec![usize::MAX; 6 * nx];
    for y in 0..ny - 1 {
        let next = (y + 1) % 2 * 3 * nx;
        ids[next..next + 3 * nx].fill(usize::MAX);
        for x in 0..nx - 1 {
            let idx = y * nx + x;
            let v = [
                field[idx],
                field[idx + 1],
                field[idx + nx + 1],
                field[idx + nx],
            ];
            let high = v.map(|n| n >= level);
            if high.iter().all(|&s| s == high[0]) || (!pocket && v.iter().any(|n| !n.is_finite())) {
                continue;
            }
            let corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
            let mut hits = [0; 4];
            let mut count = 0;
            for e in 0..4 {
                let j = (e + 1) % 4;
                if high[e] == high[j] {
                    continue;
                }
                let [ax, ay] = corners[e];
                let [bx, by] = corners[j];
                let t = (level - v[e]) / (v[j] - v[e]);
                let (i, j, kind) = if !pocket && t < 1e-12 {
                    (ax, ay, 2)
                } else if !pocket && t > 1. - 1e-12 {
                    (bx, by, 2)
                } else {
                    (ax.min(bx), ay.min(by), usize::from(ay != by))
                };
                let key = ((j % 2) * nx + i) * 3 + kind;
                if ids[key] == usize::MAX {
                    let u = ax as f64 + t * (bx as f64 - ax as f64);
                    let w = ay as f64 + t * (by as f64 - ay as f64);
                    let xy = if pocket {
                        [(u - 0.5) * h, (w - 0.5) * h]
                    } else {
                        [origin[0] + u * h, origin[1] + w * h]
                    };
                    ids[key] = g.vertices.len();
                    g.vertices.push(Vertex {
                        xy,
                        edges: Vec::new(),
                    });
                }
                hits[count] = ids[key];
                count += 1;
            }
            let [a, b, c, d] = hits;
            if count == 2 {
                g.connect(a, b, pocket);
            } else if high[0] == (v.iter().sum::<f64>() / 4. >= level) {
                g.connect(a, b, pocket);
                g.connect(c, d, pocket);
            } else {
                g.connect(a, d, pocket);
                g.connect(b, c, pocket);
            }
        }
    }
    if !pocket {
        for k in 0..g.first_seen.len() {
            let v = g.first_seen[k];
            let n = g.vertices[v].edges.len();
            if n == 2 {
                continue;
            }
            for j in 0..n {
                let edge = g.vertices[v].edges[j];
                if !g.used[edge] {
                    g.trace(v, edge, false, out);
                }
            }
        }
    }
    for id in 0..g.edges.len() {
        if !g.used[id] && !g.trace(g.edges[id][0], id, pocket, out) {
            return false;
        }
    }
    true
}

pub(crate) fn pocket_isolines(
    field: &[f64],
    nx: usize,
    ny: usize,
    h: f64,
    level: f64,
    out: &mut Vec<f64>,
) -> bool {
    extract(field, nx, ny, h, level, [0., 0.], true, out)
}

pub(crate) fn fronts(
    field: &[f64],
    size: [usize; 2],
    h: f64,
    level: f64,
    origin: [f64; 2],
    out: &mut Vec<f64>,
) {
    extract(field, size[0], size[1], h, level, origin, false, out);
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn open_front_is_not_a_pocket() {
        let mut rows = vec![];
        let values = [0., 1., 0., 1.];
        assert!(!pocket_isolines(&values, 2, 2, 1., 0.5, &mut rows));
        fronts(&values, [2, 2], 1., 0.5, [-0.5, -0.5], &mut rows);
        assert_eq!(rows, [-2., 0., -0.5, 0., 0.5]);
    }
}
