//! Assembly geometry in local coordinates. BVHs are indexed by orientation,
//! independent of translation. A movement envelope uses the same predicates
//! as a pair of projected solids, including zero-area projections of walls.
use super::{Bounds, Index, Point, Triangle, INF};
use std::cell::RefCell;

const EPS: f64 = 1e-7;
const MAX_COUNT: usize = 250_000;
const LEAF: usize = 6;
thread_local! {
    static SHAPES: RefCell<Vec<Index<3>>> = const {RefCell::new(Vec::new())};
    static MESH: RefCell<Vec<[f64;9]>> = const {RefCell::new(Vec::new())};
    static EXTENTS: RefCell<[f64;6]> = const {RefCell::new([0.;6])};
}

#[no_mangle]
pub extern "C" fn assembly_clear() {
    SHAPES.with(|s| s.borrow_mut().clear());
}

#[no_mangle]
pub extern "C" fn assembly_alloc(slot: usize, count: usize) -> usize {
    SHAPES.with(|s| {
        let mut shapes = s.borrow_mut();
        if slot >= 128 || slot > shapes.len() || count > MAX_COUNT {
            return 0;
        }
        if slot == shapes.len() {
            shapes.push(Index::default());
        }
        shapes[slot].allocate(count)
    })
}

// Spatial median matching Index::node's split. IDs are not exposed, so
// there is no witness order or stable tie to preserve when building a tree.
fn partition(data: &[Triangle], order: &mut [u32]) {
    if order.len() <= LEAF {
        return;
    }
    let mut bounds = Bounds::EMPTY;
    for &id in order.iter() {
        bounds.include(Bounds::points(&data[id as usize]));
    }
    let axis = usize::from(bounds.top - bounds.bottom > bounds.right - bounds.left);
    let key = |&id: &u32| {
        let t = &data[id as usize];
        t[0][axis] + t[1][axis] + t[2][axis]
    };
    let mid = order.len() / 2;
    order.select_nth_unstable_by(mid, |a, b| key(a).total_cmp(&key(b)));
    let (a, b) = order.split_at_mut(mid);
    partition(data, a);
    partition(data, b);
}

#[no_mangle]
pub extern "C" fn assembly_build(slot: usize) -> bool {
    SHAPES.with(|s| {
        let mut shapes = s.borrow_mut();
        let Some(tree) = shapes.get_mut(slot) else {
            return false;
        };
        if tree.data.is_empty() || tree.data.iter().flatten().flatten().any(|n| !n.is_finite()) {
            return false;
        }
        for (i, id) in tree.order.iter_mut().enumerate() {
            *id = i as u32;
        }
        partition(&tree.data, &mut tree.order);
        tree.build(LEAF);
        true
    })
}

#[inline]
fn close_to_edge([x, y]: Point, b: &Triangle, squared: f64) -> bool {
    for i in 0..3 {
        let [ax, ay] = b[i];
        let [bx, by] = b[(i + 1) % 3];
        let (u, v, dx, dy) = (x - ax, y - ay, bx - ax, by - ay);
        let length = dx * dx + dy * dy;
        let t = if length == 0. {
            0.
        } else {
            ((u * dx + v * dy) / length).clamp(0., 1.)
        };
        let (rx, ry) = (u - t * dx, v - t * dy);
        if rx * rx + ry * ry < squared {
            return true;
        }
    }
    false
}
#[inline]
fn thin([[x, y], [u, v], [p, q]]: Triangle) -> bool {
    (u - x) * (q - y) == (p - x) * (v - y)
}

#[inline]
fn project(t: &Triangle, x: f64, y: f64) -> (f64, f64) {
    let [u, v, w] = t.map(|[a, b]| a * x + b * y);
    (u.min(v).min(w), u.max(v).max(w))
}

// Both source arrays keep their original coordinates for edge directions.
// Offset only the vertices used for projection. This also matches the
// JS reference near a tangency after translating a part far from the origin.
fn overlap(a: &Triangle, b: &Triangle, [dx, dy]: Point, guard: f64) -> bool {
    let placed = b.map(|[x, y]| [x + dx, y + dy]);
    if guard <= 0. && (thin(*a) || thin(placed)) {
        return false;
    }
    let mut apart = false;
    for axis in 0..8 {
        let (x, y) = match axis {
            0 => (1., 0.),
            1 => (0., 1.),
            _ => {
                let row = if axis < 5 { a } else { b };
                let [x0, y0] = row[(axis - 2) % 3];
                let [x1, y1] = row[(axis - 1) % 3];
                let (x, y) = (y1 - y0, x0 - x1);
                let len = (x * x + y * y).sqrt();
                if len == 0. {
                    continue;
                }
                (x / len, y / len)
            }
        };
        let (a0, a1) = project(a, x, y);
        let (b0, b1) = project(&placed, x, y);
        if guard <= 0. {
            if a1.min(b1) - a0.max(b0) <= EPS {
                return false;
            }
        } else {
            let separation = (b0 - a1).max(a0 - b1);
            if separation >= guard {
                return false;
            }
            apart |= separation > 0.;
        }
    }
    if !apart {
        return true;
    }
    // A separating axis only bounds the distance at a corner. Test the
    // true Euclidean edge distance before rejecting that placement.
    let d2 = guard * guard;
    (0..3).any(|i| {
        close_to_edge([a[i][0] - dx, a[i][1] - dy], b, d2) || close_to_edge(placed[i], a, d2)
    })
}

