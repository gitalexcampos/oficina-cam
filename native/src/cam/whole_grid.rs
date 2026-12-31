//! Whole-block XYZ sampling metadata (simulation.js:280–342, 391–415, 595–603).
//! The caller admits only flat/ball stages with no region, rotary motion or
//! indexed columns. Stage carries resolved dimensions, not the cutter type.
//! No allocation of stock or change to the limits of the material kernel.
use super::region_grid::{Band, Stage};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Quality {
    Standard,
    Detail,
    Finish,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Samples {
    pub cells: [usize; 2],
    pub pitch: [f64; 2],
    pub origin_xy: [f64; 2],
    pub requested_spacing: f64,
    pub effective_spacing: f64,
    pub sampling_limited: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WholeGrid {
    /// Original sampling for contact, measured removal and playback.
    pub material: Samples,
    /// Only present if the visual refinement changes the cell counts.
    pub display: Option<Samples>,
    pub max_axis_samples: usize,
}

/// Refusal by this adapter, not an additional validation rule in the JS app.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct InvalidGrid;

fn counts(lengths: [f64; 2], spacing: f64, limit: usize) -> [usize; 2] {
    lengths.map(|length| ((length / spacing).ceil() as usize).clamp(1, limit))
}

// Keep the same operation order and integer area test as stockSampling.
// The display may exceed the material's longest side, but not its area budget.
fn refined_counts(lengths: [f64; 2], requested: f64, mut high: f64, budget: usize) -> [usize; 2] {
    const TEXTURE_LIMIT: usize = 4096;
    let extent = lengths[0].max(lengths[1]);
    let mut low = requested.max(extent / TEXTURE_LIMIT as f64);
    let fits = |spacing| {
        let [nx, ny] = counts(lengths, spacing, TEXTURE_LIMIT);
        nx * ny <= budget
    };
    if fits(low) {
        high = low;
    } else {
        for _ in 0..40 {
            let mid = (low + high) / 2.;
            if fits(mid) {
                high = mid;
            } else {
                low = mid;
            }
        }
    }
    counts(lengths, high, TEXTURE_LIMIT)
}

pub fn whole_grid(
    size: [f64; 3],
    margin: [f64; 2],
    quality: Quality,
    resolution: f64,
    stages: &[Stage],
) -> Result<WholeGrid, InvalidGrid> {
    let lengths = [size[0] + 2. * margin[0], size[1] + 2. * margin[1]];
    if stages.is_empty()
        || stages.iter().any(|s| !matches!(s.band, Band::None))
        || !size
            .into_iter()
            .chain(margin)
            .all(|v| v.is_finite() && v >= 0.)
        || !lengths.into_iter().all(|v| v.is_finite() && v > 0.)
    {
        return Err(InvalidGrid);
    }

    let max_axis_samples = match quality {
        Quality::Standard => 100,
        Quality::Detail => 400,
        Quality::Finish => 900,
    };
    let extent = lengths[0].max(lengths[1]);
    let mut requested = resolution;
    if quality != Quality::Standard {
        let (diameter_divisor, step_divisor) = if quality == Quality::Finish {
            (24., 8.)
        } else {
            (12., 4.)
        };
        requested = extent / (max_axis_samples as f64 / 2.);
        for stage in stages {
            if stage.section_width.is_finite() && stage.section_width > 0. {
                requested = requested.min(stage.section_width / diameter_divisor);
            }
            if let Some(step) = stage.parallel_step.filter(|s| s.is_finite() && *s > 0.) {
                requested = requested.min(step / step_divisor);
            }
        }
    }
    if !requested.is_finite() || requested <= 0. {
        return Err(InvalidGrid);
    }

    let h = requested.max(extent / max_axis_samples as f64);
    // Legacy standard leaves the count after ceil uncapped (oldLimit=Infinity).
    let old_limit = if quality == Quality::Standard {
        usize::MAX
    } else {
        max_axis_samples
    };
    let original = counts(lengths, h, old_limit);
    let samples = |cells: [usize; 2]| {
        let pitch = [lengths[0] / cells[0] as f64, lengths[1] / cells[1] as f64];
        let effective_spacing = pitch[0].max(pitch[1]);
        Samples {
            cells,
            pitch,
            origin_xy: margin.map(|m| -m),
            requested_spacing: requested,
            effective_spacing,
            sampling_limited: effective_spacing > requested * (1. + 1e-9),
        }
    };
    let budget = max_axis_samples * max_axis_samples;
    let display = if requested < h && original[0] * original[1] < budget {
        let refined = refined_counts(lengths, requested, h, budget);
        (refined != original).then(|| samples(refined))
    } else {
        None
    };
    Ok(WholeGrid {
        material: samples(original),
        display,
        max_axis_samples,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use Quality::*;

    fn stage(diameter: f64, parallel_step: Option<f64>) -> Stage {
        Stage {
            section_width: diameter,
            parallel_step,
            band: Band::None,
        }
    }

    #[test]
    fn whole_detail_uses_all_stages_and_ignores_path_resolution() {
        let face = stage(4., None);
        let parallel = stage(4., Some(1.));
        let grid =
            |stages: &[Stage]| whole_grid([72., 72., 14.53], [0.; 2], Detail, 2., stages).unwrap();
        let a = grid(&[face]);
        assert_eq!(a.material.cells, [216; 2]);
        assert_eq!(a.material.pitch, [1. / 3.; 2]);
        assert!(!a.material.sampling_limited && a.display.is_none());
        let b = grid(&[parallel]);
        assert_eq!(b.material.cells, [288; 2]);
        assert_eq!(b.material.requested_spacing, 0.25);
        assert_eq!(grid(&[face, parallel]), b);
        assert_eq!(grid(&[parallel, face]), b);
        let fine = whole_grid([72., 72., 14.53], [0.; 2], Finish, 0.0001, &[parallel]).unwrap();
        assert_eq!(fine.material.cells, [576; 2]);
        assert!(fine.display.is_none());
    }

    #[test]
    fn standard_uses_independent_margins_and_resolution() {
        let tools = [stage(2., Some(1.))];
        let grid = whole_grid([8., 6., 3.], [2., 1.], Standard, 2., &tools).unwrap();
        assert_eq!(grid.material.origin_xy, [-2., -1.]);
        assert_eq!(grid.material.cells, [6, 4]);
        assert_eq!(grid.material.pitch, [2., 2.]);
        assert!(grid.display.is_none());
    }

    #[test]
    fn elongated_stock_preserves_original_and_refines_only_display() {
        let tools = [stage(5., None)];
        for (quality, side, old_y, refined) in [
            (Standard, 100, 17, [243, 41]),
            (Detail, 400, 67, [978, 163]),
            (Finish, 900, 150, [2202, 367]),
        ] {
            let grid = whole_grid([1200., 200., 30.], [0.; 2], quality, 0.2, &tools).unwrap();
            assert_eq!(grid.max_axis_samples, side);
            assert_eq!(grid.material.cells, [side, old_y]);
            assert!(grid.material.sampling_limited);
            let display = grid.display.unwrap();
            assert_eq!(display.cells, refined);
            assert!(refined[0] * refined[1] <= side * side);
            assert_eq!(display.requested_spacing, grid.material.requested_spacing);
            assert!(display.effective_spacing < grid.material.effective_spacing);
            let rotated = whole_grid([200., 1200., 30.], [0.; 2], quality, 0.2, &tools).unwrap();
            assert_eq!(rotated.display.unwrap().cells, [refined[1], refined[0]]);
        }
        let thin = whole_grid([2048., 1., 3.], [0.; 2], Standard, 0.1, &tools).unwrap();
        assert_eq!(thin.display.unwrap().cells, [4096, 2]);
        let strip = whole_grid([200., 1., 3.], [0.; 2], Standard, 0.5, &tools).unwrap();
        let visible = strip.display.unwrap();
        assert_eq!(visible.cells, [400, 2]);
        assert!(!visible.sampling_limited);
        let square = whole_grid([100., 100., 3.], [0.; 2], Standard, 0.1, &tools).unwrap();
        assert_eq!(square.material.cells, [100; 2]);
        assert!(square.display.is_none());
    }

    #[test]
    fn reject_outside_adapter_scope() {
        let check = |width, resolution, stages: &[Stage]| {
            whole_grid([width, 8., 1.], [0.; 2], Standard, resolution, stages)
        };
        let mut tool = stage(4., None);
        assert_eq!(check(8., 2., &[]), Err(InvalidGrid));
        assert_eq!(check(0., 2., &[tool]), Err(InvalidGrid));
        assert_eq!(check(8., f64::NAN, &[tool]), Err(InvalidGrid));
        for band in [Band::Undercut { lip: 1. }, Band::Barrel { lip: 1. }] {
            tool.band = band;
            assert_eq!(check(8., 2., &[tool]), Err(InvalidGrid));
        }
    }
}
