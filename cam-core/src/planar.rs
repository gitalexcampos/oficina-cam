//! Planar boundaries from selected triangles or closed chains. The host supplies
//! the original stable split order so equal-distance witnesses do not move.
mod assembly;
mod intersections;
mod walls;
use crate::{isolines, stock::js_length as hypot};
use std::cell::RefCell;

type Point = [f64; 2];
type Edge = [Point; 2];
type Triangle = [Point; 3];
const INF: f64 = f64::INFINITY;
const LIMIT: u32 = 150_000_000;

#[inline]
fn cross(x: f64, y: f64, u: f64, v: f64) -> f64 {
    x * v - y * u
}
#[inline]
fn sum_sq(x: f64, y: f64) -> f64 {
    x * x + y * y
}
#[inline]
fn nearest([a, b]: Edge, [x, y]: Point) -> (f64, Point) {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let q = sum_sq(dx, dy);
    let t = if q == 0. {
        0.
    } else {
        (((x - a[0]) * dx + (y - a[1]) * dy) / q).clamp(0., 1.)
    };
    let hit = [a[0] + t * dx, a[1] + t * dy];
    (sum_sq(x - hit[0], y - hit[1]), hit)
}

#[derive(Clone, Copy)]
struct Bounds {
    left: f64,
    right: f64,
    bottom: f64,
    top: f64,
}
impl Bounds {
    const EMPTY: Self = Self {
        left: INF,
        right: -INF,
        bottom: INF,
        top: -INF,
    };
    fn points(points: &[Point]) -> Self {
        let mut b = Self::EMPTY;
        for &[x, y] in points {
            b.left = b.left.min(x);
            b.right = b.right.max(x);
            b.bottom = b.bottom.min(y);
            b.top = b.top.max(y);
        }
        b
    }
    fn include(&mut self, b: Self) {
        self.left = self.left.min(b.left);
        self.right = self.right.max(b.right);
        self.bottom = self.bottom.min(b.bottom);
        self.top = self.top.max(b.top);
    }
    #[inline]
    fn distance(self, b: Self) -> f64 {
        sum_sq(
            (self.left - b.right).max(b.left - self.right).max(0.),
            (self.bottom - b.top).max(b.bottom - self.top).max(0.),
        )
    }
    // Adaptive subtraction expands the blocker, preserving the exact JS
    // subtraction order at the epsilon boundary.
    fn overlaps_blocker(self, b: Self, epsilon: f64) -> bool {
        self.left <= b.right + epsilon
            && self.right >= b.left - epsilon
            && self.bottom <= b.top + epsilon
            && self.top >= b.bottom - epsilon
    }
    fn touches(self, b: Self, epsilon: f64) -> bool {
        self.left <= b.right + epsilon
            && b.left <= self.right + epsilon
            && self.bottom <= b.top + epsilon
            && b.bottom <= self.top + epsilon
    }
}
struct Node {
    bounds: Bounds,
    start: usize,
    end: usize,
    children: Option<[usize; 2]>,
}
#[derive(Default)]
struct Index<const N: usize> {
    data: Vec<[Point; N]>,
    order: Vec<u32>,
    bounds: Vec<Bounds>,
    nodes: Vec<Node>,
}
impl<const N: usize> Index<N> {
    fn allocate(&mut self, count: usize) -> usize {
        *self = Self::default();
        if count == 0
            || count > 4_000_000
            || self.data.try_reserve_exact(count).is_err()
            || self.order.try_reserve_exact(count).is_err()
        {
            return 0;
        }
        self.data.resize(count, [[0.; 2]; N]);
        self.order.resize(count, 0);
        self.data.as_mut_ptr() as usize
    }
    fn build(&mut self, leaf: usize) {
        self.bounds = self.data.iter().map(|p| Bounds::points(p)).collect();
        self.nodes.clear();
        self.node(0, self.order.len(), leaf);
    }
    fn node(&mut self, start: usize, end: usize, leaf: usize) -> usize {
        let mut bounds = Bounds::EMPTY;
        let children = if end - start <= leaf {
            for &id in &self.order[start..end] {
                bounds.include(self.bounds[id as usize]);
            }
            None
        } else {
            let mid = (start + end) / 2;
            let a = self.node(start, mid, leaf);
            let b = self.node(mid, end, leaf);
            bounds = self.nodes[a].bounds;
            bounds.include(self.nodes[b].bounds);
            Some([a, b])
        };
        self.nodes.push(Node {
            bounds,
            start,
            end,
            children,
        });
        self.nodes.len() - 1
    }
    fn root(&self) -> usize {
        self.nodes.len() - 1
    }
    fn visit(
        &self,
        i: usize,
        b: Bounds,
        epsilon: f64,
        prefilter: bool,
        f: &mut impl FnMut(usize) -> bool,
    ) -> bool {
        let n = &self.nodes[i];
        let intersects = if prefilter {
            n.bounds.touches(b, epsilon)
        } else {
            b.overlaps_blocker(n.bounds, epsilon)
        };
        if !intersects {
            return true;
        }
        if let Some([l, r]) = n.children {
            self.visit(r, b, epsilon, prefilter, f) && self.visit(l, b, epsilon, prefilter, f)
        } else {
            for &id in &self.order[n.start..n.end] {
                if (!prefilter || self.bounds[id as usize].touches(b, epsilon)) && !f(id as usize) {
                    return false;
                }
            }
            true
        }
    }
}

