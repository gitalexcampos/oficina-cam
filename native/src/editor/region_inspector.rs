//! Settled state at the initial dwell or within the first verified plunge
//! (app.js:2999-3017). The host verifies the single full-size i1 part, XYZ,
//! G54, zero margins and plain flat/ball setup before supplying the stage.
//! Every change rebuilds from the seed, never from previous heights or hits.
mod plunge;
use crate::cam::{
    assembly_region::{region, Part, Region},
    region_grid::{detail_grid, Band, DetailGrid, Stage},
    region_playback::DetailPlayback,
    region_seed::{seed_detail, SeedParams},
    whole_grid::{whole_grid, Quality},
};

use plunge::{Plunge, Pose};

const PART: &str = "i1";
const MARGINS: [f64; 2] = [0.; 2];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InspectorError {
    OutsideFixture,
    OutsideDwell,
    OutsidePlunge,
    InvalidPrefix,
    SafetyAlert,
    IncompleteSeek,
    UnknownRegion,
    HiddenQuality,
    SeparateDisplay,
    InvalidGrid,
    InvalidStock,
}

struct Source {
    size: [f64; 3],
    stage: Stage,
    resolution: f64,
    time: f64,
    plunge: Option<Plunge>,
}

struct Selection {
    region: Option<Region<'static>>,
    quality: Quality,
    stock: DetailPlayback,
    pose: Option<Pose>,
}

pub struct RegionInspector {
    source: Source,
    selection: Selection,
}

impl Source {
    fn build(&self, id: &str, quality: Quality) -> Result<Selection, InspectorError> {
        let id: &'static str = match id {
            "" => "",
            PART => PART,
            _ => return Err(InspectorError::UnknownRegion),
        };
        let [w, d, z] = self.size;
        let part = Part {
            id: PART,
            min: [0., 0., -z],
            max: [w, d, 0.],
        };
        let radius = self.stage.section_width / 2.;
        let window = region(id, &[part], self.size, self.size, [Ok::<_, ()>(radius)])
            .map_err(|_| InspectorError::UnknownRegion)?;
        let grid = if let Some(ref window) = window {
            detail_grid(self.size, MARGINS, window, &[self.stage])
                .map_err(|_| InspectorError::InvalidGrid)?
        } else {
            let whole = whole_grid(self.size, MARGINS, quality, self.resolution, &[self.stage])
                .map_err(|_| InspectorError::InvalidGrid)?;
            if whole.display.is_some() {
                return Err(InspectorError::SeparateDisplay);
            }
            let m = whole.material;
            DetailGrid {
                origin_xy: m.origin_xy,
                cells: m.cells,
                pitch: m.pitch,
                requested_spacing: m.requested_spacing,
                effective_spacing: m.effective_spacing,
                sampling_limited: m.sampling_limited,
                undercut: false,
                barrel_bands: false,
            }
        };
        let params = SeedParams {
            top: 0.,
            stock_top: None,
            bottom_margin: 0.,
            allowance: 0.,
            envelope: None,
            rest: None,
        };
        let seed =
            seed_detail(&grid, self.size, params).map_err(|_| InspectorError::InvalidStock)?;
        let top = seed.max_initial_height;
        let mut stock =
            DetailPlayback::new(grid, seed).map_err(|_| InspectorError::InvalidStock)?;
        let pose = self
            .plunge
            .as_ref()
            .map(|p| p.replay(&mut stock, top, radius, self.time))
            .transpose()?;
        Ok(Selection {
            region: window,
            quality,
            stock,
            pose,
        })
    }
}

impl RegionInspector {
    /// Construct a new material domain for a player that owns its cursor.
    /// Only transfer the material after all geometry/quality checks succeeded.
    pub fn new_stock(
        size: [f64; 3],
        stage: Stage,
        resolution: f64,
        id: &str,
        quality: Quality,
    ) -> Result<(Option<Region<'static>>, DetailPlayback), InspectorError> {
        Self::check_source(size, stage, resolution)?;
        let source = Source {
            size,
            stage,
            resolution,
            time: 0.,
            plunge: None,
        };
        let built = source.build(id, quality)?;
        Ok((built.region, built.stock))
    }

    pub fn new(
        size: [f64; 3],
        stage: Stage,
        resolution: f64,
        duration: f64,
        dwell_end: f64,
        progress: u16,
    ) -> Result<Self, InspectorError> {
        Self::check_source(size, stage, resolution)?;
        let time = f64::from(progress) / 1000. * duration;
        if !duration.is_finite()
            || !dwell_end.is_finite()
            || dwell_end <= 0.
            || dwell_end > duration
            || progress > 1000
            || time > dwell_end
        {
            return Err(InspectorError::OutsideDwell);
        }
        Self::prepare(size, stage, resolution, time, None)
    }

