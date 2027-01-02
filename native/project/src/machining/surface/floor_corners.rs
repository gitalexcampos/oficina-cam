//! Rounded corner certification and the arc-length feed window.
use super::*;
use crate::machining::holes::tan;
use crate::machining::indexed::angle::acos;
impl Level<'_> {
    pub(super) fn corners(&mut self, row: &[XY]) -> Checked<(Vec<XY>, Vec<f64>)> {
        let deviation = 0.08_f64
            .min(self.tol / 2.)
            .min(self.r * 0.05)
            .min(self.load * 0.1);
        let sagitta = 0.002_f64.min(deviation / 8.);
        let budget = (deviation - sagitta - 0.0015).max(0.);
        let mut result = vec![row[0]];
        let mut changed = false;
        for w in row.windows(3) {
            check(self.cancelled)?;
            let (a, b, c) = (w[0], w[1], w[2]);
            let before = dist(a, b);
            let after = dist(b, c);
            if before.min(after) < 1e-10 {
                return Err(OUTSIDE.into());
            }
            let u = sub(b, a).map(|v| v / before);
            let v = sub(c, b).map(|v| v / after);
            let angle = atan2(cross(u, v), dot(u, v));
            let turn = angle.abs();
            if before.min(after) < 0.01 || turn < PI / 6. || turn > PI * 5. / 6. {
                result.push(b);
                continue;
            }
            let tangent = tan(turn / 2.);
            let scale = 1. / trig(turn / 2.).1 - 1.;
            let radius = (budget / scale)
                .min(before.min(after) * 0.24 / tangent)
                .min(self.r * 0.5)
                .min(self.load * 0.5);
            let trim = radius * tangent;
            if radius < 0.02 || trim < 0.01 {
                result.push(b);
                continue;
            }
            let first = sub(b, u.map(|x| x * trim));
            let last = [b[0] + v[0] * trim, b[1] + v[1] * trim];
            let sign = angle.signum();
            let center = [
                first[0] - u[1] * sign * radius,
                first[1] + u[0] * sign * radius,
            ];
            let start = atan2(first[1] - center[1], first[0] - center[0]);
            let step = 2. * acos((1. - sagitta / radius).clamp(-1., 1.));
            let count = (turn / step).ceil().clamp(3., 64.) as usize;
            let mut curve = vec![a, first];
            for i in 1..count {
                let (s, c) = trig(start + angle * i as f64 / count as f64);
                curve.push([center[0] + radius * c, center[1] + radius * s]);
            }
            curve.extend([last, c]);
            self.certify(&curve, 0.0015, true)?;
            self.stats.corners += 1;
            self.stats.max_deviation = self
                .stats
                .max_deviation
                .max(radius * scale + sagitta + 0.0015);
            changed = true;
            result.extend_from_slice(&curve[1..curve.len() - 1]);
        }
        result.push(*row.last().ok_or(OUTSIDE)?);
        if changed {
            self.certify(&result, 0., true)?;
        }
        // The two ring seams are open after insertion of the pilot or link.
        if dist(row[0], *row.last().unwrap()) < 1e-9 {
            return Err(OUTSIDE.into());
        }
        let mut prefix = vec![0.];
        let mut directions = Vec::new();
        for pair in result.windows(2) {
            let span = dist(pair[0], pair[1]);
            if span < 1e-10 {
                return Err(OUTSIDE.into());
            }
            prefix.push(prefix.last().unwrap() + span);
            directions.push(sub(pair[1], pair[0]).map(|v| v / span));
        }
        let total = *prefix.last().unwrap();
        let window = (self.r * 1.5).min(self.load * 2.).min(total / 3.);
        let half = window / 2.;
        let tangent = |s: f64| {
            let d = s.clamp(0., total - 1e-10);
            directions[prefix[1..].partition_point(|&v| v <= d)]
        };
        let factor = |s: f64| {
            let cosine = dot(tangent(s - half), tangent(s + half)).clamp(-1., 1.);
            let angle = acos(cosine) * 180. / PI;
            if angle < 25. {
                1_f64
            } else if angle < 45. {
                0.9
            } else if angle < 65. {
                0.8
            } else if angle < 85. {
                0.7
            } else {
                0.6
            }
        };
        if window < 0.01 || result.len() > 4096 {
            return Err(OUTSIDE.into());
        }
        let mut feeds = vec![self.feed];
        for w in prefix.windows(2) {
            let (a, b) = (w[0], w[1]);
            if b - a > window + 0.002 {
                return Err(OUTSIDE.into());
            }
            let f = factor(a + (b - a) * 0.25)
                .min(factor((a + b) / 2.))
                .min(factor(a + (b - a) * 0.75));
            feeds.push(self.feed * f);
        }
        Ok((result, feeds))
    }
}
