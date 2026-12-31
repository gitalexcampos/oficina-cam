//! Frame clock for the checked XYZ detail prefix. See app.js:3034-3059.
//! The host owns reset and supplies one timestamp per animation frame.
//! Starting playback alone cannot acknowledge a shank collision.
use super::playback_target::{playback_target, tick_dt};
use crate::cam::{
    detail_seek::{DetailSeek, SeekError},
    region_playback::DetailPlayback,
};

#[derive(Debug, PartialEq, Eq)]
pub enum PlayError {
    AlreadyPlaying,
    Collision,
    NoContact,
    Failed,
    InvalidClock,
    InvalidDuration,
    InvalidSpeed,
    CursorChanged,
    Seek(SeekError),
}

#[derive(Default)]
pub struct DetailPlayer {
    playing: bool,
    failed: bool,
    target: f64,
    last_ms: f64,
    // Never turn a reset or a separate seek into an implicit forward jump.
    cursor_time: f64,
}

impl DetailPlayer {
    pub fn playing(&self) -> bool {
        self.playing
    }

    pub fn target(&self) -> f64 {
        self.target
    }

    pub fn last_ms(&self) -> f64 {
        self.last_ms
    }

    pub fn start(&mut self, cursor: &DetailSeek) -> Result<(), PlayError> {
        if self.failed {
            return Err(PlayError::Failed);
        }
        if cursor.paused() {
            self.pause(cursor);
            return Err(PlayError::Collision);
        }
        if self.playing {
            return Err(PlayError::AlreadyPlaying);
        }
        let time = cursor.time();
        if !time.is_finite() || time < 0. {
            return Err(PlayError::InvalidClock);
        }
        self.cursor_time = time;
        self.target = time;
        self.last_ms = 0.;
        self.playing = true;
        Ok(())
    }

    /// Explicit continuation in simulation only. No material or time change
    /// on the command itself. The first tick establishes the new time base.
    pub fn resume_contact(&mut self, cursor: &mut DetailSeek) -> Result<(), PlayError> {
        if self.failed {
            return Err(PlayError::Failed);
        }
        if self.playing {
            return Err(PlayError::AlreadyPlaying);
        }
        if !cursor.paused() {
            return Err(PlayError::NoContact);
        }
        cursor.acknowledge();
        self.start(cursor)
    }

    pub fn pause(&mut self, cursor: &DetailSeek) {
        self.playing = false;
        self.target = cursor.time();
        self.cursor_time = cursor.time();
        if cursor.paused() {
            self.last_ms = 0.;
        }
    }

    /// A cursor reconstruction yielded before any sweep (simulation.js:631–653).
    /// Keep the requested time and only advance the host clock. The next
    /// frame retries this target. A pause or reset cancels it.
    pub fn cursor_yielded(
        &mut self,
        cursor: &mut DetailSeek,
        duration: f64,
        now_ms: f64,
        speed: f64,
    ) -> Result<bool, PlayError> {
        self.advance(cursor, None, duration, now_ms, speed)
    }

    /// app.js:3026 reports pending only for a gap strictly over 1e-7.
    pub fn updating_material(&self) -> bool {
        (self.target - self.cursor_time).abs() > 1e-7
    }

    /// Returns arrival at the requested target, not permission to continue.
    /// A collision always stops playback, even when the target was reached.
    /// After a frame error discard the player and reset the cursor and stock.
    pub fn frame(
        &mut self,
        cursor: &mut DetailSeek,
        stock: &mut DetailPlayback,
        duration: f64,
        now_ms: f64,
        speed: f64,
    ) -> Result<bool, PlayError> {
        self.advance(cursor, Some(stock), duration, now_ms, speed)
    }

