//! planar-kernel.js and the union of selection-geometry.js: signed distances
//! to the boundary of an XY region. Nothing here knows an operation or a tool.
//!
//! `Region` is the geometry object of the JavaScript planner, over an index of
//! `cam-core`. The index refuses only an empty list and more than four million
//! records. Both are outside the limits of this file, so the second JavaScript
//! index has no case to serve here.
use super::js_sort::sort;
use super::surface::length;
use oficina_parity::kernels::{PlanarIndex, Query, Sample};
use std::collections::{HashMap, HashSet};

pub(super) type Point = [f64; 2];
pub(super) type Edge = [Point; 2];
pub(super) type Mesh = [[f64; 9]];
pub(super) type Plan<T> = Result<T, String>;
pub(super) type Stop<'a> = &'a dyn Fn() -> bool;

const CHECKS: u32 = 150_000_000;
const COVERAGE: u32 = 25_000_000;
/// Largest list of boundary edges, in every selection.
pub(super) const EDGES: usize = 160_000;
const INDEX: &str = "UNSUPPORTED_OPERATION";

pub(super) fn check(cancelled: Stop) -> Plan<()> {
    if cancelled() {
        return Err("cancelled".into());
    }
    Ok(())
}

/// A coordinate as in `point.join(',')`, where both zeros are equal.
pub(super) fn key(v: f64) -> u64 {
    (v + 0.).to_bits()
}

pub(super) fn cross(ax: f64, ay: f64, bx: f64, by: f64) -> f64 {
    ax * by - ay * bx
}

/// parallel-kernel.js::orderSurfaceIds. Each row is min x, max x, min y, max y.
pub(super) fn order(extents: &[[f64; 4]], leaf: usize) -> Vec<u32> {
    fn part(ids: &mut [u32], rows: &[[f64; 4]], leaf: usize) {
        if ids.len() <= leaf {
            return;
        }
        let all = ids.iter().map(|&id| rows[id as usize]).reduce(join);
        let [x0, x1, y0, y1] = all.unwrap_or_default();
        let k = if x1 - x0 >= y1 - y0 { 0 } else { 2 };
        sort(ids, |u, v| {
            let (a, b) = (rows[u as usize], rows[v as usize]);
            a[k] + a[k + 1] - b[k] - b[k + 1]
        });
        let (left, right) = ids.split_at_mut(ids.len() / 2);
        part(left, rows, leaf);
        part(right, rows, leaf);
    }
    let mut ids: Vec<_> = (0..extents.len() as u32).collect();
    part(&mut ids, extents, leaf);
    ids
}

pub(super) fn join(a: [f64; 4], b: [f64; 4]) -> [f64; 4] {
    [
        a[0].min(b[0]),
        a[1].max(b[1]),
        a[2].min(b[2]),
        a[3].max(b[3]),
    ]
}

pub(super) fn extent(points: &[Point]) -> [f64; 4] {
    let empty = [
        f64::INFINITY,
        f64::NEG_INFINITY,
        f64::INFINITY,
        f64::NEG_INFINITY,
    ];
    points
        .iter()
        .fold(empty, |all, &[x, y]| join(all, [x, x, y, y]))
}

/// The same order for the facets of a mesh, seen from above.
pub(super) fn surface_order(triangles: &[[[f64; 3]; 3]]) -> Vec<u32> {
    let flat = |t: &[[f64; 3]; 3]| extent(&t.map(|[x, y, _]| [x, y]));
    order(&triangles.iter().map(flat).collect::<Vec<_>>(), 8)
}

/// An index of boundary edges, with leaves of eight.
pub(super) fn load_edges(index: &mut PlanarIndex, edges: &[Edge]) -> Plan<()> {
    let rows: Vec<_> = edges.iter().map(|e| extent(e)).collect();
    if !index.load_edges(edges, &order(&rows, 8), false) {
        return Err(INDEX.into());
    }
    Ok(())
}

/// One closed region and the work already spent on it.
pub(super) struct Region {
    index: PlanarIndex,
    pub edges: Vec<Edge>,
    /// Triangles given to the union, or loops of a chain.
    pub source: usize,
    union: bool,
    outside: bool,
    /// The origin of the frame of a closed contour, and its opposite corner.
    frame: Option<[Point; 2]>,
    checks: u64,
    /// Triangles and sides of the union, its candidate sides, and the work.
    pub counts: [usize; 4],
}

impl Region {
    /// The same boundary, as if nothing had been asked yet.
    pub(super) fn restart(&mut self) {
        self.checks = 0;
    }

    /// A validated chain. `frame` moves the questions, never the edges.
    pub(super) fn chain(
        index: PlanarIndex,
        edges: Vec<Edge>,
        loops: usize,
        outside: bool,
        frame: Option<[Point; 2]>,
    ) -> Self {
        Self {
            index,
            edges,
            source: loops,
            union: false,
            outside,
            frame,
            checks: 0,
            counts: [0; 4],
        }
    }

    /// Edges examined so far, against the limit of the planner.
    pub(super) fn checks(&self) -> u64 {
        self.checks
    }

    fn spend(&mut self, count: u64) -> Plan<()> {
        self.checks += count;
        if self.checks > u64::from(CHECKS) {
            self.checks = u64::from(CHECKS) + 1;
            return Err(if self.union {
                "Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região."
            } else {
                "Consultas da cavidade excedem o limite geométrico. Aumente a tolerância ou reduza a região."
            }
            .into());
        }
        Ok(())
    }

    fn local(&self, p: Point) -> Point {
        match self.frame {
            Some([min, _]) => [p[0] - min[0], p[1] - min[1]],
            None => p,
        }
    }

