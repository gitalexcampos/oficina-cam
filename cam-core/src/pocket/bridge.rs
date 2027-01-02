use super::{
    pocket_candidate, pocket_cover_init, pocket_covered, pocket_field, pocket_init, pocket_level,
    pocket_paint, pocket_segments, Pocket, POCKET,
};
use crate::kernels::scoped;

/// Offsets, coverage and connector candidates of one pocket layer.
pub struct PocketField {
    state: Pocket,
    maximum: f64,
}

impl PocketField {
    /// `mask` has the excluded border. `None`: the planner uses its own field.
    pub fn new(mask: &[u8], nx: usize, ny: usize, h: f64) -> Option<Self> {
        let mut state = Pocket::default();
        if scoped(&POCKET, &mut state, || pocket_init(nx, ny, h)).is_null() {
            return None;
        }
        state.mask.copy_from_slice(mask);
        let maximum = scoped(&POCKET, &mut state, pocket_field);
        Some(Self { state, maximum })
    }
    pub fn maximum(&self) -> f64 {
        self.maximum
    }
    /// Loops as a point count followed by its pairs. `None`: an open contour,
    /// where the adapter stops with its own message.
    pub fn level(&mut self, value: f64) -> Option<&[f64]> {
        assert!(!self.state.field.is_empty(), "level after cover");
        let length = scoped(&POCKET, &mut self.state, || pocket_level(value));
        (length >= 0).then_some(&self.state.points)
    }
    /// Start the coverage audit, which ends the use of `level`. `selection` is
    /// the mask without the border. Cells return 0 to check, 1 certified and 2
    /// outside. `None`: the planner audits on its own.
    pub fn cover(
        &mut self,
        selection: &[u8],
        nx: usize,
        ny: usize,
        origin: [f64; 2],
        h: f64,
    ) -> Option<&[u8]> {
        let state = &mut self.state;
        let start = || pocket_cover_init(nx, ny, origin[0], origin[1], h);
        if scoped(&POCKET, state, start).is_null() {
            return None;
        }
        let inner = (state.nx - 2) * (state.ny - 2);
        assert_eq!(selection.len(), inner, "selection size");
        state.mask[..inner].copy_from_slice(selection);
        scoped(&POCKET, state, pocket_covered);
        Some(&state.coverage.cells)
    }
    pub fn cells(&self) -> &[u8] {
        &self.state.coverage.cells
    }
    pub fn paint(&mut self, a: [f64; 2], b: [f64; 2], r: f64) {
        scoped(&POCKET, &mut self.state, || {
            pocket_paint(a[0], a[1], b[0], b[1], r)
        });
    }
    /// Load the segment table, which ends the coverage audit.
    pub fn segments(&mut self, rows: &[[f64; 4]]) -> Option<()> {
        let state = &mut self.state;
        if scoped(&POCKET, state, || pocket_segments(rows.len())).is_null() {
            return None;
        }
        state.segments.copy_from_slice(rows);
        Some(())
    }
    pub fn candidate(&mut self, x: f64, y: f64, start: usize, best: f64) -> Option<usize> {
        let found = scoped(&POCKET, &mut self.state, || {
            pocket_candidate(x, y, start, best)
        });
        usize::try_from(found).ok()
    }
}
