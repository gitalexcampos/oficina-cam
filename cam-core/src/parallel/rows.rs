//! Continuous contact certificates along the current pass. A plane supports
//! a line segment, as does a parallel edge (even at exact tangency).
use super::{hypot, with_surface, Bounds, Facet, Point, Tree, INF};
use std::collections::BTreeSet;
#[derive(Default)]
pub(super) struct Workspace {
    nearby: Vec<u32>,
    certificates: Vec<[f64; 4]>,
    seen: BTreeSet<[u64; 4]>,
}
struct Frame {
    u: [f64; 2],
    v: [f64; 2],
    cross: f64,
    cardinal: bool,
}
impl Frame {
    fn overlaps(&self, b: Bounds, r: f64) -> bool {
        let [x, y] = self.v;
        let (x0, x1) = if x >= 0. {
            (b.min_x, b.max_x)
        } else {
            (b.max_x, b.min_x)
        };
        let (y0, y1) = if y >= 0. {
            (b.min_y, b.max_y)
        } else {
            (b.max_y, b.min_y)
        };
        x * x0 + y * y0 <= self.cross + r && x * x1 + y * y1 >= self.cross - r
    }
    fn collect(&self, tree: &Tree, index: usize, out: &mut Vec<u32>) {
        let node = &tree.nodes[index];
        let r = tree.tool.radius + 1e-9;
        if !self.overlaps(node.bounds, r) {
            return;
        }
        if node.right != 0 {
            self.collect(tree, node.right, out);
            self.collect(tree, index + 1, out);
        } else {
            for &id in &tree.order[node.begin..node.end] {
                if self.overlaps(tree.facets[id as usize].bounds, r) {
                    out.push(id);
                }
            }
        }
    }
    fn project(&self, p: Point) -> Point {
        [
            p[0] * self.u[0] + p[1] * self.u[1],
            p[0] * self.v[0] + p[1] * self.v[1],
            p[2],
        ]
    }
    fn plane(&self, facet: &Facet, points: [Point; 3], tree: &Tree, out: &mut Vec<[f64; 4]>) {
        let Some(f) = &facet.plane else { return };
        if f.roundoff > 1e-7 {
            return;
        }
        let pu = f.support.x * self.u[0] + f.support.y * self.u[1];
        let at = self.cross + (f.support.x * self.v[0] + f.support.y * self.v[1]);
        if self.cardinal && (points.iter().all(|p| at < p[1]) || points.iter().all(|p| at > p[1])) {
            return;
        }
        let (mut lo, mut hi, mut count) = (INF, -INF, 0);
        let mut record = |x: f64| {
            lo = lo.min(x);
            hi = hi.max(x);
            count += 1;
        };
        for i in 0..3 {
            let (a, b) = (points[i], points[(i + 1) % 3]);
            if a[1] == b[1] {
                if at == a[1] {
                    record(a[0]);
                    record(b[0]);
                }
            } else {
                let t = (at - a[1]) / (b[1] - a[1]);
                if (0. ..=1.).contains(&t) {
                    record(a[0] + t * (b[0] - a[0]));
                }
            }
        }
        if count >= 2 {
            let slope = f.gx * self.u[0] + f.gy * self.u[1];
            let intercept = (f.gx * self.v[0] + f.gy * self.v[1]) * self.cross
                + f.c
                + f.support.height
                + tree.guard;
            out.push([lo - pu, hi - pu, slope, intercept]);
        }
    }
    fn edges(&self, points: [Point; 3], tree: &Tree, work: &mut Workspace) {
        let radius = tree.tool.radius;
        for i in 0..3 {
            let (a, b) = (points[i], points[(i + 1) % 3]);
            if (a[1] - b[1]).abs() > 1e-12 || a[0] == b[0] {
                continue;
            }
            let distance = (a[1] - self.cross).abs();
            if distance > radius + 1e-9 {
                continue;
            }
            let v = radius.min(distance);
            let span = (radius * radius - v * v).max(0.).sqrt();
            let slope = (b[2] - a[2]) / (b[0] - a[0]);
            let (_, t) =
                tree.tool
                    .sweep(0., 0., [-span, v, slope * span], [span, v, -slope * span]);
            let delta = -span + 2. * span * t;
            let intercept = a[2] - slope * a[0] + slope * delta
                - tree.tool.offset(radius.min(hypot(delta, v)))
                + tree.guard;
            let values = [
                a[0].min(b[0]) - delta,
                a[0].max(b[0]) - delta,
                slope,
                intercept,
            ];
            // JS's numeric string keys fold the two signed zeros.
            if work
                .seen
                .insert(values.map(|n| if n == 0. { 0 } else { n.to_bits() }))
            {
                work.certificates.push(values);
            }
        }
    }
}
#[no_mangle]
pub extern "C" fn parallel_row(
    ux: f64,
    uy: f64,
    vx: f64,
    vy: f64,
    cross: f64,
    cardinal: bool,
) -> *const [f64; 4] {
    with_surface(|s| {
        let tree = &s.tree;
        let work = &mut s.rows;
        let frame = Frame {
            u: [ux, uy],
            v: [vx, vy],
            cross,
            cardinal,
        };
        work.certificates.clear();
        work.seen.clear();
        work.nearby.clear();
        work.certificates
            .push([-INF, INF, 0., tree.base + tree.guard]);
        frame.collect(tree, 0, &mut work.nearby);
        // In cardinal rows all planes precede the edge certificates.
        for i in 0..work.nearby.len() {
            let facet = &tree.facets[work.nearby[i] as usize];
            let points = facet.points.map(|p| frame.project(p));
            frame.plane(facet, points, tree, &mut work.certificates);
            if !cardinal {
                frame.edges(points, tree, work);
            }
        }
        if cardinal {
            for i in 0..work.nearby.len() {
                let facet = &tree.facets[work.nearby[i] as usize];
                frame.edges(facet.points.map(|p| frame.project(p)), tree, work);
            }
        }
        s.results[0] = work.certificates.len() as f64;
        s.results[1] = work.nearby.len() as f64;
        work.certificates.as_ptr()
    })
}

#[cfg(feature = "rust-kernels")]
impl Workspace {
    pub(super) fn result(&self) -> (&[[f64; 4]], usize) {
        (&self.certificates, self.nearby.len())
    }
}
