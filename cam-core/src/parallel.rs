//! Parallel finishing uses a fresh Wasm instance per surface. No state is
//! shared with roughing. The host orders IDs using its original comparator,
//! including the intermediate subtraction at floating-point ties.
mod grid;
mod reach;
mod rows;
mod tool;

use super::stock::js_length as hypot;
use std::cell::RefCell;
use std::f64::INFINITY as INF;
use tool::{Support, Tool};

type Point = [f64; 3];

#[derive(Clone, Copy)]
struct Bounds {
    min_x: f64,
    max_x: f64,
    min_y: f64,
    max_y: f64,
    max_z: f64,
}
impl Bounds {
    fn between(a: Point, b: Point) -> Self {
        Self {
            min_x: a[0].min(b[0]),
            max_x: a[0].max(b[0]),
            min_y: a[1].min(b[1]),
            max_y: a[1].max(b[1]),
            max_z: a[2].max(b[2]),
        }
    }
    fn merge(&mut self, rhs: Self) {
        self.min_x = self.min_x.min(rhs.min_x);
        self.min_y = self.min_y.min(rhs.min_y);
        self.max_x = self.max_x.max(rhs.max_x);
        self.max_y = self.max_y.max(rhs.max_y);
        self.max_z = self.max_z.max(rhs.max_z);
    }
    #[inline]
    fn distance(self, rhs: Self) -> f64 {
        hypot(
            (self.min_x - rhs.max_x).max(rhs.min_x - self.max_x).max(0.),
            (self.min_y - rhs.max_y).max(rhs.min_y - self.max_y).max(0.),
        )
    }
    fn upper(self, area: Self, tool: Tool) -> f64 {
        let d = area.distance(self);
        if d > tool.radius + 1e-9 {
            -INF
        } else {
            self.max_z - tool.offset(tool.radius.min(d))
        }
    }
}
struct Plane {
    gx: f64,
    gy: f64,
    c: f64,
    roundoff: f64,
    support: Support,
}
struct Facet {
    points: [Point; 3],
    bounds: Bounds,
    det: f64,
    plane: Option<Plane>,
}
impl Facet {
    fn new(points: [Point; 3], tool: Tool) -> Self {
        let [a, b, c] = points;
        let (ux, uy, vx, vy) = (b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]);
        let det = ux * vy - uy * vx;
        let mut bounds = Bounds::between(a, b);
        bounds.merge(Bounds::between(c, c));
        let plane = if det.abs() > 1e-18 {
            let gx = ((b[2] - a[2]) * vy - (c[2] - a[2]) * uy) / det;
            let gy = (ux * (c[2] - a[2]) - vx * (b[2] - a[2])) / det;
            let scale = bounds
                .min_x
                .abs()
                .max(bounds.max_x.abs())
                .max(bounds.min_y.abs())
                .max(bounds.max_y.abs())
                .max(1.);
            Some(Plane {
                gx,
                gy,
                c: a[2] - gx * a[0] - gy * a[1],
                roundoff: 64. * f64::EPSILON * scale * (1. + gx.abs() + gy.abs()),
                support: tool.support(gx, gy),
            })
        } else {
            None
        };
        Self {
            points,
            bounds,
            det,
            plane,
        }
    }
    fn inside(&self, x: f64, y: f64) -> bool {
        (0..3).all(|i| {
            let a = self.points[i];
            let b = self.points[(i + 1) % 3];
            self.det.signum() * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) >= 0.
        })
    }
    // Evaluate the plane relative to its first vertex for steep walls.
    fn height(&self, f: &Plane, x: f64, y: f64) -> f64 {
        let p = self.points[0];
        p[2] + f.gx * (x - p[0]) + f.gy * (y - p[1])
    }
    fn contact(&self, x: f64, y: f64, tool: Tool) -> Hit {
        let mut hit = Hit {
            height: -INF,
            witness: None,
        };
        if let Some(f) = &self.plane {
            let (px, py) = (x + f.support.x, y + f.support.y);
            if self.inside(px, py) {
                let z = self.height(f, px, py);
                hit = Hit {
                    height: z - f.support.offset,
                    witness: Some([px, py, z]),
                };
                if f.roundoff <= 1e-7 {
                    return hit;
                }
            }
        }
        for i in 0..3 {
            let a = self.points[i];
            let b = self.points[(i + 1) % 3];
            let (h, t) = tool.sweep(x, y, [a[0], a[1], -a[2]], [b[0], b[1], -b[2]]);
            if -h > hit.height {
                hit = Hit {
                    height: -h,
                    witness: Some(std::array::from_fn(|j| a[j] + (b[j] - a[j]) * t)),
                };
            }
        }
        hit
    }
}

