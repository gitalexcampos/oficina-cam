use super::{
    conventional_cut, conventional_fronts, conventional_init, conventional_layer,
    conventional_mask, conventional_point, conventional_probe, conventional_safe,
    conventional_selection, link_grid_init, Grid, JOB,
};
use crate::kernels::scoped;

type Point = [f64; 2];

/// The questions of `conventional_probe`, by its number.
#[derive(Clone, Copy, PartialEq)]
pub enum Probe {
    /// Height of the highest stock touched.
    Highest = 0,
    /// Nonzero when any stock above the height is touched.
    Blocked = 1,
    /// As `Blocked`, for selected cells with a finite initial height only.
    Remaining = 2,
    /// Nonzero when a whole cell of new material lies inside the disk.
    Gain = 3,
}

/// Stock and fronts of conventional roughing, across all its levels.
pub struct ConventionalGrid(Option<Grid>);

impl ConventionalGrid {
    /// `None`: the planner keeps its own arrays.
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        nx: usize,
        ny: usize,
        h: f64,
        x0: f64,
        y0: f64,
        adaptive: bool,
        selection: bool,
    ) -> Option<Self> {
        let mut state = None;
        scoped(&JOB, &mut state, || {
            conventional_init(nx, ny, h, x0, y0, adaptive, selection)
        })
        .then_some(Self(state))
    }
    fn grid(&mut self) -> &mut Grid {
        self.0.as_mut().expect("set by new")
    }
    /// Returns the distances to the edge of the selection, when requested.
    pub fn seed(
        &mut self,
        initial: &[f64],
        model: &[f64],
        stock: &[u8],
        selected: &[u8],
    ) -> Option<&[f64]> {
        let grid = self.grid();
        grid.initial.copy_from_slice(initial);
        grid.model.copy_from_slice(model);
        grid.stock.copy_from_slice(stock);
        grid.selected.copy_from_slice(selected);
        if grid.selection.is_empty() {
            return None;
        }
        scoped(&JOB, &mut self.0, conventional_selection);
        Some(&self.grid().selection)
    }
    pub fn mask(&mut self, z: f64, allowance: f64, outside: bool) -> &[u8] {
        scoped(&JOB, &mut self.0, || {
            conventional_mask(z, allowance, outside)
        });
        &self.grid().mask
    }
    /// Four values per component: touches the edge, greatest distance, its cell
    /// and the cells with stock. `fresh` is absent on the main levels.
    pub fn layer(&mut self, mask: &[u8], fresh: Option<&[u8]>, threshold: f64) -> &[f64] {
        let grid = self.grid();
        grid.mask.copy_from_slice(mask);
        if let Some(fresh) = fresh {
            grid.fresh.copy_from_slice(fresh);
        }
        scoped(&JOB, &mut self.0, || {
            conventional_layer(threshold, fresh.is_none())
        });
        &self.grid().output
    }
    pub fn distance(&self) -> &[f64] {
        &self.0.as_ref().expect("set by new").distance
    }
    pub fn labels(&self) -> &[i32] {
        &self.0.as_ref().expect("set by new").labels
    }
    /// A signed point count, negative for an open front, followed by its pairs.
    pub fn fronts(&mut self, level: f64) -> &[f64] {
        scoped(&JOB, &mut self.0, || conventional_fronts(level));
        &self.grid().output
    }
    /// Volume removed. `disk` is a plunge, which leaves no edge witness.
    pub fn cut(&mut self, a: Point, b: Point, r: f64, z: f64, disk: bool) -> f64 {
        scoped(&JOB, &mut self.0, || {
            conventional_cut(a[0], a[1], b[0], b[1], r, z, disk)
        })
    }
    pub fn probe(&mut self, a: Point, b: Point, r: f64, z: f64, what: Probe) -> f64 {
        scoped(&JOB, &mut self.0, || {
            conventional_probe(a[0], a[1], b[0], b[1], r, z, what as u32)
        })
    }
    /// Only an adaptive grid keeps the edge witnesses of this question.
    pub fn point(&mut self, cell: usize, x: f64, y: f64, z: f64) -> bool {
        let grid = self.grid();
        assert!(cell < grid.heads.len(), "cell without edge witnesses");
        scoped(&JOB, &mut self.0, || conventional_point(cell, x, y, z))
    }
    pub fn safe(&mut self, a: Point, b: Point, r: f64, allowance: f64, extra: f64) -> bool {
        let grid = self.grid();
        assert!(
            !grid.adaptive || !grid.selection.is_empty(),
            "adaptive grid without the selection distances"
        );
        scoped(&JOB, &mut self.0, || {
            conventional_safe(a[0], a[1], b[0], b[1], r, allowance, extra)
        })
    }
    pub fn cleared(&self) -> &[f64] {
        &self.0.as_ref().expect("set by new").cleared
    }
}

/// The same stock for the links of controlled roughing, without fronts.
pub struct TransferGrid(Option<Grid>);

impl TransferGrid {
    pub fn new(nx: usize, ny: usize, h: f64, x0: f64, y0: f64) -> Option<Self> {
        let mut state = None;
        scoped(&JOB, &mut state, || link_grid_init(nx, ny, h, x0, y0)).then_some(Self(state))
    }
    pub fn seed(&mut self, initial: &[f64], stock: &[u8]) {
        let grid = self.0.as_mut().expect("set by new");
        grid.initial.copy_from_slice(initial);
        grid.stock.copy_from_slice(stock);
    }
    pub fn cut(&mut self, a: Point, b: Point, r: f64, z: f64) -> f64 {
        scoped(&JOB, &mut self.0, || {
            conventional_cut(a[0], a[1], b[0], b[1], r, z, false)
        })
    }
    pub fn highest(&mut self, a: Point, b: Point, r: f64) -> f64 {
        scoped(&JOB, &mut self.0, || {
            conventional_probe(a[0], a[1], b[0], b[1], r, 0., Probe::Highest as u32)
        })
    }
    pub fn cleared(&self) -> &[f64] {
        &self.0.as_ref().expect("set by new").cleared
    }
}
