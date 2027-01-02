//! Low rapids against the stock that still exists. A square is free only when
//! ONE real position of an earlier cut covers all of it. Whole nanometres,
//! always rounded against admission. Clearance: the 0.5 mm already required.
//! The reserve of the transfer grid is not reproduced nor reduced here.
use super::cutter::{down, root, Cutter};
use super::{exact, sure, Doubt, Grid, Proof, Request, Work, ONE};

const CLEARANCE: i128 = 500_000;
/// A square this small without any cover refuses the request.
const SMALLEST: i128 = 2_000;

type Spot = [i128; 2];

/// First whole nanometre above `v`.
fn up(v: i128) -> i128 {
    down(v) + 1
}

fn nano(p: Grid) -> [i128; 3] {
    p.map(|v| i128::from(v) * 1000)
}

/// Plane limits and lowest height of some positions, in nanometres.
struct Bounds {
    low: Spot,
    high: Spot,
    least: i128,
}

impl Bounds {
    fn new(row: &[Grid]) -> Self {
        let side = |k: usize| row.iter().map(move |&p| nano(p)[k]);
        Self {
            low: [0, 1].map(|k| side(k).min().unwrap_or(0)),
            high: [0, 1].map(|k| side(k).max().unwrap_or(0)),
            least: side(2).min().unwrap_or(0),
        }
    }
}

pub(super) struct Stock<'a> {
    rows: &'a [Vec<Grid>],
    bounds: Vec<Bounds>,
    low: Spot,
    high: Spot,
    top: i128,
    cutter: &'a Cutter,
    /// Radius certainly cut and radius possibly reached.
    cuts: i128,
    reach: i128,
}

/// Square seen by the search, with its center and half diagonal.
struct Cell {
    middle: Spot,
    half: i128,
    limit: i128,
    /// No cut above this height frees the square, not even over its center.
    highest: i128,
}

impl<'a> Stock<'a> {
    pub fn new(
        q: &Request,
        cutter: &'a Cutter,
        rows: &'a [Vec<Grid>],
        origin: [i128; 3],
    ) -> Proof<Self> {
        let (mut low, mut high) = ([0; 2], [0; 2]);
        for i in 0..2 {
            // Each measure is exact. Their binary64 sum may fall short.
            let margin = sure(exact(q.margin[i]))?;
            low[i] = down(-margin - origin[i]);
            high[i] = up(sure(exact(q.size[i]))? + margin - origin[i]);
        }
        Ok(Self {
            rows,
            bounds: rows.iter().map(|row| Bounds::new(row)).collect(),
            low,
            high,
            top: up(sure(exact(q.top))? - origin[2]),
            cutter,
            cuts: down(cutter.radius),
            reach: up(cutter.rim[0]),
        })
    }

    /// Rapid from a to b at height h, before the row `index`. Covers the
    /// rectangle between both ends, hence any order of the G0 axes.
    pub fn free(&self, a: Grid, b: Grid, h: i64, index: usize, work: &Work) -> Proof<bool> {
        let (a, b, h) = (nano(a), nano(b), i128::from(h) * 1000);
        let lo = [0, 1].map(|i| a[i].min(b[i]));
        let hi = [0, 1].map(|i| a[i].max(b[i]));
        let reach = self.reach + 1;
        let first = [0, 1].map(|i| self.low[i].max(lo[i] - reach));
        let last = [0, 1].map(|i| self.high[i].min(hi[i] + reach));
        let mut cells = vec![(first, last)];
        while let Some((p, q)) = cells.pop() {
            work.tick().map_err(|_| Doubt::Budget)?;
            if p[0] > q[0] || p[1] > q[1] {
                continue;
            }
            let gap = [0, 1].map(|i| (lo[i] - q[i]).max(p[i] - hi[i]).max(0));
            let near = root(gap[0] * gap[0] + gap[1] * gap[1]);
            if near > reach {
                continue;
            }
            let limit = h + self.cutter.lower(near.min(self.reach)) - CLEARANCE;
            if self.top <= limit {
                continue;
            }
            let size = [q[0] - p[0], q[1] - p[1]];
            let middle = [0, 1].map(|i| (p[i] + q[i]).div_euclid(2));
            // Halves rounded up, then the root rounded up as well.
            let arms = size.map(|v| v / 2 + 1);
            let half = root(arms[0] * arms[0] + arms[1] * arms[1]) + 1;
            let cell = Cell {
                middle,
                half,
                limit,
                highest: limit - self.cutter.upper(half),
            };
            if self.covered(&cell, index, work)? {
                continue;
            }
            if size[0].max(size[1]) < SMALLEST {
                return Ok(false);
            }
            let i = usize::from(size[1] > size[0]);
            let (mut left, mut right) = (q, p);
            left[i] = middle[i];
            right[i] = middle[i];
            cells.push((p, left));
            cells.push((right, q));
        }
        Ok(true)
    }

    /// Comparisons alone discard the cuts which are too far or too high.
    fn away(&self, bounds: &Bounds, cell: &Cell) -> bool {
        let out = |i: usize| {
            let middle = cell.middle[i];
            (bounds.low[i] - middle).max(middle - bounds.high[i])
        };
        out(0).max(out(1)) + cell.half > self.cuts || bounds.least > cell.highest
    }

    fn covered(&self, cell: &Cell, index: usize, work: &Work) -> Proof<bool> {
        for (row, bounds) in self.rows[..index].iter().zip(&self.bounds).rev() {
            work.tick().map_err(|_| Doubt::Budget)?;
            if self.away(bounds, cell) {
                continue;
            }
            for ab in row.windows(2) {
                work.tick().map_err(|_| Doubt::Budget)?;
                if self.away(&Bounds::new(ab), cell) {
                    continue;
                }
                if self.cut(nano(ab[0]), nano(ab[1]), cell) {
                    return Ok(true);
                }
            }
        }
        Ok(false)
    }

