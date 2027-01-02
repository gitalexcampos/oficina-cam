//! V-bit carving inside closed contours. Inputs are in model coordinates;
//! verify after the host has rounded each point in the machine frame.
mod residual;
use crate::cutter::{Tool, VBIT};
use residual::Residual;
use std::cell::RefCell;
use std::ops::Range;

type Point = [f64; 2];
type Pose = [f64; 3];
const EPS: f64 = 1e-8;
const MAX_EDGES: usize = 5000;
const MAX_RINGS: usize = MAX_EDGES / 3;
fn sq(x: f64) -> f64 {
    x * x
}

struct Edge {
    a: Point,
    b: Point,
    dx: f64,
    dy: f64,
    len: f64,
    lo: Point,
    hi: Point,
    ring: usize,
}

impl Edge {
    fn new(a: Point, b: Point, len: f64, ring: usize) -> Self {
        Self {
            a,
            b,
            dx: b[0] - a[0],
            dy: b[1] - a[1],
            len,
            ring,
            lo: [a[0].min(b[0]), a[1].min(b[1])],
            hi: [a[0].max(b[0]), a[1].max(b[1])],
        }
    }
    fn overlaps(&self, lo: Point, hi: Point, r: f64) -> bool {
        self.lo[0] <= hi[0] + r
            && self.hi[0] >= lo[0] - r
            && self.lo[1] <= hi[1] + r
            && self.hi[1] >= lo[1] - r
    }
    fn side(&self, p: Point) -> i32 {
        let v = self.dx * (p[1] - self.a[1]) - self.dy * (p[0] - self.a[0]);
        if v.abs() < EPS {
            0
        } else if v < 0. {
            -1
        } else {
            1
        }
    }
    fn crosses(&self, e: &Self) -> bool {
        self.overlaps(e.lo, e.hi, EPS)
            && self.side(e.a) * self.side(e.b) <= 0
            && e.side(self.a) * e.side(self.b) <= 0
    }
    fn distance_sq(&self, [x, y]: Point) -> f64 {
        let (x, y) = (x - self.a[0], y - self.a[1]);
        let t = ((x * self.dx + y * self.dy) / sq(self.len)).clamp(0., 1.);
        sq(x - t * self.dx) + sq(y - t * self.dy)
    }
    fn ambiguous(&self, e: &Self, gap: f64) -> bool {
        self.crosses(e)
            || (gap != 0.
                && self.overlaps(e.lo, e.hi, gap)
                && self
                    .distance_sq(e.a)
                    .min(self.distance_sq(e.b))
                    .min(e.distance_sq(self.a))
                    .min(e.distance_sq(self.b))
                    <= sq(gap))
    }
    // Squared distance to a finite edge minus squared radius is quadratic
    // between the two changes of the closest feature (endpoint / segment).
    fn minimum_gap(&self, a: Pose, b: Pose, r: f64, s: f64) -> f64 {
        let (dx, dy, dr, den) = (b[0] - a[0], b[1] - a[1], s - r, sq(self.len));
        let u = ((a[0] - self.a[0]) * self.dx + (a[1] - self.a[1]) * self.dy) / den;
        let du = (dx * self.dx + dy * self.dy) / den;
        let mut ts = [0., 1., 0., 0.];
        let mut n = 2;
        if du != 0. {
            for v in [0., 1.] {
                let t = (v - u) / du;
                if t > 0. && t < 1. {
                    ts[n] = t;
                    n += 1;
                }
            }
        }
        ts[..n].sort_unstable_by(f64::total_cmp);
        let gap = |t: f64| self.distance_sq([a[0] + dx * t, a[1] + dy * t]) - sq(r + dr * t);
        let mut min = f64::INFINITY;
        for i in 1..n {
            let (l, h) = (ts[i - 1], ts[i]);
            let (f, g, m) = (gap(l), gap(h), gap((l + h) / 2.));
            let quadratic = 2. * (f + g - 2. * m);
            let linear = g - f - quadratic;
            min = min.min(f).min(g);
            if quadratic > 0. {
                let k = -linear / (2. * quadratic);
                if k > 0. && k < 1. {
                    min = min.min(gap(l + (h - l) * k));
                }
            }
        }
        min
    }
}

