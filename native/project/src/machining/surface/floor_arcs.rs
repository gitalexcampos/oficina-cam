//! arc-motion.js, G17 only. Test all sampled arc chords with the original
//! sagitta reserve. A lift or feed change terminates the candidate window.
use super::*;

struct Arc {
    end: usize,
    center: XY,
    clockwise: bool,
    radius: f64,
    sweep: f64,
    deviation: f64,
}

fn round6(v: f64) -> f64 {
    let lower = (v.abs() * 1e6).floor();
    let up = v.abs().mul_add(1e6, -lower) >= 0.5;
    ((lower + f64::from(u8::from(up))) / 1e6).copysign(v)
}

fn candidate(row: &[Point], start: usize, end: usize, tolerance: f64) -> Option<Arc> {
    let a = xy(row[start]);
    let b = xy(row[(start + end) / 2]);
    let c = xy(row[end]);
    let u = sub(b, a);
    let v = sub(c, a);
    let det = cross(u, v);
    if dist(c, a) < 0.002 || det.abs() < 1e-10 * (length(u) * length(v)).max(1.) {
        return None;
    }
    let target = [
        a[0] + (dot(u, u) * v[1] - dot(v, v) * u[1]) / (2. * det),
        a[1] + (u[0] * dot(v, v) - v[0] * dot(u, u)) / (2. * det),
    ];
    let center = std::array::from_fn(|i| a[i] + round6(target[i] - a[i]));
    let radius = dist(a, center);
    if !(0.05..=1e6).contains(&radius) || (dist(c, center) - radius).abs() > 0.000002 {
        return None;
    }
    let mut sign = 0.;
    let mut sweep = 0.;
    let mut deviation = 0_f64;
    for w in row[start..=end].windows(2) {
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
        end,
        center,
        clockwise: sign < 0.,
        radius,
        sweep: sweep.abs(),
        deviation: deviation + 0.000002,
    })
}

impl Level<'_> {
    pub(super) fn arcs(
        &mut self,
        row: &[XY],
        feeds: &[f64],
        blocked: &[bool],
        offset: usize,
        out: &mut Vec<Value>,
    ) -> Checked<()> {
        let limit = 0.02_f64.min(self.tol / 4.);
        let work: Vec<_> = row
            .iter()
            .map(|&p| self.origin.to_work(at(p, self.z)).map(round3))
            .collect();
        let mut start = 0;
        while start + 4 < row.len() {
            check(self.cancelled)?;
            if blocked[start + 1] {
                start += 1;
                continue;
            }
            let mut last = (row.len() - 1).min(start + 512);
            for i in start + 2..=last {
                if blocked[i] || feeds[i] != feeds[start + 1] {
                    last = i - 1;
                    break;
                }
            }
            let mut best = None;
            let mut end = start + 4;
            while end <= last {
                if let Some(arc) = candidate(&work, start, end, limit) {
                    best = Some(arc);
                    if end == last {
                        break;
                    }
                    end = (end + (end - start)).min(last);
                } else {
                    if let Some(arc) = &best {
                        let mut lo = arc.end + 1;
                        let mut hi = end - 1;
                        while lo <= hi {
                            let mid = (lo + hi) / 2;
                            if let Some(better) = candidate(&work, start, mid, limit) {
                                best = Some(better);
                                lo = mid + 1;
                            } else {
                                hi = mid - 1;
                            }
                        }
                    }
                    break;
                }
            }
            let Some(arc) = best else {
                start += 1;
                continue;
            };
            let Arc {
                end,
                center,
                clockwise,
                radius,
                sweep,
                deviation,
            } = arc;
            let first = work[start];
            let step = 2. * (1. - 0.001 / radius).clamp(-1., 1.).acos();
            let count = (sweep / step.max(1e-6)).ceil().max(2.) as usize;
            if count > 4096 {
                return Err(OUTSIDE.into());
            }
            let angle = atan2(first[1] - center[1], first[0] - center[0]);
            let mut points = vec![xy(self.origin.from_work(first))];
            for i in 1..count {
                let (s, c) =
                    trig(angle + if clockwise { -sweep } else { sweep } * i as f64 / count as f64);
                points.push(xy(self.origin.from_work([
                    center[0] + radius * c,
                    center[1] + radius * s,
                    first[2],
                ])));
            }
            points.push(xy(self.origin.from_work(work[end])));
            self.certify(&points, 0.00101, false)?;
            out.push(
                json!({"start":offset+start,"end":offset+end,"center":center,"clockwise":clockwise,
                "radius":radius,"sweep":sweep,"z":first[2],"startPoint":first,"endPoint":work[end],
                "tolerance":limit,"maxDeviation":deviation}),
            );
            start = end;
        }
        Ok(())
    }
}
