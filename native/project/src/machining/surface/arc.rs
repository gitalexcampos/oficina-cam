//! arc-motion.js, G17 only. One candidate over points already rounded in work
//! axes, its samples and the bounded search for the longest accepted window.
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::{acos, atan2};
use std::f64::consts::PI;

pub(in crate::machining) type XY = [f64; 2];

pub(in crate::machining) fn xy(p: Point) -> XY {
    [p[0], p[1]]
}

pub(in crate::machining) fn sub(a: XY, b: XY) -> XY {
    [a[0] - b[0], a[1] - b[1]]
}

pub(in crate::machining) fn dot(a: XY, b: XY) -> f64 {
    a[0] * b[0] + a[1] * b[1]
}

pub(in crate::machining) fn cross(a: XY, b: XY) -> f64 {
    a[0] * b[1] - a[1] * b[0]
}

pub(in crate::machining) fn dist(a: XY, b: XY) -> f64 {
    length(sub(a, b))
}

#[derive(Clone, Debug)]
pub(in crate::machining) struct Arc {
    pub start: usize,
    pub end: usize,
    pub center: XY,
    pub clockwise: bool,
    pub radius: f64,
    pub sweep: f64,
    pub first: Point,
    pub last: Point,
    pub tolerance: f64,
    pub deviation: f64,
}

pub(in crate::machining) fn round6(v: f64) -> f64 {
    let lower = (v.abs() * 1e6).floor();
    let up = v.abs().mul_add(1e6, -(lower + 0.5)) >= 0.;
    ((lower + f64::from(u8::from(up))) / 1e6).copysign(v)
}

/// arcCircle: the center of the circle by three points.
fn through(a: XY, b: XY, c: XY) -> Option<XY> {
    let u = sub(b, a);
    let v = sub(c, a);
    let det = cross(u, v);
    if det.abs() < 1e-10 * (length(u) * length(v)).max(1.) {
        return None;
    }
    Some([
        a[0] + (dot(u, u) * v[1] - dot(v, v) * u[1]) / (2. * det),
        a[1] + (u[0] * dot(v, v) - v[0] * dot(u, u)) / (2. * det),
    ])
}

/// arcCandidate without a known center.
pub(in crate::machining) fn candidate(
    row: &[Point],
    start: usize,
    end: usize,
    tolerance: f64,
) -> Option<Arc> {
    around(row, start, end, tolerance, None)
}

fn around(
    row: &[Point],
    start: usize,
    end: usize,
    tolerance: f64,
    known: Option<XY>,
) -> Option<Arc> {
    let z = row[start][2];
    let a = xy(row[start]);
    let c = xy(row[end]);
    if row[end][2] != z || dist(c, a) < 0.002 {
        return None;
    }
    let target = match known {
        Some(center) => center,
        None => through(a, xy(row[(start + end) / 2]), c)?,
    };
    let center = std::array::from_fn(|i| a[i] + round6(target[i] - a[i]));
    let radius = dist(a, center);
    if !(0.05..=1e6).contains(&radius) || (dist(c, center) - radius).abs() > 0.000002 {
        return None;
    }
    let mut sign = 0.;
    let mut sweep = 0.;
    let mut deviation = 0_f64;
    for w in row[start..=end].windows(2) {
        if w[1][2] != z {
            return None;
        }
        let (p, q) = (xy(w[0]), xy(w[1]));
        let (u, v) = (sub(p, center), sub(q, center));
        let angle = atan2(cross(u, v), dot(u, v));
        if angle.abs() < 1e-10 {
            if dist(p, q) > 0.000002 {
                return None;
            }
            continue;
        }
        if sign == 0. {
            sign = angle.signum();
        }
        if sign != angle.signum() || angle.abs() > PI / 2. {
            return None;
        }
        sweep += angle;
        if sweep.abs() > PI + 1e-8 {
            return None;
        }
        let d = sub(q, p);
        let sq = dot(d, d);
        let t = if sq > 0. {
            (-dot(u, d) / sq).clamp(0., 1.)
        } else {
            0.
        };
        let low = length([u[0] + t * d[0], u[1] + t * d[1]]);
        let high = length(u).max(length(v));
        deviation = deviation
            .max((radius - low).abs())
            .max((high - radius).abs());
        if deviation + 0.000002 > tolerance {
            return None;
        }
    }
    if sweep.abs() < PI / 360. {
        return None;
    }
    Some(Arc {
        start,
        end,
        center,
        clockwise: sign < 0.,
        radius,
        sweep: sweep.abs(),
        first: row[start],
        last: row[end],
        tolerance,
        deviation: deviation + 0.000002,
    })
}

/// The longest window of fitMach3Arcs from one point, with its doubling and
/// bisection. `last` already excludes blocked segments and feed changes.
pub(in crate::machining) fn longest(
    row: &[Point],
    start: usize,
    last: usize,
    limit: f64,
) -> Option<Arc> {
    let mut best: Option<Arc> = None;
    let mut end = start + 4;
    while end <= last {
        if let Some(arc) = candidate(row, start, end, limit) {
            best = Some(arc);
            if end == last {
                break;
            }
            end = (end + (end - start)).min(last);
            continue;
        }
        if let Some(arc) = &best {
            let mut lo = arc.end + 1;
            let mut hi = end - 1;
            while lo <= hi {
                let mid = (lo + hi) / 2;
                if let Some(better) = candidate(row, start, mid, limit) {
                    best = Some(better);
                    lo = mid + 1;
                } else {
                    hi = mid - 1;
                }
            }
        }
        break;
    }
    best
}

