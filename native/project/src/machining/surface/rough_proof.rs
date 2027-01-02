//! Certificate of a reopened roughing request. It reads the nominal request,
//! the final rows, the transfer heights and witnesses of any origin. A wrong
//! witness can only refuse. Nothing is taken from rough_plan.rs.
//!
//! Unit 2^-72 um. A coordinate stays below 2^92 and a witness below 2^41. A
//! linear sum stays below 2^137 and the cone below 2^500, in 576 bits.
use super::request::MAX_FACES;
use super::{round3, Kind, Paths, Point, Request, Work, MAX_POINTS};
use cutter::Cutter;
use stock::Stock;
use wide::Wide;

#[path = "rough_cutter.rs"]
mod cutter;
#[path = "rough_stock.rs"]
mod stock;
#[path = "rough_wide.rs"]
mod wide;

type Exact = [i128; 3];
/// Program position in whole micrometres over the model axes.
type Grid = [i64; 3];
pub(super) type Normal = [i128; 3];

const ONE: i128 = 1 << 72;
/// Largest coordinate which the sums below may receive, in millimetres.
const RANGE: f64 = 1048.576;
/// Barycentric unit and subdivisions of one move in the coverage witnesses.
pub(super) const WEIGHT: i128 = 1 << 30;
pub(super) const PARTS: i128 = 1 << 14;
/// Largest component of a separating normal.
pub(super) const NORMAL: i128 = 1 << 40;
/// Vertical margin above the allowance, in micrometres.
const RESERVE: i128 = 4;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum Doubt {
    Budget,
    Inconclusive,
    Domain,
    Bands,
    Level,
    Base,
    Sweep,
    Cover,
    Link,
    Stock,
}
type Proof<T> = Result<T, Doubt>;

/// Interval of a move that ends at `end`, with the surface still under it.
#[derive(Clone, Copy)]
pub(super) struct Span {
    pub end: i128,
    /// Without a face, the nominal level or the base.
    pub face: Option<usize>,
    /// Barycentric weights at both ends.
    pub at: [[i128; 2]; 2],
}

