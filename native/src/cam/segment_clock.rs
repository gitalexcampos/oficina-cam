//! Playback time for one already planned segment. No trajectory generation,
//! safety decision, stock mutation, cursor advancement or machine output.

/// The resolved coefficients read by machine-motion.js:55-63 (mm and seconds).
#[derive(Clone, Copy, Debug)]
pub struct Motion {
    pub length: f64,
    pub entry_speed: f64,
    pub exit_speed: f64,
    pub peak_speed: f64,
    pub acceleration: f64,
    pub acceleration_time: f64,
    pub cruise_time: f64,
    pub acceleration_distance: f64,
}

#[derive(Clone, Copy, Debug)]
pub struct SegmentClock {
    pub start: f64,
    pub end: f64,
    pub motion: Option<Motion>,
}

#[derive(Debug, PartialEq, Eq)]
pub struct InvalidClock;

impl SegmentClock {
    /// Fraction of path length, with time clipped to this segment.
    /// Use the original endpoint coordinates at end, even if this fraction
    /// rounds a few ulps below one (simulation.js:657-659).
    pub fn fraction(&self, time: f64) -> Result<f64, InvalidClock> {
        let duration = self.end - self.start;
        if !time.is_finite() || !duration.is_finite() || duration < 0. {
            return Err(InvalidClock);
        }
        let elapsed = (time - self.start).clamp(0., duration);
        let Some(m) = self.motion.filter(|m| m.length != 0.) else {
            return Ok(if duration == 0. {
                1.
            } else {
                elapsed / duration
            });
        };
        if ![
            m.length,
            m.entry_speed,
            m.exit_speed,
            m.peak_speed,
            m.acceleration,
            m.acceleration_time,
            m.cruise_time,
            m.acceleration_distance,
        ]
        .into_iter()
        .all(|x| x.is_finite() && x >= 0.)
        {
            return Err(InvalidClock);
        }

        let distance = if elapsed <= m.acceleration_time {
            m.entry_speed * elapsed + 0.5 * m.acceleration * elapsed * elapsed
        } else if elapsed <= m.acceleration_time + m.cruise_time {
            m.acceleration_distance + m.peak_speed * (elapsed - m.acceleration_time)
        } else {
            let remaining = (duration - elapsed).max(0.);
            m.length - m.exit_speed * remaining - 0.5 * m.acceleration * remaining * remaining
        };
        if !distance.is_finite() {
            return Err(InvalidClock);
        }
        Ok((distance / m.length).clamp(0., 1.))
    }

    /// Recover the clock at an externally detected contact (simulation.js:655-672).
    /// The supplied fraction is local to the proposed forward span, ending at
    /// min(to_time, segment end). The caller owns rewind, pause and cursor state.
    pub fn contact_time(
        &self,
        from_time: f64,
        to_time: f64,
        fraction: f64,
    ) -> Result<f64, InvalidClock> {
        // advance can move its cursor up to 1e-9 s before the segment boundary.
        if !to_time.is_finite()
            || from_time < self.start - 1e-9
            || from_time > self.end
            || to_time < from_time
            || !(0.0..=1.0).contains(&fraction)
        {
            return Err(InvalidClock);
        }
        let mut lo = from_time;
        let mut hi = to_time.min(self.end);
        let start = self.fraction(lo)?;
        let end = self.fraction(hi)?;
        if fraction == 0. {
            return Ok(lo);
        }
        if fraction == 1. {
            return Ok(hi);
        }
        let stop = start + (end - start) * fraction;
        // Keep the upper bracket. Averaging the final interval or using an
        // analytic inverse would change the timestamp seen on subsequent seeks.
        for _ in 0..40 {
            if hi - lo <= 1e-10 {
                break;
            }
            let mid = (lo + hi) / 2.;
            if self.fraction(mid)? < stop {
                lo = mid;
            } else {
                hi = mid;
            }
        }
        Ok(hi)
    }
}
