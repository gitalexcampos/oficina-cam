//! P24. Admits an external pair only after proving the whole motion.
//! B22 decisions of 2027-01-01: nominal DXF circles, 1.5 um to the neighbor
//! before and after rounding, 3 um to the own profile before rounding.
//! Expectations come from the request. Any doubt keeps the refusal.
use super::neighbor_diagnosis::{cross, delta, dot, Integer, Vertex};
use super::{distance, Origin, Paths, Point, Pose, Source, Value};
use crate::imports::trig;
use std::collections::HashSet;
use std::f64::consts::TAU;

#[path = "neighbor_request.rs"]
mod request;
#[path = "neighbor_trim.rs"]
mod trim;
use request::{Request, Tabs};

/// One micrometre. Every f64 coordinate read here is exact at this scale.
const UNIT: i128 = 1 << 72;
/// Picometres added to the radii that each limit already contains.
const NEIGHBOR: i128 = 1_500_000;
const OWN: [i128; 2] = [3_000_000, 2_292_893];
/// Own margin given up, before rounding only, by a pair whose exact distance
/// misses both margins by less than this. Decision of 2027-01-01. It covers
/// the binary64 error of the drawing. The neighbor margin stays whole.
const RESIDUE: i128 = 1;
/// Uncut stock. The 1 pm covers only the binary64 error of a raw vertex.
const EXCESS: [i128; 2] = [4_000_001, 4_707_108];
const MAX_POINTS: usize = 350_000;
/// Binary64 residue of a height or of a length, in millimetres. It is the
/// same for one segment, one turn and a whole ramp.
const RAMP: f64 = 1e-13;
/// Positions times tabs which one proof may visit.
const TAB_WORK: usize = 20_000_000;
/// Rapids cross this far above the stock, in program micrometres.
const CROSSING: i64 = 2;

type Grid = [i64; 3];
/// Steps of the reference program, by both ends.
type Steps = HashSet<(Grid, Grid)>;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum Doubt {
    Inconclusive,
    Cancelled,
    Domain,
    Neighbor { rounded: bool },
    Own { rounded: bool },
    Excess { rounded: bool },
    Rows,
    Link,
    Feed,
    Level,
    Ramp,
    Plunge,
    Fall,
    Lap,
    Tab,
}
type Proof<T> = Result<T, Doubt>;

impl Doubt {
    /// An interruption is never reported as an unsupported request.
    pub(super) fn message(self) -> &'static str {
        match self {
            Self::Cancelled => "cancelled",
            _ => super::UNSUPPORTED,
        }
    }
}

fn sure<T>(v: Option<T>) -> Proof<T> {
    v.ok_or(Doubt::Inconclusive)
}

fn require(holds: bool, doubt: Doubt) -> Proof<()> {
    if holds {
        Ok(())
    } else {
        Err(doubt)
    }
}

/// `Number(v.toFixed(3))` in whole micrometres, as the program is emitted.
fn grid(v: f64) -> Option<i64> {
    let x = v.abs();
    (0.0..=1e5).contains(&x).then(|| {
        let lower = (x * 1000.).floor();
        let up = x.mul_add(1000., -(lower + 0.5)) >= 0.;
        (lower + f64::from(up)).copysign(v) as i64
    })
}

fn exact(v: f64) -> Option<i128> {
    let scaled = v * UNIT as f64;
    (scaled.fract() == 0. && scaled.abs() < 2_f64.powi(89)).then(|| scaled as i128 * 1000)
}

fn ceil(z: f64, oz: f64) -> i64 {
    ((z - oz) * 1000. - 1e-8).ceil() as i64
}

fn square(v: i128) -> Option<Integer> {
    Integer::from(v).mul(Integer::from(v))
}

pub(super) fn admissible(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    sources: &[Source],
) -> bool {
    Request::read(input, origin, limits, sources).is_some()
}

#[derive(Clone, Copy, PartialEq)]
enum Kind {
    Rapid,
    Plunge,
}

struct Move {
    kind: Kind,
    a: Grid,
    b: Grid,
}

