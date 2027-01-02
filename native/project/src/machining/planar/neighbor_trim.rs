//! P24 lot 2B. Proposes another tip for an external pair and decides nothing.
//! A line across the line of centers cuts the polygon where 3 um to the own
//! profile and 1.5 um to the neighbor hold together. No margin changes.
//! The caller proves the complete motion again and refuses on any doubt.
use super::*;
use std::collections::HashMap;

type Key = (u64, u64);

fn key(q: Point) -> Key {
    (q[0].to_bits(), q[1].to_bits())
}

fn nudge(v: f64, steps: i64) -> f64 {
    if v == 0. {
        return v;
    }
    f64::from_bits(v.to_bits().wrapping_add_signed(steps))
}

/// Line of centers seen from one profile.
struct Axis<'a> {
    q: &'a Request,
    plane: &'a Plane,
    own: usize,
    along: Point,
    low: f64,
    high: f64,
    wall: Integer,
    near: Integer,
    scale: Integer,
}

impl<'a> Axis<'a> {
    fn new(q: &'a Request, plane: &'a Plane, own: usize) -> Option<Self> {
        let other = 1 - own;
        let (a, b) = (q.centers[own], q.centers[other]);
        let d = [b[0] - a[0], b[1] - a[1]];
        let length = distance(a, b);
        let axis = delta(plane.centers[other], plane.centers[own]);
        let square = dot(axis, axis)?;
        let base = plane.radii[own];
        let scale = super::square(1_000_000)?;
        // Picometres of the own margin, in millimetres.
        let margin = plane.own[0] as f64 * 1e-9;
        Some(Self {
            q,
            plane,
            own,
            along: [d[0] / length, d[1] / length],
            low: q.radii[own] + q.cutter + margin,
            high: length - q.radii[other] - q.cutter - 0.0015,
            wall: plane.limit(plane.radii[other], NEIGHBOR)?.mul(square)?,
            near: plane.limit(base, plane.own[0])?.mul(square)?,
            scale,
        })
    }

    fn height(&self, q: Point) -> f64 {
        let c = self.q.centers[self.own];
        (q[0] - c[0]) * self.along[0] + (q[1] - c[1]) * self.along[1]
    }

    fn side(&self, q: Point) -> f64 {
        let c = self.q.centers[self.own];
        (q[1] - c[1]) * self.along[0] - (q[0] - c[0]) * self.along[1]
    }

    fn point(&self, height: f64, side: f64) -> Point {
        let (c, [x, y]) = (self.q.centers[self.own], self.along);
        [c[0] + height * x + side * -y, c[1] + height * y + side * x]
    }

    fn vertex(&self, q: Point) -> Option<Vertex> {
        let o = [exact(self.q.origin[0])?, exact(self.q.origin[1])?];
        Some(delta([exact(q[0])?, exact(q[1])?], o))
    }

    fn beyond(&self, t: Integer, limit: Integer) -> Option<bool> {
        Some(t.sign() > 0 && !t.mul(t)?.mul(self.scale)?.magnitude_lt(limit))
    }

    /// Clear of the neighbor, as stored or as the program is emitted.
    fn clear(&self, q: Point, rounded: bool) -> Option<bool> {
        let v = if rounded {
            let [x, y, _] = self.q.work([q[0], q[1], self.q.origin[2]])?;
            [i128::from(x) * UNIT, i128::from(y) * UNIT]
        } else {
            self.vertex(q)?
        };
        let [own, other] = [self.own, 1 - self.own].map(|i| self.plane.centers[i]);
        self.beyond(dot(delta(other, v), delta(other, own))?, self.wall)
    }

    fn covers(&self, q: Point) -> Option<bool> {
        let [own, other] = [self.own, 1 - self.own].map(|i| self.plane.centers[i]);
        let v = delta(self.vertex(q)?, own);
        self.beyond(dot(v, delta(other, own))?, self.near)
    }

