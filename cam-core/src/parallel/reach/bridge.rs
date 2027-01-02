use super::{
    reach_append, reach_build, reach_init, reach_prepare, reach_resolve, Patch, Point, Reach, REACH,
};
use crate::kernels::{scoped, Cutter};

/// The supporting plane of a pose, and the facet that it must ignore.
#[derive(Clone, Copy)]
pub struct ReachPatch {
    pub center: Point,
    pub normal: Point,
    /// Offset and corners.
    pub facet: Option<(Point, [Point; 3])>,
}

/// Contact of the cutter, shank and holder with the source mesh.
pub struct ReachIndex(Option<Reach>);

impl ReachIndex {
    /// Each row has three corners and the normal, zero when absent, already in
    /// the order of `orderSurfaceIds` with leaves of twelve. `None`: the
    /// analysis uses its own index.
    pub fn new(rows: &[[Point; 4]], c: Cutter, flute: f64) -> Option<Self> {
        let mut state = None;
        let start = || {
            reach_init(
                rows.len(),
                c.kind,
                c.radius,
                c.tip,
                c.tangent,
                c.join_z,
                c.slope,
                flute,
            )
        };
        if scoped(&REACH, &mut state, start).is_null() {
            return None;
        }
        for chunk in rows.chunks(1024) {
            state.as_mut()?.input[..chunk.len()].copy_from_slice(chunk);
            scoped(&REACH, &mut state, || reach_append(chunk.len()));
        }
        scoped(&REACH, &mut state, reach_build);
        Some(Self(state))
    }
    /// Collision and facets checked. `sort` is `orderSurfaceIds` with leaves of
    /// eight over min x, max x, min y and max y, and runs only when needed.
    pub fn query(
        &mut self,
        pose: Point,
        base: f64,
        c: Cutter,
        plane: Option<ReachPatch>,
        sort: impl FnOnce(&[[f64; 4]], &mut [u32]),
    ) -> (bool, u32) {
        assert!(c.kind <= 2, "cutter without contact solver");
        let reach = self.0.as_mut().expect("set by new");
        let mut facet = false;
        if let Some(p) = plane {
            let last = std::mem::take(&mut reach.patch);
            facet = p.facet.is_some();
            let (offset, points) = p.facet.unwrap_or((last.offset, last.points));
            reach.patch = Patch {
                center: p.center,
                normal: p.normal,
                offset,
                points,
            };
        }
        let mut result = scoped(&REACH, &mut self.0, || {
            reach_prepare(
                pose[0],
                pose[1],
                pose[2],
                base,
                c.kind,
                c.radius,
                c.tip,
                c.tangent,
                c.join_z,
                c.slope,
                plane.is_some(),
                facet,
            )
        });
        if result < 0 {
            let reach = self.0.as_mut().expect("set by new");
            sort(&reach.extents, &mut reach.contact.order);
            let n = reach.contact.facets.len();
            assert!(
                crate::parallel::bridge::permutation(&reach.contact.order, n),
                "facet order"
            );
            result = scoped(&REACH, &mut self.0, reach_resolve);
        }
        (result & 1 == 1, (result as u32) >> 1)
    }
}