/// Rapids and plunges in the order of `ncMotionLines`. The rows of a profile
/// are one chain, where the program drops each repeated position. Feed moves
/// are the rows.
fn links(q: &Request, paths: &Paths, rows: &[Vec<Grid>]) -> Proof<Vec<Move>> {
    let safe = sure(q.height(q.safe))?;
    let mut out = Vec::new();
    let mut at = [rows[0][0][0], rows[0][0][1], safe];
    let mut go = |at: &mut Grid, b: Grid, kind| {
        if *at != b {
            out.push(Move { kind, a: *at, b });
        }
        *at = b;
    };
    for (i, row) in rows.iter().enumerate() {
        let start = paths.rows[i][0];
        let joined = i % (2 * q.levels.len()) != 0;
        require(paths.continuations[i] == joined, Doubt::Link)?;
        if joined {
            // Both rows were proven with the dropped position, so it is the
            // same one before rounding as well.
            let before = &paths.rows[i - 1];
            let end = before[before.len() - 1];
            let same = end.map(f64::to_bits) == start.map(f64::to_bits);
            require(same, Doubt::Link)?;
        } else {
            let (entry, retract) = (paths.entry[i], paths.retract[i]);
            let ordered = [start[2], entry, retract, q.safe].is_sorted();
            require(ordered, Doubt::Link)?;
            let (entry, retract) = (sure(q.height(entry))?, sure(q.height(retract))?);
            require(retract >= at[2], Doubt::Link)?;
            let (here, [x, y, _]) = (at, row[0]);
            go(&mut at, [here[0], here[1], retract], Kind::Rapid);
            go(&mut at, [x, y, retract], Kind::Rapid);
            go(&mut at, [x, y, entry], Kind::Rapid);
            go(&mut at, row[0], Kind::Plunge);
        }
        at = row[row.len() - 1];
    }
    let here = at;
    go(&mut at, [here[0], here[1], safe], Kind::Rapid);
    Ok(out)
}

/// Clear of the stock on every rapid, except a retraction in the own cut.
fn free(moves: &[Move], top: i64) -> bool {
    moves.iter().all(|m| match m.kind {
        Kind::Rapid if m.a[..2] != m.b[..2] => m.a[2].min(m.b[2]) >= top + CROSSING,
        Kind::Rapid => m.b[2] >= m.a[2] || m.b[2] >= top + CROSSING,
        Kind::Plunge => m.b[2] >= top,
    })
}

struct Plane {
    centers: [Vertex; 2],
    radii: [i128; 2],
    cutter: i128,
    /// Own margin of each stage.
    own: [i128; 2],
}

impl Plane {
    fn new(q: &Request) -> Option<Self> {
        let mut out = Self::read(q)?;
        if !out.fits()? {
            out.own[0] -= RESIDUE;
            if !out.fits()? {
                out.own = OWN;
            }
        }
        Some(out)
    }

    /// Room for both margins of each profile on the line of centers.
    fn fits(&self) -> Option<bool> {
        let axis = delta(self.centers[1], self.centers[0]);
        let length = dot(axis, axis)?.mul(square(1_000_000)?)?;
        let sum = self.radii[0]
            .checked_add(self.radii[1])?
            .checked_add(self.cutter)?;
        let limit = self.limit(sum, self.own[0] + NEIGHBOR)?;
        Some(!length.magnitude_lt(limit))
    }

    fn read(q: &Request) -> Option<Self> {
        let o = [exact(q.origin[0])?, exact(q.origin[1])?];
        let center = |c: Point| Some(delta([exact(c[0])?, exact(c[1])?], o));
        Some(Self {
            centers: [center(q.centers[0])?, center(q.centers[1])?],
            radii: [exact(q.radii[0])?, exact(q.radii[1])?],
            cutter: exact(q.cutter)?,
            own: OWN,
        })
    }

    /// Distances are compared after multiplying both sides by 10^6.
    fn limit(&self, radius: i128, extra: i128) -> Option<Integer> {
        let sum = radius.checked_add(self.cutter)?;
        square(sum.checked_mul(1_000_000)?.checked_add(extra * UNIT)?)
    }

