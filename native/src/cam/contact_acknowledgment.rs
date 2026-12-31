//! Playback only: src/safety/simulation-safety.js:45-59,73-98.
//! The caller supplies the winning probe hit for a finite sweep, before
//! removal. No probing, worker snapshots, UI, NC or machine authorization.

use std::sync::Arc;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Component {
    Cutter,
    Shank,
    Holder,
    Body,
    Neck,
    Bearing,
}

/// Fixture identifiers and one-based jaw numbers distinguish physical parts.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Obstacle<'a> {
    Stock,
    Fixture(&'a str),
    Jaws(usize),
    Chuck,
    Tailstock,
    Tip,
}

/// Only the fields used by the decision. Keep the original probe result
/// separately for display (gap, fixture name, conservative limit, etc.).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Hit<'a> {
    pub component: Component,
    pub obstacle: Obstacle<'a>,
    pub collision: bool,
    pub fraction: Option<f64>,
}

#[cfg(feature = "region-playback")]
impl From<super::shank_contact::Contact> for Hit<'_> {
    fn from(hit: super::shank_contact::Contact) -> Self {
        Self {
            component: Component::Shank,
            obstacle: Obstacle::Stock,
            collision: hit.collision,
            fraction: Some(hit.fraction),
        }
    }
}

/// One live monitor. Each JS tool-parameters object corresponds to one
/// allocation. Clone its Arc for the same object, never intern equal values.
pub struct ContactAcknowledgment<'a, P> {
    event: Option<Hit<'a>>,
    recent: Option<Hit<'a>>,
    paused_for: Option<Arc<P>>,
    acknowledged: Option<(Hit<'a>, Arc<P>)>,
}

impl<P> Default for ContactAcknowledgment<'_, P> {
    fn default() -> Self {
        Self {
            event: None,
            recent: None,
            paused_for: None,
            acknowledged: None,
        }
    }
}

impl<'a, P> ContactAcknowledgment<'a, P> {
    pub fn paused(&self) -> bool {
        self.paused_for.is_some()
    }

