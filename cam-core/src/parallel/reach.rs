//! Tool accessibility shares the parallel surface contact solver. Reuse a
//! single index of the source STL, but rebuild the small contact tree for
//! each inflated/eroded component to preserve the exact visit budget.
use super::{hypot, Bounds, Facet, Hit, Node, Point, Query, Tool, Tree, INF};
use std::cell::RefCell;

const EPS: f64 = 1e-7;
const SOURCE_LEAF: usize = 12;
const CONTACT_LEAF: usize = 8;

fn dot(a: Point, b: Point) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

// Support of the original cutter along the downward facet normal. The tip
// alone cannot prove clearance for a conical cutter or a flat rim.
fn cutting_support(tool: Tool, flute: f64, normal: Point) -> f64 {
    let radial = hypot(normal[0], normal[1]);
    let z = -normal[2];
    if tool.kind == 0 {
        return tool.tip * radial + (z * flute).max(0.);
    }
    if z >= 0. {
        return tool.radius * radial + z * flute;
    }
    let cap = if tool.kind == 2 {
        tool.tangent
    } else {
        tool.tip
    };
    let r = cap.min(tool.tip * radial / hypot(radial, z));
    (radial * r + z * tool.offset(r)).max(radial * tool.radius + z * flute)
}

struct Source {
    points: [Point; 3],
    bounds: Bounds,
    normal: Point,
    high: f64,
    support: f64,
}
impl Source {
    fn new(vertices: [Point; 4], tool: Tool, flute: f64) -> Self {
        let [a, b, c, normal] = vertices;
        let mut bounds = Bounds::between(a, b);
        bounds.merge(Bounds::between(c, c));
        let high = dot(a, normal).max(dot(b, normal)).max(dot(c, normal));
        let support = cutting_support(tool, flute, normal);
        Self {
            points: [a, b, c],
            bounds,
            normal,
            high,
            support,
        }
    }
    fn below_plane(&self, plane: &Patch) -> bool {
        self.points.iter().all(|v| {
            let side = dot(
                std::array::from_fn(|i| v[i] - plane.center[i]),
                plane.normal,
            );
            if plane.normal[2] > 1e-10 {
                side <= 1e-9
            } else {
                side.abs() <= 1e-9
            }
        })
    }
    fn separated(&self, patch: &Patch) -> bool {
        if self.normal[2] <= 1e-10 {
            return false;
        }
        let mut low = INF;
        for v in patch.points {
            let p = std::array::from_fn(|i| v[i] + patch.offset[i]);
            low = low.min(dot(p, self.normal));
        }
        low - self.support >= self.high - 1e-9
    }
}

#[derive(Default)]
#[repr(C)]
struct Patch {
    center: Point,
    normal: Point,
    offset: Point,
    points: [Point; 3],
}

struct Reach {
    original: Tool,
    flute: f64,
    input: Vec<[Point; 4]>,
    source: Vec<Source>,
    nodes: Vec<Node>,
    patch: Patch,
    pose: Point,
    contact: Tree,
    extents: Vec<[f64; 4]>,
    checks: u32,
}

impl Reach {
    // The host already ordered the source with the original stable comparator.
    fn build(&mut self, begin: usize, end: usize) -> usize {
        let id = self.nodes.len();
        let mut bounds = self.source[begin].bounds;
        self.nodes.push(Node {
            bounds,
            begin,
            end,
            right: 0,
        });
        if end - begin <= SOURCE_LEAF {
            for f in &self.source[begin + 1..end] {
                bounds.merge(f.bounds);
            }
        } else {
            let mid = begin + (end - begin) / 2;
            let left = self.build(begin, mid);
            let right = self.build(mid, end);
            bounds = self.nodes[left].bounds;
            bounds.merge(self.nodes[right].bounds);
            self.nodes[id].right = right;
        }
        self.nodes[id].bounds = bounds;
        id
    }
    fn nearby(&self, b: Bounds) -> bool {
        let [x, y, z] = self.pose;
        let r = self.contact.tool.radius + EPS;
        b.max_z >= z - EPS
            && b.min_x <= x + r
            && b.max_x >= x - r
            && b.min_y <= y + r
            && b.max_y >= y - r
    }
    fn collect(&mut self, id: usize, plane: bool, patch: bool) {
        let node = &self.nodes[id];
        if !self.nearby(node.bounds) {
            return;
        }
        if node.right != 0 {
            // The legacy LIFO traversal visits the right child first.
            self.collect(node.right, plane, patch);
            self.collect(id + 1, plane, patch);
            return;
        }
        for source in &self.source[node.begin..node.end] {
            if !self.nearby(source.bounds) {
                continue;
            }
            self.checks += 1;
            if (plane && source.below_plane(&self.patch))
                || (patch && source.separated(&self.patch))
            {
                continue;
            }
            self.contact
                .facets
                .push(Facet::new(source.points, self.contact.tool));
        }
    }
    fn resolve(&mut self) -> i32 {
        let n = self.contact.facets.len();
        if n == 0 {
            return (2 * self.checks) as i32;
        }
        self.contact.nodes.clear();
        self.contact.build(0, n);
        let mut query = Query {
            a: self.pose,
            b: self.pose,
            area: Bounds::between(self.pose, self.pose),
            moving: false,
            low: self.pose[2],
            best: Hit {
                height: self.contact.base,
                witness: None,
            },
            facets: 0,
            edges: 0,
            budget: INF,
        };
        self.contact.visit(0, &mut query);
        // One bit for collision, the rest for exact broad + narrow phase
        // counts. The two-million-facet input limit keeps this within i32.
        (2 * (self.checks + query.facets) + u32::from(query.best.height > self.pose[2] + EPS))
            as i32
    }
}