    fn check(&self, row: &[Vertex], own: usize, rounded: bool) -> Proof<()> {
        let stage = usize::from(rounded);
        let scale = sure(square(1_000_000))?;
        let at_least = |v: Integer, limit: Integer| Some(!v.mul(scale)?.magnitude_lt(limit));
        let (center, other) = (self.centers[own], self.centers[1 - own]);
        // Linear in the position. Both ends of a move prove the whole move,
        // at any height, and the projection never exceeds the distance.
        let axis = delta(other, center);
        let wall = sure(self.limit(self.radii[1 - own], NEIGHBOR))?;
        let wall = sure(dot(axis, axis).and_then(|l| wall.mul(l)))?;
        for &q in row {
            let t = sure(dot(delta(other, q), axis))?;
            let holds = t.sign() > 0 && sure(t.mul(t).and_then(|v| at_least(v, wall)))?;
            require(holds, Doubt::Neighbor { rounded })?;
        }
        let base = self.radii[own];
        let near = sure(self.limit(base, self.own[stage]))?;
        for ab in row.windows(2) {
            let holds = sure(away(ab[0], ab[1], center, near, scale))?;
            require(holds, Doubt::Own { rounded })?;
        }
        let far = sure(self.limit(base, EXCESS[stage]))?;
        for &q in row {
            let v = delta(q, center);
            let d = sure(dot(v, v).and_then(|d| d.mul(scale)))?;
            require(!far.magnitude_lt(d), Doubt::Excess { rounded })?;
        }
        Ok(())
    }
}

/// Distance from a segment to a center, squared, not below the limit.
fn away(a: Vertex, b: Vertex, center: Vertex, limit: Integer, scale: Integer) -> Option<bool> {
    let (u, w) = (delta(b, a), delta(center, a));
    let (length, t) = (dot(u, u)?, dot(w, u)?);
    if t.sign() > 0 && t.magnitude_lt(length) {
        let area = cross(u, w)?;
        return Some(!area.mul(area)?.mul(scale)?.magnitude_lt(limit.mul(length)?));
    }
    let v = if t.sign() > 0 { delta(center, b) } else { w };
    Some(!dot(v, v)?.mul(scale)?.magnitude_lt(limit))
}

/// Whole turns without backtracking. None when the direction is another.
fn turns(row: &[Vertex], center: Vertex, clockwise: bool) -> Option<Option<usize>> {
    let wanted = if clockwise { -1 } else { 1 };
    let mut crossings = 0;
    for ab in row.windows(2) {
        let (a, b) = (delta(ab[0], center), delta(ab[1], center));
        let turn = cross(a, b)?.sign();
        if turn == -wanted {
            return Some(None);
        }
        if turn != 0 && (a[1] >= 0) != (b[1] >= 0) && (turn > 0) == (b[1] > a[1]) {
            crossings += 1;
        }
    }
    Some(Some(crossings))
}

/// Support strip that profile-2d.js keeps over one side of the drawn contour.
struct Part {
    middle: Point,
    along: Point,
    half: f64,
    strip: f64,
}

impl Part {
    /// The contour runs counterclockwise and the strip is on its right.
    fn distance(&self, p: Point) -> f64 {
        let [x, y] = [p[0] - self.middle[0], p[1] - self.middle[1]];
        let beside = (x * self.along[0] + y * self.along[1]).abs() - self.half;
        let out = x * self.along[1] - y * self.along[0];
        let beyond = (-out).max(out - self.strip);
        distance([beside.max(0.), beyond.max(0.)], [0.; 2])
    }

    /// Strips of the tab around the length `at` of the closed contour.
    fn all(ring: &[Point], at: f64, width: f64, strip: f64) -> Vec<Self> {
        let length = |ab: &[Point]| distance(ab[0], ab[1]);
        let turn: f64 = ring.windows(2).map(length).sum();
        let half = width.min(turn) / 2.;
        let mut out = Vec::new();
        for lap in [-1., 0., 1.] {
            let mut start = lap * turn;
            for ab in ring.windows(2) {
                let side = length(ab);
                let (low, high) = ((at - half - start).max(0.), (at + half - start).min(side));
                start += side;
                if low < high {
                    let along = [0, 1].map(|k| (ab[1][k] - ab[0][k]) / side);
                    out.push(Self {
                        middle: [0, 1].map(|k| ab[0][k] + along[k] * (low + high) / 2.),
                        along,
                        half: (high - low) / 2.,
                        strip,
                    });
                }
            }
        }
        out
    }
}

