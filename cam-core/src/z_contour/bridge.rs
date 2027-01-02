use super::{z_contour_append, z_contour_plane, z_contour_start, Sections, SECTIONS};
use crate::kernels::scoped;

/// Sections of CAD patches and clipped mesh polygons by horizontal planes.
pub struct ContourSections(Sections);

impl ContourSections {
    /// `data` has 21 values per patch, then each polygon as its vertex count,
    /// normal and vertices. `None`: the planner cuts the facets on its own.
    pub fn new(
        data: &[f64],
        patches: usize,
        count: usize,
        radius: f64,
        offset: f64,
    ) -> Option<Self> {
        let mut state = Sections::default();
        let start = || z_contour_start(data.len(), patches, radius, offset);
        if scoped(&SECTIONS, &mut state, start).is_null() {
            return None;
        }
        state.data.copy_from_slice(data);
        scoped(&SECTIONS, &mut state, || z_contour_append(count)).then_some(Self(state))
    }
    /// Record, side, two cutter centers and two contacts per row.
    pub fn plane(&mut self, z: f64) -> &[[f64; 14]] {
        scoped(&SECTIONS, &mut self.0, || z_contour_plane(z));
        &self.0.segments
    }
}