    /// Distance to the boundary, negative outside, and its nearest point.
    pub(super) fn query(&mut self, p: Point) -> Plan<(f64, Point)> {
        let q = self.local(p);
        let distance = self.index.query(Query::Point, q, q, self.outside);
        let [x, y, count] = self.index.info();
        self.spend(count as u64)?;
        let nearest = match self.frame {
            Some([min, _]) => [x + min[0], y + min[1]],
            None => [x, y],
        };
        Ok((distance, nearest))
    }

    /// Distance from a whole segment to the boundary, or -1 if it leaves.
    pub(super) fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        let (u, v) = (self.local(a), self.local(b));
        let distance = self.index.query(Query::Segment, u, v, self.outside);
        let count = self.index.info()[2];
        self.spend(count as u64)?;
        Ok(distance)
    }

    /// samplePlanarField. `None` past the largest field, where the planner
    /// asks each point by itself.
    pub(super) fn sample(
        &mut self,
        kind: Sample,
        [nx, ny]: [usize; 2],
        h: f64,
        origin: Point,
        cancelled: Stop,
    ) -> Plan<Option<Vec<f64>>> {
        if nx * ny > 180_000 {
            return Ok(None);
        }
        let shift = self.frame.map_or([0.; 2], |[min, _]| min);
        let side = self.outside;
        for first in (0..ny).step_by(40) {
            check(cancelled)?;
            let rows = first..(first + 40).min(ny);
            let budget = CHECKS - self.checks as u32;
            let index = &mut self.index;
            let done = index.sample(kind, [nx, ny], rows, origin, h, shift, side, budget);
            self.spend(done.map_or(u64::from(CHECKS) + 1, u64::from))?;
        }
        Ok(self.index.field(nx * ny).map(|field| field.to_vec()))
    }
}

/// Boundary of the union of the projected triangles. Shared edges and edges
/// covered by another projection disappear. Holes and concavities remain.
pub(super) fn union(mesh: &Mesh, indices: &[usize], cancelled: Stop) -> Plan<Region> {
    struct Side {
        record: usize,
        edge: usize,
        directions: u8,
    }
    let mut ids: HashMap<[u64; 2], usize> = HashMap::new();
    let mut seen = HashSet::new();
    let mut records: Vec<[Point; 3]> = Vec::new();
    let mut places: HashMap<[usize; 2], usize> = HashMap::new();
    let mut sides: Vec<Side> = Vec::new();
    for (n, &i) in indices.iter().enumerate() {
        if n % 4096 == 0 {
            check(cancelled)?;
        }
        let t = mesh[i];
        let mut points = [[t[0], t[1]], [t[3], t[4]], [t[6], t[7]]];
        let [a, b, c] = points;
        let turn = cross(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]);
        if turn == 0. {
            continue;
        }
        if turn < 0. {
            points.swap(1, 2);
        }
        let corners = points.map(|p| {
            let next = ids.len();
            *ids.entry(p.map(key)).or_insert(next)
        });
        let mut sorted = corners;
        sorted.sort_unstable();
        if !seen.insert(sorted) {
            continue;
        }
        let record = records.len();
        records.push(points);
        for edge in 0..3 {
            let (a, b) = (corners[edge], corners[(edge + 1) % 3]);
            let place = *places.entry([a.min(b), a.max(b)]).or_insert_with(|| {
                sides.push(Side {
                    record,
                    edge,
                    directions: 0,
                });
                sides.len() - 1
            });
            sides[place].directions |= if a < b { 1 } else { 2 };
        }
    }
    if records.is_empty() {
        return Err("A seleção não tem área na projeção XY.".into());
    }
    let mut index = PlanarIndex::default();
    let extents: Vec<_> = records.iter().map(|t| extent(t)).collect();
    if !index.load_triangles(&records, &order(&extents, 8)) {
        return Err(INDEX.into());
    }
    let mut work = 0;
    let mut edges: Vec<Edge> = Vec::new();
    let mut known = HashSet::new();
    let candidates = sides.iter().filter(|s| s.directions != 3).count();
    // Two triangles on opposite sides of the same exact edge cover it.
    for (n, side) in sides.iter().filter(|s| s.directions != 3).enumerate() {
        if n % 256 == 0 {
            check(cancelled)?;
        }
        let points = records[side.record];
        let (a, b) = (points[side.edge], points[(side.edge + 1) % 3]);
        let parts = index
            .exposed(side.record, side.edge, COVERAGE - work)
            .ok_or("União da seleção atingiu o limite de cálculo. Reduza a região ou simplifique o STL.")?
            .to_vec();
        work += index.info()[2] as u32;
        for part in parts.chunks_exact(2) {
            let at = |t: f64| [0, 1].map(|i| a[i] + (b[i] - a[i]) * t);
            let (u, v) = (at(part[0]), at(part[1]));
            if length([v[0] - u[0], v[1] - u[1]]) < 1e-10 {
                continue;
            }
            let mut name = [u.map(key), v.map(key)];
            name.sort_unstable();
            if !known.insert(name) {
                continue;
            }
            edges.push([u, v]);
            if edges.len() > EDGES {
                return Err("Fronteira da seleção muito complexa. Reduza a região.".into());
            }
        }
    }
    if edges.is_empty() {
        return Err("Não foi possível obter o contorno da seleção.".into());
    }
    load_edges(&mut index, &edges)?;
    Ok(Region {
        index,
        edges,
        source: indices.len(),
        union: true,
        outside: false,
        frame: None,
        checks: 0,
        counts: [records.len(), sides.len(), candidates, work as usize],
    })
}
