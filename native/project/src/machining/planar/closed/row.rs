//! Positions along one closed ring and the rows cut from it. From profile-2d.js
//! and profile-entry.js.
use super::outline::Circle;
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::atan2;
use crate::machining::surface::length;
use crate::machining::{holes::helix_from, planar::lines::RESOLUTION, region::Stop};

/// profileMetrics.
pub(super) struct Metric<'a> {
    pub ring: &'a [Point],
    /// Distance from the start to each point.
    pub along: Vec<f64>,
    pub length: f64,
}

#[derive(Clone, Copy)]
pub(super) struct Spot {
    pub point: Point,
    pub tangent: Point,
    pub normal: Point,
    pub d: f64,
}

impl<'a> Metric<'a> {
    pub(super) fn new(ring: &'a [Point]) -> Self {
        let mut length = 0.;
        let mut along = vec![0.];
        for ab in ring.windows(2) {
            length += distance(ab[0], ab[1]);
            along.push(length);
        }
        Self {
            ring,
            along,
            length,
        }
    }

    /// profileAt, for any distance around the ring.
    pub(super) fn at(&self, d: f64) -> Spot {
        let d = (d % self.length + self.length) % self.length;
        let i = self
            .along
            .partition_point(|&v| v <= d)
            .saturating_sub(1)
            .min(self.along.len() - 2);
        let (a, b) = (self.ring[i], self.ring[i + 1]);
        let length = self.along[i + 1] - self.along[i];
        let t = (d - self.along[i]) / length;
        let tangent = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
        Spot {
            point: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])],
            tangent,
            normal: [tangent[1], -tangent[0]],
            d,
        }
    }
}

/// profileCompact: points in the middle of a straight move.
pub(super) fn compact(row: Vec<Pose>) -> Vec<Pose> {
    let mut out: Vec<Pose> = Vec::with_capacity(row.len());
    for point in row {
        while let [.., a, b] = out[..] {
            let u: Pose = std::array::from_fn(|i| b[i] - a[i]);
            let v: Pose = std::array::from_fn(|i| point[i] - b[i]);
            let (lu, lv) = (length(u), length(v));
            let cross = [
                u[1] * v[2] - u[2] * v[1],
                u[2] * v[0] - u[0] * v[2],
                u[0] * v[1] - u[1] * v[0],
            ];
            if lu == 0.
                || lv == 0.
                || length(cross) > 1e-10 * lu * lv
                || u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0.
            {
                break;
            }
            out.pop();
        }
        out.push(point);
    }
    out
}

/// One position of the cut and the lowest height which the tabs allow there.
#[derive(Clone, Copy)]
pub(super) struct Sample {
    pub point: Point,
    pub d: f64,
    pub floor: f64,
}

impl Sample {
    pub(super) fn pose(&self, z: f64) -> Pose {
        [self.point[0], self.point[1], z]
    }
}

/// circularRamp: a helix, while the circle and the budget allow it.
pub(super) fn circular(
    circle: Option<Circle>,
    ring: &[Point],
    turns: f64,
    [from, to]: [f64; 2],
    tolerance: f64,
    budget: f64,
    clockwise: bool,
    cancelled: Stop,
) -> Plan<Option<(Vec<Pose>, Vec<Value>)>> {
    let Some(Circle { center, radius }) = circle else {
        return Ok(None);
    };
    if tolerance < 0.004 || from - to < turns * 0.002 {
        return Ok(None);
    }
    let seam = ring[0];
    let angle = atan2(seam[1] - center[1], seam[0] - center[0]);
    let chord = 8. * (0.003 - 3_f64.sqrt() * 0.0005);
    let count = (PI * (radius / chord).sqrt()).ceil().max(4.);
    if 1. + 2. * turns * count > budget {
        return Ok(None);
    }
    let (mut row, arcs) = helix_from(
        angle,
        center,
        radius,
        turns as usize,
        clockwise,
        [from, to],
        cancelled,
    )?;
    // Both ends of each half turn keep the exact seam, or its opposite.
    let opposite = [0, 1].map(|k| 2. * center[k] - seam[k]);
    row[0] = [seam[0], seam[1], from];
    for (i, arc) in arcs.iter().enumerate() {
        let end = arc["end"].as_u64().ok_or(INVALID)? as usize;
        let [x, y] = if i % 2 == 1 { seam } else { opposite };
        row[end] = [x, y, num(&arc["zEnd"])?];
    }
    Ok(Some((row, arcs)))
}

/// What partialContourLayer needs of one layer.
pub(super) struct Layer<'a> {
    pub samples: &'a [Sample],
    pub circle: Option<Circle>,
    pub clockwise: bool,
    /// Chords of the ring.
    pub count: usize,
    pub start: f64,
    pub from: f64,
    pub to: f64,
    pub slope: f64,
    pub budget: f64,
}