    /// Any real position of the cut serves. On a ramp the lowest one is not
    /// always the nearest, so some positions down the chord are also tried.
    fn cut(&self, u: [i128; 3], v: [i128; 3], cell: &Cell) -> bool {
        let e = [v[0] - u[0], v[1] - u[1]];
        let w = [cell.middle[0] - u[0], cell.middle[1] - u[1]];
        let length = e[0] * e[0] + e[1] * e[1];
        let t = w[0] * e[0] + w[1] * e[1];
        let fits = |t: i128| {
            let at = |i: usize| {
                if length == 0 {
                    u[i]
                } else {
                    u[i] + (v[i] - u[i]) * t / length
                }
            };
            let d = [cell.middle[0] - at(0), cell.middle[1] - at(1)];
            // One nanometre per axis from the division, one from the root.
            let far = root(d[0] * d[0] + d[1] * d[1]) + cell.half + 3;
            let z = if length == 0 {
                u[2].min(v[2])
            } else {
                at(2) + 2
            };
            far <= self.cuts && z + self.cutter.upper(far) <= cell.limit
        };
        if fits(t.clamp(0, length)) {
            return true;
        }
        if length == 0 || u[2] == v[2] {
            return false;
        }
        let side = w[0] * e[1] - w[1] * e[0];
        let room = (self.cuts - cell.half - 3).max(0);
        // Without a chord in reach, its root is zero and no new one is tried.
        let chord = root(room * room - side * side / length) * root(length);
        let way = if v[2] < u[2] { 1 } else { -1 };
        (1..=16).any(|k| fits((t + way * chord * k / 16).clamp(0, length)))
    }
}

#[cfg(test)]
mod tests {
    use super::super::super::request::Kind;
    use super::*;

    /// One micrometre has 2^72 units and one nanometre no whole number.
    #[test]
    fn nanometres_never_round_towards_admission() {
        for mm in [0., 0.1, 1.000888, 40., 299.999] {
            let v = exact(mm).unwrap();
            for v in [v - 1, v, v + 1, -v - 1, -v, 1 - v] {
                let (low, high) = (down(v), up(v));
                assert!(low * ONE <= v * 1000 && (low + 1) * ONE > v * 1000);
                assert!(high * ONE > v * 1000 && high == low + 1);
            }
        }
        // The top of a blank 0.1 mm over its zero, seen from 40 mm above.
        let top = exact(0.1).unwrap() - exact(40.).unwrap();
        assert_eq!(up(top), -39_899_999);
        // Binary64 puts half of 2.001776 mm just below 1.000888 mm.
        assert_eq!(down(exact(2.001776).unwrap() / 2), 1_000_887);
    }

    /// 1 mm and a margin of 0.001 mm are a little more than 1.001 mm, which
    /// their binary64 sum loses. The blank keeps every part of both.
    #[test]
    fn the_blank_is_never_smaller_than_asked() {
        assert!(exact(1. + 0.001).unwrap() < exact(1.).unwrap() + exact(0.001).unwrap());
        let mut q = super::super::tests::request();
        q.size = [1., 3., 2.];
        q.margin = [0.001, 0.];
        let cutter = Cutter::new(&q).unwrap();
        let stock = Stock::new(&q, &cutter, &[], [0; 3]).unwrap();
        assert_eq!(
            (stock.low, stock.high),
            ([-1001, 0], [1_001_001, 3_000_001])
        );
    }

    /// Comparisons discard a cut before its exact distance. None of them may
    /// hide a cut which frees the square, at any border between both rules.
    #[test]
    fn no_shortcut_hides_a_cut() {
        let mut seed = 7_u64;
        let mut draw = |n: i128| {
            seed = seed.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1);
            i128::from(seed >> 33) % n
        };
        let mut freed = 0;
        for (kind, taper) in [(Kind::Flat, 0.), (Kind::Ball, 0.), (Kind::Taper, 7.5)] {
            let mut q = super::super::tests::request();
            (q.kind, q.taper) = (kind, taper);
            let cutter = Cutter::new(&q).unwrap();
            let stock = Stock::new(&q, &cutter, &[], [0; 3]).unwrap();
            for k in 0..60_000 {
                let mut spot = || [0; 2].map(|_| draw(3000) as i64 - 1500);
                let (a, far, middle) = (spot(), spot(), spot().map(|v| i128::from(v) * 1000));
                // One in eight goes straight down.
                let b = if k % 8 == 0 { a } else { far };
                let (low, fall) = (draw(4000) as i64, draw(3) as i64 * draw(900) as i64);
                let ab = [[a[0], a[1], low + fall], [b[0], b[1], low]];
                let half = 1 + draw(400_000);
                // Around the height which the lowest position would leave.
                let far = (half + draw(900_000)).min(stock.cuts);
                let limit = i128::from(low) * 1000 + cutter.upper(far) + draw(9) - 4;
                let highest = limit - cutter.upper(half);
                let cell = Cell {
                    middle,
                    half,
                    limit,
                    highest,
                };
                if stock.cut(nano(ab[0]), nano(ab[1]), &cell) {
                    freed += 1;
                    assert!(!stock.away(&Bounds::new(&ab), &cell), "{ab:?}");
                }
            }
        }
        assert!(freed > 1000, "{freed}");
    }
}
