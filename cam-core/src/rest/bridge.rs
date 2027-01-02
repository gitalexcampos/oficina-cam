use super::{rest_init, rest_stats, rest_sweep, rest_tool, Rest, REST};
use crate::cutter::VBIT;
use crate::kernels::{scoped, Cutter};

/// Certified stock left by the complete history of an operation.
pub struct RestStock(Option<Rest>);

impl RestStock {
    /// `bounds` is min x, max x, min y and max y. `None`: the planner replays
    /// the history on its own.
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        nx: usize,
        ny: usize,
        origin: [f64; 2],
        h: f64,
        bounds: [f64; 4],
        bottom: f64,
        top: f64,
    ) -> Option<Self> {
        let mut state = None;
        let ptr = scoped(&REST, &mut state, || {
            let ([x0, y0], [min_x, max_x, min_y, max_y]) = (origin, bounds);
            rest_init(nx, ny, x0, y0, h, min_x, max_x, min_y, max_y, bottom, top)
        });
        (!ptr.is_null()).then_some(Self(state))
    }
    pub fn tool(&mut self, c: Cutter, flute: f64) {
        assert!(c.kind <= VBIT, "unknown cutter");
        scoped(&REST, &mut self.0, || {
            rest_tool(
                c.kind,
                c.radius,
                c.tip,
                c.tangent,
                c.join_z,
                c.slope,
                c.drill_length,
                flute,
            )
        });
    }
    /// `arc`: both points lie on the arc, but its chord does not.
    pub fn sweep(&mut self, a: [f64; 3], b: [f64; 3], arc: bool) {
        assert!(self.rest().tool.is_some(), "sweep before the first tool");
        scoped(&REST, &mut self.0, || {
            rest_sweep(a[0], a[1], a[2], b[0], b[1], b[2], u32::from(arc))
        });
    }
    fn rest(&self) -> &Rest {
        self.0.as_ref().expect("set by new")
    }
    /// Cells tested, cells lowered and volume removed.
    pub fn stats(&mut self) -> [f64; 3] {
        scoped(&REST, &mut self.0, rest_stats);
        self.rest().stats
    }
    pub fn heights(&self) -> &[f64] {
        &self.rest().heights
    }
}
