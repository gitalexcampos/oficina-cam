use super::{
    geometry_append, geometry_finish, geometry_point, geometry_segment, geometry_start, Index,
    Level, CHUNK, LEVEL,
};
use crate::kernels::scoped;

/// The mesh above one height, projected and indexed. One value per height.
pub struct Projection(Level);

impl Projection {
    /// `None` above 200 000 active faces, where the adapter stops with its own
    /// message, or on a coordinate that is not finite.
    pub fn new(triangles: &[[f64; 9]], cutoff: f64) -> Option<Self> {
        if !cutoff.is_finite() || !triangles.iter().flatten().all(|v| v.is_finite()) {
            return None;
        }
        let mut level = Level {
            z: 0.,
            buffer: vec![[0.; 9]; CHUNK],
            index: Index::default(),
            result: [0.; 4],
        };
        scoped(&LEVEL, &mut level, || geometry_start(cutoff));
        for chunk in triangles.chunks(CHUNK) {
            level.buffer[..chunk.len()].copy_from_slice(chunk);
            if !scoped(&LEVEL, &mut level, || geometry_append(chunk.len())) {
                return None;
            }
        }
        scoped(&LEVEL, &mut level, geometry_finish);
        // No query reads the staging rows again.
        level.buffer = Vec::new();
        Some(Self(level))
    }
    /// After `new`: active faces, nodes and leaves. After a query: distance,
    /// nearest x and y, and faces checked. A distance that is not a number
    /// means that the budget was exceeded.
    pub fn result(&self) -> [f64; 4] {
        self.0.result
    }
    pub fn point(&mut self, x: f64, y: f64, budget: u32) -> [f64; 4] {
        scoped(&LEVEL, &mut self.0, || geometry_point(x, y, budget));
        self.0.result
    }
    pub fn segment(&mut self, a: [f64; 2], b: [f64; 2], budget: u32, stop_below: f64) -> [f64; 4] {
        scoped(&LEVEL, &mut self.0, || {
            geometry_segment(a[0], a[1], b[0], b[1], budget, stop_below)
        });
        self.0.result
    }
}
