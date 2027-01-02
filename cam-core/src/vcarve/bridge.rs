use super::{
    vcarve_input, vcarve_load, vcarve_near, vcarve_safe, vcarve_sample, vcarve_topology, Carving,
    Pose, CARVING,
};
use crate::kernels::scoped;

/// Result of `vcarve_sample`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Tangent {
    Air,
    /// The flat tip does not fit.
    Rejected,
    Center(Pose),
}

/// Closed contours of one V-bit operation.
#[derive(Default)]
pub struct VCarve(pub(super) Carving);

impl VCarve {
    pub(super) fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        scoped(&CARVING, &mut self.0, f)
    }
    pub(super) fn loaded(&self) {
        assert!(self.0.region.is_some(), "contours not loaded");
    }
    /// Each ring is its edge count, signed area and curved flag, followed by
    /// both ends and the length of each edge. `cutter` has the tip radius, the
    /// radius and the tangent of the half angle. `false`: the planner uses its
    /// own region. The previous contours then stay loaded.
    #[allow(clippy::too_many_arguments)]
    pub fn load(
        &mut self,
        data: &[f64],
        rings: usize,
        [tip, radius, slope]: [f64; 3],
        top: f64,
        depth: f64,
        arc: f64,
        cap: f64,
    ) -> bool {
        if self.run(|| vcarve_input(data.len())).is_null() {
            return false;
        }
        self.0.data.copy_from_slice(data);
        self.run(|| vcarve_load(rings, tip, radius, slope, top, depth, arc, cap))
    }
    /// A square matrix. The diagonal marks an invalid ring, and column `j` of
    /// row `i` tells that `j` encloses `i`.
    pub fn topology(&mut self) -> &[u8] {
        self.loaded();
        self.run(vcarve_topology);
        &self.0.flags
    }
    /// Choose the edge of the next samples. Returns the edges around it.
    pub fn near(&mut self, edge: usize) -> usize {
        self.loaded();
        let edges = self.0.region.as_ref().map_or(0, |r| r.edges.len());
        assert!(edge < edges, "no such edge");
        self.run(|| vcarve_near(edge))
    }
    pub fn sample(&mut self, at: [f64; 2], normal: [f64; 2]) -> Tangent {
        self.loaded();
        match self.run(|| vcarve_sample(at[0], at[1], normal[0], normal[1])) {
            0 => Tangent::Air,
            1 => Tangent::Rejected,
            _ => Tangent::Center(self.0.sample),
        }
    }
    pub fn safe(&mut self, a: Pose, b: Pose, inside: bool) -> bool {
        self.loaded();
        self.run(|| vcarve_safe(a[0], a[1], a[2], b[0], b[1], b[2], inside))
    }
}