#[inline]
fn nearby(a: Bounds, b: Bounds, [dx, dy]: Point, guard: f64) -> bool {
    a.right + guard >= b.left + dx
        && a.left - guard <= b.right + dx
        && a.top + guard >= b.bottom + dy
        && a.bottom - guard <= b.top + dy
}
fn conflict(a: &Index<3>, b: &Index<3>, i: usize, j: usize, offset: Point, guard: f64) -> bool {
    let (s, t) = (&a.nodes[i], &b.nodes[j]);
    if !nearby(s.bounds, t.bounds, offset, guard) {
        return false;
    }
    if let Some(children) = s.children {
        if t.children.is_none() || s.end - s.start >= t.end - t.start {
            return children
                .into_iter()
                .any(|k| conflict(a, b, k, j, offset, guard));
        }
    }
    if let Some(children) = t.children {
        return children
            .into_iter()
            .any(|k| conflict(a, b, i, k, offset, guard));
    }
    for &u in &a.order[s.start..s.end] {
        let u = u as usize;
        if !nearby(a.bounds[u], t.bounds, offset, guard) {
            continue;
        }
        for &v in &b.order[t.start..t.end] {
            let v = v as usize;
            if nearby(a.bounds[u], b.bounds[v], offset, guard)
                && overlap(&a.data[u], &b.data[v], offset, guard)
            {
                return true;
            }
        }
    }
    false
}

#[no_mangle]
pub extern "C" fn assembly_conflict(i: usize, j: usize, dx: f64, dy: f64, gap: f64) -> bool {
    SHAPES.with(|s| {
        let shapes = s.borrow();
        let (Some(a), Some(b)) = (shapes.get(i), shapes.get(j)) else {
            return true;
        };
        if a.nodes.is_empty() || b.nodes.is_empty() {
            return true;
        }
        conflict(a, b, a.root(), b.root(), [dx, dy], (gap - EPS).max(0.))
    })
}

#[no_mangle]
pub extern "C" fn assembly_sweep(
    id: usize,
    x: f64,
    y: f64,
    u: f64,
    v: f64,
    gap: f64,
    rapid: bool,
) -> bool {
    SHAPES.with(|s| {
        let shapes = s.borrow();
        let Some(tree) = shapes.get(id) else {
            return true;
        };
        if tree.nodes.is_empty() {
            return true;
        }
        let p = [x, y];
        let q = [u, v];
        let guard = (gap - EPS).max(0.);
        let dogleg = rapid && x != u && y != v;
        let a = [p, if dogleg { [u, y] } else { q }, q];
        let b = [p, q, [x, v]];
        let bounds = Bounds::points(&[p, q]);
        // Reuse the planar kernel's tree walker. A rapid covers its entire
        // bounding rectangle, including unknown axis arrival order.
        !tree.visit(tree.root(), bounds, guard, true, &mut |i| {
            let t = &tree.data[i];
            !(overlap(t, &a, [0., 0.], guard) || dogleg && overlap(t, &b, [0., 0.], guard))
        })
    })
}

#[no_mangle]
pub extern "C" fn assembly_mesh(count: usize) -> usize {
    MESH.with(|s| {
        if count == 0 || count > MAX_COUNT {
            return 0;
        }
        let mut m = s.borrow_mut();
        m.clear();
        if m.try_reserve_exact(count).is_err() {
            return 0;
        }
        m.resize(count, [0.; 9]);
        m.as_mut_ptr() as usize
    })
}

#[no_mangle]
pub extern "C" fn assembly_bounds(
    xx: f64,
    xy: f64,
    xz: f64,
    yx: f64,
    yy: f64,
    yz: f64,
    zx: f64,
    zy: f64,
    zz: f64,
) -> usize {
    let mut lo = [INF; 3];
    let mut hi = [-INF; 3];
    MESH.with(|s| {
        for t in s.borrow().iter() {
            for i in [0, 3, 6] {
                let (x, y, z) = (t[i], t[i + 1], t[i + 2]);
                let v = [
                    xx * x + xy * y + xz * z,
                    yx * x + yy * y + yz * z,
                    zx * x + zy * y + zz * z,
                ];
                for j in 0..3 {
                    // The import validator has already rejected non-finite
                    // coordinates. Avoid NaN handling in the innermost loop.
                    if v[j] < lo[j] {
                        lo[j] = v[j];
                    }
                    if v[j] > hi[j] {
                        hi[j] = v[j];
                    }
                }
            }
        }
    });
    EXTENTS.with(|s| {
        let mut bounds = s.borrow_mut();
        bounds[..3].copy_from_slice(&lo);
        bounds[3..].copy_from_slice(&hi);
        bounds.as_mut_ptr() as usize
    })
}

#[no_mangle]
pub extern "C" fn assembly_hit(
    xx: f64,
    yx: f64,
    zx: f64,
    xy: f64,
    yy: f64,
    zy: f64,
    xz: f64,
    yz: f64,
    zz: f64,
    ox: f64,
    oy: f64,
    oz: f64,
    scale: f64,
    x: f64,
    y: f64,
) -> f64 {
    MESH.with(|s| {
        let mut best = -INF;
        for t in s.borrow().iter() {
            let [a, b, c] = [0, 3, 6].map(|i| {
                let (x, y, z) = (t[i], t[i + 1], t[i + 2]);
                [
                    ox + scale * (x * xx + y * xy + z * xz),
                    oy + scale * (x * yx + y * yy + z * yz),
                    oz + x * zx + y * zy + z * zz,
                ]
            });
            let (ux, uy, vx, vy) = (b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]);
            let det = ux * vy - uy * vx;
            if det.abs() <= 1e-10 {
                continue;
            }
            let (dx, dy) = (x - a[0], y - a[1]);
            let u = (dx * vy - dy * vx) / det;
            let v = (dy * ux - dx * uy) / det;
            if u >= -1e-8 && v >= -1e-8 && u + v <= 1. + 1e-8 {
                best = best.max(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
            }
        }
        best
    })
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
