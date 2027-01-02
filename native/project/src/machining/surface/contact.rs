//! adaptive-2d.js::certifyTransferEngagement. Bins without a disk witness
//! count against both angular and radial limits for the complete interval.
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::{acos, atan2};
use std::f64::consts::PI;

struct Trial<'a> {
    bounds: &'a Bounds,
    radius: f64,
    radial: f64,
    limit: usize,
    widths: [f64; 180],
    offsets: [XY; 180],
    accepted: &'a [Segment],
    line: Segment,
    count: usize,
    half: f64,
    margin: f64,
}

impl Trial<'_> {
    fn clear(&self, p: XY, margin: f64) -> bool {
        if self.bounds.air(p, margin) {
            return true;
        }
        if self.radius < margin {
            return false;
        }
        let r = self.radius - margin;
        self.accepted.iter().rev().any(|s| {
            let [x, y] = s.delta(p);
            x * x + y * y <= r * r
        })
    }

    fn certify(&self, first: usize, end: usize) -> bool {
        let span = (end - first) as f64;
        let t = (first as f64 + span / 2.) / self.count as f64;
        let [x, y] = self.line.at(t);
        let margin = span * self.half + self.margin + if span > 1. { 1e-10 } else { 0. };
        let mut width = 0.;
        let mut unresolved = 0;
        for (i, [dx, dy]) in self.offsets.iter().enumerate() {
            if self.clear([x + dx, y + dy], margin) {
                continue;
            }
            width += self.radius * self.widths[i];
            unresolved += 1;
            if unresolved > self.limit || width > self.radial + 1e-10 {
                if end - first == 1 {
                    return false;
                }
                let mid = first + (end - first) / 2;
                return self.certify(mid, end) && self.certify(first, mid);
            }
        }
        true
    }
}

// A new trial starts with a solid blank. Only previously accepted cuts in
// this trial may contribute witnesses, even for the second, narrower pitch.
pub(super) fn verify(
    bounds: &Bounds,
    points: &[XY],
    radius: f64,
    radial: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Option<Vec<Segment>>> {
    let mut accepted = Vec::new();
    let step = PI / 180.;
    let widths =
        std::array::from_fn(|i| trig((i as f64 - 89.) * step).0 - trig((i as f64 - 90.) * step).0);
    let target = acos(1. - radial / radius) * 180. / PI;
    let limit = (target + 1e-8).floor() as usize;
    for pair in points.windows(2) {
        check(cancelled)?;
        let line = Segment::new(pair[0], pair[1]);
        let distance = length(line.d);
        let heading = atan2(line.d[1], line.d[0]);
        let count = (distance / 0.027).ceil().max(1.) as usize;
        if distance == 0. || !distance.is_finite() || count > 0x7ffffff0 {
            return Err(OUTSIDE.into());
        }
        let offsets = std::array::from_fn(|i| {
            let (sin, cos) = trig(heading + (i as f64 - 89.5) * step);
            [radius * cos, radius * sin]
        });
        let trial = Trial {
            bounds,
            radius,
            radial,
            limit,
            widths,
            offsets,
            accepted: &accepted,
            line,
            count,
            half: distance / (2. * count as f64),
            margin: 2. * radius * trig(step / 4.).0,
        };
        for first in (0..count).step_by(8).rev() {
            check(cancelled)?;
            if !trial.certify(first, count.min(first + 8)) {
                return Ok(None);
            }
        }
        accepted.push(line);
    }
    Ok(Some(accepted))
}