struct Ring {
    edges: Range<usize>,
    area: f64,
    curved: bool,
}
struct Region {
    rings: Vec<Ring>,
    edges: Vec<Edge>,
    tool: Tool,
    top: f64,
    depth: f64,
    cap: f64,
    arc: f64,
}
impl Region {
    fn radius(&self, z: f64) -> f64 {
        self.tool
            .radius
            .min(self.tool.tip + z.max(0.) * self.tool.slope)
    }
    fn boundaries(&self) -> Boundaries<'_> {
        Boundaries {
            rings: &self.rings,
            edges: &self.edges,
            arc: self.arc,
        }
    }
    fn inside(&self, p: Point, ring: &Ring) -> bool {
        self.boundaries().inside(p, ring)
    }
    fn topology(&self, flags: &mut Vec<u8>) {
        self.boundaries().topology(flags);
    }
}

// Shared with file admission. Reading a drawing needs neither a cutter nor
// access to the current WASM carving session.
struct Boundaries<'a> {
    rings: &'a [Ring],
    edges: &'a [Edge],
    arc: f64,
}
impl Boundaries<'_> {
    fn inside(&self, [x, y]: Point, ring: &Ring) -> bool {
        let mut hit = false;
        for e in &self.edges[ring.edges.clone()] {
            if (e.a[1] > y) != (e.b[1] > y) && x < e.a[0] + e.dx * (y - e.a[1]) / e.dy {
                hit = !hit;
            }
        }
        hit
    }
    fn topology(&self, flags: &mut Vec<u8>) {
        let n = self.rings.len();
        flags.clear();
        flags.resize(n * n, 0);
        for (i, r) in self.rings.iter().enumerate() {
            if r.area.abs() < EPS {
                flags[i * n + i] = 1;
            }
            let a = self.edges[r.edges.start].a;
            for (j, s) in self.rings.iter().enumerate() {
                if s.area.abs() > r.area.abs() && self.inside(a, s) {
                    flags[i * n + j] = 1;
                }
            }
            let margin = if r.curved { self.arc } else { 0. };
            for k in r.edges.clone() {
                let e = &self.edges[k];
                let last = k + 1 == r.edges.end;
                let next = &self.edges[if last { r.edges.start } else { k + 1 }];
                if e.len < EPS
                    || ((e.dx * next.dy - e.dy * next.dx).abs() < EPS
                        && e.dx * next.dx + e.dy * next.dy < 0.)
                {
                    flags[i * n + i] = 1;
                }
                for (m, f) in self.edges[..k].iter().enumerate() {
                    let j = f.ring;
                    if i == j && (m + 1 == k || last && m == r.edges.start) {
                        continue;
                    }
                    let gap = margin + if self.rings[j].curved { self.arc } else { 0. };
                    if e.ambiguous(f, gap) {
                        flags[i * n + i] = 1;
                        flags[j * n + j] = 1;
                    }
                }
            }
        }
    }
}

/// Same row-major matrix as vcarve_topology. Each diagonal flag denotes
/// an invalid ring. Column j on row i means that j encloses i.
#[cfg(feature = "rust-xy")]
pub fn drawing_topology(input: &[(&[[f64; 2]], bool)], arc: f64) -> Option<Vec<u8>> {
    if input.len() > MAX_RINGS || !arc.is_finite() || arc < 0. {
        return None;
    }
    let mut rings = Vec::with_capacity(input.len());
    let mut edges = Vec::new();
    for (i, &(points, curved)) in input.iter().enumerate() {
        if points.len() < 4
            || points.len() - 1 > MAX_EDGES - edges.len()
            // A full DXF circle can end a few ulps from its start. Apply the
            // same closure tolerance as the importer without moving either end.
            || length::hypot(points[0][0] - points[points.len() - 1][0],
                points[0][1] - points[points.len() - 1][1]) > 1e-7
        {
            return None;
        }
        let start = edges.len();
        let mut area = 0.;
        for pair in points.windows(2) {
            let (a, b) = (pair[0], pair[1]);
            let length = length::hypot(b[0] - a[0], b[1] - a[1]);
            if !length.is_finite() || length == 0. {
                return None;
            }
            area += a[0] * b[1] - b[0] * a[1];
            edges.push(Edge::new(a, b, length, i));
        }
        if !area.is_finite() {
            return None;
        }
        rings.push(Ring {
            edges: start..edges.len(),
            area: area / 2.,
            curved,
        });
    }
    let mut flags = Vec::new();
    Boundaries {
        rings: &rings,
        edges: &edges,
        arc,
    }
    .topology(&mut flags);
    Some(flags)
}

