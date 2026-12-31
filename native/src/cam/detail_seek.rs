//! XYZ detail playback with explicit shank contact stops. The caller supplies
//! a checked ball-tool prefix: dwell, vertical plunge, straight feed. There
//! are no fixtures, rotary moves or other obstacles in this isolated view.
//! Only a checked, contiguous sequence of straight cuts may extend the feed.
use super::{
    contact_acknowledgment::ContactAcknowledgment,
    region_playback::{Cut, DetailPlayback, Profile},
    segment_clock::SegmentClock,
    shank_contact::{shank_contact, Contact, Shank},
};
use std::sync::Arc;

#[derive(Clone, Copy, Debug)]
pub struct Span {
    pub clock: SegmentClock,
    pub from: [f64; 3],
    pub to: [f64; 3],
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Ready,
    Dwell,
    Plunge,
    Cut,
}

#[derive(Debug, PartialEq, Eq)]
pub enum SeekError {
    InvalidPrefix,
    InvalidTarget,
    Clock,
    Monitor,
    Material,
    OutsidePrefix,
}

pub struct DetailSeek {
    motions: Vec<Span>,
    monitor: ContactAcknowledgment<'static, Shank>,
    resumed: bool,
    top: f64,
    radius: f64,
    shank: Arc<Shank>,
    margin: f64,
    time: f64,
    position: [f64; 3],
    kind: Kind,
    index: usize,
    contact: Option<Contact>,
}

impl DetailSeek {
    /// Start with an already reset DetailPlayback. Both motions contain the
    /// unshortened NC endpoints. The dwell is stationary at the plunge start.
    pub fn new(
        dwell_end: f64,
        motions: [Span; 2],
        max_initial_height: f64,
        radius: f64,
        shank: Shank,
        margin: f64,
    ) -> Result<Self, SeekError> {
        let [plunge, feed] = motions;
        let top = max_initial_height;
        let geometry = [
            dwell_end,
            top,
            radius,
            shank.flute,
            shank.reach,
            shank.radius,
            margin,
        ];
        if !geometry.into_iter().all(f64::is_finite)
            || dwell_end <= 0.
            || margin < 0.
            || radius <= 1e-7
            || shank.radius <= 1e-7
            || shank.flute < radius
            || shank.reach <= shank.flute + 1e-8
            || plunge.clock.start != dwell_end
            || plunge.clock.end != feed.clock.start
            || plunge.to != feed.from
            || plunge.from[..2] != plunge.to[..2]
            || plunge.from[2] <= top + margin
            || plunge.from[2] <= plunge.to[2]
            || feed.from[..2] == feed.to[..2]
            // The holder must stay above the entire initial stock and margin.
            || feed.from[2].min(feed.to[2]) + shank.reach <= top + margin
        {
            return Err(SeekError::InvalidPrefix);
        }
        for span in motions {
            let clock = span.clock;
            if !span.from.into_iter().chain(span.to).all(f64::is_finite)
                || clock.end <= clock.start
                || clock.fraction(clock.start).is_err()
                || clock.fraction(clock.end).is_err()
            {
                return Err(SeekError::InvalidPrefix);
            }
        }
        Ok(Self {
            motions: motions.into(),
            monitor: ContactAcknowledgment::default(),
            resumed: false,
            top,
            radius,
            shank: Arc::new(shank),
            margin,
            time: 0.,
            position: plunge.from,
            kind: Kind::Ready,
            index: 0,
            contact: None,
        })
    }

    /// Input is one operation, same tool and frame. The adapter rejects
    /// arcs, rapids and links before constructing these straight feed spans.
    pub fn with_linear_feeds(mut self, extra: &[Span]) -> Result<Self, SeekError> {
        if self.time != 0. || self.index != 0 || self.kind != Kind::Ready {
            return Err(SeekError::InvalidPrefix);
        }
        for &span in extra {
            let prev = self.motions.last().unwrap();
            let c = span.clock;
            if span.from != prev.to
                || c.start != prev.clock.end
                || !span.to.into_iter().all(f64::is_finite)
                || span.from[..2] == span.to[..2]
                || span.to[2] + self.shank.reach <= self.top + self.margin
                || c.end <= c.start
                || c.fraction(c.start).is_err()
                || c.fraction(c.end).is_err()
            {
                return Err(SeekError::InvalidPrefix);
            }
            self.motions.push(span);
        }
        Ok(self)
    }

    /// Elapsed simulation seconds covered by the verified linear input.
    pub fn coverage_end(&self) -> f64 {
        self.motions.last().unwrap().clock.end
    }

