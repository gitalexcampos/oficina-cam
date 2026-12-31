//! Initial material in a resolved detail grid (simulation.js:413-445).
//! Before any slot/hole preparation, live simulation binding or cuts.
use super::region_grid::{DetailGrid, MAX_AXIS};
use std::ops::Range;

/// STL envelope in model coordinates, anchored at (0, 0).
#[derive(Clone, Copy, Debug)]
pub struct StockEnvelope<'a> {
    pub cells: [usize; 2],
    pub h: f64,
    pub heights: &'a [f64],
}

/// Certified predecessor in its original coordinates, never cropped to the view.
#[derive(Clone, Copy, Debug)]
pub struct RestStock<'a> {
    pub origin_xy: [f64; 2],
    pub cells: [usize; 2],
    pub h: f64,
    pub heights: &'a [f64],
}

#[derive(Clone, Copy, Debug)]
pub struct SeedParams<'a> {
    /// p.top before applying the machining limits.
    pub top: f64,
    pub stock_top: Option<f64>,
    pub bottom_margin: f64,
    pub allowance: f64,
    pub envelope: Option<StockEnvelope<'a>>,
    /// Selected by the caller from the result or its first operation only.
    pub rest: Option<RestStock<'a>>,
}

#[derive(Debug, PartialEq)]
pub struct DetailSeed {
    pub top: f64,
    pub bottom: f64,
    /// Row-major, X fastest. Keep this separate from mutable playback heights.
    pub initial_heights: Vec<f64>,
    pub max_initial_height: f64,
    /// Some(h) corresponds to initialState = 'previous-operations'.
    pub source_resolution: Option<f64>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum SeedError {
    InvalidGrid,
    InvalidStock,
    InvalidEnvelope,
    InvalidRestStock,
}

fn valid_source([nx, ny]: [usize; 2], h: f64, length: usize) -> bool {
    h.is_finite() && h > 0. && length > 0 && nx.checked_mul(ny) == Some(length)
}

impl StockEnvelope<'_> {
    fn surface(
        &self,
        grid: &DetailGrid,
        size: [f64; 3],
        i: usize,
        j: usize,
    ) -> Result<Option<f64>, SeedError> {
        let overlap = |axis: usize, index: usize| {
            let start = grid.origin_xy[axis];
            let step = grid.pitch[axis];
            let a = (start + index as f64 * step).max(0.);
            let b = (start + (index + 1) as f64 * step).min(size[axis]);
            let lo = (a / self.h).floor() as usize;
            let end = ((b / self.h).ceil() as usize).min(self.cells[axis]);
            (a < b).then_some(lo..end)
        };
        let (Some(xs), Some(ys)) = (overlap(0, i), overlap(1, j)) else {
            // A cell entirely in the margin keeps the prepared stock top.
            return Ok(None);
        };
        let mut surface = -size[2];
        for y in ys {
            for x in xs.clone() {
                let value = self.heights[y * self.cells[0] + x];
                if value.is_nan() {
                    return Err(SeedError::InvalidEnvelope);
                }
                surface = surface.max(value);
            }
        }
        Ok(Some(surface))
    }
}

impl RestStock<'_> {
    fn overlap(&self, axis: usize, a: f64, step: f64) -> Option<Range<usize>> {
        // The predecessor uses a + step and a tolerance in source cells.
        // The envelope above uses start + (index + 1) * step without a bias.
        let start = self.origin_xy[axis];
        let lo = ((a - start) / self.h + 1e-10).floor();
        let end = ((a + step - start) / self.h - 1e-10).ceil();
        if lo < 0. || end > self.cells[axis] as f64 || lo >= end {
            return None;
        }
        Some(lo as usize..end as usize)
    }

    fn height(&self, grid: &DetailGrid, i: usize, j: usize, top: f64) -> f64 {
        let [dx, dy] = grid.pitch;
        let xs = self.overlap(0, grid.origin_xy[0] + i as f64 * dx, dx);
        let ys = self.overlap(1, grid.origin_xy[1] + j as f64 * dy, dy);
        let (Some(xs), Some(ys)) = (xs, ys) else {
            return top;
        };
        let mut height = f64::NEG_INFINITY;
        for y in ys {
            for x in xs.clone() {
                let value = self.heights[y * self.cells[0] + x];
                height = height.max(if value.is_finite() { value } else { top });
            }
        }
        top.min(height)
    }
}

/// Seed once per simulation, never when advancing to another operation.
/// The caller resolves stock margins, validates the region and selects the
/// sources. A stage requiring prepared slots or holes still needs that step.
pub fn seed_detail(
    grid: &DetailGrid,
    size: [f64; 3],
    params: SeedParams<'_>,
) -> Result<DetailSeed, SeedError> {
    let [nx, ny] = grid.cells;
    if !grid.cells.into_iter().all(|n| (1..=MAX_AXIS).contains(&n))
        || !grid.origin_xy.into_iter().all(f64::is_finite)
        || !grid.pitch.into_iter().all(|s| s.is_finite() && s > 0.)
    {
        return Err(SeedError::InvalidGrid);
    }
    let bottom = -size[2] - params.bottom_margin;
    let top = if let Some(rest) = params.rest {
        if !valid_source(rest.cells, rest.h, rest.heights.len())
            || !rest.origin_xy.into_iter().all(f64::is_finite)
        {
            return Err(SeedError::InvalidRestStock);
        }
        params.top
    } else {
        if let Some(env) = params.envelope {
            if !valid_source(env.cells, env.h, env.heights.len()) || !params.allowance.is_finite() {
                return Err(SeedError::InvalidEnvelope);
            }
        }
        params.stock_top.unwrap_or(params.top)
    };
    if !size.into_iter().all(|s| s.is_finite() && s >= 0.)
        || !params.top.is_finite()
        || !top.is_finite()
        || !bottom.is_finite()
    {
        return Err(SeedError::InvalidStock);
    }

    let mut initial_heights = Vec::with_capacity(nx * ny);
    let mut max_initial_height = f64::NEG_INFINITY;
    for j in 0..ny {
        for i in 0..nx {
            // In createStock, rest replaces every cell, including envelope peaks.
            let height = if let Some(rest) = params.rest {
                bottom.max(rest.height(grid, i, j, top))
            } else if let Some(env) = params.envelope {
                match env.surface(grid, size, i, j)? {
                    Some(surface) => top.max(params.top.min(surface + params.allowance)),
                    None => top,
                }
            } else {
                top
            };
            initial_heights.push(height);
            max_initial_height = max_initial_height.max(height);
        }
    }
    Ok(DetailSeed {
        top,
        bottom,
        initial_heights,
        max_initial_height,
        source_resolution: params.rest.map(|s| s.h),
    })
}
