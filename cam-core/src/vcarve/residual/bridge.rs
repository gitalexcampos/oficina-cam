use super::{vcarve_begin_map, vcarve_paint, vcarve_spans, Pose};
use crate::vcarve::bridge::VCarve;

/// Map of the material left by the paths, in the order of `residual`.
impl VCarve {
    /// `false`: a grid above 181 cells per side or the work limit. The adapter
    /// then reports no map.
    pub fn start_map(&mut self, origin: [f64; 2], cell: f64, nx: usize, ny: usize) -> bool {
        self.loaded();
        self.run(|| vcarve_begin_map(origin[0], origin[1], cell, nx, ny))
    }
    /// `false` past the work limit, where the adapter reports no map.
    pub fn paint(&mut self, a: Pose, b: Pose) -> bool {
        assert!(self.0.map.nx > 0, "map not started");
        self.run(|| vcarve_paint(a[0], a[1], a[2], b[0], b[1], b[2]))
    }
    /// Left, bottom, right and top of each remaining span.
    pub fn spans(&mut self) -> &[[f64; 4]] {
        self.loaded();
        self.run(vcarve_spans);
        &self.0.map.spans
    }
}
