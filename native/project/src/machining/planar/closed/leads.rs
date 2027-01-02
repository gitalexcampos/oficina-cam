//! The approach and the withdrawal of a closed contour, from profile-2d.js:
//! profileSeam, contourLeadCheck and the ends of each radial pass.
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::atan2;
use crate::machining::leads::motion::transition;
use crate::machining::leads::options::Side;
use crate::machining::leads::selection::{exit, markers, seam, Binding, Bound};
use crate::machining::leads::{STALE, UNSAFE};
use std::f64::consts::SQRT_2;

/// What one pass needs to come in and to go out.
pub(super) struct Around<'a> {
    pub binding: Binding,
    /// The contour that holds the picked positions.
    pub source: usize,
    /// The owner of the tabs. All of them for the silhouette.
    pub owner: Option<usize>,
    pub side: Side,
    /// A tab did not move the start of the cut.
    pub kept: bool,
    pub compensation: f64,
    /// The islands of the saved cavity.
    pub cavity: Option<Field<'a>>,
}

/// profileSeam. A rotated circle keeps its equal parts and its true radius.
pub(super) fn start(
    row: &[Point],
    binding: &Binding,
    reverse: bool,
    circle: Option<Circle>,
) -> Plan<Vec<Point>> {
    let entry = binding.entry.as_ref().filter(|bound| bound.valid);
    let bound = entry.or(binding.exit.as_ref()).filter(|bound| bound.valid);
    let (Some(Circle { center, radius }), Some(bound)) = (circle, bound) else {
        return seam(row, binding, reverse);
    };
    let phase = atan2(bound.point[1] - center[1], bound.point[0] - center[0]);
    let count = row.len() - 1;
    let sign = if reverse { -1. } else { 1. };
    let mut out: Vec<Point> = (0..count)
        .map(|i| {
            let (s, c) = trig(phase + sign * i as f64 * 2. * PI / count as f64);
            [center[0] + radius * c, center[1] + radius * s]
        })
        .collect();
    out.push(out[0]);
    Ok(out)
}

impl<'a> Planner<'a> {
    /// The offset of a silhouette can split or merge chains. Never guess which
    /// original reference belongs to such a chain.
    pub(super) fn source_of(
        &self,
        index: usize,
        row: &[Point],
        count: usize,
        used: &mut Vec<usize>,
    ) -> Plan<usize> {
        let mut source = index;
        if self.legacy.is_some() && self.sources.len() > 1 {
            let away = |s: &Source| tabs::nearest(&Metric::new(&s.profile.ring), row[0]).1;
            let mut list: Vec<_> = self.sources.iter().map(away).enumerate().collect();
            list.sort_by(|a, b| a.1.total_cmp(&b.1));
            if list[1].1 - list[0].1 < 0.001 {
                return Err(STALE.into());
            }
            source = list[0].0;
        }
        if count != self.sources.len() || used.contains(&source) {
            return Err(STALE.into());
        }
        used.push(source);
        Ok(source)
    }

    /// contourLeadCheck: the whole swept disk, and not only its end.
    fn clear(&mut self, around: &mut Around, a: Pose, b: Pose) -> Plan<bool> {
        let [from, to] = [a, b].map(|[x, y, _]| [x, y]);
        let (inside, source) = (self.o.inside, around.source);
        let cancelled = self.cancelled;
        let own = &mut self.sources[source];
        let field = match (&mut self.legacy, &mut own.field) {
            (Some(field), _) | (None, Some(field)) => field,
            _ => {
                let side = &mut own.sides[usize::from(inside)];
                if side.is_none() {
                    *side = Some(Field::ring(&own.profile.ring, !inside, cancelled)?);
                }
                side.as_mut().ok_or(INVALID)?
            }
        };
        if !(field.clearance(from, to)? >= around.compensation + 0.001) {
            return Ok(false);
        }
        let least = self.o.radius + 0.001;
        if let Some(cavity) = &mut around.cavity {
            if !(cavity.clearance(from, to)? >= least) {
                return Ok(false);
            }
        }
        let first = self.sources[source].profile.ring[0];
        for (i, other) in self.sources.iter_mut().enumerate() {
            if i == source {
                continue;
            }
            let within = pocket::contains(first, &other.profile.ring);
            let side = &mut other.sides[usize::from(within)];
            if side.is_none() {
                *side = Some(Field::ring(&other.profile.ring, !within, cancelled)?);
            }
            let field = side.as_mut().ok_or(INVALID)?;
            if !(field.clearance(from, to)? >= least) {
                return Ok(false);
            }
        }
        if !self.tabs.any(around.owner) {
            return Ok(true);
        }
        let guard = self.o.sample_step + 0.004;
        let n = (distance(from, to) / guard).ceil().max(1.);
        if n > 100_000. {
            return Ok(false);
        }
        for i in 0..=n as usize {
            let q: Pose = std::array::from_fn(|k| a[k] + (b[k] - a[k]) * i as f64 / n);
            let floor = self
                .tabs
                .floor(around.owner, [q[0], q[1]], self.o.radius, guard);
            if q[2] < floor - 1e-8 {
                return Ok(false);
            }
        }
        Ok(true)
    }