/// What one tab may not lose. The nominal sector, from the center of its
/// profile to the end of the support strip, and the strips of the contour. The
/// sector is convex because a tab never takes half of a turn.
struct Tab {
    center: Point,
    low: Point,
    high: Point,
    /// Radius of the strip, seen from the center of its profile.
    edge: f64,
    parts: Vec<Part>,
}

impl Tab {
    /// Tabs of both profiles. Each pass keeps the ones of its neighbor.
    fn all(q: &Request, tabs: &Tabs, rings: [&[Point]; 2]) -> Vec<Self> {
        let turn = |a: f64| {
            let (sine, cosine) = trig(a);
            [cosine, sine]
        };
        let mut out = Vec::new();
        for (k, ring) in rings.into_iter().enumerate() {
            let place = |p: Point| [0, 1].map(|c| p[c] - q.origin[c]);
            let ring: Vec<Point> = ring.iter().map(|&p| place(p)).collect();
            let length: f64 = ring.windows(2).map(|ab| distance(ab[0], ab[1])).sum();
            let half = tabs.width / 2. / q.radii[k];
            for i in 0..tabs.count {
                let share = (i as f64 + 0.5) / tabs.count as f64;
                let middle = share * TAU;
                out.push(Self {
                    center: place(q.centers[k]),
                    low: turn(middle - half),
                    high: turn(middle + half),
                    edge: q.radii[k] + tabs.strip,
                    parts: Part::all(&ring, share * length, tabs.width, tabs.strip),
                });
            }
        }
        out
    }

    fn sector(&self, p: Point) -> f64 {
        let [x, y] = [p[0] - self.center[0], p[1] - self.center[1]];
        let inside =
            self.low[0] * y - self.low[1] * x >= 0. && self.high[1] * x - self.high[0] * y >= 0.;
        if inside {
            return (distance([x, y], [0.; 2]) - self.edge).max(0.);
        }
        let side = |v: Point| {
            let t = (x * v[0] + y * v[1]).clamp(0., self.edge);
            distance([x, y], v.map(|c| t * c))
        };
        side(self.low).min(side(self.high))
    }

    fn distance(&self, p: Point) -> f64 {
        let parts = self.parts.iter().map(|part| part.distance(p));
        parts.fold(self.sector(p), f64::min)
    }

    /// The cutter stays out of the tab during the whole move. Between two
    /// positions the distance falls at most by half of the remaining length.
    /// Halves decide the rest, and a move still open after them is refused.
    fn kept(&self, cutter: f64, a: Point, b: Point, halves: u32) -> bool {
        let least = (self.distance(a) + self.distance(b) - distance(a, b)) / 2.;
        if least >= cutter + 1e-6 {
            return true;
        }
        let middle = [(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.];
        let part = |a: Point, b: Point| self.kept(cutter, a, b, halves - 1);
        halves > 0 && part(a, middle) && part(middle, b)
    }
}

fn flat(p: Grid) -> Point {
    [p[0] as f64 / 1000., p[1] as f64 / 1000.]
}

/// Tabs of both profiles, with the widest strip where a pass may rise.
struct Guard<'a> {
    cutter: f64,
    /// Where profile-2d.js raises a pass over a tab.
    near: f64,
    reach: f64,
    roof: i64,
    shelf: i64,
    top: f64,
    /// Program origin in the plane and in height.
    origin: Pose,
    tabs: Vec<Tab>,
    cancelled: &'a dyn Fn() -> bool,
}

impl<'a> Guard<'a> {
    fn new(
        q: &Request,
        tabs: &Tabs,
        rings: [&[Point]; 2],
        points: usize,
        cancelled: &'a dyn Fn() -> bool,
    ) -> Proof<Self> {
        let guard = 0.25_f64.min(q.cutter / 4.).min(tabs.width / 8.) + 0.004;
        let all = Tab::all(q, tabs, rings);
        // Both ends of each move, as planned and as emitted.
        let shapes: usize = all.iter().map(|tab| 1 + tab.parts.len()).sum();
        let work = shapes.checked_mul(points).and_then(|n| n.checked_mul(4));
        require(work.is_some_and(|n| n <= TAB_WORK), Doubt::Inconclusive)?;
        Ok(Self {
            cutter: q.cutter,
            near: q.cutter + guard + 1e-9,
            reach: q.cutter + 2. * guard,
            roof: tabs.roof,
            shelf: tabs.shelf,
            top: tabs.top,
            origin: q.origin,
            tabs: all,
            cancelled,
        })
    }

