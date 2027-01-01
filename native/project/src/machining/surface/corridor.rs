//! P31, bounded query contract for an open rectangular floor. A clipped facet
//! must lie in one of the three closed exterior half-planes. Each bank must
//! have an actual projected edge spanning its entire length. No union API.
use super::*;

type XY = [f64; 2];

#[derive(Clone, Copy)]
struct Box2 {
    low: XY,
    high: XY,
}

impl Box2 {
    fn new(points: &[XY]) -> Self {
        Self {
            low: std::array::from_fn(|i| points.iter().map(|p| p[i]).fold(f64::INFINITY, f64::min)),
            high: std::array::from_fn(|i| {
                points
                    .iter()
                    .map(|p| p[i])
                    .fold(f64::NEG_INFINITY, f64::max)
            }),
        }
    }

    fn gap(self, other: Self) -> f64 {
        let gap = |i: usize| {
            (self.low[i] - other.high[i])
                .max(0.)
                .max(other.low[i] - self.high[i])
        };
        gap(0) * gap(0) + gap(1) * gap(1)
    }
}

struct Face {
    bounds: Box2,
    points: Vec<XY>,
}

struct Branch {
    bounds: Box2,
    children: Option<Box<[Branch; 2]>>,
    faces: Vec<Face>,
}

fn edges(points: &[XY]) -> impl Iterator<Item = (XY, XY)> + '_ {
    points
        .iter()
        .copied()
        .zip(points.iter().copied().cycle().skip(1))
}

fn delta(a: XY, b: XY) -> XY {
    [a[0] - b[0], a[1] - b[1]]
}

fn dot(a: XY, b: XY) -> f64 {
    a[0] * b[0] + a[1] * b[1]
}

fn project(p: XY, a: XY, b: XY) -> XY {
    let u = delta(b, a);
    let q = dot(u, u);
    let t = if q > 0. {
        (dot(delta(p, a), u) / q).clamp(0., 1.)
    } else {
        0.
    };
    [t * u[0], t * u[1]]
}

// Preserve both evaluation orders from adaptive-geometry.js. One computes
// the nearest point, the other projects an already translated difference.
fn squared(p: XY, a: XY, b: XY) -> f64 {
    let v = delta(delta(p, a), project(p, a, b));
    dot(v, v)
}

#[derive(Default)]
pub(super) struct Budget {
    pub(super) checks: usize,
    pub(super) queries: usize,
    pub(super) segments: usize,
    pub(super) nodes: usize,
    pub(super) leaves: usize,
    pub(super) active: usize,
}

struct Search {
    a: XY,
    b: Option<XY>,
    bounds: Box2,
    best: f64,
    nearest: XY,
}

impl Search {
    fn point(&mut self, p: XY, a: XY, b: XY) {
        let step = project(p, a, b);
        let hit = [a[0] + step[0], a[1] + step[1]];
        let v = delta(p, hit);
        let q = dot(v, v);
        if q < self.best {
            self.best = q;
            self.nearest = hit;
        }
    }

    fn test(&mut self, face: &Face) {
        // Both endpoints and the entire chord are strictly in the interior.
        // The half-plane proof excludes containment and all edge crossings.
        for (u, v) in edges(&face.points) {
            self.point(self.a, u, v);
            if let Some(b) = self.b {
                self.point(b, u, v);
                self.best = self
                    .best
                    .min(squared(self.a, u, v))
                    .min(squared(b, u, v))
                    .min(squared(u, self.a, b))
                    .min(squared(v, self.a, b));
            }
        }
    }
}

