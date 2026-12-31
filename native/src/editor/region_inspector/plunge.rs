//! Rebuild the fixed XYZ parallel ball D4 prefix at an absolute time.
//! The caller verifies tooling, G54, mounting and full unshortened movements.
use super::{DetailPlayback, InspectorError, RegionInspector, Stage};
use crate::cam::{
    detail_seek::{DetailSeek, Kind, Span},
    shank_contact::Shank,
};

pub(super) struct Plunge {
    dwell_end: f64,
    motions: [Span; 2],
    shank: Shank,
    margin: f64,
}

pub(super) struct Pose {
    position: [f64; 3],
    index: usize,
}

impl Plunge {
    pub(super) fn replay(
        &self,
        stock: &mut DetailPlayback,
        top: f64,
        radius: f64,
        target: f64,
    ) -> Result<Pose, InspectorError> {
        let mut cursor = DetailSeek::new(
            self.dwell_end,
            self.motions,
            top,
            radius,
            self.shank,
            self.margin,
        )
        .map_err(|_| InspectorError::InvalidPrefix)?;
        let reached = cursor
            .seek(stock, target)
            .map_err(|_| InspectorError::IncompleteSeek)?;
        // A near miss need not pause DetailSeek. Neither event is admitted.
        if cursor.contact().is_some() || cursor.paused() {
            return Err(InspectorError::SafetyAlert);
        }
        if !reached
            || cursor.time() != target
            || cursor.kind() != Kind::Plunge
            || cursor.index() != 1
        {
            return Err(InspectorError::IncompleteSeek);
        }
        Ok(Pose {
            position: cursor.position(),
            index: cursor.index(),
        })
    }
}

impl RegionInspector {
    /// Use the original program target in seconds, never a rounded slider
    /// value or an observed contact position. Only the first plunge is sought.
    #[allow(clippy::too_many_arguments)]
    pub fn at_plunge(
        size: [f64; 3],
        stage: Stage,
        resolution: f64,
        duration: f64,
        target_seconds: f64,
        dwell_end: f64,
        motions: [Span; 2],
        shank: Shank,
        margin: f64,
    ) -> Result<Self, InspectorError> {
        Self::check_source(size, stage, resolution)?;
        if stage.section_width != 4. || stage.parallel_step != Some(1.) {
            return Err(InspectorError::OutsideFixture);
        }
        if !duration.is_finite()
            || duration < motions[1].clock.end
            || !motions.iter().all(|s| {
                s.clock
                    .motion
                    .is_some_and(|m| m.length.is_finite() && m.length > 0.)
            })
        {
            return Err(InspectorError::InvalidPrefix);
        }
        if !(dwell_end < target_seconds && target_seconds < motions[0].clock.end) {
            return Err(InspectorError::OutsidePlunge);
        }
        let plunge = Plunge {
            dwell_end,
            motions,
            shank,
            margin,
        };
        Self::prepare(size, stage, resolution, target_seconds, Some(plunge))
    }

    pub fn position(&self) -> Option<[f64; 3]> {
        self.selection.pose.as_ref().map(|p| p.position)
    }