    /// A stored position near `q` which meets every limit.
    fn strip(&self, q: Point) -> Option<Point> {
        const STEPS: [i64; 5] = [0, 1, -1, 2, -2];
        for a in STEPS {
            for b in STEPS {
                let z = [nudge(q[0], a), nudge(q[1], b)];
                if self.clear(z, false)? && self.covers(z)? && self.clear(z, true)? {
                    return Some(z);
                }
            }
        }
        None
    }

    fn capped(&self, q: Point) -> Option<bool> {
        Some(self.height(q) > (self.low + self.high) / 2. || !self.clear(q, false)?)
    }

    /// Same height over the line, with the least lateral displacement.
    fn lower(&self, q: Point) -> Option<Point> {
        let side = self.side(q);
        for k in 0..=80 {
            let shift = f64::from((k + 1) / 2) * 0.000_25 * if k % 2 == 1 { 1. } else { -1. };
            for f in [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95] {
                let height = self.low + (self.high - self.low) * f;
                if let Some(z) = self.strip(self.point(height, side + shift)) {
                    return Some(z);
                }
            }
        }
        None
    }

    /// Where a side of the polygon meets the line.
    fn meet(&self, a: Point, b: Point, below: Point) -> Option<Point> {
        let (from, to) = (self.height(a), self.height(b));
        for k in 0..=60 {
            let half = f64::from((k + 1) / 2);
            let f = if k % 2 == 1 { 30. + half } else { 30. - half };
            let height = self.low + (self.high - self.low) * f / 60.;
            let t = (height - from) / (to - from);
            if !(0.0..=1.).contains(&t) {
                continue;
            }
            if let Some(z) = self.strip([0, 1].map(|i| a[i] + t * (b[i] - a[i]))) {
                return Some(z);
            }
        }
        self.beside(a, b, below)
    }

    /// Without room to vary the height, the crossing moves along the line.
    /// The side down to `below` keeps every margin, before and after rounding.
    fn beside(&self, a: Point, b: Point, below: Point) -> Option<Point> {
        let (from, to) = (self.height(a), self.height(b));
        let height = (self.low + self.high) / 2.;
        let t = (height - from) / (to - from);
        let side = self.side([0, 1].map(|i| a[i] + t * (b[i] - a[i])));
        (1..=80).find_map(|k| {
            let shift = f64::from((k + 1) / 2) * 0.000_25 * if k % 2 == 1 { 1. } else { -1. };
            let z = self.strip(self.point(height, side + shift))?;
            let holds = [false, true]
                .into_iter()
                .all(|rounded| self.proven(below, z, rounded));
            holds.then_some(z)
        })
    }

    fn proven(&self, a: Point, b: Point, rounded: bool) -> bool {
        let place = |q: Point| {
            if !rounded {
                return self.vertex(q);
            }
            let [x, y, _] = self.q.work([q[0], q[1], self.q.origin[2]])?;
            Some([x, y].map(|v| i128::from(v) * UNIT))
        };
        let (Some(a), Some(b)) = (place(a), place(b)) else {
            return false;
        };
        self.plane.check(&[a, b], self.own, rounded).is_ok()
    }

    /// Below the line, but emitted past it. Slides along its own side.
    fn slide(&self, q: Point, near: Point) -> Option<Point> {
        for k in 1..500 {
            let t = f64::from(k) * 0.002;
            let z = [0, 1].map(|i| q[i] + t * (near[i] - q[i]));
            if self.clear(z, false)? && self.clear(z, true)? {
                return Some(z);
            }
        }
        None
    }
}

/// Repeated positions of every layer receive the same replacement.
#[derive(Default)]
struct Tip {
    points: HashMap<Key, Point>,
    crossings: HashMap<(Key, Key), Point>,
}

