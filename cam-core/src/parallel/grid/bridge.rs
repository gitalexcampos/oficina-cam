use super::{
    parallel_grid_append, parallel_grid_height, parallel_grid_heights, parallel_grid_init,
    parallel_grid_tool, Grid, BATCH, GRID,
};
use crate::kernels::{scoped, Cutter};

/// Highest mesh point per cell, and the cutter heights over it.
pub struct SupportGrid(Option<Grid>);

impl SupportGrid {
    /// `raster` is off when only the work limit matters. `None`: the planner
    /// builds its own grid.
    pub fn new(nx: i32, ny: i32, h: f64, depth: f64, raster: bool) -> Option<Self> {
        let mut state = None;
        let ptr = scoped(&GRID, &mut state, || {
            parallel_grid_init(nx, ny, h, depth, raster)
        });
        (!ptr.is_null()).then_some(Self(state))
    }
    fn grid(&mut self) -> &mut Grid {
        self.0.as_mut().expect("set by new")
    }
    /// `false` past the work limit, where the adapter stops with its message.
    pub fn append(&mut self, triangles: &[[f64; 9]]) -> bool {
        triangles.chunks(BATCH).all(|chunk| {
            self.grid().input[..chunk.len()].copy_from_slice(chunk);
            scoped(&GRID, &mut self.0, || parallel_grid_append(chunk.len()))
        })
    }
    /// Empty without the raster.
    pub fn cells(&self) -> &[f64] {
        &self.0.as_ref().expect("set by new").cells
    }
    pub fn tool(&mut self, c: Cutter, extra: f64, allowance: f64) {
        assert!(c.kind <= 2, "cutter without contact solver");
        scoped(&GRID, &mut self.0, || {
            parallel_grid_tool(
                c.kind, c.radius, c.tip, c.tangent, c.join_z, c.slope, extra, allowance,
            )
        });
    }
    /// Not a number past the work limit, where the adapter stops.
    pub fn height(&mut self, x: f64, y: f64) -> f64 {
        let grid = self.grid();
        assert!(
            grid.cutter.is_some() && !grid.cells.is_empty(),
            "height without cutter or raster"
        );
        scoped(&GRID, &mut self.0, || parallel_grid_height(x, y))
    }
    /// Consecutive blocks of `parallelGridReplay`. Zero is a block out of order,
    /// and a negative number the failed sample, from one.
    pub fn heights(&mut self, start: usize, points: &[[f64; 2]]) -> Result<&[f64], i32> {
        let count = points.len();
        let input = self.grid().input.as_flattened_mut();
        if let Some(rows) = input.get_mut(..2 * count) {
            rows.copy_from_slice(points.as_flattened());
        }
        let done = scoped(&GRID, &mut self.0, || parallel_grid_heights(start, count));
        if done > 0 {
            Ok(&self.grid().input.as_flattened()[..count])
        } else {
            Err(done)
        }
    }
}