fn rounded(row: &[Point], origin: &Origin) -> Vec<Point> {
    row.iter().map(|&p| origin.to_work(p).map(round3)).collect()
}

/// The arcs of `fitted` as the program reports them.
pub(in crate::machining) fn fit(
    row: &[Point],
    origin: &Origin,
    tolerance: f64,
    accept: &mut dyn FnMut(&[Point]) -> Checked<bool>,
) -> Checked<Vec<Value>> {
    let arcs = fitted(row, origin, tolerance, accept)?;
    Ok(arcs.iter().map(|arc| arc.json(0)).collect())
}

/// fitMach3Arcs for one row at a single feed. `accept` receives the samples of
/// each candidate in model coordinates.
pub(in crate::machining) fn fitted(
    row: &[Point],
    origin: &Origin,
    tolerance: f64,
    accept: &mut dyn FnMut(&[Point]) -> Checked<bool>,
) -> Checked<Vec<Arc>> {
    let limit = 0.02_f64.min(tolerance / 4.);
    let mut arcs = Vec::new();
    if row.len() < 5 || limit < 0.00001 {
        return Ok(arcs);
    }
    let points = rounded(row, origin);
    let mut start = 0;
    while start + 4 < points.len() {
        let last = (points.len() - 1).min(start + 512);
        if let Some(arc) = longest(&points, start, last, limit) {
            if accept(&arc.samples(origin, 0.001))? {
                start = arc.end;
                arcs.push(arc);
                continue;
            }
        }
        start += 1;
    }
    Ok(arcs)
}

/// stepCircleArcs: the four quadrants of a CAD circle on the output grid.
pub(in crate::machining) fn step_circle(row: &[Point], origin: &Origin, center: XY) -> Vec<Value> {
    let stride = (row.len() - 1) / 4;
    if (row.len() - 1) % 4 != 0 || stride < 4 {
        return Vec::new();
    }
    let points = rounded(row, origin);
    let center = xy(origin
        .to_work([center[0], center[1], row[0][2]])
        .map(round3));
    let quarter = |i: usize| around(&points, i * stride, (i + 1) * stride, 0.002, Some(center));
    let Some(arcs) = (0..4).map(quarter).collect::<Option<Vec<_>>>() else {
        return Vec::new();
    };
    arcs.iter()
        .map(|arc| {
            let mut arc = arc.json(0);
            arc["kind"] = json!("step-circle");
            arc
        })
        .collect()
}

impl Arc {
    /// simulationArcGeometry: the direction of travel after `at` of the
    /// `count` chords of its samples, in the frame of the program.
    pub(in crate::machining) fn tangent(&self, at: usize, count: usize) -> Point {
        let [x, y, _] = self.first;
        let angle = atan2(y - self.center[1], x - self.center[0]);
        let sign = if self.clockwise { -1. } else { 1. };
        let (s, c) = trig(angle + sign * self.sweep * at as f64 / count as f64);
        [-sign * s, sign * c, 0.]
    }

    pub(in crate::machining) fn count(&self, sagitta: f64) -> usize {
        let step = 2. * acos((1. - sagitta / self.radius).clamp(-1., 1.));
        (self.sweep / step.max(1e-6)).ceil().max(2.) as usize
    }

    /// mach3ArcSamples. Both ends are the rounded program points themselves.
    pub(in crate::machining) fn samples(&self, origin: &Origin, sagitta: f64) -> Vec<Point> {
        let count = self.count(sagitta);
        let [x, y, z] = self.first;
        let angle = atan2(y - self.center[1], x - self.center[0]);
        let turn = if self.clockwise {
            -self.sweep
        } else {
            self.sweep
        };
        let mut points = vec![origin.from_work(self.first)];
        for i in 1..count {
            let (s, c) = trig(angle + turn * i as f64 / count as f64);
            points.push(origin.from_work([
                self.center[0] + self.radius * c,
                self.center[1] + self.radius * s,
                z,
            ]));
        }
        points.push(origin.from_work(self.last));
        points
    }

    /// Fields in the order of arcCandidate. `offset` moves a local row.
    pub(in crate::machining) fn json(&self, offset: usize) -> Value {
        json!({"start":offset+self.start,"end":offset+self.end,"center":self.center,
            "clockwise":self.clockwise,"radius":self.radius,"sweep":self.sweep,"z":self.first[2],
            "startPoint":self.first,"endPoint":self.last,"tolerance":self.tolerance,
            "maxDeviation":self.deviation})
    }
}

#[cfg(test)]
mod tests {
    use super::round6;

    #[test]
    fn a_coordinate_rounds_as_to_fixed_just_below_a_tie() {
        assert_eq!(round6(5e-7), 0.);
        assert_eq!(round6(-0.0000775), -0.000077);
        assert_eq!(round6(0.0000125), 0.000013);
    }
}