    pub fn index(&self) -> Option<usize> {
        self.selection.pose.as_ref().map(|p| p.index)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cam::{
        region_grid::Band,
        segment_clock::{Motion, SegmentClock},
        whole_grid::Quality,
    };

    const SIZE: [f64; 3] = [72., 72., 14.53082010059234];
    const STAGE: Stage = Stage {
        section_width: 4.,
        parallel_step: Some(1.),
        band: Band::None,
    };
    const DURATION: f64 = 288.29518944158207;

    // Full proposed segments from the same input as tests/detail_seek.rs.
    fn motions() -> [Span; 2] {
        let entry = [69.5, 3., -12.253];
        let join = 7.470891010582769;
        let speed = 2.6683662650078674;
        [
            Span {
                from: [69.5, 3., 10.],
                to: entry,
                clock: SegmentClock {
                    start: 3.,
                    end: join,
                    motion: Some(Motion {
                        length: 22.253,
                        entry_speed: 0.,
                        exit_speed: speed,
                        peak_speed: 5.,
                        acceleration: 150.,
                        acceleration_time: 0.03333333333333333,
                        cruise_time: 4.422013452349488,
                        acceleration_distance: 0.08333333333333333,
                    }),
                },
            },
            Span {
                from: entry,
                to: [69., 3., -12.248],
                clock: SegmentClock {
                    start: join,
                    end: 7.5366689552894925,
                    motion: Some(Motion {
                        length: 0.5000249993750312,
                        entry_speed: speed,
                        exit_speed: 12.535057971016386,
                        peak_speed: 12.535057971016386,
                        acceleration: 150.,
                        acceleration_time: 0.06577794470672346,
                        cruise_time: 0.,
                        acceleration_distance: 0.5000249993750313,
                    }),
                },
            },
        ]
    }

    fn inspect(t: f64, spans: [Span; 2]) -> Result<RegionInspector, InspectorError> {
        let shank = Shank {
            flute: 12.,
            reach: 40.,
            radius: 2.,
        };
        RegionInspector::at_plunge(SIZE, STAGE, 2., DURATION, t, 3., spans, shank, 1.)
    }

    #[test]
    fn replay_same_seconds_on_each_new_grid() {
        let time = 6.125;
        let mut p = inspect(time, motions()).unwrap();
        let position = p.position().unwrap();
        assert!(position[2] < 0.);
        assert_eq!(p.index(), Some(1));
        let whole = p.stock().material().heights().to_vec();
        let removed = p.stock().material().removed();
        assert!(removed > 0.);
        p.select_region("i1").unwrap();
        let detail = p.stock().material().heights().to_vec();
        assert_ne!(detail.len(), whole.len());
        assert!(p.stock().material().removed() > 0.);
        assert_eq!(p.stock().material().revision(), 2);
        assert_eq!(p.position(), Some(position));
        assert_eq!(p.select_region("bad"), Err(InspectorError::UnknownRegion));
        assert_eq!(p.region_id(), "i1");
        assert_eq!(p.stock().material().heights(), detail.as_slice());
        p.select_region("").unwrap();
        assert_eq!(p.stock().material().heights(), whole.as_slice());
        assert_eq!(p.stock().material().removed(), removed);
        p.select_quality(Quality::Finish).unwrap();
        assert_eq!(p.stock().material().heights(), detail.as_slice());
        assert_eq!(p.time(), time);
        assert_eq!(p.position(), Some(position));
    }

    #[test]
    fn refuse_approach_bad_prefix_and_out_of_range_targets() {
        let near = 3. + (21.5 + 1. / 12.) / 5.;
        assert_eq!(
            inspect(near, motions()).err(),
            Some(InspectorError::SafetyAlert)
        );
        for t in [3., motions()[0].clock.end, f64::NAN] {
            assert_eq!(
                inspect(t, motions()).err(),
                Some(InspectorError::OutsidePlunge)
            );
        }
        let mut broken = motions();
        broken[1].from[0] += 1.;
        assert_eq!(
            inspect(6., broken).err(),
            Some(InspectorError::InvalidPrefix)
        );
        let dwell = RegionInspector::new(SIZE, STAGE, 2., DURATION, 3., 1).unwrap();
        assert_eq!((dwell.position(), dwell.index()), (None, None));
    }

    #[test]
    fn one_cursor_per_rebuilt_grid() {
        for (quality, n) in [
            (Quality::Standard, 100),
            (Quality::Detail, 288),
            (Quality::Finish, 576),
        ] {
            for id in ["", "i1"] {
                let (region, mut stock) =
                    RegionInspector::new_stock(SIZE, STAGE, 0.5, id, quality).unwrap();
                assert_eq!(region.is_some(), id == "i1");
                assert_eq!(stock.grid().cells, [if id == "i1" { 576 } else { n }; 2]);
                let shank = Shank {
                    flute: 12.,
                    reach: 40.,
                    radius: 2.,
                };
                let mut c = DetailSeek::new(3., motions(), 0., 2., shank, 1.).unwrap();
                assert!(c.seek(&mut stock, 18. / 1000. * DURATION).unwrap());
                assert_eq!(stock.material().revision(), 2);
                assert!(c.seek(&mut stock, 19. / 1000. * DURATION).unwrap());
                assert_eq!(stock.material().revision(), 3);
                assert!(c.contact().is_none());
                assert_eq!(c.seek(&mut stock, DURATION), Ok(false));
                let (time, fraction) = match stock.grid().cells[0] {
                    100 => (7.505222695900962, 0.36000071428594227),
                    288 => (7.489671661366022, 0.15312657993083656),
                    576 => (7.4767566064376565, 0.03646207521665357),
                    _ => unreachable!(),
                };
                assert_eq!(c.time(), time);
                let hit = c.contact().unwrap();
                assert_eq!((hit.fraction, hit.gap), (fraction, 0.));
                assert!(c.paused());
                let revision = stock.material().revision();
                assert_eq!(c.seek(&mut stock, DURATION), Ok(false));
                assert_eq!(revision, stock.material().revision());
            }
        }
    }
}