struct Hit {
    height: f64,
    witness: Option<Point>,
}
struct Node {
    bounds: Bounds,
    begin: usize,
    end: usize,
    right: usize,
}
struct Tree {
    tool: Tool,
    base: f64,
    guard: f64,
    facets: Vec<Facet>,
    order: Vec<u32>,
    nodes: Vec<Node>,
}
impl Tree {
    // Pre-order storage makes the first child implicit. The same balanced
    // splits (at most eight facets per leaf) bound recursive query depth.
    fn build(&mut self, begin: usize, end: usize) -> usize {
        let index = self.nodes.len();
        let mut bounds = self.facets[self.order[begin] as usize].bounds;
        self.nodes.push(Node {
            bounds,
            begin,
            end,
            right: 0,
        });
        if end - begin <= 8 {
            for id in &self.order[begin + 1..end] {
                bounds.merge(self.facets[*id as usize].bounds);
            }
        } else {
            let mid = begin + (end - begin) / 2;
            let left = self.build(begin, mid);
            let right = self.build(mid, end);
            bounds = self.nodes[left].bounds;
            bounds.merge(self.nodes[right].bounds);
            self.nodes[index].right = right;
        }
        self.nodes[index].bounds = bounds;
        index
    }
    fn visit(&self, i: usize, query: &mut Query) {
        let node = &self.nodes[i];
        if !query.needed(node.bounds, self) || query.exhausted() {
            return;
        }
        if node.right != 0 {
            let (l, r) = (i + 1, node.right);
            let left = self.nodes[l].bounds.upper(query.area, self.tool);
            let right = self.nodes[r].bounds.upper(query.area, self.tool);
            // Ties visit the right subtree first, keeping the same witness.
            let (first, second) = if left > right { (l, r) } else { (r, l) };
            self.visit(first, query);
            self.visit(second, query);
            return;
        }
        for &id in &self.order[node.begin..node.end] {
            let f = &self.facets[id as usize];
            if !query.needed(f.bounds, self) {
                continue;
            }
            query.facets += 1;
            if query.exhausted() {
                break;
            }
            if query.moving {
                query.sweep(f, self);
            } else {
                let hit = f.contact(query.a[0], query.a[1], self.tool);
                if hit.height > query.best.height {
                    query.best = hit;
                }
            }
        }
    }
}

struct Query {
    a: Point,
    b: Point,
    area: Bounds,
    moving: bool,
    low: f64,
    best: Hit,
    facets: u32,
    edges: u32,
    budget: f64,
}
impl Query {
    fn exhausted(&self) -> bool {
        self.facets as f64 > self.budget
    }
    #[inline]
    fn needed(&self, bounds: Bounds, tree: &Tree) -> bool {
        if !self.moving {
            return bounds.upper(self.area, tree.tool) > self.best.height;
        }
        let d = self.area.distance(bounds);
        d <= tree.tool.radius + 1e-9
            && bounds.max_z + tree.guard - self.low - tree.tool.offset(d) > self.best.height
    }
    fn sweep(&mut self, facet: &Facet, tree: &Tree) {
        let (guard, tool) = (tree.guard, tree.tool);
        let best = &mut self.best.height;
        if let Some(f) = &facet.plane {
            if f.roundoff <= 1e-7 {
                let at = |p: Point| {
                    facet.height(f, p[0] + f.support.x, p[1] + f.support.y)
                        - f.support.offset
                        - p[2]
                };
                if at(self.a).max(at(self.b)) + guard + f.roundoff <= *best {
                    return;
                }
            }
        }
        for p in [self.a, self.b] {
            *best = best.max(facet.contact(p[0], p[1], tool).height + guard - p[2] + 1e-7);
        }
        for v in facet.points {
            *best = best.max(v[2] - tool.sweep(v[0], v[1], self.a, self.b).0 + guard + 1e-7);
        }
        for i in 0..3 {
            self.edges += 1;
            *best = best.max(
                tool.interior(facet.points[i], facet.points[(i + 1) % 3], self.a, self.b) + guard,
            );
        }
    }
}

