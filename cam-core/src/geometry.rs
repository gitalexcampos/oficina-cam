//! Per-height projection of the mesh for flat-cutter roughing.
//! Each live level owns an independent index, including the previous plane
//! consulted during step-ups. Only clipped XY polygons survive ingestion.
use std::cell::RefCell;

type Point = [f64; 2];
const MAX_FACES: usize = 200_000;
const CHUNK: usize = 1024;
const INF: f64 = f64::INFINITY;

#[inline]
fn sub(a: Point, b: Point) -> Point {
    [a[0] - b[0], a[1] - b[1]]
}
#[inline]
fn cross(a: Point, b: Point) -> f64 {
    a[0] * b[1] - a[1] * b[0]
}
#[inline]
fn dot(a: Point, b: Point) -> f64 {
    a[0] * b[0] + a[1] * b[1]
}
#[inline]
fn norm2(v: Point) -> f64 {
    dot(v, v)
}
#[inline]
fn projection(v: Point, axis: Point) -> f64 {
    let den = norm2(axis);
    if den == 0. {
        0.
    } else {
        (dot(v, axis) / den).clamp(0., 1.)
    }
}

#[derive(Clone, Copy)]
struct Bounds {
    lo: Point,
    hi: Point,
}
impl Bounds {
    fn empty() -> Self {
        Self {
            lo: [INF; 2],
            hi: [-INF; 2],
        }
    }
    fn extend(&mut self, p: Point) {
        for (i, x) in p.into_iter().enumerate() {
            self.lo[i] = self.lo[i].min(x);
            self.hi[i] = self.hi[i].max(x);
        }
    }
    #[inline]
    fn gap(&self, b: &Bounds) -> f64 {
        let d = |i: usize| (self.lo[i] - b.hi[i]).max(b.lo[i] - self.hi[i]).max(0.);
        norm2([d(0), d(1)])
    }
}

struct Face {
    vertices: [Point; 4],
    len: usize,
    bounds: Bounds,
    area: f64,
}
impl Face {
    fn push(&mut self, p: Point) {
        if self.len == 0 || self.vertices[self.len - 1] != p {
            self.bounds.extend(p);
            self.vertices[self.len] = p;
            self.len += 1;
        }
    }
    fn clip(t: &[f64; 9], z: f64) -> Option<Self> {
        // A floor exactly at the programmed height is machinable.
        if t[2].max(t[5]).max(t[8]) <= z + 1e-9 {
            return None;
        }
        let mut f = Self {
            vertices: [[0.; 2]; 4],
            len: 0,
            bounds: Bounds::empty(),
            area: 0.,
        };
        for (i, j) in [(0, 3), (3, 6), (6, 0)] {
            let inside = t[i + 2] >= z;
            if inside {
                f.push([t[i], t[i + 1]])
            }
            if inside != (t[j + 2] >= z) {
                let a = (z - t[i + 2]) / (t[j + 2] - t[i + 2]);
                f.push([
                    t[i] + a * (t[j] - t[i]),
                    t[i + 1] + a * (t[j + 1] - t[i + 1]),
                ]);
            }
        }
        if f.len == 0 {
            return None;
        }
        if f.len > 1 && f.vertices[0] == f.vertices[f.len - 1] {
            f.len -= 1
        }
        let a = f.vertices[0];
        for i in 1..f.len - 1 {
            f.area += cross(sub(f.vertices[i], a), sub(f.vertices[i + 1], a))
        }
        Some(f)
    }
    #[inline]
    fn edges(&self) -> impl Iterator<Item = (Point, Point)> + '_ {
        let v = &self.vertices[..self.len];
        v.iter()
            .copied()
            .zip(v[1..].iter().copied().chain(std::iter::once(v[0])))
    }
    fn nearest(&self, p: Point) -> (f64, Point) {
        if self.area != 0.
            && self
                .edges()
                .all(|(a, b)| self.area.signum() * cross(sub(b, a), sub(p, a)) >= 0.)
        {
            return (0., p);
        }
        let mut best = (INF, [0.; 2]);
        for (a, b) in self.edges() {
            let axis = sub(b, a);
            let t = projection(sub(p, a), axis);
            let q = [a[0] + t * axis[0], a[1] + t * axis[1]];
            let d = norm2(sub(p, q));
            if d < best.0 {
                best = (d, q)
            }
        }
        best
    }
    fn segment(&self, a: Point, b: Point) -> f64 {
        let mut best = self.nearest(a).0.min(self.nearest(b).0);
        if best == 0. {
            return 0.;
        }
        for (c, d) in self.edges() {
            best = best.min(segment_gap(a, b, c, d));
            if best == 0. {
                break;
            }
        }
        best
    }
}