impl Region {
    fn tangent(&self, near: &[usize], x: f64, y: f64, nx: f64, ny: f64) -> f64 {
        let fits = |r: f64| {
            let p = [x + r * nx, y + r * ny];
            let threshold = sq(r - 1e-9);
            near.iter()
                .all(|&i| self.edges[i].distance_sq(p) >= threshold)
        };
        if fits(self.cap) {
            return self.cap;
        }
        let (mut lo, mut hi) = (0., self.cap);
        for _ in 0..25 {
            let m = (lo + hi) / 2.;
            if fits(m) {
                lo = m;
            } else {
                hi = m;
            }
        }
        lo
    }
    fn safe(&self, a: Pose, b: Pose, check_inside: bool) -> bool {
        if check_inside
            && self
                .rings
                .iter()
                .enumerate()
                .any(|(i, r)| self.inside([a[0], a[1]], r) != (i == 0))
        {
            return false;
        }
        let r = self.radius(self.top - a[2]) + self.arc;
        let s = self.radius(self.top - b[2]) + self.arc;
        let lo = [a[0].min(b[0]), a[1].min(b[1])];
        let hi = [a[0].max(b[0]), a[1].max(b[1])];
        // Keep the order of the tolerance additions in the reference check.
        self.edges
            .iter()
            .all(|e| !e.overlaps(lo, hi, r.max(s)) || e.minimum_gap(a, b, r, s) >= -1e-10)
    }
}

#[derive(Default)]
struct Carving {
    data: Vec<f64>,
    region: Option<Region>,
    flags: Vec<u8>,
    near: Vec<usize>,
    sample: Pose,
    map: Residual,
}
thread_local! {
    static CARVING:RefCell<Carving>=RefCell::new(Carving::default());
}
fn with_carving<T>(f: impl FnOnce(&mut Carving) -> T) -> T {
    CARVING.with(|k| f(&mut k.borrow_mut()))
}