    pub fn event(&self) -> Option<Hit<'a>> {
        self.event
    }

    pub fn recent(&self) -> Option<Hit<'a>> {
        self.recent
    }

    pub fn acknowledged(&self) -> Option<Hit<'a>> {
        self.acknowledged.as_ref().map(|(hit, _)| *hit)
    }

    pub fn reset(&mut self) {
        *self = Self::default();
    }

    pub fn begin_frame(&mut self) {
        self.recent = None;
    }

    /// A clear move drops the contact without clearing the frame's warning.
    pub fn clear(&mut self) {
        self.event = None;
        self.acknowledged = None;
    }

    /// Acknowledge only the current stop. Its event stays visible.
    pub fn resume(&mut self) {
        if let Some(parameters) = self.paused_for.take() {
            self.acknowledged = self.event.map(|hit| (hit, parameters));
        }
    }

    /// Fraction to simulate. Check paused() independently even on a return
    /// value of 1. The rotary endpoints use the original angular units.
    #[must_use]
    pub fn check(
        &mut self,
        parameters: &Arc<P>,
        a: [f64; 3],
        b: [f64; 3],
        first: f64,
        last: f64,
        hit: Option<Hit<'a>>,
    ) -> f64 {
        if self.paused() {
            return 0.;
        }
        self.event = hit;
        let Some(hit) = hit else {
            self.acknowledged = None;
            return 1.;
        };
        if !hit.collision {
            self.recent = Some(hit);
            self.acknowledged = None;
            return 1.;
        }
        // Use the largest single-axis delta, including rotation. The raw
        // fraction is tested before clamping. A missing fraction cannot match.
        if let Some((prior, owner)) = &self.acknowledged {
            let deltas = [first - last, a[0] - b[0], a[1] - b[1], a[2] - b[2]];
            let extent = deltas.into_iter().map(f64::abs).fold(0., f64::max);
            if hit.component == prior.component
                && hit.obstacle == prior.obstacle
                && Arc::ptr_eq(parameters, owner)
                && deltas.into_iter().all(f64::is_finite)
                && hit.fraction.is_some_and(|f| f * extent <= 0.001)
            {
                return 1.;
            }
        }
        self.acknowledged = None;
        self.paused_for = Some(Arc::clone(parameters));
        hit.fraction.unwrap_or(0.).clamp(0., 1.)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const HOLDER: Hit<'static> = Hit {
        component: Component::Holder,
        obstacle: Obstacle::Fixture("a"),
        collision: true,
        fraction: Some(0.),
    };
    const JAW: Hit<'static> = Hit {
        component: Component::Cutter,
        obstacle: Obstacle::Jaws(1),
        ..HOLDER
    };

    // simulation-safety.test.mjs:53-60 and stock-frames.test.mjs:73-81.
    // Inputs here are resolved probe fractions, not a fixture intersection test.
    #[test]
    fn holder_stops_continues_then_stops_on_reentry() {
        let p = Arc::new(());
        let mut m = ContactAcknowledgment::default();
        let at = |x| [x, 10., -1.];
        let entry = Hit {
            fraction: Some(15. / 32.),
            ..HOLDER
        };
        assert_eq!(m.check(&p, at(0.), at(32.), 0., 0., Some(entry)), 15. / 32.);
        assert!(m.paused());
        assert_eq!(m.check(&p, at(15.), at(32.), 0., 0., None), 0.);
        assert_eq!(m.event(), Some(entry));
        m.resume();
        assert_eq!(m.event(), Some(entry));
        assert_eq!(m.acknowledged(), Some(entry));
        let same = Arc::clone(&p);
        assert_eq!(m.check(&same, at(15.), at(32.), 0., 0., Some(HOLDER)), 1.);
        assert!(!m.paused());
        assert_eq!(m.event(), Some(HOLDER));
        m.resume();
        assert_eq!(m.acknowledged(), Some(entry));
        let back = Hit {
            fraction: Some((32. - 25.) / (32. - 5.)),
            ..HOLDER
        };
        assert!(m.check(&p, at(32.), at(5.), 0., 0., Some(back)) < 1.);
        assert!(m.paused());
        assert_eq!(m.acknowledged(), None);
    }

    // simulation-safety.test.mjs:79-98: fixed tip, rotating jaws. An interior
    // sample exercises the decision only, not the measured angle of contact.
    #[test]
    fn rotation_counts_even_when_the_tip_is_stationary() {
        let p = Arc::new(());
        let mut m = ContactAcknowledgment::default();
        let tip = [-44., 0., 9.];
        let entry = Hit {
            fraction: Some(0.45),
            ..JAW
        };
        assert_eq!(m.check(&p, tip, tip, 0., 180., Some(entry)), 0.45);
        m.resume();
        assert_eq!(m.check(&p, tip, tip, 81., 180., Some(JAW)), 1.);
        assert!(!m.paused());
        assert_eq!(m.check(&p, tip, tip, 180., 0., Some(entry)), 0.45);
        assert!(m.paused());
        m.reset();
        assert!(!m.paused());
        assert_eq!(m.event(), None);
        assert_eq!(m.check(&p, tip, tip, 0., 180., Some(entry)), 0.45);
        assert!(m.paused());
    }

    #[test]
    fn exact_limit_is_inclusive_and_uses_max_not_length() {
        let p = Arc::new(());
        let mut m = ContactAcknowledgment::default();
        let check = |m: &mut ContactAcknowledgment<'static, ()>, fraction| {
            let hit = Hit { fraction, ..HOLDER };
            m.check(&p, [0.; 3], [1., -1., 1.], 1., 0., Some(hit))
        };
        assert_eq!(check(&mut m, None), 0.);
        m.resume();
        assert_eq!(check(&mut m, Some(0.001)), 1.);
        assert!(!m.paused());
        let beyond = f64::from_bits(0.001_f64.to_bits() + 1);
        assert_eq!(check(&mut m, Some(beyond)), beyond);
        assert!(m.paused());
        m.resume();
        assert_eq!(check(&mut m, None), 0.);
        assert!(m.paused());
    }

    #[test]
    fn same_location_does_not_override_contact_or_parameter_identity() {
        let p = Arc::new(());
        let other = Arc::new(());
        let mut m = ContactAcknowledgment::default();
        let check = |m: &mut ContactAcknowledgment<'static, ()>, params: &Arc<()>, hit| {
            m.check(params, [0.; 3], [1.; 3], 0., 0., Some(hit))
        };
        for (old, next, params) in [
            (HOLDER, HOLDER, &other),
            (
                HOLDER,
                Hit {
                    component: Component::Shank,
                    ..HOLDER
                },
                &p,
            ),
            (
                HOLDER,
                Hit {
                    obstacle: Obstacle::Fixture("b"),
                    ..HOLDER
                },
                &p,
            ),
            (
                HOLDER,
                Hit {
                    obstacle: Obstacle::Stock,
                    ..HOLDER
                },
                &p,
            ),
            (
                JAW,
                Hit {
                    obstacle: Obstacle::Jaws(2),
                    ..JAW
                },
                &p,
            ),
        ] {
            m.reset();
            assert_eq!(check(&mut m, &p, old), 0.);
            m.resume();
            assert_eq!(check(&mut m, params, next), 0.);
            assert!(m.paused());
        }
    }

    #[test]
    fn losing_contact_forgets_acknowledgment_but_warning_lasts_one_frame() {
        let p = Arc::new(());
        let mut m = ContactAcknowledgment::default();
        let near = Hit {
            collision: false,
            fraction: None,
            ..HOLDER
        };
        let check = |m: &mut ContactAcknowledgment<'static, ()>, hit| {
            m.check(&p, [0.; 3], [1.; 3], 0., 0., hit)
        };
        for interruption in [Some(near), None] {
            assert_eq!(check(&mut m, Some(HOLDER)), 0.);
            m.resume();
            assert_eq!(check(&mut m, interruption), 1.);
            assert_eq!(m.acknowledged(), None);
            m.clear();
            assert_eq!(m.recent(), interruption);
            assert_eq!(m.event(), None);
            m.begin_frame();
            assert_eq!(m.recent(), None);
            assert_eq!(check(&mut m, Some(HOLDER)), 0.);
            m.resume();
            m.reset();
            assert_eq!(m.acknowledged(), None);
        }
    }

    #[cfg(feature = "region-playback")]
    #[test]
    fn recognized_shank_is_still_a_visible_collision() {
        let hit = Hit::from(super::super::shank_contact::Contact {
            collision: true,
            fraction: 0.,
            gap: 0.,
        });
        assert_eq!(hit.component, Component::Shank);
        assert_eq!(hit.obstacle, Obstacle::Stock);
        let mut m = ContactAcknowledgment::default();
        let p = Arc::new(());
        assert_eq!(m.check(&p, [0.; 3], [1.; 3], 0., 0., Some(hit)), 0.);
        m.resume();
        m.begin_frame();
        assert_eq!(m.check(&p, [0.; 3], [1.; 3], 0., 0., Some(hit)), 1.);
        assert_eq!(m.event(), Some(hit));
        assert!(!m.paused());
    }

    #[test]
    fn endpoint_collision_still_pauses_and_clear_does_not_resume() {
        let mut m = ContactAcknowledgment::default();
        let p = Arc::new(());
        for (fraction, stop) in [(-0.1, 0.), (1., 1.), (1.1, 1.)] {
            let hit = Hit {
                fraction: Some(fraction),
                ..HOLDER
            };
            assert_eq!(m.check(&p, [0.; 3], [1.; 3], 0., 0., Some(hit)), stop);
            m.clear();
            assert!(m.paused());
            m.resume();
            assert_eq!(m.acknowledged(), None);
        }
    }
}