    fn reached(&self, p: Grid) -> bool {
        self.tabs.iter().any(|t| t.distance(flat(p)) <= self.reach)
    }

    /// The position stands over a tab, at the only height allowed there.
    fn held(&self, p: Grid) -> bool {
        p[2] == self.shelf && self.reached(p)
    }

    /// The reference also keeps this pass over a tab of its own profile here.
    fn owned(&self, profile: usize, p: Pose) -> bool {
        let at = [p[0] - self.origin[0], p[1] - self.origin[1]];
        let half = self.tabs.len() / 2;
        let own = &self.tabs[profile * half..(profile + 1) * half];
        let mut parts = own.iter().flat_map(|tab| &tab.parts);
        parts.any(|part| part.distance(at) <= self.near)
    }

    fn clear(&self, low: bool, a: Point, b: Point) -> bool {
        const HALVES: u32 = 16;
        let kept = |t: &Tab| t.kept(self.cutter, a, b, HALVES);
        !low || self.tabs.iter().all(kept)
    }

    /// Below the roof no disk touches a tab, as planned and as emitted. Away
    /// from a tab nothing rises.
    fn check(&self, raw: &[Pose], row: &[Grid]) -> Proof<()> {
        let [ox, oy, oz] = self.origin;
        let place = |q: Pose| [q[0] - ox, q[1] - oy];
        for (i, (ab, uv)) in row.windows(2).zip(raw.windows(2)).enumerate() {
            require(i % 256 != 0 || !(self.cancelled)(), Doubt::Cancelled)?;
            let [a, b] = [ab[0], ab[1]];
            let [u, v] = [uv[0], uv[1]];
            let after = self.clear(a[2].min(b[2]) < self.roof, flat(a), flat(b));
            let before = self.clear(u[2].min(v[2]) - oz < self.top, place(u), place(v));
            require(after && before, Doubt::Tab)?;
            require(b[2] <= a[2] || self.held(b), Doubt::Tab)?;
        }
        let mut height = row[0][2];
        for p in row.iter().filter(|p| !self.reached(**p)) {
            require(p[2] <= height, Doubt::Tab)?;
            height = p[2];
        }
        Ok(())
    }
}

/// Distance in the plane from the start to each position. The compensation
/// keeps the error of one addition, whatever the number of positions.
fn lengths(row: &[Pose]) -> Vec<f64> {
    let (mut sum, mut rest) = (0_f64, 0_f64);
    let mut out = Vec::with_capacity(row.len());
    out.push(0.);
    for ab in row.windows(2) {
        let v = run(ab[0], ab[1]);
        let next = sum + v;
        rest += if sum >= v {
            (sum - next) + v
        } else {
            (v - next) + sum
        };
        sum = next;
        out.push(sum + rest);
    }
    out
}

fn run(a: Pose, b: Pose) -> f64 {
    distance([a[0], a[1]], [b[0], b[1]])
}

/// No position is more than `limit` above the same place one turn later. The
/// height is linear between positions, so both ends of a turn decide it.
fn gradual(row: &[Pose], along: &[f64], turn: f64, limit: f64) -> bool {
    let height = |s: f64| {
        let i = along.partition_point(|&v| v <= s).clamp(1, row.len() - 1);
        let t = (s - along[i - 1]) / (along[i] - along[i - 1]);
        row[i - 1][2] + t.clamp(0., 1.) * (row[i][2] - row[i - 1][2])
    };
    let end = along[row.len() - 1] - turn;
    row.iter().zip(along).all(|(p, &s)| {
        let after = s > end || p[2] - height(s + turn) <= limit;
        let before = s < turn || height(s - turn) - p[2] <= limit;
        after && before
    })
}

/// A step of the program, in its own units, within the slope. No tolerance.
fn gentle(slope: f64, a: Grid, b: Grid) -> bool {
    let advance = distance([0, 1].map(|k| (b[k] - a[k]) as f64), [0.; 2]);
    (a[2] - b[2]) as f64 <= slope * advance
}

