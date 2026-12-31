//! Owned stock for the Rust host. Reuses the same Grid::sweep as the Wasm ABI.
//! No thread-local pointer survives a call or aliases a second simulation.
use super::{Grid, Tool, BALL, FLAT};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Profile {
    Flat,
    Ball,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    InvalidGeometry,
    InvalidHeights,
    Allocation,
    InvalidSweep,
}

/// A single-valued height field. Not for slots, cavities or lateral cutters.
pub struct HeightField {
    grid: Grid,
    initial: Vec<f64>,
    removed: f64,
    revision: u64,
}

impl HeightField {
    /// The seed is the initial material after preparation. Creation corresponds
    /// to createStock (revision zero). Simulation::reset is a separate event.
    pub fn new(
        cells: [usize; 2],
        pitch: [f64; 2],
        origin: [f64; 2],
        bottom: f64,
        initial: Vec<f64>,
    ) -> Result<Self, Error> {
        let [nx, ny] = cells;
        let [dx, dy] = pitch;
        let [x0, y0] = origin;
        if nx == 0
            || ny == 0
            || nx > 810_000 / ny
            || dx <= 0.
            || dy <= 0.
            || ![dx, dy, x0, y0, bottom].into_iter().all(f64::is_finite)
        {
            return Err(Error::InvalidGeometry);
        }
        if initial.len() != nx * ny || !initial.iter().all(|v| v.is_finite()) {
            return Err(Error::InvalidHeights);
        }
        let mut heights = Vec::new();
        heights
            .try_reserve_exact(initial.len())
            .map_err(|_| Error::Allocation)?;
        heights.extend_from_slice(&initial);
        Ok(Self {
            grid: Grid {
                nx,
                ny,
                dx,
                dy,
                x0,
                y0,
                bottom,
                heights,
            },
            initial,
            removed: 0.,
            revision: 0,
        })
    }

    pub fn heights(&self) -> &[f64] {
        &self.grid.heights
    }

    pub fn removed(&self) -> f64 {
        self.removed
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn reset(&mut self) {
        self.grid.heights.copy_from_slice(&self.initial);
        self.removed = 0.;
        self.revision += 1;
    }

    /// One already resolved cutting span, in stock coordinates and mm.
    /// The host supplies only eligible motion after its time and safety checks.
    /// The boolean reports a material change even when volume rounds unchanged.
    pub fn sweep(
        &mut self,
        a: [f64; 3],
        b: [f64; 3],
        profile: Profile,
        radius: f64,
    ) -> Result<bool, Error> {
        if !radius.is_finite() || radius <= 0. || !a.into_iter().chain(b).all(f64::is_finite) {
            return Err(Error::InvalidSweep);
        }
        let tool = Tool {
            kind: match profile {
                Profile::Flat => FLAT,
                Profile::Ball => BALL,
            },
            radius,
            tip: radius,
            tangent: 0.,
            join_z: 0.,
            slope: 0.,
            drill_length: 0.,
        };
        let after = self.grid.sweep(a, b, radius, &tool, self.removed);
        if after < 0. {
            return Ok(false);
        }
        self.removed = after;
        self.revision += 1;
        Ok(true)
    }
}