impl Branch {
    fn build(
        mut faces: Vec<Face>,
        budget: &mut Budget,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Self> {
        check(cancelled)?;
        budget.nodes += 1;
        let points: Vec<_> = faces
            .iter()
            .flat_map(|f| [f.bounds.low, f.bounds.high])
            .collect();
        let bounds = Box2::new(&points);
        let children = if faces.len() > 8 {
            let spans = delta(bounds.high, bounds.low);
            let axis = usize::from(spans[0] < spans[1]);
            let key = |f: &Face| f.bounds.low[axis] + f.bounds.high[axis];
            faces.sort_by(|a, b| key(a).partial_cmp(&key(b)).expect("bounded coordinates"));
            let right = faces.split_off(faces.len() / 2);
            let left = std::mem::take(&mut faces);
            Some(Box::new([
                Self::build(left, budget, cancelled)?,
                Self::build(right, budget, cancelled)?,
            ]))
        } else {
            budget.leaves += 1;
            None
        };
        Ok(Self {
            bounds,
            children,
            faces,
        })
    }

    fn visit(
        &self,
        s: &mut Search,
        budget: &mut Budget,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<()> {
        check(cancelled)?;
        if self.bounds.gap(s.bounds) >= s.best {
            return Ok(());
        }
        if let Some(pair) = &self.children {
            let first = usize::from(pair[0].bounds.gap(s.bounds) >= pair[1].bounds.gap(s.bounds));
            pair[first].visit(s, budget, cancelled)?;
            pair[1 - first].visit(s, budget, cancelled)?;
        }
        for face in &self.faces {
            if face.bounds.gap(s.bounds) >= s.best {
                continue;
            }
            if budget.checks >= 250_000_000 {
                return Err(OUTSIDE.into());
            }
            budget.checks += 1;
            s.test(face);
        }
        Ok(())
    }
}

pub(super) struct Corridor {
    floor: Box2,
    root: Branch,
}

impl Corridor {
    pub(super) fn new(
        faces: &[Value],
        [low, high]: [XY; 2],
        bottom: f64,
        cutoff: f64,
        budget: &mut Budget,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Self> {
        check(cancelled)?;
        if faces.len() > 256
            || !cutoff.is_finite()
            || cutoff < bottom
            || cutoff >= 0.
            || !(0. < low[0] && low[0] < high[0] && low[1] == 0. && high[1] > 0.)
        {
            return Err(OUTSIDE.into());
        }
        let mut walls = [false; 3];
        let mut active = Vec::new();
        for item in faces {
            check(cancelled)?;
            let source = triangle(item)?;
            if source.iter().flatten().any(|x| x.abs() > 1e5) {
                return Err(OUTSIDE.into());
            }
            if source.iter().all(|v| v[2] <= cutoff + 1e-9) {
                // Do not accept an unverified intrusion in the floor epsilon.
                if source.iter().any(|v| v[2] > cutoff) {
                    return Err(OUTSIDE.into());
                }
                continue;
            }
            let points = shapes::clip(source, cutoff);
            if points.is_empty() {
                return Err(OUTSIDE.into());
            }
            let bounds = Box2::new(&points);
            if !(bounds.high[0] <= low[0] || bounds.low[0] >= high[0] || bounds.low[1] >= high[1]) {
                return Err(OUTSIDE.into());
            }
            for (a, b) in edges(&points) {
                for (index, (axis, line)) in [(0, low[0]), (0, high[0]), (1, high[1])]
                    .into_iter()
                    .enumerate()
                {
                    let k = 1 - axis;
                    walls[index] |= a[axis] == line
                        && b[axis] == line
                        && a[k].min(b[k]) <= low[k]
                        && a[k].max(b[k]) >= high[k];
                }
            }
            active.push(Face { bounds, points });
        }
        if !walls.into_iter().all(|v| v) {
            return Err(OUTSIDE.into());
        }
        budget.active = active.len();
        budget.nodes = 0;
        budget.leaves = 0;
        Ok(Self {
            floor: Box2 { low, high },
            root: Branch::build(active, budget, cancelled)?,
        })
    }

    pub(super) fn margin(&self, p: XY) -> Checked<f64> {
        let f = self.floor;
        if !(f.low[0] < p[0] && p[0] < f.high[0] && f.low[1] < p[1] && p[1] < f.high[1]) {
            return Err(OUTSIDE.into());
        }
        Ok((p[0] - f.low[0])
            .min(f.high[0] - p[0])
            .min(f.high[1] - p[1]))
    }

    pub(super) fn query(
        &self,
        a: XY,
        b: Option<XY>,
        budget: &mut Budget,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<(f64, XY)> {
        // Each wall gap is affine along the segment. Its minimum occurs
        // at an endpoint. Keep this independent bound separate from BVH ties.
        let end = b.unwrap_or(a);
        let bound = self.margin(a)?.min(self.margin(end)?);
        if budget.queries + budget.segments >= 20_000 {
            return Err(OUTSIDE.into());
        }
        if b.is_some() {
            budget.segments += 1;
        } else {
            budget.queries += 1;
        }
        let mut s = Search {
            a,
            b,
            bounds: Box2::new(&[a, end]),
            best: f64::INFINITY,
            nearest: [0.; 2],
        };
        self.root.visit(&mut s, budget, cancelled)?;
        let distance = s.best.sqrt();
        if !distance.is_finite() || (distance - bound).abs() > 8. * f64::EPSILON * bound.max(1.) {
            return Err(OUTSIDE.into());
        }
        Ok((distance, s.nearest))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const FLOOR: [XY; 2] = [[6., 0.], [14., 30.]];
    fn banks() -> Vec<Value> {
        vec![
            json!([6, 0, 0, 6, 30, 0, 0, 0, 0]),
            json!([14, 0, 0, 14, 30, 0, 20, 0, 0]),
            json!([6, 30, 0, 14, 30, 0, 6, 35, 0]),
            json!([6, 0, -3, 14, 30, -3, 6, 30, -3]),
        ]
    }

    #[test]
    fn closed_walls_and_floor() {
        let mut budget = Budget::default();
        let level = Corridor::new(&banks(), FLOOR, -3., -3., &mut budget, &|| false).unwrap();
        assert_eq!(
            level
                .query([10., 7.], None, &mut budget, &|| false)
                .unwrap(),
            (4., [6., 7.])
        );
        assert_eq!(
            level
                .query([10., 7.], Some([11., 29.]), &mut budget, &|| false)
                .unwrap()
                .0,
            1.
        );
        assert!(level
            .query([10., 7.], Some([15., 7.]), &mut budget, &|| false)
            .is_err());
        assert!(level
            .query([10., f64::NAN], None, &mut budget, &|| false)
            .is_err());
        assert!(Corridor::new(&banks(), FLOOR, -3., -3. - 2e-9, &mut budget, &|| false).is_err());
        assert_eq!(
            level
                .query([10., 7.], None, &mut budget, &|| true)
                .unwrap_err(),
            "cancelled"
        );
        budget.checks = 250_000_000;
        assert!(level
            .query([10., 7.], None, &mut budget, &|| false)
            .is_err());
    }

    #[test]
    fn fourth_edge_crossing_and_missing_wall() {
        let fails = |faces: &[Value]| {
            Corridor::new(faces, FLOOR, -3., -2., &mut Budget::default(), &|| false).is_err()
        };
        assert!(fails(&banks()[1..]));
        for face in [
            json!([9, 0, 0, 11, 0, 0, 10, 0, -2]),
            json!([3, 3, 0, 18, 2, 0, 4, 2, 0]),
        ] {
            let mut faces = banks();
            faces.push(face);
            assert!(fails(&faces));
        }
        let mut damaged = banks();
        damaged[0][4] = json!(29.999999999);
        assert!(fails(&damaged));
    }
}