/// The ramp, the cut, and where the next layer starts.
type Lap = (Vec<Pose>, Vec<Pose>, f64);

impl Layer<'_> {
    pub(super) fn lap(&self, cancelled: Stop) -> Plan<Lap> {
        let last = self.samples.len() - 1;
        let perimeter = match self.circle {
            Some(circle) => 2. * PI * circle.radius,
            None => self.samples[last].d,
        };
        let run = (self.from - self.to) / self.slope;
        let size = if self.circle.is_some() {
            self.count
        } else {
            last
        };
        let turns = (run / perimeter).floor();
        if !(run >= 0.0015 && perimeter > 0.)
            || !run.is_finite()
            || size as f64 * (turns + 2.) > self.budget
        {
            return Err(RESOLUTION.into());
        }
        match self.circle {
            Some(circle) => self.round(circle, run, perimeter),
            None => self.sampled(size, perimeter, turns as usize, cancelled),
        }
    }

    fn round(&self, circle: Circle, run: f64, perimeter: f64) -> Plan<Lap> {
        let Circle { center, radius } = circle;
        let first = self.samples[0].point;
        let phase = atan2(first[1] - center[1], first[0] - center[0]);
        let sign = if self.clockwise { -1. } else { 1. };
        let at = |d: f64, z: f64| {
            let (s, c) = trig(phase + sign * d / radius);
            [center[0] + radius * c, center[1] + radius * s, z]
        };
        let size = self.count as f64;
        let n = (size * run / perimeter).ceil().max(1.);
        if n + size + 2. > self.budget {
            return Err(RESOLUTION.into());
        }
        let end = self.start + run;
        let drop = self.from - self.to;
        let mut ramp: Vec<Pose> = (0..n as usize)
            .map(|i| i as f64)
            .map(|i| at(self.start + run * i / n, self.from - drop * i / n))
            .collect();
        let mut cut: Vec<Pose> = (0..self.count)
            .map(|i| at(end + perimeter * i as f64 / size, self.to))
            .collect();
        ramp.push(cut[0]);
        cut.push(cut[0]);
        Ok((ramp, cut, end))
    }

    fn point(&self, d: f64, z: f64) -> Pose {
        let i = self
            .samples
            .partition_point(|s| s.d <= d)
            .saturating_sub(1)
            .min(self.samples.len() - 2);
        let (a, b) = (self.samples[i], self.samples[i + 1]);
        if d == a.d {
            return a.pose(z);
        }
        let t = (d - a.d) / (b.d - a.d);
        let [x, y] = [0, 1].map(|k| a.point[k] + (b.point[k] - a.point[k]) * t);
        [x, y, z]
    }

    /// A tab can lift the cutter during the entry. The ramp then goes on from
    /// that height, instead of catching up in one step.
    fn sampled(&self, size: usize, perimeter: f64, turns: usize, cancelled: Stop) -> Plan<Lap> {
        let (to, slope) = (self.to, self.slope);
        let mut ramp = vec![self.point(self.start, self.from)];
        let mut previous = self.start;
        for lap in 0..=turns + 2 {
            check(cancelled)?;
            for s in &self.samples[..size] {
                let d = lap as f64 * perimeter + s.d;
                if d <= previous + 1e-10 {
                    continue;
                }
                let z = ramp[ramp.len() - 1][2];
                let reach = (z - to) / slope;
                if s.floor <= to && reach <= d - previous {
                    let end = (previous + reach) % perimeter;
                    ramp.push(self.point(end, to));
                    return self.close(ramp, size, perimeter, end);
                }
                ramp.push(s.pose(s.floor.max(z - (d - previous) * slope)));
                if (ramp.len() + size) as f64 > self.budget {
                    return Err(RESOLUTION.into());
                }
                previous = d;
            }
        }
        Err(RESOLUTION.into())
    }

    fn close(&self, ramp: Vec<Pose>, size: usize, perimeter: f64, end: f64) -> Plan<Lap> {
        let first = ramp[ramp.len() - 1];
        let mut cut = vec![first];
        for lap in 0..2 {
            for s in &self.samples[..size] {
                let d = lap as f64 * perimeter + s.d - end;
                if d > 1e-10 && d < perimeter - 1e-10 {
                    cut.push(s.pose(self.to.max(s.floor)));
                }
            }
        }
        cut.push(first);
        if (ramp.len() + cut.len()) as f64 > self.budget {
            return Err(RESOLUTION.into());
        }
        Ok((ramp, cut, end))
    }
}