    fn check_source(size: [f64; 3], stage: Stage, resolution: f64) -> Result<(), InspectorError> {
        let positive = |n: f64| n.is_finite() && n > 0.;
        if !size.into_iter().all(positive)
            || !positive(resolution)
            || !positive(stage.section_width)
            || stage.parallel_step.is_some_and(|step| !positive(step))
            || !matches!(stage.band, Band::None)
        {
            return Err(InspectorError::OutsideFixture);
        }
        Ok(())
    }

    fn prepare(
        size: [f64; 3],
        stage: Stage,
        resolution: f64,
        time: f64,
        plunge: Option<Plunge>,
    ) -> Result<Self, InspectorError> {
        let source = Source {
            size,
            stage,
            resolution,
            time,
            plunge,
        };
        let selection = source.build("", Quality::Detail)?;
        Ok(Self { source, selection })
    }

    fn switch(&mut self, id: &str, quality: Quality) -> Result<(), InspectorError> {
        if self.region_id() != id || self.quality() != quality {
            // Never publish a new selection over the previous stock on failure.
            self.selection = self.source.build(id, quality)?;
        }
        Ok(())
    }

    pub fn select_region(&mut self, id: &str) -> Result<(), InspectorError> {
        self.switch(id, self.quality())
    }

    pub fn select_quality(&mut self, quality: Quality) -> Result<(), InspectorError> {
        if self.region().is_some() {
            return Err(InspectorError::HiddenQuality);
        }
        self.switch("", quality)
    }

    pub fn region_id(&self) -> &str {
        self.region().map_or("", |window| window.id)
    }

    /// Stored whole-block choice. A detail region always samples at finish.
    pub fn quality(&self) -> Quality {
        self.selection.quality
    }

    pub fn stock(&self) -> &DetailPlayback {
        &self.selection.stock
    }

    pub fn time(&self) -> f64 {
        self.source.time
    }

    pub fn region(&self) -> Option<&Region<'static>> {
        self.selection.region.as_ref()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FACE: Stage = Stage {
        section_width: 4.,
        parallel_step: None,
        band: Band::None,
    };
    const SIZE: [f64; 3] = [72., 72., 14.53082010059234];

    #[test]
    fn whole_to_part_and_back_preserves_initial_dwell() {
        for (parallel_step, duration, whole, detail) in [
            (None, 221.7826870151464, 216, 450),
            (Some(1.), 288.29518944158207, 288, 576),
        ] {
            let stage = Stage {
                parallel_step,
                ..FACE
            };
            let mut p = RegionInspector::new(SIZE, stage, 2., duration, 3., 1).unwrap();
            for (id, side) in [("", whole), (PART, detail), ("", whole)] {
                p.select_region(id).unwrap();
                assert_eq!(p.region_id(), id);
                assert_eq!(p.quality(), Quality::Detail);
                assert_eq!(p.time(), 0.001 * duration);
                assert_eq!(p.stock().grid().cells, [side; 2]);
                let material = p.stock().material();
                assert_eq!(material.revision(), 1);
                assert_eq!(material.removed(), 0.);
                assert!(material.heights().iter().all(|&h| h == 0.));
            }
        }
    }

    #[test]
    fn hidden_quality_does_not_overwrite_whole_choice() {
        let mut p = RegionInspector::new(SIZE, FACE, 2., 100., 3., 0).unwrap();
        p.select_quality(Quality::Standard).unwrap();
        assert_eq!(p.stock().grid().cells, [36; 2]);
        p.select_region(PART).unwrap();
        assert_eq!(p.region().unwrap().bounds, [0., 72., 0., 72.]);
        assert_eq!(
            p.select_quality(Quality::Finish),
            Err(InspectorError::HiddenQuality)
        );
        assert_eq!(p.select_region("i2"), Err(InspectorError::UnknownRegion));
        assert_eq!(p.region_id(), PART);
        assert_eq!(p.stock().grid().cells, [450; 2]);
        p.select_region("").unwrap();
        assert_eq!(p.quality(), Quality::Standard);
        assert_eq!(p.stock().grid().cells, [36; 2]);
        p.select_quality(Quality::Finish).unwrap();
        assert_eq!(p.stock().grid().cells, [450; 2]);
        assert!(p.region().is_none());
    }

    #[test]
    fn reject_cutting_and_keep_stock_if_new_quality_needs_two_grids() {
        let invalid = RegionInspector::new(SIZE, FACE, 2., 100., 3., 31);
        assert!(matches!(invalid, Err(InspectorError::OutsideDwell)));
        let mut p = RegionInspector::new([72., 12., 3.], FACE, 0.1, 100., 3., 30).unwrap();
        let grid = *p.stock().grid();
        assert_eq!(
            p.select_quality(Quality::Standard),
            Err(InspectorError::SeparateDisplay)
        );
        assert_eq!(p.quality(), Quality::Detail);
        assert_eq!(*p.stock().grid(), grid);
        assert_eq!(p.time(), 3.);
    }
}