impl Tip {
    fn place(&mut self, axis: &Axis, row: &[Pose], i: usize) -> Option<Point> {
        let q = [row[i][0], row[i][1]];
        if let Some(&z) = self.points.get(&key(q)) {
            return Some(z);
        }
        let z = if axis.capped(q)? {
            axis.lower(q)?
        } else if axis.clear(q, true)? {
            q
        } else {
            let sides = [i.checked_sub(1), Some(i + 1)];
            let near = sides
                .into_iter()
                .flatten()
                .filter_map(|k| row.get(k).map(|p| [p[0], p[1]]))
                .min_by(|a, b| axis.height(*a).total_cmp(&axis.height(*b)))?;
            axis.slide(q, near)?
        };
        self.points.insert(key(q), z);
        Some(z)
    }

    fn cross(&mut self, axis: &Axis, a: Point, b: Point) -> Option<Point> {
        let (a, b) = if key(a) < key(b) { (a, b) } else { (b, a) };
        let id = (key(a), key(b));
        if let Some(&z) = self.crossings.get(&id) {
            return Some(z);
        }
        let below = if axis.capped(a)? { b } else { a };
        let below = self.points.get(&key(below)).copied()?;
        let z = axis.meet(a, b, below)?;
        self.crossings.insert(id, z);
        Some(z)
    }

    fn row(&mut self, axis: &Axis, row: &[Pose]) -> Option<Vec<Pose>> {
        let mut out: Vec<Pose> = Vec::with_capacity(row.len() + 4);
        for (i, p) in row.iter().enumerate() {
            let q = [p[0], p[1]];
            let z = self.place(axis, row, i)?;
            if i > 0 {
                let last = row[i - 1];
                let a = [last[0], last[1]];
                if axis.capped(a)? != axis.capped(q)? {
                    let x = self.cross(axis, a, q)?;
                    let t = (distance(x, a) / distance(q, a)).min(1.);
                    out.push([x[0], x[1], last[2] + t * (p[2] - last[2])]);
                }
            }
            out.push([z[0], z[1], p[2]]);
        }
        Some(out)
    }
}

/// A new side may be too short for the height that it loses in the program.
/// It falls only whole units within the slope and the next sides recover it.
/// A ramp which cannot end at its own level has no room for another tip.
pub(super) fn ease(q: &Request, steps: &Steps, slope: f64, row: &mut [Pose]) -> Proof<()> {
    let end = row[row.len() - 1][2];
    for k in 1..row.len() {
        let (a, b) = (row[k - 1], row[k]);
        let (from, to) = (sure(q.work(a))?, sure(q.work(b))?);
        let short = a[2] - b[2] > slope * run(a, b);
        if !short && (steps.contains(&(from, to)) || gentle(slope, from, to)) {
            continue;
        }
        let advance = distance(flat(from), flat(to)).min(run(a, b));
        row[k][2] = a[2] - (slope * advance * 1000.).floor() / 1000.;
    }
    require(row[row.len() - 1][2] == end, Doubt::Ramp)
}

pub(super) fn propose(q: &Request, paths: &Paths, cancelled: &dyn Fn() -> bool) -> Proof<Paths> {
    let plane = sure(Plane::new(q))?;
    let mut out = paths.clone();
    let half = 2 * q.levels.len();
    for own in 0..2 {
        let axis = sure(Axis::new(q, &plane, own))?;
        let mut tip = Tip::default();
        for i in own * half..(own + 1) * half {
            require(!cancelled(), Doubt::Cancelled)?;
            let mut row = sure(tip.row(&axis, &paths.rows[i]))?;
            if i % 2 == 0 {
                let before = emitted(q, &paths.rows[i])?;
                let steps = before.windows(2).map(|ab| (ab[0], ab[1])).collect();
                ease(q, &steps, q.slope, &mut row)?;
            }
            if out.ends[i] > 0 {
                out.ends[i] = row.len() - 1;
            }
            out.rows[i] = row;
        }
    }
    Ok(out)
}