/// Normals by move and face, then by link and face, and spans by move.
#[derive(Clone)]
pub(super) struct Evidence {
    pub cut: Vec<Normal>,
    pub link: Vec<Normal>,
    pub cover: Vec<Vec<Span>>,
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

/// Millimetres in the exact unit. None when binary64 had finer bits.
fn exact(v: f64) -> Option<i128> {
    let s = v * ONE as f64;
    (v.abs() <= RANGE && s.fract() == 0.).then(|| s as i128 * 1000)
}

fn grid(v: f64) -> Option<i64> {
    (v.abs() <= RANGE).then(|| (round3(v) * 1000.).round() as i64)
}

/// Micrometres over the program zero, with the operations of the reference
/// in their order. In binary64 the order decides the side of a tie.
fn micro(v: f64, zero: f64) -> Option<f64> {
    let u = (v - zero) * 1000.;
    (u.abs() <= RANGE * 1000.).then_some(u)
}

/// Position of a band or of its end. A tie goes towards +infinity.
fn nearest(v: f64, zero: f64) -> Option<i64> {
    let u = micro(v, zero)?;
    let low = u.floor();
    Some(low as i64 + i64::from(u - low >= 0.5))
}

/// First position not below `v`. The reference forgives 1e-8 um.
fn first(v: f64, zero: f64) -> Option<i64> {
    Some((micro(v, zero)? - 1e-8).ceil() as i64)
}

fn scaled(p: Grid) -> Exact {
    p.map(|v| i128::from(v) * ONE)
}

fn dot(a: Exact, b: Exact) -> Option<Wide> {
    let xy = Wide::product(a[0], b[0])?.add(Wide::product(a[1], b[1])?)?;
    xy.add(Wide::product(a[2], b[2])?)
}

fn largest(values: impl Iterator<Item = Option<Wide>>) -> Option<Wide> {
    let mut best = None;
    for v in values {
        best = Some(match best {
            Some(b) => larger(b, v?)?,
            None => v?,
        });
    }
    best
}

fn larger(a: Wide, b: Wide) -> Option<Wide> {
    Some(if b.exceeds(a)? { b } else { a })
}

/// One plane keeps the whole face and the whole cutter, with its shank, apart
/// over the convex hull of the positions. The normal must rise: with a
/// horizontal one, a lateral tangency would hide the vertical margin.
fn apart(t: &Cutter, face: &[Exact; 3], hull: &[Exact], guard: i128, n: Normal) -> Option<bool> {
    let [x, y, z] = n;
    // Before any negation: the least i128 has no opposite.
    if z < 1 || n.iter().any(|v| !(-NORMAL..=NORMAL).contains(v)) {
        return Some(false);
    }
    let up = |q: Exact| dot([-x, -y, z], q);
    let out = |q: Exact| dot([x, y, -z], q);
    let highest = largest(face.iter().map(|&q| up(q)))?;
    let lowest = largest(hull.iter().map(|&q| out(q)))?;
    let sum = highest.add(lowest)?.add(Wide::product(z, guard)?)?;
    let side = Wide::product(x, x)?.add(Wide::product(y, y)?)?;
    // Support of a horizontal circle of radius r at height h.
    let fits = |r: i128, h: i128, length: Wide| {
        let c = Wide::product(h, z)?.add(sum.negated())?;
        if c.is_negative() {
            return Some(false);
        }
        let needed = Wide::product(r, r)?.mul(length)?;
        Some(!needed.exceeds(c.mul(c)?)?)
    };
    if let Some(r) = t.sphere {
        if !fits(r, r, side.add(Wide::product(z, z)?)?)? {
            return Some(false);
        }
    }
    fits(t.rim[0], t.rim[1], side)
}

/// The weighted point of the face is inside the cutter lowered by `slack`.
fn touches(t: &Cutter, f: &[Exact; 3], p: Exact, at: [i128; 2], slack: i128) -> Option<bool> {
    let [u, v] = at;
    if !(0..=WEIGHT).contains(&u) || !(0..=WEIGHT).contains(&v) || u + v > WEIGHT {
        return Some(false);
    }
    let d: Exact = std::array::from_fn(|i| {
        (f[0][i] - p[i]) * WEIGHT + (f[1][i] - f[0][i]) * u + (f[2][i] - f[0][i]) * v
    });
    let h = d[2] + slack * WEIGHT;
    if h < 0 {
        return Some(false);
    }
    let r2 = Wide::product(d[0], d[0])?.add(Wide::product(d[1], d[1])?)?;
    t.holds(r2, h, WEIGHT)
}

/// Everything that the checks share, derived from the request alone.
struct Nominal<'a> {
    q: &'a Request,
    cutter: Cutter,
    faces: Vec<[Exact; 3]>,
    origin: Exact,
    /// Allowance and reserve over the faces and over the base.
    guard: i128,
    base: i128,
    top: i128,
    tolerance: i128,
    /// Position of each band, both ends and the heights of each layer.
    bands: Vec<i64>,
    ends: [i64; 2],
    layers: Vec<Layer>,
}

/// Height asked for, and the first one of the program not below it.
struct Layer {
    level: i128,
    least: i64,
}