struct Surface {
    tree: Tree,
    input: Vec<[Point; 3]>,
    results: [f64; 6],
    rows: rows::Workspace,
}
thread_local! {static SURFACE:RefCell<Option<Surface>>=const{RefCell::new(None)};}
fn with_surface<T>(f: impl FnOnce(&mut Surface) -> T) -> T {
    SURFACE.with_borrow_mut(|s| f(s.as_mut().expect("parallel surface not initialized")))
}
#[no_mangle]
pub extern "C" fn parallel_start(
    n: usize,
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    base: f64,
    guard: f64,
) -> *mut [Point; 3] {
    if n == 0 || n > 2_000_000 {
        return std::ptr::null_mut();
    }
    let tool = Tool {
        kind,
        radius,
        tip,
        tangent,
        join_z,
        slope,
    };
    let mut facets = Vec::new();
    if facets.try_reserve_exact(n).is_err() {
        return std::ptr::null_mut();
    }
    let tree = Tree {
        tool,
        base,
        guard,
        facets,
        order: vec![0; n],
        nodes: Vec::with_capacity(n / 2 + 1),
    };
    let mut input = vec![[[0.; 3]; 3]; 1024];
    let ptr = input.as_mut_ptr();
    SURFACE.with_borrow_mut(|s| {
        *s = Some(Surface {
            tree,
            input,
            results: [0.; 6],
            rows: rows::Workspace::default(),
        })
    });
    ptr
}
#[no_mangle]
pub extern "C" fn parallel_append(n: usize) -> *mut u32 {
    with_surface(|s| {
        let tree = &mut s.tree;
        for &triangle in &s.input[..n] {
            tree.facets.push(Facet::new(triangle, tree.tool));
        }
        tree.order.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn parallel_finish() -> *mut f64 {
    with_surface(|s| {
        let n = s.tree.facets.len();
        s.tree.build(0, n);
        s.results.as_mut_ptr()
    })
}
// Fixed output slots: height or excess, witness XYZ (NaN when absent),
// and actual visits. The host owns the optional arc optimization budget.
#[no_mangle]
pub extern "C" fn parallel_query(
    x: f64,
    y: f64,
    z: f64,
    u: f64,
    v: f64,
    w: f64,
    mode: u32,
    budget: f64,
) {
    with_surface(|s| {
        let (a, b) = ([x, y, z], [u, v, w]);
        let low = z.min(w);
        let height = if mode == 0 {
            s.tree.base
        } else {
            let h = s.tree.base + s.tree.guard - low;
            if mode == 2 {
                h.max(-1e-7)
            } else {
                h
            }
        };
        let mut query = Query {
            a,
            b,
            area: Bounds::between(a, b),
            moving: mode != 0,
            low,
            best: Hit {
                height,
                witness: None,
            },
            facets: 0,
            edges: 0,
            budget,
        };
        s.tree.visit(0, &mut query);
        let [px, py, pz] = query.best.witness.unwrap_or([f64::NAN; 3]);
        s.results = [
            query.best.height,
            px,
            py,
            pz,
            query.facets as f64,
            query.edges as f64,
        ];
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ball() -> Tool {
        Tool {
            kind: 1,
            radius: 2.,
            tip: 2.,
            tangent: 0.,
            join_z: 0.,
            slope: 0.,
        }
    }

    #[test]
    fn vertical_wall_keeps_upper_edge_and_rim() {
        let tool = ball();
        let f = Facet::new([[1., 0., -5.], [1., 0., 0.], [1., 8., 0.]], tool);
        assert!(f.plane.is_none());
        let hit = f.contact(3., 4., tool);
        assert_eq!(hit.height, -2.);
        // At tangency the endpoint of the expanded footprint ties with
        // the stationary point. Keep the first candidate as JS does.
        let extent = 2.0_f64 + 1e-9;
        let y = 4. - (extent * extent - 4.).sqrt();
        assert_eq!(hit.witness, Some([1., y, 0.]));
        assert!(f.contact(3.00001, 4., tool).witness.is_none());
    }

    #[test]
    fn sweep_detects_interior_support_between_clear_endpoints() {
        let tool = ball();
        let (a, b) = ([-4., 0., 0.], [4., 0., 0.]);
        let (c, d) = ([0., -4., -1.], [0., 4., -1.]);
        assert_eq!(tool.sweep(a[0], a[1], c, d).0, INF);
        assert_eq!(tool.sweep(b[0], b[1], c, d).0, INF);
        assert_eq!(tool.interior(a, b, c, d), 1. + 1e-7);
    }

    #[test]
    fn near_parallel_edges_use_bounded_search() {
        let tool = ball();
        let (a, b) = ([0., 1., 0.], [4., 1. + 1e-10, 0.]);
        let (c, d) = ([0., 0., -1.], [4., 0., -1.]);
        let exact = 1. - tool.offset(1.);
        let bound = tool.interior(a, b, c, d);
        assert!(bound >= exact && bound < exact + 1e-5);
    }
}

/// Private tree per cutter, so a holder check cannot replace the ball's
/// search index. Same positive-only mode and visit counts as parallel_query.
#[cfg(feature = "rust-xy")]
pub struct SweepReader(Tree);

#[cfg(feature = "rust-xy")]
impl SweepReader {
    pub fn new(
        triangles: &[[Point; 3]],
        order: Vec<u32>,
        ball: bool,
        radius: f64,
        base: f64,
        guard: f64,
    ) -> Option<Self> {
        // A flat end is kind 0 and a ball is kind 1 of cutterKernelParameters.
        let cutter = [radius, radius, 0., 0., 0.];
        Self::for_cutter(triangles, order, u32::from(ball), cutter, base, guard)
    }

    /// Radius, tip, tangent, join and slope of parallel_start, in that order.
    pub fn for_cutter(
        triangles: &[[Point; 3]],
        order: Vec<u32>,
        kind: u32,
        [radius, tip, tangent, join_z, slope]: [f64; 5],
        base: f64,
        guard: f64,
    ) -> Option<Self> {
        let n = triangles.len();
        if !(1..=2_000_000).contains(&n)
            || order.len() != n
            || !triangles.iter().flatten().flatten().all(|v| v.is_finite())
            || ![radius, tip, tangent, join_z, slope, base, guard]
                .iter()
                .all(|v| v.is_finite())
            || radius <= 0.
            || kind > 2
            || (kind == 2 && slope <= 0.)
            || guard < 0.
        {
            return None;
        }
        let mut seen = vec![false; n];
        for &id in &order {
            if std::mem::replace(seen.get_mut(id as usize)?, true) {
                return None;
            }
        }
        let tool = Tool {
            kind,
            radius,
            tip,
            tangent,
            join_z,
            slope,
        };
        let mut tree = Tree {
            tool,
            base,
            guard,
            facets: triangles.iter().map(|&p| Facet::new(p, tool)).collect(),
            order,
            nodes: Vec::with_capacity(n / 2 + 1),
        };
        tree.build(0, n);
        Some(Self(tree))
    }

    pub fn violation(&self, a: Point, b: Point) -> Option<(f64, u32)> {
        if !a.into_iter().chain(b).all(f64::is_finite) {
            return None;
        }
        let low = a[2].min(b[2]);
        let mut query = Query {
            a,
            b,
            area: Bounds::between(a, b),
            moving: true,
            low,
            best: Hit {
                height: (self.0.base + self.0.guard - low).max(-1e-7),
                witness: None,
            },
            facets: 0,
            edges: 0,
            budget: f64::INFINITY,
        };
        self.0.visit(0, &mut query);
        query
            .best
            .height
            .is_finite()
            .then_some((query.best.height, query.facets))
    }
}

#[cfg(all(test, feature = "rust-xy"))]
#[test]
fn xy_sweep_rejects_bad_footprint_order_and_coordinates() {
    let triangle = [[0., 0., 0.], [1., 0., 0.], [1., 1., 0.]];
    let build = |ids, r| SweepReader::new(&[triangle, triangle], ids, true, r, -5., 0.004);
    for ids in [vec![], vec![0], vec![1, 1], vec![0, 2]] {
        assert!(build(ids, 2.).is_none());
    }
    for radius in [0., -1., f64::NAN, f64::INFINITY] {
        assert!(build(vec![0, 1], radius).is_none());
    }
    let valid = build(vec![0, 1], 2.).unwrap();
    let origin = [0.; 3];
    for invalid in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
        let bad = [invalid, 0., 0.];
        assert!(valid.violation(bad, origin).is_none());
        assert!(valid.violation(origin, bad).is_none());
        assert!(
            SweepReader::new(&[[bad, origin, origin]], vec![0], true, 1., -5., 0.004).is_none()
        );
    }
    assert!(valid.violation(origin, origin).unwrap().0 > 0.);
    assert!(valid.violation([0., 0., 5.], [1., 1., 5.]).unwrap().0 <= 0.);
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
