//! Sampling metadata of a resolved detail window only (simulation.js:280–342,
//! 391–415). No allocation of material, cutting, movement or change of origin.
use super::assembly_region::Region;

pub const MAX_AXIS: usize = 900;

/// Resolved cutter features in millimetres. E.g. a ball tip diameter, not the
/// shank. Only parallel operations supply a step. Profiles stay with the caller.
#[derive(Clone, Copy, Debug)]
pub struct Stage {
    pub section_width: f64,
    pub parallel_step: Option<f64>,
    pub band: Band,
}

#[derive(Clone, Copy, Debug)]
pub enum Band {
    None,
    Undercut { lip: f64 },
    Barrel { lip: f64 },
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DetailGrid {
    pub origin_xy: [f64; 2],
    pub cells: [usize; 2],
    pub pitch: [f64; 2],
    pub requested_spacing: f64,
    pub effective_spacing: f64,
    pub sampling_limited: bool,
    pub undercut: bool,
    pub barrel_bands: bool,
}

/// The host maps this to the existing invalid simulation quality error.
#[derive(Debug, PartialEq)]
pub struct InvalidRegion;

/// A region always uses finish quality (900 per axis), independent of the
/// previous quality selection. Include every stage of the program.
pub fn detail_grid(
    size: [f64; 3],
    margin: [f64; 2],
    region: &Region<'_>,
    stages: &[Stage],
) -> Result<DetailGrid, InvalidRegion> {
    let [x0, x1, y0, y1] = region.bounds;
    let [mx, my] = margin;
    if !region.bounds.into_iter().all(f64::is_finite)
        || x0 < -mx
        || y0 < -my
        || x1 > size[0] + mx
        || y1 > size[1] + my
        || x0 >= x1
        || y0 >= y1
    {
        return Err(InvalidRegion);
    }
    let width = x1 - x0;
    let depth = y1 - y0;
    let extent = width.max(depth);
    let mut requested = extent / (MAX_AXIS as f64 / 2.);
    let mut undercut = false;
    let mut barrel_bands = false;
    for stage in stages {
        if stage.section_width.is_finite() && stage.section_width > 0. {
            requested = requested.min(stage.section_width / 24.);
        }
        if let Some(step) = stage.parallel_step.filter(|s| s.is_finite() && *s > 0.) {
            requested = requested.min(step / 8.);
        }
        let lip = match stage.band {
            Band::None => continue,
            Band::Undercut { lip } => lip,
            Band::Barrel { lip } => {
                barrel_bands = true;
                lip
            }
        };
        undercut = true;
        if lip > 0. {
            requested = requested.min(lip / 14.);
        }
    }
    // The common spacing is capped before rounding. The whole-block texture
    // refinement and indexed column override are both disabled for regions.
    let h = requested.max(extent / MAX_AXIS as f64);
    let count = |length: f64| ((length / h).ceil() as usize).clamp(1, MAX_AXIS);
    let [nx, ny] = [count(width), count(depth)];
    let [dx, dy] = [width / nx as f64, depth / ny as f64];
    let effective = dx.max(dy);
    Ok(DetailGrid {
        origin_xy: [x0, y0],
        cells: [nx, ny],
        pitch: [dx, dy],
        requested_spacing: requested,
        effective_spacing: effective,
        sampling_limited: effective > requested * (1. + 1e-9),
        undercut,
        barrel_bands,
    })
}