// Each ring has a header (count, signed area, curved) followed by
// (ax, ay, bx, by, host hypot). Keep exactly the DXF tessellation lengths.
#[no_mangle]
pub extern "C" fn vcarve_input(size: usize) -> *mut f64 {
    with_carving(|c| {
        if size == 0 || size > 5 * MAX_EDGES + 3 * MAX_RINGS {
            return std::ptr::null_mut();
        }
        c.data.resize(size, 0.);
        c.data.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn vcarve_load(
    count: usize,
    tip: f64,
    radius: f64,
    slope: f64,
    top: f64,
    depth: f64,
    arc: f64,
    cap: f64,
) -> bool {
    with_carving(|c| {
        if count == 0 || count > MAX_RINGS {
            return false;
        }
        let mut rings = Vec::with_capacity(count);
        let mut edges = Vec::with_capacity(c.data.len() / 5);
        let mut cursor = 0;
        for ring in 0..count {
            if cursor + 3 > c.data.len() {
                return false;
            }
            let n = c.data[cursor] as usize;
            if n < 3 || n > MAX_EDGES - edges.len() || cursor + 3 + n * 5 > c.data.len() {
                return false;
            }
            rings.push(Ring {
                edges: edges.len()..edges.len() + n,
                area: c.data[cursor + 1],
                curved: c.data[cursor + 2] != 0.,
            });
            cursor += 3;
            for _ in 0..n {
                let p = &c.data[cursor..cursor + 5];
                if !p.iter().all(|v| v.is_finite()) || p[4] <= 0. {
                    return false;
                }
                edges.push(Edge::new([p[0], p[1]], [p[2], p[3]], p[4], ring));
                cursor += 5;
            }
        }
        if cursor != c.data.len() {
            return false;
        }
        let tool = Tool {
            kind: VBIT,
            radius,
            tip,
            slope,
            tangent: 0.,
            join_z: 0.,
            drill_length: 0.,
        };
        c.region = Some(Region {
            rings,
            edges,
            tool,
            top,
            depth,
            cap,
            arc,
        });
        c.near.clear();
        true
    })
}
#[no_mangle]
pub extern "C" fn vcarve_topology() -> *const u8 {
    with_carving(|c| {
        c.region.as_ref().unwrap().topology(&mut c.flags);
        c.flags.as_ptr()
    })
}
#[no_mangle]
pub extern "C" fn vcarve_near(id: usize) -> usize {
    with_carving(|c| {
        let g = c.region.as_ref().unwrap();
        let e = &g.edges[id];
        c.near.clear();
        let pad = 2. * g.cap + 0.002;
        for (i, f) in g.edges.iter().enumerate() {
            if e.overlaps(f.lo, f.hi, pad) {
                c.near.push(i);
            }
        }
        c.near.len()
    })
}
// Return a borrowed triple, or 0 for air and 1 for a rejected flat tip.
#[no_mangle]
pub extern "C" fn vcarve_sample(x: f64, y: f64, nx: f64, ny: f64) -> usize {
    with_carving(|c| {
        let g = c.region.as_ref().unwrap();
        let r = g.tangent(&c.near, x, y, nx, ny);
        let available = r - (g.arc + 0.0015);
        let z = g.depth.min(g.tool.offset(available.max(0.)));
        if z < 0.001 {
            return (g.tool.tip > 0. && available < g.tool.tip) as usize;
        }
        c.sample = [x + nx * r, y + ny * r, g.top - z];
        c.sample.as_ptr() as usize
    })
}
#[no_mangle]
pub extern "C" fn vcarve_safe(
    ax: f64,
    ay: f64,
    az: f64,
    bx: f64,
    by: f64,
    bz: f64,
    inside: bool,
) -> bool {
    with_carving(|c| {
        c.region
            .as_ref()
            .unwrap()
            .safe([ax, ay, az], [bx, by, bz], inside)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn sweep_rejects_interior_invasion() {
        let e = Edge::new([0., 0.], [6., 0.], 6., 0);
        assert!(e.minimum_gap([-1., -1., 0.], [7., 1., 0.], 0.01, 0.2) < 0.);
        assert!(e.minimum_gap([-1., 1., 0.], [7., 1., 0.], 0.1, 0.8) > 0.);
        assert_eq!(e.minimum_gap([1., 0.5, 0.], [2., 0.5, 0.], 0.5, 0.5), 0.);
    }
    #[test]
    fn flat_tip_and_depth_cap() {
        let input = vcarve_input(23);
        assert!(!input.is_null());
        with_carving(|c| {
            c.data.copy_from_slice(&[
                4., 24., 0., 0., 0., 6., 0., 6., 6., 0., 6., 4., 4., 6., 4., 0., 4., 6., 0., 4.,
                0., 0., 4.,
            ])
        });
        assert!(vcarve_load(1, 0.2, 4., 1., 0., 1., 0., 1.2015));
        assert_eq!(vcarve_near(0), 3);
        assert_eq!(vcarve_sample(0., 0., 0., 1.), 1);
        assert!(vcarve_sample(3., 0., 0., 1.) > 1);
        with_carving(|c| assert_eq!(c.sample, [3., 1.2015, -1.]));
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;

#[cfg(feature = "rust-xy")]
mod length;
#[cfg(all(feature = "rust-xy", feature = "rust-kernels"))]
pub use length::drawing_length;
