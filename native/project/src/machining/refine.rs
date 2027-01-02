//! adaptive-contour-refinement.js: a coarse contour moved to an exact distance
//! from its boundary. The boundary is any geometry which answers `Level`.
use super::region::{Plan, Point};
use super::surface::length;
use serde_json::{json, Value};

const SAMPLES: u64 = 1_000_000;

/// What the refinement asks of a boundary. Distances are negative outside.
pub(super) trait Level {
    /// Distance and nearest point, which is absent without any boundary.
    fn query(&mut self, p: Point) -> Plan<(f64, Option<Point>)>;
    /// Smallest distance along a whole segment.
    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64>;
}

/// The counters that the report of the operation shows.
pub(super) struct Stats {
    projected: u64,
    subdivisions: u64,
    simplified: usize,
    refined: u64,
    unrefined: u64,
    shortest: f64,
    longest: f64,
    chord: f64,
}

impl Default for Stats {
    fn default() -> Self {
        Self {
            projected: 0,
            subdivisions: 0,
            simplified: 0,
            refined: 0,
            unrefined: 0,
            shortest: f64::INFINITY,
            longest: 0.,
            chord: 0.,
        }
    }
}

impl Stats {
    pub(super) fn json(&self) -> Value {
        let shortest = if self.shortest.is_finite() {
            self.shortest
        } else {
            0.
        };
        json!({"projectedPoints":self.projected,"subdivisions":self.subdivisions,
            "simplifiedPoints":self.simplified,"refinedContours":self.refined,
            "unrefinedContours":self.unrefined,"minSegmentLength":shortest,
            "maxSegmentLength":self.longest,"testedChordError":self.chord})
    }
}

fn gap(a: Point, b: Point) -> f64 {
    length([a[0] - b[0], a[1] - b[1]])
}

fn to_line(p: Point, a: Point, b: Point) -> f64 {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let q = dx * dx + dy * dy;
    let t = if q == 0. {
        0.
    } else {
        (((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q).clamp(0., 1.)
    };
    length([p[0] - a[0] - t * dx, p[1] - a[1] - t * dy])
}

struct Work<'a> {
    level: &'a mut dyn Level,
    stats: &'a mut Stats,
    target: f64,
    tolerance: f64,
    travel: f64,
    output: Vec<Point>,
}

impl Work<'_> {
    fn project(&mut self, point: Point) -> Plan<Option<Point>> {
        self.stats.projected += 1;
        if self.stats.projected > SAMPLES {
            return Err("Refinamento adaptativo excede 1 milhão de amostras. Aumente a tolerância ou reduza a região.".into());
        }
        let close = 0.0005_f64.max(self.tolerance / 32.);
        let mut value = point;
        for _ in 0..12 {
            let (distance, nearest) = self.level.query(value)?;
            let Some(near) = nearest.filter(|_| distance.is_finite()) else {
                return Ok(Some(value));
            };
            if distance < 1e-10 {
                return Ok(None);
            }
            if (distance - self.target).abs() <= close {
                return Ok(Some(value));
            }
            let scale = self.target / distance;
            let next = [0, 1].map(|i| near[i] + (value[i] - near[i]) * scale);
            if gap(next, point) > self.travel {
                return Ok(None);
            }
            value = next;
        }
        let last = self.level.query(value)?.0;
        Ok(((last - self.target).abs() <= self.tolerance / 8.).then_some(value))
    }

    fn segment(&mut self, a: Point, b: Point, depth: usize) -> Plan<bool> {
        let Some(middle) = self.project([(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.])? else {
            return Ok(false);
        };
        let chord = self.tolerance / 2.;
        let error = to_line(middle, a, b);
        let near = self.level.clearance(a, b)?;
        if error > chord || near < self.target - chord - 0.0005 {
            if depth >= 16 || gap(b, a) < 0.001 {
                return Ok(false);
            }
            self.stats.subdivisions += 1;
            return Ok(self.segment(a, middle, depth + 1)? && self.segment(middle, b, depth + 1)?);
        }
        self.stats.chord = self.stats.chord.max(error);
        self.output.push(b);
        Ok(true)
    }

    fn run(&mut self, source: &[Point], closed: bool) -> Plan<bool> {
        let mut row: Vec<Point> = Vec::new();
        for &point in source {
            let Some(value) = self.project(point)? else {
                return Ok(false);
            };
            if row.last().is_none_or(|&last| gap(value, last) > 1e-8) {
                row.push(value);
            }
        }
        if row.len() < 2 {
            return Ok(false);
        }
        if closed {
            let (first, end) = (row[0], row.len() - 1);
            if gap(first, row[end]) > 1e-8 {
                row.push(first);
            } else {
                row[end] = first;
            }
        }
        let mut keep = vec![false; row.len()];
        keep[0] = true;
        keep[row.len() - 1] = true;
        let mut stack = vec![(0, row.len() - 1)];
        while let Some((a, b)) = stack.pop() {
            let mut most = self.tolerance / 4.;
            let mut index = None;
            for i in a + 1..b {
                let d = to_line(row[i], row[a], row[b]);
                if d > most {
                    most = d;
                    index = Some(i);
                }
            }
            if let Some(i) = index {
                keep[i] = true;
                stack.extend([(a, i), (i, b)]);
            }
        }
        let reduced: Vec<_> = (0..row.len())
            .filter(|&i| keep[i])
            .map(|i| row[i])
            .collect();
        self.stats.simplified += row.len() - reduced.len();
        self.output.push(reduced[0]);
        for ab in reduced.windows(2) {
            if !self.segment(ab[0], ab[1], 0)? {
                return Ok(false);
            }
        }
        for ab in self.output.windows(2) {
            let length = gap(ab[1], ab[0]);
            if length > 1e-8 {
                self.stats.shortest = self.stats.shortest.min(length);
                self.stats.longest = self.stats.longest.max(length);
            }
        }
        self.stats.refined += 1;
        Ok(true)
    }
}

/// refineAdaptiveContour. `None` keeps the caller free to refuse or to use
/// another contour. `travel` is the largest move of any point.
pub(super) fn refine(
    points: &[Point],
    closed: bool,
    level: &mut dyn Level,
    [target, tolerance, travel]: [f64; 3],
    stats: &mut Stats,
) -> Plan<Option<Vec<Point>>> {
    let mut work = Work {
        level,
        stats,
        target,
        tolerance,
        travel,
        output: Vec::new(),
    };
    if work.run(points, closed)? {
        return Ok(Some(work.output));
    }
    work.stats.unrefined += 1;
    Ok(None)
}
