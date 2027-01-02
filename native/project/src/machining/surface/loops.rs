//! parallel-loops.js. Rounded turn between two neighbouring parallel passes.
//! `certify` proves the continuous sweep of the complete cutter. Any refusal
//! here keeps the straight connection which the caller already certified.
use super::arc::{candidate, dot, longest, round6, Arc};
use super::*;
use crate::imports::trig;
use crate::machining::area::Area;
use crate::machining::indexed::angle::acos;
use crate::tooling;
use std::f64::consts::PI;
use std::fmt::{self, Write};

const SAGITTA: f64 = 0.00101;

/// Continuous sweep between two points, with the bulge of an arc chord.
pub(super) type Certify<'a> = dyn FnMut(Point, Point, f64) -> Checked<bool> + 'a;

pub(super) struct Scene<'a> {
    pub p: &'a Value,
    pub origin: &'a Origin,
    pub limits: &'a Value,
    pub size: Point,
    /// Directions along and across the passes.
    pub frame: [[f64; 2]; 2],
    /// The selected area, which replaces the stock as the domain.
    pub area: Option<&'a Area>,
}

/// loopTouchesBox: a segment against a rectangle, touching included.
fn touches(a: Point, b: Point, low: [f64; 2], high: [f64; 2]) -> bool {
    let (mut lo, mut hi) = (0_f64, 1_f64);
    for axis in 0..2 {
        let d = b[axis] - a[axis];
        if d.abs() < 1e-14 {
            if a[axis] < low[axis] || a[axis] > high[axis] {
                return false;
            }
            continue;
        }
        let (u, v) = ((low[axis] - a[axis]) / d, (high[axis] - a[axis]) / d);
        lo = lo.max(u.min(v));
        hi = hi.min(u.max(v));
        if hi < lo {
            return false;
        }
    }
    true
}

/// Every cell of the mask near a segment, enlarged by the bulge of an arc.
fn covered(area: &Area, a: Point, b: Point, extra: f64) -> bool {
    let h = area.h;
    let low = [0, 1].map(|i| ((a[i].min(b[i]) - extra - 1e-10) / h).floor());
    let high = [0, 1].map(|i| ((a[i].max(b[i]) + extra + 1e-10) / h).floor());
    if low[0] < 0.
        || low[1] < 0.
        || high[0] >= area.nx as f64
        || high[1] >= area.ny as f64
        || (high[0] - low[0] + 1.) * (high[1] - low[1] + 1.) > 100_000.
    {
        return false;
    }
    let [x0, y0, x1, y1] = [low[0], low[1], high[0], high[1]].map(|v| v as usize);
    (y0..=y1).all(|y| {
        (x0..=x1).all(|x| {
            let from = [x, y].map(|v| v as f64 * h - extra);
            let to = [x, y].map(|v| (v + 1) as f64 * h + extra);
            area.mask[y * area.nx + x] || !touches(a, b, from, to)
        })
    })
}

pub(super) struct Loop {
    pub points: Vec<Point>,
    pub arcs: Vec<Arc>,
    incoming: [f64; 2],
    outgoing: [f64; 2],
}

fn same(a: Point, b: Point) -> bool {
    (0..3).all(|i| (a[i] - b[i]).abs() < 1e-8)
}

/// JSON.stringify of a plain value, which writes integral doubles without .0.
pub(in crate::machining) fn text(v: &Value) -> String {
    let mut out = String::new();
    // Writing into a string never fails.
    let _ = write(v, &mut out);
    out
}

/// The same text, for a value too large to copy.
pub(in crate::machining) fn write(v: &Value, out: &mut impl Write) -> fmt::Result {
    match v {
        Value::Number(n) => out.write_str(&tooling::number(n.as_f64().unwrap_or(f64::NAN))),
        Value::Array(a) => {
            out.write_str("[")?;
            for (i, v) in a.iter().enumerate() {
                if i > 0 {
                    out.write_str(",")?;
                }
                write(v, out)?;
            }
            out.write_str("]")
        }
        Value::Object(o) => {
            out.write_str("{")?;
            for (i, (k, v)) in o.iter().enumerate() {
                if i > 0 {
                    out.write_str(",")?;
                }
                write!(out, "{}:", json!(k))?;
                write(v, out)?;
            }
            out.write_str("}")
        }
        _ => write!(out, "{v}"),
    }
}

