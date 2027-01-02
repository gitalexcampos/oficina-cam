pub use super::grid::bridge::SupportGrid;
pub use super::reach::bridge::{ReachIndex, ReachPatch};
use super::rows::parallel_row;
use super::{
    parallel_append, parallel_finish, parallel_query, parallel_start, Point, Surface, SURFACE,
};
use crate::kernels::{scoped, Cutter};

/// Continuous contact of one cutter with the facets of one surface.
pub struct SurfaceIndex(Option<Surface>);

impl SurfaceIndex {
    /// `order` is the result of `orderSurfaceIds` with leaves of eight. `None`:
    /// an empty or oversized surface, or a cutter without contact solver. The
    /// planner then uses its own.
    pub fn new(
        facets: &[[Point; 3]],
        order: &[u32],
        cutter: Cutter,
        base: f64,
        guard: f64,
    ) -> Option<Self> {
        let n = facets.len();
        let c = cutter;
        if c.kind > 2 {
            return None;
        }
        let mut state = None;
        let start = || {
            parallel_start(
                n, c.kind, c.radius, c.tip, c.tangent, c.join_z, c.slope, base, guard,
            )
        };
        if scoped(&SURFACE, &mut state, start).is_null() {
            return None;
        }
        assert!(permutation(order, n), "facet order");
        for chunk in facets.chunks(1024) {
            let surface = state.as_mut()?;
            surface.input[..chunk.len()].copy_from_slice(chunk);
            scoped(&SURFACE, &mut state, || parallel_append(chunk.len()));
        }
        state.as_mut()?.tree.order.copy_from_slice(order);
        scoped(&SURFACE, &mut state, parallel_finish);
        Some(Self(state))
    }
    fn surface(&self) -> &Surface {
        self.0.as_ref().expect("set by new")
    }
    /// Height or excess, its contact (not a number when absent), facets and
    /// edges visited. Mode 0 is a point, 1 a segment, 2 only its violations.
    pub fn query(&mut self, a: Point, b: Point, mode: u32, budget: f64) -> [f64; 6] {
        scoped(&SURFACE, &mut self.0, || {
            parallel_query(a[0], a[1], a[2], b[0], b[1], b[2], mode, budget)
        });
        self.surface().results
    }
    /// Low and high limits, slope and intercept of each certificate, with the
    /// number of facets near the row.
    pub fn row(
        &mut self,
        along: [f64; 2],
        across: [f64; 2],
        cross: f64,
        cardinal: bool,
    ) -> (&[[f64; 4]], usize) {
        scoped(&SURFACE, &mut self.0, || {
            parallel_row(along[0], along[1], across[0], across[1], cross, cardinal)
        });
        self.surface().rows.result()
    }
}

pub(crate) fn permutation(order: &[u32], n: usize) -> bool {
    let mut seen = vec![false; n];
    order.len() == n
        && order.iter().all(|&id| {
            seen.get_mut(id as usize)
                .is_some_and(|s| !std::mem::replace(s, true))
        })
}