    fn advance(
        &mut self,
        cursor: &mut DetailSeek,
        stock: Option<&mut DetailPlayback>,
        duration: f64,
        now_ms: f64,
        speed: f64,
    ) -> Result<bool, PlayError> {
        if self.failed {
            return Err(PlayError::Failed);
        }
        if !self.playing || cursor.paused() {
            let reached = (self.target - cursor.time()).abs() < 1e-7;
            if cursor.paused() {
                self.pause(cursor);
            } else {
                // app.js schedules one last presentation on a manual pause.
                // The clock changes, but no abandoned seek may touch material.
                if !now_ms.is_finite() || now_ms < self.last_ms {
                    return self.fail(cursor, PlayError::InvalidClock);
                }
                self.last_ms = now_ms;
            }
            return Ok(reached);
        }

        if cursor.time() != self.cursor_time {
            return self.fail(cursor, PlayError::CursorChanged);
        }
        if !duration.is_finite() || duration <= 0. || duration < cursor.time() {
            return self.fail(cursor, PlayError::InvalidDuration);
        }
        if !now_ms.is_finite() || now_ms < self.last_ms {
            return self.fail(cursor, PlayError::InvalidClock);
        }
        if ![1., 10., 50., 200.].contains(&speed) {
            return self.fail(cursor, PlayError::InvalidSpeed);
        }

        let dt = tick_dt(&mut self.last_ms, now_ms);
        self.target = playback_target(cursor.time(), duration, self.target, true, dt, speed, None);
        let Some(stock) = stock else {
            if let Err(error) = cursor.checked_target(self.target) {
                return self.fail(cursor, PlayError::Seek(error));
            }
            return Ok((self.target - cursor.time()).abs() < 1e-7);
        };
        let reached = match cursor.seek(stock, self.target) {
            Ok(reached) => reached,
            Err(error) => return self.fail(cursor, PlayError::Seek(error)),
        };
        self.cursor_time = cursor.time();
        if cursor.paused() {
            self.pause(cursor);
        } else if cursor.time() >= duration - 1e-7 {
            self.playing = false;
        }
        Ok(reached)
    }

    fn fail(&mut self, cursor: &DetailSeek, error: PlayError) -> Result<bool, PlayError> {
        // A failed seek may already have advanced through earlier segments.
        self.pause(cursor);
        self.failed = true;
        Err(error)
    }
}

#[cfg(test)]
mod tests {
    mod cursor_wait;
    use super::*;
    use crate::cam::{
        detail_seek::Span, region_grid::DetailGrid, region_seed::DetailSeed,
        segment_clock::SegmentClock, shank_contact::Shank,
    };

    // Small synthetic window around the plunge and feed. Linear clocks
    // isolate frame timing from the acceleration tests in tests/detail_seek.rs.
    fn setup() -> (DetailPlayer, DetailSeek, DetailPlayback) {
        let grid = DetailGrid {
            origin_xy: [66., 0.],
            cells: [48; 2],
            pitch: [0.125; 2],
            requested_spacing: 0.125,
            effective_spacing: 0.125,
            sampling_limited: false,
            undercut: false,
            barrel_bands: false,
        };
        let seed = DetailSeed {
            top: 0.,
            bottom: -15.,
            initial_heights: vec![0.; 48 * 48],
            max_initial_height: 0.,
            source_resolution: None,
        };
        let span = |start, end, from, to| Span {
            clock: SegmentClock {
                start,
                end,
                motion: None,
            },
            from,
            to,
        };
        let entry = [69.5, 3., -12.253];
        let motions = [
            span(3., 7.5, [69.5, 3., 10.], entry),
            span(7.5, 7.6, entry, [69., 3., -12.248]),
        ];
        let shank = Shank {
            flute: 12.,
            reach: 40.,
            radius: 2.,
        };
        let cursor = DetailSeek::new(3., motions, 0., 2., shank, 1.).unwrap();
        let stock = DetailPlayback::new(grid, seed).unwrap();
        (DetailPlayer::default(), cursor, stock)
    }

    #[test]
    fn pause_and_restart_drop_elapsed_wall_time() {
        let (mut p, mut c, mut s) = setup();
        p.start(&c).unwrap();
        assert_eq!(p.start(&c), Err(PlayError::AlreadyPlaying));
        assert_eq!(p.frame(&mut c, &mut s, 60., 10., 200.), Ok(true));
        assert_eq!(c.time(), 0.);
        p.frame(&mut c, &mut s, 60., 510., 10.).unwrap();
        assert_eq!(c.time(), 1.);
        p.pause(&c);
        let frozen = (c.time(), c.position(), s.material().revision());
        p.frame(&mut c, &mut s, 60., 800., 50.).unwrap();
        assert_eq!(p.last_ms(), 800.);
        assert_eq!((c.time(), c.position(), s.material().revision()), frozen);
        assert_eq!(p.target(), 1.);
        p.start(&c).unwrap();
        p.frame(&mut c, &mut s, 60., 900., 50.).unwrap();
        assert_eq!(c.time(), 1.);
        p.frame(&mut c, &mut s, 60., 950., 1.).unwrap();
        assert_eq!(c.time(), 1.05);
    }