    fn lead(&mut self, around: &mut Around, row: &[Pose], on: bool) -> Plan<Option<Vec<Pose>>> {
        let Some(leads) = self.leads else {
            return Ok(None);
        };
        let (safe, side) = (num(&self.p["safe"])?, around.side);
        transition(leads, safe, row, on, side, &mut |a, b| {
            self.clear(around, a, b)
        })
    }

    /// Writes the approach to the height `top` and returns where it ends. It
    /// shares the drop of the first ramp and never plunges into uncut stock.
    pub(super) fn approach(
        &mut self,
        around: &mut Around,
        lap: &Lap,
        top: f64,
    ) -> Plan<Option<f64>> {
        let head = [lap.row[0].pose(top), lap.row[1].pose(top)];
        let Some(mut row) = self.lead(around, &head, true)? else {
            return Ok(None);
        };
        let mut along = vec![0.];
        for ab in row.windows(2) {
            let [a, b] = [ab[0], ab[1]].map(|[x, y, _]| [x, y]);
            along.push(along[along.len() - 1] + distance(a, b));
        }
        let length = along[along.len() - 1];
        // At least half of the drop stays with the original ramp.
        let drop = if self.o.continuous {
            0.
        } else {
            (length * self.o.slope).min((self.o.entry_top - self.o.levels[0]) / 2.)
        };
        for (q, travel) in row.iter_mut().zip(along).skip(1) {
            q[2] -= drop * travel / length;
        }
        let end = row[row.len() - 1][2];
        self.append(row, true, false, Vec::new())?;
        Ok(Some(end))
    }

    /// The whole lap comes first. Only then a span already cut is followed to
    /// another exit, with the envelope of the tabs and never across the part.
    pub(super) fn leave(&mut self, around: &mut Around, entry: usize) -> Plan<()> {
        let extra = exit(self.moves.rows.last().ok_or(INVALID)?, &around.binding)?;
        if extra.len() > 1 {
            self.append(extra, false, true, Vec::new())?;
        }
        let end = self.moves.rows.last().ok_or(INVALID)?.clone();
        let first = self.moves.rows.get(entry).ok_or(INVALID)?[0];
        let last = end[end.len() - 1];
        let moved = if self.p["profileOffsetEnabled"] == true {
            num(&self.p["profileOffset"])?
        } else {
            0.
        };
        let most = SQRT_2 * (around.compensation + moved + self.o.tolerance + 0.01);
        let near = |bound: &Option<Bound>, [x, y, _]: Pose| {
            bound
                .as_ref()
                .is_none_or(|bound| distance([x, y], bound.point) <= most)
        };
        let met = [
            around.kept && near(&around.binding.entry, first),
            near(&around.binding.exit, last),
        ];
        self.markers
            .extend(markers(&around.binding, [first, last], met)?);
        if let Some(row) = self.lead(around, &end, false)? {
            if num(&self.p["top"])? - last[2] > num(&self.p["flute"])? + 1e-8 {
                return Err(UNSAFE.into());
            }
            self.append(row, false, true, Vec::new())?;
        }
        Ok(())
    }
}