/// Layer, feed and slope of one row. The cut that follows gives the perimeter.
/// The planner always proposes the ramp of profile-2d.js. `steps` comes only
/// with another tip, and has the steps of that ramp in the program. Every new
/// one obeys the requested slope, without any exception.
fn heights(
    q: &Request,
    paths: &Paths,
    rows: &[Vec<Grid>],
    guard: Option<&Guard>,
    steps: Option<&Steps>,
    i: usize,
) -> Proof<()> {
    let layer = i % (2 * q.levels.len()) / 2;
    let (raw, row) = (&paths.rows[i], &rows[i]);
    let floor = q.stored(q.levels[layer]);
    let ramp = i % 2 == 0;
    let feed = if ramp { q.ramp_feed } else { q.feed };
    let end = if ramp { raw.len() - 1 } else { 0 };
    require(paths.feeds[i] == feed && paths.ends[i] == end, Doubt::Feed)?;
    require(raw.iter().all(|p| p[2] >= floor), Doubt::Level)?;
    // The program never turns a step into a plunge, in a ramp or past a tab.
    let leans = |ab: &[Grid]| ab[1][2] >= ab[0][2] || ab[0][..2] != ab[1][..2];
    require(row.windows(2).all(leans), Doubt::Plunge)?;
    if !ramp {
        // A cut keeps the exact height of its layer, except over a tab.
        let over = |p: &Pose, work: &Grid| {
            guard.is_some_and(|g| p[2] == q.stored(g.shelf) && g.held(*work))
        };
        let exact = raw
            .iter()
            .zip(row)
            .all(|(p, work)| p[2] == floor || over(p, work));
        require(exact, Doubt::Level)?;
        // Past a tab of its own profile the reference falls in one step. A cut
        // never gains another fall because of a tab of the neighbor.
        let profile = i / (2 * q.levels.len());
        let same =
            |ab: &[Pose]| ab[1][2] >= ab[0][2] || guard.is_some_and(|g| g.owned(profile, ab[0]));
        return require(raw.windows(2).all(same), Doubt::Fall);
    }
    let (start, last) = (raw[0][2], raw[raw.len() - 1][2]);
    let from = match layer {
        0 => start >= q.top,
        _ => start == q.stored(q.levels[layer - 1]),
    };
    require(from && last == floor, Doubt::Ramp)?;
    let along = lengths(raw);
    let total = along[raw.len() - 1];
    let turn = lengths(&paths.rows[i + 1])[paths.rows[i + 1].len() - 1];
    // Limits of the requested ramp, before the program rounding to 1 um, and
    // the line that this ramp follows from its first position to the last.
    let slope = q.slope.min(q.pitch / turn);
    let residue = RAMP * (1. + slope);
    let drop = start - last;
    require(drop <= slope * total + residue, Doubt::Ramp)?;
    let free = q.pitch.is_infinite() || gradual(raw, &along, turn, q.pitch + residue);
    require(free, Doubt::Ramp)?;
    let own = drop / total;
    for (k, (ab, work)) in raw.windows(2).zip(row.windows(2)).enumerate() {
        let steep = ab[0][2] - ab[1][2] > slope * run(ab[0], ab[1]) + residue;
        let [a, b] = [work[0], work[1]];
        let sharp = steps.is_some_and(|s| !s.contains(&(a, b))) && !gentle(slope, a, b);
        require(!sharp, Doubt::Ramp)?;
        // Past an own tab the reference returns to the line that the ramp
        // would follow, never below it. Nothing else falls faster.
        let returns = ab[1][2] >= start - own * along[k + 1] - residue;
        let leaving = guard.is_some_and(|g| g.held(a)) && returns;
        require(!steep || leaving, Doubt::Ramp)?;
        require(guard.is_some() || b[2] <= a[2], Doubt::Ramp)?;
    }
    Ok(())
}

