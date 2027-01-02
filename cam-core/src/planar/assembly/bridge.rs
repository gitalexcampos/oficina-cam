use super::{
    assembly_alloc, assembly_bounds, assembly_build, assembly_clear, assembly_conflict,
    assembly_hit, assembly_mesh, assembly_sweep, Index, Point, Triangle, EXTENTS, MESH, SHAPES,
};
use crate::kernels::scoped;

/// Projected shapes of the parts, one per orientation.
#[derive(Default)]
pub struct AssemblyShapes(Vec<Index<3>>);

impl AssemblyShapes {
    pub fn clear(&mut self) {
        scoped(&SHAPES, &mut self.0, assembly_clear);
    }
    /// Load the next slot, or replace one. `false` above 128 slots or 250 000
    /// triangles, on an empty shape or on a coordinate that is not finite. The
    /// caller then checks the triangles on its own.
    pub fn load(&mut self, slot: usize, triangles: &[Triangle]) -> bool {
        if scoped(&SHAPES, &mut self.0, || {
            assembly_alloc(slot, triangles.len())
        }) == 0
        {
            return false;
        }
        self.0[slot].data.copy_from_slice(triangles);
        scoped(&SHAPES, &mut self.0, || assembly_build(slot))
    }
    /// A shape that is not loaded counts as a conflict.
    pub fn conflict(&mut self, a: usize, b: usize, offset: Point, gap: f64) -> bool {
        scoped(&SHAPES, &mut self.0, || {
            assembly_conflict(a, b, offset[0], offset[1], gap)
        })
    }
    pub fn sweep(&mut self, id: usize, a: Point, b: Point, gap: f64, rapid: bool) -> bool {
        scoped(&SHAPES, &mut self.0, || {
            assembly_sweep(id, a[0], a[1], b[0], b[1], gap, rapid)
        })
    }
}

/// Source mesh of one part, for its bounds and the point under the cursor.
pub struct AssemblyMesh {
    rows: Vec<[f64; 9]>,
    extents: [f64; 6],
}

impl AssemblyMesh {
    pub fn new(triangles: &[[f64; 9]]) -> Option<Self> {
        let mut rows = Vec::new();
        if scoped(&MESH, &mut rows, || assembly_mesh(triangles.len())) == 0 {
            return None;
        }
        rows.copy_from_slice(triangles);
        Some(Self {
            rows,
            extents: [0.; 6],
        })
    }
    /// Minimum and maximum after the rotation, given by rows.
    pub fn bounds(&mut self, m: [f64; 9]) -> [f64; 6] {
        let Self { rows, extents } = self;
        scoped(&MESH, rows, || {
            scoped(&EXTENTS, extents, || {
                assembly_bounds(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8])
            })
        });
        self.extents
    }
    /// Greatest depth under the point, or minus infinity. `m` is by columns.
    pub fn hit(&mut self, m: [f64; 9], o: [f64; 3], scale: f64, x: f64, y: f64) -> f64 {
        scoped(&MESH, &mut self.rows, || {
            assembly_hit(
                m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], o[0], o[1], o[2], scale, x, y,
            )
        })
    }
}