impl<'a> Nominal<'a> {
    fn new(q: &'a Request) -> Proof<Self> {
        let size = [q.size[0], q.size[1], q.size[2]];
        let needed = [q.diameter, q.flute, q.reach, q.step, q.depth, q.tolerance];
        let positive = needed.iter().chain(&size).all(|v| *v > 0.);
        let zero = [q.allowance, q.margin[0], q.margin[1], q.shank];
        // A face outside the blank would escape the search over the stock.
        let inside = |p: &Point| {
            let side = |i: usize| p[i] >= 0. && p[i] <= q.size[i];
            side(0) && side(1) && p[2] >= -q.size[2] && p[2] <= q.top
        };
        let below = q.faces.iter().flatten().all(inside);
        let some = (1..=MAX_FACES).contains(&q.faces.len());
        let known = positive && zero.iter().all(|v| *v >= 0.) && q.safe > q.top && below && some;
        require(known && Self::turned(&q.axes), Doubt::Domain)?;
        let cutter = Cutter::new(q).ok_or(Doubt::Domain)?;
        let shank = sure(exact(q.shank))?;
        require(shank <= 2 * cutter.radius, Doubt::Domain)?;
        let mut origin = [0; 3];
        for (out, v) in origin.iter_mut().zip(q.origin) {
            *out = sure(exact(v))?;
        }
        let place = |p: Point| -> Option<Exact> {
            let [x, y, z] = [exact(p[0])?, exact(p[1])?, exact(p[2])?];
            Some([x - origin[0], y - origin[1], z - origin[2]])
        };
        let face = |f: &[Point; 3]| Some([place(f[0])?, place(f[1])?, place(f[2])?]);
        // Bands and layers as the reference lays them out.
        let k = usize::from(!q.along_x);
        let c = 1 - k;
        let width = q.size[c] + 2. * q.margin[c];
        let count = (width / q.step).ceil();
        let deep = ((q.top - q.bottom) / q.depth).ceil();
        let sized = (1.0..=1e5).contains(&count) && (1.0..=1e4).contains(&deep);
        require(sized, Doubt::Domain)?;
        let band = |i: usize| nearest(-q.margin[c] + width * i as f64 / count, q.origin[c]);
        let bands: Vec<i64> = sure((0..=count as usize).map(band).collect())?;
        let end = |v: f64| sure(nearest(v, q.origin[k]));
        let ends = [end(-q.margin[k])?, end(q.size[k] + q.margin[k])?];
        // Two bands in one position would leave a place without its own.
        let apart = bands.windows(2).all(|v| v[0] < v[1]) && ends[0] < ends[1];
        require(apart, Doubt::Domain)?;
        let layer = |i: usize| {
            let v = q.bottom.max(q.top - i as f64 * q.depth);
            Some(Layer {
                level: exact(v)? - origin[2],
                least: first(v, q.origin[2])?,
            })
        };
        let layers = sure((1..=deep as usize).map(layer).collect())?;
        let guard = sure(exact(q.allowance))? + RESERVE * ONE;
        Ok(Self {
            cutter,
            faces: sure(q.faces.iter().map(face).collect::<Option<_>>())?,
            origin,
            guard,
            base: sure(exact(-q.size[2]))? - origin[2] + guard,
            top: sure(exact(q.top))? - origin[2],
            tolerance: sure(exact(q.tolerance))?,
            bands,
            ends,
            layers,
            q,
        })
    }

    /// Quarter turns around a vertical axis, without reflection.
    fn turned(axes: &[Point; 3]) -> bool {
        let unit = |v: &Point| {
            v.iter().filter(|c| **c == 0.).count() == 2 && v.iter().any(|c| c.abs() == 1.)
        };
        let [x, y, z] = axes;
        axes.iter().all(unit) && *z == [0., 0., 1.] && x[0] * y[1] - x[1] * y[0] == 1.
    }

    /// Position after the program rounding, back in the model axes.
    fn program(&self, p: Point) -> Option<Grid> {
        let mut out = [0; 3];
        for a in &self.q.axes {
            let d = |i: usize| a[i] * (p[i] - self.q.origin[i]);
            let g = grid(0. + d(0) + d(1) + d(2))?;
            for (v, axis) in out.iter_mut().zip(a) {
                *v += *axis as i64 * g;
            }
        }
        Some(out)
    }

    fn height(&self, z: f64) -> Proof<i64> {
        sure(grid(z - self.q.origin[2]))
    }