    pub fn time(&self) -> f64 {
        self.time
    }

    pub fn index(&self) -> usize {
        self.index
    }

    pub fn position(&self) -> [f64; 3] {
        self.position
    }

    pub fn kind(&self) -> Kind {
        self.kind
    }

    /// A non-collision event is an approach warning, not a pause.
    pub fn contact(&self) -> Option<Contact> {
        self.contact
    }

    pub fn paused(&self) -> bool {
        self.monitor.paused()
    }

    /// True until the stock is reset (including a backward seek). The
    /// acknowledgment itself can already have expired at another contact.
    pub fn resumed_since_reset(&self) -> bool {
        self.resumed
    }

    pub fn acknowledged(&self) -> bool {
        self.monitor.acknowledged().is_some()
    }

    /// Only the explicit player command can dismiss a pause. Keep the
    /// original event and its gap for the initial, stationary frame.
    pub(crate) fn acknowledge(&mut self) {
        if self.paused() {
            self.monitor.resume();
            self.resumed = true;
        }
    }

    /// Explicit reset always revises the grid, even at time zero.
    pub fn reset(&mut self, stock: &mut DetailPlayback) {
        stock.reset();
        self.time = 0.;
        self.position = self.motions[0].from;
        self.kind = Kind::Ready;
        self.index = 0;
        self.contact = None;
        self.monitor.reset();
        self.resumed = false;
    }

    /// Validate even when restoring the generator delays the sweep.
    pub(crate) fn checked_target(&self, target_seconds: f64) -> Result<f64, SeekError> {
        if !target_seconds.is_finite() {
            return Err(SeekError::InvalidTarget);
        }
        let target = target_seconds.max(0.);
        // The original End request is allowed to reach the first stop.
        // After explicit continuation no tick may partially consume a
        // sequence with an unknown tail, even if the contact was cleared.
        if self.resumed && !self.paused() && target > self.coverage_end() {
            return Err(SeekError::OutsidePrefix);
        }
        Ok(target)
    }

    /// Simulation.advance, src/simulation/simulation.js:645-685. The UI maps
    /// its slider to seconds using the *whole* duration, never the prefix end.
    /// The result reports arrival within 1e-7 s. Check paused() separately.
    pub fn seek(
        &mut self,
        stock: &mut DetailPlayback,
        target_seconds: f64,
    ) -> Result<bool, SeekError> {
        let target = self.checked_target(target_seconds)?;
        // Rewind precedes the pause check. Seeking forward is not resume.
        if target < self.time - 1e-8 {
            self.reset(stock);
        }
        while self.time < target - 1e-9 && !self.paused() {
            let segment_end = if self.index == 0 {
                let end = self.motions[0].clock.start;
                self.time = target.min(end);
                self.kind = Kind::Dwell;
                end
            } else {
                let span = *self
                    .motions
                    .get(self.index - 1)
                    .ok_or(SeekError::OutsidePrefix)?;
                self.advance_cut(stock, span, target.min(span.clock.end))?;
                span.clock.end
            };
            if self.time >= segment_end - 1e-9 {
                self.index += 1;
            }
        }
        Ok((target - self.time).abs() < 1e-7)
    }

    fn advance_cut(
        &mut self,
        stock: &mut DetailPlayback,
        span: Span,
        mut end: f64,
    ) -> Result<(), SeekError> {
        // Interpolate from the original motion, sweep from the last live tip.
        let to = if end == span.clock.end {
            span.to
        } else {
            let f = span.clock.fraction(end).map_err(|_| SeekError::Clock)?;
            std::array::from_fn(|i| span.from[i] + (span.to[i] - span.from[i]) * f)
        };
        let from = self.position;
        let mut cut = Cut {
            from,
            to,
            radius: self.radius,
            profile: Profile::Ball,
        };
        let event = shank_contact(stock, self.top, cut, *self.shank, self.margin)
            .map_err(|_| SeekError::Monitor)?;
        let fraction = self
            .monitor
            .check(&self.shank, from, to, 0., 0., event.map(Into::into));
        if fraction < 1. {
            end = span
                .clock
                .contact_time(self.time, end, fraction)
                .map_err(|_| SeekError::Clock)?;
            cut.to = std::array::from_fn(|i| from[i] + (to[i] - from[i]) * fraction);
        }
        if end > self.time {
            stock.cut(cut).map_err(|_| SeekError::Material)?;
        }
        self.time = end;
        self.position = cut.to;
        self.kind = if self.index == 1 {
            Kind::Plunge
        } else {
            Kind::Cut
        };
        self.contact = event;
        Ok(())
    }
}