/// Returns the motion of the planner when it is proven. Otherwise a pair
/// without room only at the neighbor may receive another tip, under the same
/// proof. Its ramp is a plain one: no tab to leave and no limit per turn.
pub(super) fn settle(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    sources: &[Source],
    paths: Paths,
    cancelled: &dyn Fn() -> bool,
) -> Proof<Paths> {
    match prove(input, origin, limits, sources, &paths, None, cancelled) {
        Ok(()) => Ok(paths),
        Err(doubt @ Doubt::Neighbor { .. }) => {
            let q = Request::read(input, origin, limits, sources).ok_or(Doubt::Domain)?;
            require(q.tabs.is_none() && q.pitch.is_infinite(), doubt)?;
            let other = trim::propose(&q, &paths, cancelled)?;
            let before = Some(&paths);
            prove(input, origin, limits, sources, &other, before, cancelled)?;
            Ok(other)
        }
        Err(doubt) => Err(doubt),
    }
}

/// One row of the program, over its origin.
fn emitted(q: &Request, row: &[Pose]) -> Proof<Vec<Grid>> {
    sure(row.iter().map(|&p| q.work(p)).collect())
}

/// `reference` is the motion of profile-2d.js when `paths` is another tip.
fn prove(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    sources: &[Source],
    paths: &Paths,
    reference: Option<&Paths>,
    cancelled: &dyn Fn() -> bool,
) -> Proof<()> {
    let q = Request::read(input, origin, limits, sources).ok_or(Doubt::Domain)?;
    let n = paths.rows.len();
    let lists = [
        paths.feeds.len(),
        paths.ends.len(),
        paths.continuations.len(),
    ];
    let more = [
        paths.entry.len(),
        paths.retract.len(),
        paths.arcs.len(),
        reference.map_or(n, |before| before.rows.len()),
    ];
    let whole = lists.iter().chain(&more).all(|&len| len == n) && n == 4 * q.levels.len();
    require(
        whole && paths.rows.iter().all(|r| r.len() >= 2),
        Doubt::Rows,
    )?;
    require(paths.arcs.iter().all(Vec::is_empty), Doubt::Domain)?;
    sure((paths.rows.iter().map(Vec::len).sum::<usize>() <= MAX_POINTS).then_some(()))?;
    let plane = sure(Plane::new(&q))?;
    let mut rows = Vec::with_capacity(n);
    for (i, raw) in paths.rows.iter().enumerate() {
        require(!cancelled(), Doubt::Cancelled)?;
        let row = emitted(&q, raw)?;
        let own = i / (2 * q.levels.len());
        let o = [sure(exact(q.origin[0]))?, sure(exact(q.origin[1]))?];
        let place = |p: &Pose| Some(delta([exact(p[0])?, exact(p[1])?], o));
        let before = sure(raw.iter().map(place).collect::<Option<Vec<Vertex>>>())?;
        plane.check(&before, own, false)?;
        require(!cancelled(), Doubt::Cancelled)?;
        let after: Vec<Vertex> = row
            .iter()
            .map(|p| [0, 1].map(|k| i128::from(p[k]) * UNIT))
            .collect();
        plane.check(&after, own, true)?;
        // A ramp may take any part of a turn. A cut takes exactly one.
        for (stage, closed) in [
            (&before, raw.first() == raw.last()),
            (&after, row.first() == row.last()),
        ] {
            let found = sure(turns(stage, plane.centers[own], q.clockwise))?;
            let whole = found == Some(1) && closed;
            require(found.is_some() && (i % 2 == 0 || whole), Doubt::Lap)?;
        }
        rows.push(row);
    }
    require(
        free(&links(&q, paths, &rows)?, sure(q.height(q.top))?),
        Doubt::Link,
    )?;
    let points = rows.iter().map(Vec::len).sum();
    let guard = match &q.tabs {
        Some(tabs) => {
            let rings = [&sources[0].target[..], &sources[1].target[..]];
            Some(Guard::new(&q, tabs, rings, points, cancelled)?)
        }
        None => None,
    };
    for (i, row) in rows.iter().enumerate() {
        require(!cancelled(), Doubt::Cancelled)?;
        let steps = match reference {
            Some(before) => {
                let row = emitted(&q, &before.rows[i])?;
                Some(row.windows(2).map(|ab| (ab[0], ab[1])).collect())
            }
            None => None,
        };
        heights(&q, paths, &rows, guard.as_ref(), steps.as_ref(), i)?;
        if let Some(guard) = &guard {
            guard.check(&paths.rows[i], row)?;
        }
    }
    Ok(())
}

#[cfg(all(test, not(target_arch = "wasm32")))]
#[path = "neighbor_proof_tests.rs"]
mod tests;