    /// The crossing to the row `i` at `retract` and the descent to `entry`
    /// keep 0.5 mm over the stock left by the earlier rows.
    fn clear(
        &self,
        stock: &Stock,
        i: usize,
        ends: [Grid; 2],
        at: [i64; 2],
        work: &Work,
    ) -> Proof<bool> {
        let ([last, first], [entry, retract]) = (ends, at);
        for (from, h) in [(last, retract), (first, entry)] {
            let high = i128::from(h) * ONE - self.top >= 500 * ONE;
            if !high && !stock.free(from, first, h, i, work)? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    /// No shank or holder of any radius enters the blank. Without the measure
    /// of one of them, 0.5 mm are left where it may start.
    fn reaches(&self, rows: &[Vec<Grid>]) -> Proof<()> {
        let low = sure(rows.iter().flatten().map(|p| p[2]).min())?;
        let depth = self.top - i128::from(low) * ONE;
        let holder = depth + 500 * ONE <= sure(exact(self.q.reach))?;
        let room = if self.q.shank > 0. { 0 } else { 500 * ONE };
        let flute = depth + room <= sure(exact(self.q.flute.min(self.q.reach)))?;
        require(holder && flute, Doubt::Domain)
    }

    /// The whole cutter, at height `h`, above every face and its margin.
    fn over(&self, h: i128) -> bool {
        let highest = self.faces.iter().flatten().map(|p| p[2]).max();
        highest.is_some_and(|z| h >= z + self.guard)
    }

    fn separated(&self, hull: &[Exact], n: &[Normal], doubt: Doubt, work: &Work) -> Proof<()> {
        for (face, &n) in self.faces.iter().zip(n) {
            work.tick().map_err(|_| Doubt::Budget)?;
            let clear = sure(apart(&self.cutter, face, hull, self.guard, n))?;
            require(clear, doubt)?;
        }
        Ok(())
    }

    /// Nothing of the requested surface stays above the tolerance.
    fn covered(&self, a: Grid, b: Grid, level: i128, spans: &[Span], work: &Work) -> Proof<()> {
        let from = scaled(a);
        let at = |t: i128| -> Exact {
            std::array::from_fn(|i| from[i] + i128::from(b[i] - a[i]) * (ONE / PARTS) * t)
        };
        let slack = self.guard + self.tolerance;
        let mut start = 0;
        for span in spans {
            work.tick().map_err(|_| Doubt::Budget)?;
            require(span.end > start && span.end <= PARTS, Doubt::Cover)?;
            let (x, y) = (at(start), at(span.end));
            let holds = if let Some(i) = span.face {
                let f = self.faces.get(i).ok_or(Doubt::Cover)?;
                sure(touches(&self.cutter, f, x, span.at[0], slack))?
                    && sure(touches(&self.cutter, f, y, span.at[1], slack))?
            } else {
                x[2].max(y[2]) <= level.max(self.base) + self.tolerance
            };
            require(holds, Doubt::Cover)?;
            start = span.end;
        }
        require(start == PARTS, Doubt::Cover)
    }

    /// Band, both ends, advance and layer of the row `i`, in the positions
    /// that the program would repeat. Returns the height asked for.
    fn placed(&self, i: usize, row: &[Grid]) -> Proof<i128> {
        let k = usize::from(!self.q.along_x);
        let (band, layer) = (i % self.bands.len(), i / self.bands.len());
        let straight = row.iter().all(|p| p[1 - k] == self.bands[band]);
        // Serpentine of the reference, in each layer from the first band.
        let [low, high] = self.ends;
        let [from, to] = if band % 2 == 0 {
            [low, high]
        } else {
            [high, low]
        };
        let whole = row[0][k] == from && row[row.len() - 1][k] == to;
        let onward = |p: &[Grid]| (p[1][k] - p[0][k]) * (to - from) >= 0;
        let advances = row.windows(2).all(onward);
        require(straight && whole && advances, Doubt::Bands)?;
        let Layer { level, least } = self.layers[layer];
        require(row.iter().all(|p| p[2] >= least), Doubt::Level)?;
        Ok(level)
    }
}

/// Effective transfer heights, with the fallback of engine.js. The retract is
/// never below the entry nor, under the safe height, below both positions.
fn effective(q: &Request, rows: &[&[Point]], heights: &[[f64; 2]], i: usize) -> [f64; 2] {
    let pick = |v: f64, low: f64| {
        if v >= low && v <= q.safe {
            v
        } else {
            q.safe
        }
    };
    let start = rows[i][0][2];
    let entry = pick(heights[i][0], start);
    if i == 0 {
        return [entry, q.safe];
    }
    let end = rows[i - 1][rows[i - 1].len() - 1][2];
    [entry, pick(heights[i][1], end.max(start).max(entry))]
}

pub(super) fn certify(
    q: &Request,
    planned: &Paths,
    heights: &[[f64; 2]],
    evidence: &Evidence,
    work: &Work,
) -> Proof<()> {
    let nominal = Nominal::new(q)?;
    let raw: Vec<&[Point]> = planned.iter().map(Vec::as_slice).collect();
    let (n, faces) = (raw.len(), nominal.faces.len());
    let expected = nominal.bands.len() * nominal.layers.len();
    let whole = n == expected && heights.len() == n && raw.iter().all(|r| r.len() >= 2);
    require(whole, Doubt::Bands)?;
    let points: usize = raw.iter().map(|r| r.len()).sum();
    require(points <= MAX_POINTS, Doubt::Budget)?;
    let moves = points - n;
    let sized = evidence.cut.len() == moves * faces
        && evidence.link.len() == (n - 1) * faces
        && evidence.cover.len() == moves;
    require(sized, Doubt::Inconclusive)?;
    let program = |row: &&[Point]| row.iter().map(|&p| nominal.program(p)).collect();
    let rows: Vec<Vec<Grid>> = sure(raw.iter().map(program).collect::<Option<_>>())?;
    nominal.reaches(&rows)?;
    let mut s = 0;
    for (i, row) in rows.iter().enumerate() {
        work.tick().map_err(|_| Doubt::Budget)?;
        let level = nominal.placed(i, row)?;
        for ab in row.windows(2) {
            let ends = [scaled(ab[0]), scaled(ab[1])];
            require(ends[0][2].min(ends[1][2]) >= nominal.base, Doubt::Base)?;
            let normals = &evidence.cut[s * faces..(s + 1) * faces];
            nominal.separated(&ends, normals, Doubt::Sweep, work)?;
            nominal.covered(ab[0], ab[1], level, &evidence.cover[s], work)?;
            s += 1;
        }
    }
    // Up, across, down to the entry and plunge. Each vertical part ends at a
    // position already proven, and rising only adds clearance to the faces.
    // The G0 may move one axis first, so each crossing owns its rectangle.
    let safe = nominal.height(q.safe)?;
    let rises = |row: &Vec<Grid>| safe >= row[row.len() - 1][2];
    require(rows.iter().all(rises), Doubt::Link)?;
    require(nominal.over(i128::from(safe) * ONE), Doubt::Link)?;
    let stock = Stock::new(q, &nominal.cutter, &rows, nominal.origin)?;
    for i in 0..n {
        let first = rows[i][0];
        let [entry, retract] = effective(q, &raw, heights, i);
        let (entry, retract) = (nominal.height(entry)?, nominal.height(retract)?);
        let last = if i > 0 {
            rows[i - 1][rows[i - 1].len() - 1]
        } else {
            first
        };
        // `effective` already orders them. So the retract is never below the
        // base of the last cut either.
        let rising = entry >= first[2] && retract >= entry && retract >= last[2];
        require(rising, Doubt::Link)?;
        if i > 0 {
            let corner = |x: Grid, y: Grid| scaled([x[0], y[1], retract]);
            let hull = [
                corner(last, last),
                corner(last, first),
                corner(first, last),
                corner(first, first),
            ];
            let normals = &evidence.link[(i - 1) * faces..i * faces];
            if !nominal.over(hull[0][2]) {
                nominal.separated(&hull, normals, Doubt::Link, work)?;
            }
        }
        let clear = nominal.clear(&stock, i, [last, first], [entry, retract], work)?;
        require(clear, Doubt::Stock)?;
    }
    Ok(())
}

#[cfg(all(test, not(target_arch = "wasm32")))]
#[path = "rough_oracle_tests.rs"]
mod oracle_tests;
#[cfg(test)]
#[path = "rough_kernel_tests.rs"]
mod tests;