    #[test]
    fn collision_stops_at_live_tip_and_cannot_be_acknowledged() {
        let (mut p, mut c, mut s) = setup();
        c.reset(&mut s);
        p.start(&c).unwrap();
        p.frame(&mut c, &mut s, 60., 10., 200.).unwrap();
        assert_eq!(p.frame(&mut c, &mut s, 60., 110., 200.), Ok(false));
        assert!(c.paused() && !p.playing());
        assert_eq!(p.last_ms(), 0.);
        assert_eq!(p.target(), c.time());
        assert!((7.5..7.6).contains(&c.time()));
        let stop = (c.time(), c.position(), s.material().revision());
        assert_eq!(p.start(&c), Err(PlayError::Collision));
        p.frame(&mut c, &mut s, 60., 210., 200.).unwrap();
        assert_eq!(p.last_ms(), 0.);
        assert_eq!((c.time(), c.position(), s.material().revision()), stop);
        c.reset(&mut s);
        p.start(&c).unwrap();
        assert_eq!(p.target(), 0.);
    }

    #[test]
    fn reset_after_continuation_discards_ack_and_a_delayed_frame() {
        let (mut player, mut c, mut s) = setup();
        c.seek(&mut s, 60.).unwrap();
        assert!(c.paused() && !c.resumed_since_reset());
        let first = (c.time(), c.position(), s.material().heights().to_vec());
        player.resume_contact(&mut c).unwrap();
        assert!(c.acknowledged() && c.resumed_since_reset());
        player.frame(&mut c, &mut s, 60., 100., 1.).unwrap();
        player.frame(&mut c, &mut s, 60., 120., 1.).unwrap();
        assert!(c.time() > first.0 && c.resumed_since_reset());
        c.reset(&mut s);
        player.pause(&c);
        let clean = s.material().revision();
        assert!(!c.resumed_since_reset() && !c.acknowledged() && c.contact().is_none());
        assert_eq!(player.frame(&mut c, &mut s, 60., 170., 1.), Ok(true));
        assert_eq!(
            (player.target(), c.time(), s.material().revision()),
            (0., 0., clean)
        );
        assert!(s.material().heights().iter().all(|z| *z == 0.));
        assert_eq!(player.resume_contact(&mut c), Err(PlayError::NoContact));
        c.seek(&mut s, 60.).unwrap();
        assert!(c.paused() && !c.resumed_since_reset());
        assert_eq!((c.time(), c.position()), (first.0, first.1));
        assert!(s.material().heights() == first.2);
    }

    #[test]
    fn overlong_tick_after_resume_cannot_publish_a_partial_sweep() {
        let (mut p, mut c, mut s) = setup();
        c.seek(&mut s, 60.).unwrap();
        p.resume_contact(&mut c).unwrap();
        p.frame(&mut c, &mut s, 60., 100., 1.).unwrap();
        let stop = (c.time(), c.position(), s.material().revision());
        let before = s.material().heights().to_vec();
        assert_eq!(
            p.frame(&mut c, &mut s, 60., 200., 200.),
            Err(PlayError::Seek(SeekError::OutsidePrefix))
        );
        assert!(!p.playing() && c.resumed_since_reset());
        assert_eq!(p.start(&c), Err(PlayError::Failed));
        assert_eq!((c.time(), c.position(), s.material().revision()), stop);
        assert!(s.material().heights() == before);
    }

    #[test]
    fn bad_frames_stop_before_mutating_and_latch_failure() {
        for (duration, now, speed, error) in [
            (60., 99., 1., PlayError::InvalidClock),
            (60., f64::NAN, 1., PlayError::InvalidClock),
            (f64::INFINITY, 110., 1., PlayError::InvalidDuration),
            (0., 110., 1., PlayError::InvalidDuration),
            (60., 110., 17., PlayError::InvalidSpeed),
        ] {
            let (mut p, mut c, mut s) = setup();
            p.start(&c).unwrap();
            p.frame(&mut c, &mut s, 60., 100., 1.).unwrap();
            let revision = s.material().revision();
            assert_eq!(p.frame(&mut c, &mut s, duration, now, speed), Err(error));
            assert!(!p.playing());
            assert_eq!(p.start(&c), Err(PlayError::Failed));
            assert_eq!(c.time(), 0.);
            assert_eq!(s.material().revision(), revision);
        }
    }
}