impl Scene<'_> {
    pub(super) fn rounded(&self, q: Point) -> Point {
        self.origin.from_work(self.origin.to_work(q).map(round3))
    }

    pub(super) fn scan(&self, q: Point) -> [f64; 2] {
        self.frame.map(|axis| dot([q[0], q[1]], axis))
    }

    fn model(&self, [u, v, z]: Point) -> Point {
        let [along, cross] = self.frame;
        [u * along[0] + v * cross[0], u * along[1] + v * cross[1], z]
    }

    fn domain(&self, a: Point, b: Point, extra: f64) -> bool {
        if !a.iter().chain(&b).all(|v| v.is_finite()) {
            return false;
        }
        if self.limits["enabled"] == true
            && (a[2].min(b[2]) < number(&self.limits["bottom"]) - 1e-9
                || a[2].max(b[2]) > number(&self.limits["top"]) + 1e-9)
        {
            return false;
        }
        if let Some(area) = self.area {
            return covered(area, a, b, extra);
        }
        let margin = margins(self.p);
        let room = number(&self.p["step"]) + 0.002;
        [a, b].iter().all(|q| {
            (0..2).all(|i| {
                q[i] - extra >= -margin[i] - room && q[i] + extra <= self.size[i] + margin[i] + room
            })
        })
    }

    fn tangent(&self, row: &[Point], at_end: bool) -> Option<[f64; 2]> {
        let pick = |i: usize| {
            self.rounded(if at_end {
                row[row.len() - 1 - i]
            } else {
                row[i]
            })
        };
        let end = pick(0);
        for i in 1..row.len() {
            let q = pick(i);
            let (dx, dy) = if at_end {
                (end[0] - q[0], end[1] - q[1])
            } else {
                (q[0] - end[0], q[1] - end[1])
            };
            let norm = length([dx, dy]);
            if norm > 0.002 {
                return Some([dx / norm, dy / norm]);
            }
        }
        None
    }

    fn work(&self, q: Point) -> Point {
        self.origin.to_work(q).map(round3)
    }

    fn tolerance(&self) -> f64 {
        field(self.p, "meshTolerance", 0.1)
    }

    fn known(&self, points: &[Point], start: usize, end: usize) -> Option<Arc> {
        if end < start + 4 {
            return None;
        }
        let row: Vec<_> = points[start..=end].iter().map(|&q| self.work(q)).collect();
        let n = row.len() - 1;
        // The middle is taken before the window is cut, as in loopKnownArc.
        let (a, b, c) = (row[0], row[(start + end) / 2 - start], row[n]);
        let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
        let (vx, vy) = (c[0] - a[0], c[1] - a[1]);
        let cross = ux * vy - uy * vx;
        if cross.abs() < 1e-14 {
            return None;
        }
        let (uu, vv) = (ux * ux + uy * uy, vx * vx + vy * vy);
        let center = [
            a[0] + (uu * vy - vv * uy) / (2. * cross),
            a[1] + (ux * vv - vx * uu) / (2. * cross),
        ];
        let center: [f64; 2] = std::array::from_fn(|i| a[i] + round6(center[i] - a[i]));
        let tolerance = 0.02_f64.min(self.tolerance() / 4.);
        if !center.iter().all(|v| v.is_finite()) || tolerance.is_nan() || tolerance <= 0. {
            return None;
        }
        let mut arc = candidate(&row, 0, n, tolerance)?;
        if arc.clockwise != (cross < 0.) || (0..2).any(|i| (arc.center[i] - center[i]).abs() > 1e-8)
        {
            return None;
        }
        (arc.start, arc.end) = (start, end);
        Some(arc)
    }

    fn arc_clear(&self, arc: &Arc, certify: &mut Certify) -> Checked<bool> {
        for w in arc.samples(self.origin, 0.001).windows(2) {
            if !self.domain(w[0], w[1], SAGITTA) || !certify(w[0], w[1], SAGITTA)? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    // fitMach3Arcs, for a turn whose three anchors gave no arc.
    fn fitted(&self, points: &[Point], certify: &mut Certify) -> Checked<Vec<Arc>> {
        let limit = 0.02_f64.min(self.tolerance() / 4.);
        let mut arcs = Vec::new();
        if points.len() < 5 || limit < 0.00001 {
            return Ok(arcs);
        }
        let row: Vec<_> = points.iter().map(|&q| self.work(q)).collect();
        let mut start = 0;
        while start + 4 < row.len() {
            let last = (row.len() - 1).min(start + 512);
            if let Some(arc) = longest(&row, start, last, limit) {
                if self.arc_clear(&arc, certify)? {
                    start = arc.end;
                    arcs.push(arc);
                    continue;
                }
            }
            start += 1;
        }
        Ok(arcs)
    }

    /// createParallelLoop. `from` and `to` are the rounded ends of both rows.
    pub(super) fn turn(
        &self,
        [before, after]: [&[Point]; 2],
        [from, to]: [Point; 2],
        certify: &mut Certify,
    ) -> Checked<Option<Loop>> {
        let step = number(&self.p["step"]);
        let (Some(incoming), Some(outgoing)) =
            (self.tangent(before, true), self.tangent(after, false))
        else {
            return Ok(None);
        };
        let along = self.frame[0];
        let heading = dot(incoming, along);
        if heading == 0. || heading.is_nan() {
            return Ok(None);
        }
        let sign = heading.signum();
        if heading * sign < 0.999 || dot(outgoing, along) * sign > -0.999 {
            return Ok(None);
        }
        let (a, b) = (self.scan(from), self.scan(to));
        let across = b[1] - a[1];
        let radius = across.abs() / 2.;
        if across.abs() < 0.0005
            || across.abs() > step + 0.002
            || (a[0] - b[0]).abs() > step + 0.002
        {
            return Ok(None);
        }
        let u = if sign > 0. {
            a[0].max(b[0])
        } else {
            a[0].min(b[0])
        };
        let v = (a[1] + b[1]) / 2.;
        let tolerance = (self.tolerance() / 16.).clamp(0.0001, 0.001);
        let angle = 2. * acos((1. - tolerance / radius).max(-1.));
        let count = (PI / angle.max(1e-6)).ceil().max(16.);
        let divisions = (count / 4.).ceil() * 4.;
        if divisions > 256. {
            return Ok(None);
        }
        let mut points = vec![from];
        let mut append = |q: Point| {
            let q = self.rounded(q);
            if !points.last().is_some_and(|&old| same(old, q)) {
                points.push(q);
            }
            points.len() - 1
        };
        let start = append(self.model([u, a[1], from[2]]));
        let mut end = start;
        for i in 1..=divisions as usize {
            let t = i as f64 / divisions;
            let (sin, cos) = trig(PI * t);
            end = append(self.model([
                u + sign * radius * sin,
                v - across * 0.5 * cos,
                from[2] + (to[2] - from[2]) * t,
            ]));
        }
        append(to);
        if points.len() < 5 || !same(points[0], from) || !same(points[points.len() - 1], to) {
            return Ok(None);
        }
        for w in points.windows(2) {
            if !self.domain(w[0], w[1], 0.) || !certify(w[0], w[1], 0.)? {
                return Ok(None);
            }
        }
        let mut arcs = Vec::new();
        if from[2] == to[2] {
            let middle = (start + end) / 2;
            for (i, [lo, hi]) in [[start, end], [start, middle], [middle, end]]
                .into_iter()
                .enumerate()
            {
                if let Some(arc) = self.known(&points, lo, hi) {
                    if self.arc_clear(&arc, certify)? {
                        arcs.push(arc);
                    }
                }
                // A complete half turn needs no quarter.
                if i == 0 && !arcs.is_empty() {
                    break;
                }
            }
            if arcs.is_empty() {
                arcs = self.fitted(&points, certify)?;
            }
        }
        Ok(Some(Loop {
            points,
            arcs,
            incoming,
            outgoing,
        }))
    }

    fn stamp(&self) -> String {
        let p = self.p;
        let origin = self.origin;
        text(&json!([
            p["operation"],
            p["tool"],
            p["diameter"],
            p["flute"],
            p["taperAngle"],
            p["allowance"],
            p["step"],
            p["parallelAngle"],
            p["direction"],
            p["areaMode"],
            p["resolution"],
            p["meshTolerance"],
            p["top"],
            margins(p),
            self.size,
            self.limits,
            origin.position,
            origin.axes,
            origin.axis_x
        ]))
    }

    pub(super) fn json(&self, turn: &Loop, [from, to]: [Point; 2]) -> Value {
        let arcs: Vec<_> = turn.arcs.iter().map(|arc| arc.json(0)).collect();
        let hash = text(&json!([turn.points, arcs]))
            .bytes()
            .fold(2_166_136_261_u32, |hash, byte| {
                (hash ^ u32::from(byte)).wrapping_mul(16_777_619)
            });
        json!({"version":1,"from":from,"to":to,"incoming":turn.incoming,"outgoing":turn.outgoing,
            "points":turn.points,"arcs":arcs,"stamp":self.stamp(),"geometryHash":hash})
    }
}
