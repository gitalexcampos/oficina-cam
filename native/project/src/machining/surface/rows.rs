//! Adapted from command_support/xy/rows.rs for variable G54 and gap bounds.
//! z-contour.js::commonEdge, joinAdjacentFacets and zContourRows. The
//! insertion order of edges and vertices selects the first endpoint of a path.
use super::{distance, Certificate, Checked, Point};
use std::collections::{BTreeMap, BTreeSet};

type Edge = [Point; 2];
type Key = [i64; 3];

fn key(point: Point, scale: f64) -> Key {
    point.map(|v| {
        let lower = (v.abs() * scale).floor();
        let up = v.abs().mul_add(scale, -(lower + 0.5)) >= 0.;
        let rounded = lower + f64::from(u8::from(up));
        rounded.copysign(v) as i64
    })
}

fn exact(point: Point) -> [u64; 3] {
    point.map(|v| if v == 0. { 0 } else { v.to_bits() })
}

fn seam(vertices: &[Point], point: Point) -> Option<[Key; 2]> {
    for (i, &a) in vertices.iter().enumerate() {
        let b = vertices[(i + 1) % vertices.len()];
        let delta: Point = std::array::from_fn(|i| b[i] - a[i]);
        let length: f64 = delta.iter().map(|x| x * x).sum();
        if length < 1e-14 {
            continue;
        }
        let t = (0..3).map(|i| delta[i] * (point[i] - a[i])).sum::<f64>() / length;
        let [x, y, z]: Point = std::array::from_fn(|i| point[i] - a[i] - t * delta[i]);
        if t > 1e-7 && t < 1. - 1e-7 && super::length([x, y, z]) < 1e-7 {
            let mut pair = [key(a, 1e6), key(b, 1e6)];
            pair.sort();
            return Some(pair);
        }
    }
    None
}

#[derive(Default)]
pub(super) struct Plane {
    pub edges: Vec<Edge>,
    pub ends: Vec<(usize, f64, Point, Point)>,
    pub discarded: usize,
}

impl Plane {
    pub fn join(&mut self, c: &mut Certificate<'_>) -> Checked<()> {
        let mut degree = BTreeMap::new();
        for &point in self.edges.iter().flatten() {
            *degree.entry(exact(point)).or_insert(0) += 1;
        }
        let mut by_edge = BTreeMap::<[Key; 2], Vec<(usize, f64, Point)>>::new();
        let mut pending = Vec::new();
        for &(index, side, contact, p) in &self.ends {
            if degree.get(&exact(p)) != Some(&1) {
                continue;
            }
            let Some(pair) = seam(&c.facets[index].vertices, contact) else {
                continue;
            };
            let list = by_edge.entry(pair).or_default();
            for &(other, sign, q) in list.iter() {
                let gap = distance(p, q);
                if other != index && side == sign && gap > 0. && gap <= c.max_gap {
                    pending.push((gap, p, q));
                }
            }
            list.push((index, side, p));
        }
        pending.sort_by(|a, b| a.0.total_cmp(&b.0));
        for (_, a, b) in pending {
            let (ka, kb) = (exact(a), exact(b));
            if degree[&ka] == 1 && degree[&kb] == 1 && c.clear(a, b)? {
                self.edges.push([a, b]);
                degree.insert(ka, 2);
                degree.insert(kb, 2);
            }
        }
        Ok(())
    }

    pub fn rows(&self) -> Vec<Vec<Point>> {
        let mut ids = BTreeMap::new();
        let mut nodes = Vec::<(Point, Vec<usize>)>::new();
        let mut unique = BTreeSet::new();
        let mut edges = Vec::new();
        for &edge in &self.edges {
            let [a, b] = edge.map(|point| {
                *ids.entry(exact(point)).or_insert_with(|| {
                    nodes.push((point, Vec::new()));
                    nodes.len() - 1
                })
            });
            if a == b || !unique.insert((a.min(b), a.max(b))) {
                continue;
            }
            nodes[a].1.push(edges.len());
            nodes[b].1.push(edges.len());
            edges.push((a, b));
        }
        let mut used = vec![false; edges.len()];
        let mut rows = Vec::new();
        for all in [false, true] {
            for (start, (point, adj)) in nodes.iter().enumerate() {
                if !all && adj.len() == 2 {
                    continue;
                }
                for &start_edge in adj {
                    if used[start_edge] {
                        continue;
                    }
                    let mut path = vec![*point];
                    let (mut index, mut node) = (start_edge, start);
                    while !used[index] {
                        used[index] = true;
                        let (a, b) = edges[index];
                        node = if a == node { b } else { a };
                        path.push(nodes[node].0);
                        let [u, v] = nodes[node].1.as_slice() else {
                            break;
                        };
                        index = if used[*u] { *v } else { *u };
                    }
                    rows.push(path);
                }
            }
        }
        rows
    }
}

#[cfg(test)]
mod tests {
    use super::key;

    #[test]
    fn a_key_rounds_as_to_fixed_just_below_a_tie() {
        assert_eq!(key([5e-7, -0.0000775, 0.0000125], 1e6), [0, -77, 13]);
    }
}