impl Index<2> {
    fn parity(&self, i: usize, [x, y]: Point) -> bool {
        let n = &self.nodes[i];
        let b = n.bounds;
        if y < b.bottom || y > b.top || b.right < x {
            return false;
        }
        if let Some([l, r]) = n.children {
            return self.parity(l, [x, y]) ^ self.parity(r, [x, y]);
        }
        let mut inside = false;
        for &id in &self.order[n.start..n.end] {
            let [a, b] = self.data[id as usize];
            if (a[1] > y) != (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] {
                inside = !inside;
            }
        }
        inside
    }
    // A cell touching the boundary must still be checked for another edge
    // entering its open interior. Point/segment ties use the first witness.
    fn search(&self, i: usize, q: &mut Search) -> bool {
        let n = &self.nodes[i];
        if q.prune(n.bounds) {
            return true;
        }
        if let Some([l, r]) = n.children {
            let left_first = q.kind != Mode::ChainSegment
                && q.bounds.distance(self.nodes[l].bounds)
                    < q.bounds.distance(self.nodes[r].bounds);
            let order = if left_first { [l, r] } else { [r, l] };
            return self.search(order[0], q) && self.search(order[1], q);
        }
        for &id in &self.order[n.start..n.end] {
            let id = id as usize;
            if q.prune(self.bounds[id]) {
                continue;
            }
            q.checks += 1;
            let edge = self.data[id];
            match q.kind {
                Mode::Point => {
                    let (d, hit) = nearest(edge, q.line[0]);
                    if d < q.best {
                        q.best = d;
                        q.hit = hit;
                    }
                }
                Mode::Cell => {
                    if intersections::enters(edge, q.bounds) {
                        q.best = -1.;
                        return false;
                    }
                    for p in edge {
                        q.best = q.best.min(q.bounds.distance(Bounds::points(&[p])));
                    }
                    for x in [q.bounds.left, q.bounds.right] {
                        for y in [q.bounds.bottom, q.bounds.top] {
                            q.best = q.best.min(nearest(edge, [x, y]).0);
                        }
                    }
                }
                _ => {
                    q.best = q.best.min(intersections::distance(q.line, edge));
                    if q.best == 0. {
                        return false;
                    }
                }
            }
        }
        true
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Mode {
    Point,
    Cell,
    Segment,
    ChainSegment,
}
struct Search {
    kind: Mode,
    bounds: Bounds,
    line: Edge,
    best: f64,
    hit: Point,
    checks: u32,
}
impl Search {
    fn new(kind: Mode, line: Edge) -> Self {
        Self {
            kind,
            bounds: Bounds::points(&line),
            line,
            best: INF,
            hit: [0.; 2],
            checks: 0,
        }
    }
    fn prune(&self, b: Bounds) -> bool {
        let d = self.bounds.distance(b);
        if self.kind == Mode::Cell {
            d > self.best
        } else {
            d >= self.best
        }
    }
}

#[derive(Default)]
struct Planar {
    triangles: Index<3>,
    edges: Index<2>,
    saved_edges: Vec<Index<2>>,
    active: usize,
    info: [f64; 3],
    intervals: Vec<[f64; 2]>,
    output: Vec<f64>,
    field: Vec<f64>,
}
impl Planar {
    fn inside(&self, p: Point, strict: bool) -> bool {
        let t = &self.triangles;
        if t.nodes.is_empty() {
            return self.edges.parity(self.edges.root(), p);
        }
        !t.visit(t.root(), Bounds::points(&[p]), 1e-10, true, &mut |id| {
            let points = t.data[id];
            for i in 0..3 {
                let (a, b) = (points[i], points[(i + 1) % 3]);
                let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
                if cross(dx, dy, p[0] - a[0], p[1] - a[1])
                    < if strict {
                        0.
                    } else {
                        -1e-11 * hypot(dx, dy).max(1.)
                    }
                {
                    return true;
                }
            }
            false
        })
    }
    fn query(&mut self, mode: Mode, [a, b]: Edge, outside: bool) -> f64 {
        self.info = [0.; 3];
        let inside = match mode {
            Mode::Point => self.inside(a, false),
            Mode::Cell => self.inside([(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.], true),
            _ => self.inside(a, false) != outside && self.inside(b, false) != outside,
        };
        if mode != Mode::Point && !inside {
            return -1.;
        }
        let mut q = Search::new(mode, [a, b]);
        self.edges.search(self.edges.root(), &mut q);
        self.info = [q.hit[0], q.hit[1], q.checks as f64];
        if q.best < 0. {
            return -1.;
        }
        if mode == Mode::Point && inside == outside {
            -q.best.sqrt()
        } else {
            q.best.sqrt()
        }
    }
}

thread_local! {
 static PLANAR:RefCell<Planar>=RefCell::new(Planar::default());
}
fn with_planar<T>(f: impl FnOnce(&mut Planar) -> T) -> T {
    PLANAR.with(|k| f(&mut k.borrow_mut()))
}

// Keep independent edge trees but share the field and output buffers
// across all contours belonging to a single operation.
#[no_mangle]
pub extern "C" fn planar_select(id: usize) {
    with_planar(|g| {
        if id == g.active {
            return;
        }
        let count = id.max(g.active) + 1;
        if g.saved_edges.len() < count {
            g.saved_edges.resize_with(count, Index::default);
        }
        g.saved_edges[g.active] = std::mem::take(&mut g.edges);
        g.edges = std::mem::take(&mut g.saved_edges[id]);
        g.active = id;
    })
}
#[no_mangle]
pub extern "C" fn planar_alloc(triangles: bool, count: usize) -> usize {
    with_planar(|g| {
        if triangles {
            g.triangles.allocate(count)
        } else {
            g.edges.allocate(count)
        }
    })
}
#[no_mangle]
pub extern "C" fn planar_order(triangles: bool) -> *mut u32 {
    with_planar(|g| {
        if triangles {
            g.triangles.order.as_mut_ptr()
        } else {
            g.edges.order.as_mut_ptr()
        }
    })
}
#[no_mangle]
pub extern "C" fn planar_build(triangles: bool, split: bool) {
    with_planar(|g| {
        if triangles {
            g.triangles.build(8)
        } else {
            g.edges.build(if split { 12 } else { 8 })
        }
    })
}
#[no_mangle]
pub extern "C" fn planar_info() -> *const f64 {
    with_planar(|g| g.info.as_ptr())
}
#[no_mangle]
pub extern "C" fn planar_output() -> *const f64 {
    with_planar(|g| g.output.as_ptr())
}
#[no_mangle]
pub extern "C" fn planar_inside(x: f64, y: f64) -> bool {
    with_planar(|g| g.inside([x, y], false))
}
#[no_mangle]
pub extern "C" fn planar_query(
    kind: u32,
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    outside: bool,
) -> f64 {
    with_planar(|g| {
        let mode = match kind {
            0 => Mode::Point,
            1 => Mode::Cell,
            _ if g.triangles.nodes.is_empty() => Mode::ChainSegment,
            _ => Mode::Segment,
        };
        g.query(mode, [[ax, ay], [bx, by]], outside)
    })
}

// Sample a signed offset or the support cells of a machining area. Preserve
// the subtraction of the profile origin after computing each world coordinate.
#[no_mangle]
pub extern "C" fn planar_sample(
    nx: usize,
    ny: usize,
    start: usize,
    end: usize,
    x0: f64,
    y0: f64,
    h: f64,
    sx: f64,
    sy: f64,
    kind: u32,
    outside: bool,
    budget: u32,
) -> i32 {
    with_planar(|g| {
        let n = nx.checked_mul(ny).unwrap_or(usize::MAX);
        if n > 180000 || start > end || end > ny {
            return -1;
        }
        if g.field.len() != n {
            g.field.resize(n, 0.);
        }
        let mut checks = 0u32;
        for y in start..end {
            for x in 0..nx {
                let (u, v) = (x as f64, y as f64);
                let d = match kind {
                    1 => g.query(
                        Mode::Cell,
                        [[u * h, v * h], [(u + 1.) * h, (v + 1.) * h]],
                        false,
                    ),
                    2 => g.query(Mode::Point, [[(u + 0.5) * h, (v + 0.5) * h]; 2], false),
                    _ => g.query(
                        Mode::Point,
                        [[x0 + u * h - sx, y0 + v * h - sy]; 2],
                        outside,
                    ),
                };
                checks += g.info[2] as u32;
                if checks > budget.min(LIMIT) {
                    g.info[0] = (y * nx + x - start * nx + 1) as f64;
                    return -1;
                }
                g.field[y * nx + x] = d;
            }
        }
        checks as i32
    })
}
#[no_mangle]
pub extern "C" fn planar_field(n: usize) -> *mut f64 {
    with_planar(|g| {
        if n > 180000 {
            return std::ptr::null_mut();
        }
        g.field.resize(n, 0.);
        g.field.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn planar_offsets(nx: usize, ny: usize, h: f64, level: f64) -> i32 {
    with_planar(|g| {
        if nx.checked_mul(ny) != Some(g.field.len()) {
            return -1;
        }
        if isolines::pocket_isolines(&g.field, nx, ny, h, level, &mut g.output) {
            g.output.len() as i32
        } else {
            -1
        }
    })
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