// Keep the order of operations used by the reference. Projecting the point
// first and subtracting afterwards can change an exact contact by one ULP.
#[inline]
fn line_gap(p: Point, a: Point, b: Point) -> f64 {
    let v = sub(p, a);
    let u = sub(b, a);
    let t = projection(v, u);
    norm2([v[0] - t * u[0], v[1] - t * u[1]])
}
fn segment_gap(a: Point, b: Point, c: Point, d: Point) -> f64 {
    let (u, v, q) = (sub(b, a), sub(d, c), sub(c, a));
    let den = cross(u, v);
    if den != 0. {
        let t = cross(q, v) / den;
        let s = cross(q, u) / den;
        if (0.0..=1.0).contains(&t) && (0.0..=1.0).contains(&s) {
            return 0.;
        }
    }
    line_gap(a, c, d)
        .min(line_gap(b, c, d))
        .min(line_gap(c, a, b))
        .min(line_gap(d, a, b))
}

enum Children {
    Leaf(usize, usize),
    Branch(usize, usize),
}
struct Node {
    bounds: Bounds,
    children: Children,
}

#[derive(Default)]
struct Index {
    faces: Vec<Face>,
    ids: Vec<u32>,
    nodes: Vec<Node>,
    leaves: usize,
}
impl Index {
    fn build(&mut self, start: usize, end: usize) -> usize {
        let mut b = Bounds::empty();
        let ids = &mut self.ids[start..end];
        let faces = &self.faces;
        for &id in ids.iter() {
            let f = &faces[id as usize];
            b.extend(f.bounds.lo);
            b.extend(f.bounds.hi);
        }
        let index = self.nodes.len();
        self.nodes.push(Node {
            bounds: b,
            children: Children::Leaf(start, end),
        });
        if ids.len() <= 8 {
            self.leaves += 1;
            return index;
        }
        let axis = usize::from(b.hi[0] - b.lo[0] < b.hi[1] - b.lo[1]);
        let key = |id: u32| {
            let f = &faces[id as usize];
            f.bounds.lo[axis] + f.bounds.hi[axis]
        };
        // Stable within each parent. Reordering ties can select another
        // nearest point and change the subsequent toolpath.
        ids.sort_by(|&a, &b| key(a).partial_cmp(&key(b)).unwrap());
        let mid = (start + end) / 2;
        let left = self.build(start, mid);
        let right = self.build(mid, end);
        self.nodes[index].children = Children::Branch(left, right);
        index
    }

    // The depth is at most 15 splits for 200k faces and eight per leaf.
    // Store lower bounds on the stack and visit the right branch first on ties.
    fn search<const SEGMENT: bool>(
        &self,
        a: Point,
        b: Point,
        budget: u32,
        stop_below: f64,
    ) -> [f64; 4] {
        let mut checks = 0;
        let mut nearest = [0.; 2];
        let mut best = INF;
        if self.nodes.is_empty() {
            return [INF, 0., 0., 0.];
        }
        let mut bounds = Bounds { lo: a, hi: a };
        if SEGMENT {
            bounds.extend(b)
        }
        let mut stack = [(0usize, 0.0); 20];
        let mut len = 1;
        // A boolean collision request only needs to visit boxes closer
        // than the required clearance. Exact-distance queries have no cap.
        let cap = if stop_below > 0. {
            // The projected endpoint of a long chord can lose a few ULPs
            // through subtraction. Allow for the full 3000 mm model span
            // in this broad phase only. The final comparison stays strict.
            let padded = stop_below + 1e-9;
            padded * padded * (1. + 1e-12)
        } else {
            INF
        };
        while len > 0 {
            len -= 1;
            let (k, lower) = stack[len];
            if lower >= best || lower > cap {
                continue;
            }
            match self.nodes[k].children {
                Children::Branch(l, r) => {
                    let x = bounds.gap(&self.nodes[l].bounds);
                    let y = bounds.gap(&self.nodes[r].bounds);
                    let (far, near) = if x < y {
                        ((r, y), (l, x))
                    } else {
                        ((l, x), (r, y))
                    };
                    if far.1 < best && far.1 <= cap {
                        stack[len] = far;
                        len += 1
                    }
                    if near.1 < best && near.1 <= cap {
                        stack[len] = near;
                        len += 1
                    }
                }
                Children::Leaf(start, end) => {
                    for &id in &self.ids[start..end] {
                        let face = &self.faces[id as usize];
                        let bound = bounds.gap(&face.bounds);
                        if bound >= best || bound > cap {
                            continue;
                        }
                        checks += 1;
                        if checks > budget {
                            return [f64::NAN, 0., 0., checks as f64];
                        }
                        let (d, q) = if SEGMENT {
                            (face.segment(a, b), a)
                        } else {
                            face.nearest(a)
                        };
                        if d < best {
                            best = d;
                            nearest = q;
                            if best == 0. || (stop_below > 0. && d.sqrt() < stop_below) {
                                return [best.sqrt(), q[0], q[1], checks as f64];
                            }
                        }
                    }
                }
            }
        }
        [best.sqrt(), nearest[0], nearest[1], checks as f64]
    }
}

