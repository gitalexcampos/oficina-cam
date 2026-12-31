//! Walls and underside of unlayered stock (stock-renderer.js:134-147,168-176).
use super::{Mesh, Surface};

type Point = [f64; 3];

impl Mesh {
    // The reference reads wall endpoints back from the Float32 vertex array.
    fn point(&self, id: u32) -> Point {
        let offset = id as usize * 6;
        std::array::from_fn(|axis| f64::from(self.vertices[offset + axis]))
    }

    pub(super) fn ledge(&mut self, near: [u32; 2], far: [u32; 2], axis: [f32; 2]) {
        if near != far {
            let [a, b] = near.map(|id| self.point(id));
            let [c, d] = far.map(|id| self.point(id));
            self.wall(a, b, c, d, axis);
        }
    }

    pub(super) fn side(&mut self, edge: [u32; 2], bottom: f64, axis: [f32; 2]) {
        let [a, b] = edge.map(|id| self.point(id));
        self.wall(a, b, [a[0], a[1], bottom], [b[0], b[1], bottom], axis);
    }

    fn wall(&mut self, a: Point, b: Point, c: Point, d: Point, axis: [f32; 2]) {
        let da = a[2] - c[2];
        let db = b[2] - d[2];
        if da * db < -1e-16 {
            // Split a saddle where the two edges cross, before rounding again.
            let t = da / (da - db);
            let meet = std::array::from_fn(|k| a[k] + t * (b[k] - a[k]));
            self.segment(a, meet, c, meet, axis);
            self.segment(meet, b, meet, d, axis);
        } else {
            self.segment(a, b, c, d, axis);
        }
    }

    fn segment(&mut self, a: Point, b: Point, c: Point, d: Point, axis: [f32; 2]) {
        let first = (a[2] - c[2]).abs() >= 1e-8;
        let last = (b[2] - d[2]).abs() >= 1e-8;
        if !first && !last {
            return;
        }
        let delta = (a[2] - c[2] + b[2] - d[2]) / 2.;
        let sign = if delta >= 0. { 1. } else { -1. };
        let normal = [axis[0] * sign, axis[1] * sign, 0.];
        let [va, vb, vc, vd] = [a, b, c, d].map(|p| self.vertex(p, normal));
        if last {
            self.indices.extend([va, vb, vd]);
            self.wall_triangles += 1;
        }
        if first {
            self.indices.extend([va, vd, vc]);
            self.wall_triangles += 1;
        }
    }

    pub(super) fn bottom(&mut self, s: &Surface<'_>) {
        let [x0, y0] = s.origin_xy;
        let x1 = x0 + s.cells[0] as f64 * s.pitch[0];
        let y1 = y0 + s.cells[1] as f64 * s.pitch[1];
        let [a, b, c, d] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
            .map(|[x, y]| self.vertex([x, y, s.bottom], [0., 0., -1.]));
        self.indices.extend([a, c, b, a, d, c]);
    }
}
