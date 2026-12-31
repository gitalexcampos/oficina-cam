//! Detail material after sampling and preparation. Holds no clock, machine,
//! safety monitor, operation selection, viewport or project permissions.
use super::region_grid::DetailGrid;
use super::region_seed::DetailSeed;
pub use oficina_cam_core::playback::Profile;
use oficina_cam_core::playback::{Error, HeightField};

/// Already clipped by the caller's clock and safety checks. Only supply
/// positive-duration cutting motion, never a rapid or a dwell.
#[derive(Clone, Copy)]
pub struct Cut {
    pub from: [f64; 3],
    pub to: [f64; 3],
    pub radius: f64,
    pub profile: Profile,
}

pub struct DetailPlayback {
    grid: DetailGrid,
    bottom: f64,
    max_initial_height: f64,
    material: HeightField,
}

impl DetailPlayback {
    /// Handles the single-surface flat/ball case only. Independently owned
    /// grids can coexist, including across a region switch and a reset.
    pub fn new(grid: DetailGrid, seed: DetailSeed) -> Result<Self, Error> {
        if grid.undercut || grid.barrel_bands {
            return Err(Error::InvalidGeometry);
        }
        let bottom = seed.bottom;
        let mut material = HeightField::new(
            grid.cells,
            grid.pitch,
            grid.origin_xy,
            bottom,
            seed.initial_heights,
        )?;
        // In the reference Simulation calls reset immediately after createStock.
        material.reset();
        Ok(Self {
            grid,
            bottom,
            max_initial_height: seed.max_initial_height,
            material,
        })
    }

    pub fn grid(&self) -> &DetailGrid {
        &self.grid
    }

    pub fn bottom(&self) -> f64 {
        self.bottom
    }

    /// Stable normalization of the display map, even after the highest
    /// initial material has been entirely removed.
    pub fn max_initial_height(&self) -> f64 {
        self.max_initial_height
    }

    pub fn material(&self) -> &HeightField {
        &self.material
    }

    pub fn reset(&mut self) {
        self.material.reset();
    }

    pub fn cut(&mut self, cut: Cut) -> Result<bool, Error> {
        self.material
            .sweep(cut.from, cut.to, cut.profile, cut.radius)
    }
}