struct Level {
    z: f64,
    buffer: Vec<[f64; 9]>,
    index: Index,
    result: [f64; 4],
}
thread_local! {
    static LEVEL: RefCell<Level> = RefCell::new(Level{
        z:0.,buffer:vec![[0.;9];CHUNK],index:Index::default(),result:[0.;4]
    });
}

// One module instance per level. A bounded staging buffer avoids an entire
// duplicate source mesh in linear memory. Reacquire JS views after growth.
#[no_mangle]
pub extern "C" fn geometry_start(z: f64) -> *mut [f64; 9] {
    LEVEL.with_borrow_mut(|s| {
        s.z = z;
        s.index = Index::default();
        s.buffer.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn geometry_append(n: usize) -> bool {
    LEVEL.with_borrow_mut(|s| {
        for t in &s.buffer[..n] {
            if let Some(face) = Face::clip(t, s.z) {
                if s.index.faces.len() == MAX_FACES {
                    return false;
                }
                s.index.faces.push(face)
            }
        }
        true
    })
}
#[no_mangle]
pub extern "C" fn geometry_finish() -> *const f64 {
    LEVEL.with_borrow_mut(|s| {
        let idx = &mut s.index;
        let n = idx.faces.len();
        idx.ids = (0..n as u32).collect();
        if n > 0 {
            idx.build(0, n);
        }
        s.result = [n as f64, idx.nodes.len() as f64, idx.leaves as f64, 0.];
        s.result.as_ptr()
    })
}
#[no_mangle]
pub extern "C" fn geometry_point(x: f64, y: f64, budget: u32) {
    LEVEL.with_borrow_mut(|s| s.result = s.index.search::<false>([x, y], [x, y], budget, 0.))
}
#[no_mangle]
pub extern "C" fn geometry_segment(x: f64, y: f64, bx: f64, by: f64, budget: u32, stop_below: f64) {
    LEVEL.with_borrow_mut(|s| {
        s.result = s.index.search::<true>([x, y], [bx, by], budget, stop_below)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clip_floor_and_slope() {
        let floor = [0., 0., -5., 10., 0., -5., 0., 10., -5.];
        assert!(Face::clip(&floor, -5. - 1e-9).is_none());
        assert!(Face::clip(&floor, -5. - 2e-9).is_some());
        let slope = Face::clip(&[0., 0., 0., 10., 0., 0., 0., 10., -10.], -5.).unwrap();
        assert_eq!(slope.len, 4);
        assert_eq!(slope.nearest([1., 7.]), (4., [1., 5.]));
        assert_eq!(slope.segment([-3., 4.], [8., 4.]), 0.);
    }

    #[test]
    fn vertical_wall_and_point() {
        let wall = Face::clip(&[3., 0., 0., 3., 5., 0., 3., 5., -8.], -4.).unwrap();
        assert_eq!(wall.area, 0.);
        assert_eq!(wall.segment([2., -1.], [2., 8.]), 1.);
        assert_eq!(wall.segment([3., 1.], [3., 3.]), 0.);
        let point = Face::clip(&[2., 4., -8., 2., 4., 0., 2., 4., -6.], -5.).unwrap();
        assert_eq!(point.len, 1);
        assert_eq!(point.segment([5., 4.], [5., 4.]), 9.);
    }

    #[test]
    fn crosses_even_with_both_ends_clear() {
        let mut index = Index::default();
        for i in 0..32 {
            let x = i as f64 * 5.;
            index
                .faces
                .push(Face::clip(&[x, 1., 0., x, 3., 0., x, 1., -1.], -2.).unwrap());
            index.ids.push(i);
        }
        index.build(0, 32);
        assert_eq!(index.search::<true>([-1., 2.], [156., 2.], 100, 0.1)[0], 0.);
        assert!(index.search::<false>([0., 1.], [0., 1.], 0, 0.)[0].is_nan());
        assert_eq!(index.search::<true>([-5., 2.], [-2., 2.], 100, 0.)[0], 2.);
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