thread_local! {
    static REACH:RefCell<Option<Reach>>=const{RefCell::new(None)};
}
fn access<T>(f: impl FnOnce(&mut Reach) -> T) -> T {
    REACH.with_borrow_mut(|slot| f(slot.as_mut().unwrap()))
}

#[no_mangle]
pub extern "C" fn reach_init(
    n: usize,
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    flute: f64,
) -> *mut [Point; 4] {
    if n == 0 || n > 2_000_000 || kind > 2 {
        return std::ptr::null_mut();
    }
    let mut source = Vec::new();
    let mut nodes = Vec::new();
    if source.try_reserve_exact(n).is_err() || nodes.try_reserve_exact(n / 3 + 1).is_err() {
        return std::ptr::null_mut();
    }
    let original = Tool {
        kind,
        radius,
        tip,
        tangent,
        join_z,
        slope,
    };
    let mut input = vec![[[0.; 3]; 4]; n.min(1024)];
    let ptr = input.as_mut_ptr();
    REACH.with_borrow_mut(|slot| {
        *slot = Some(Reach {
            original,
            flute,
            input,
            source,
            nodes,
            pose: [0.; 3],
            patch: Patch::default(),
            checks: 0,
            contact: Tree {
                tool: original,
                base: 0.,
                guard: 0.,
                facets: vec![],
                order: vec![],
                nodes: vec![],
            },
            extents: vec![],
        })
    });
    ptr
}

#[no_mangle]
pub extern "C" fn reach_append(count: usize) {
    access(|r| {
        for &v in &r.input[..count] {
            r.source.push(Source::new(v, r.original, r.flute));
        }
    })
}
#[no_mangle]
pub extern "C" fn reach_build() -> *mut f64 {
    access(|r| {
        r.build(0, r.source.len());
        r.patch.center.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn reach_prepare(
    x: f64,
    y: f64,
    z: f64,
    base: f64,
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    plane: bool,
    patch: bool,
) -> i32 {
    access(|r| {
        r.pose = [x, y, z];
        r.contact.tool = Tool {
            kind,
            radius,
            tip,
            tangent,
            join_z,
            slope,
        };
        r.contact.base = base;
        r.checks = 0;
        r.contact.facets.clear();
        r.collect(0, plane, patch);
        let n = r.contact.facets.len();
        r.contact.order.clear();
        r.contact.order.extend(0..n as u32);
        if n <= CONTACT_LEAF {
            return r.resolve();
        }
        r.extents.clear();
        r.extents.extend(r.contact.facets.iter().map(|f| {
            let b = f.bounds;
            [b.min_x, b.max_x, b.min_y, b.max_y]
        }));
        // A negative return requests the original JS comparator only where
        // the candidate tree actually splits. A second call completes the query.
        -(n as i32)
    })
}
#[no_mangle]
pub extern "C" fn reach_extents() -> *const [f64; 4] {
    access(|r| r.extents.as_ptr())
}
#[no_mangle]
pub extern "C" fn reach_order() -> *mut u32 {
    access(|r| r.contact.order.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn reach_resolve() -> i32 {
    access(|r| r.resolve())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cylindrical_component_and_supporting_plane() {
        assert!(!reach_init(1, 0, 1., 1., 0., 0., 0., 5.).is_null());
        access(|r| r.input[0] = [[0., 0., 0.], [4., 0., 0.], [0., 4., 0.], [0., 0., 1.]]);
        reach_append(1);
        reach_build();
        access(|r| r.patch.normal = [0., 0., 1.]);
        let check = |z, plane| reach_prepare(1., 1., z, -10., 0, 1., 1., 0., 0., 0., plane, false);
        assert_eq!(check(-1., false), 5);
        assert_eq!(check(-1., true), 2);
        assert_eq!(check(1., false), 0);
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
