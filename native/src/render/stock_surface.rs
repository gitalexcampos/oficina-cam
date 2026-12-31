//! Default-material Canvas fallback (src/simulation/stock-renderer.js:187-190,
//! 389-399). The caller selects material ID 0 and a single-valued surface:
//! undercuts and form voids use a separate renderer, as do textured materials.
use crate::render::guides::{Frame, Point};

/// Borrow the displayed stock in world coordinates, including a regional offset.
/// Heights are row-major with X varying fastest. This is not a second simulation.
pub struct Surface<'a> {
    pub origin_xy: [f64; 2],
    pub cells: [usize; 2],
    pub pitch: [f64; 2],
    pub bottom: f64,
    pub heights: &'a [f64],
}

#[derive(Debug, PartialEq)]
pub struct Polygon {
    pub color: [u8; 3],
    pub depth: f64,
    vertices: [Point; 4],
    count: usize,
}

impl Polygon {
    /// Three points for a top triangle or four for a wall, in Canvas path order.
    pub fn points(&self) -> &[Point] {
        &self.vertices[..self.count]
    }
}

/// Return the ordered fills for the untextured compatibility path only.
/// This path samples corners, unlike the GPU mesh which preserves cell centers.
pub fn project_default(surface: &Surface<'_>, frame: &Frame) -> Result<Vec<Polygon>, &'static str> {
    let [nx, ny] = surface.cells;
    let [dx, dy] = surface.pitch;
    let [x0, y0] = surface.origin_xy;
    let bottom = surface.bottom;
    if nx == 0
        || ny == 0
        || nx.checked_mul(ny) != Some(surface.heights.len())
        || dx <= 0.
        || dy <= 0.
        || ![dx, dy, x0, y0, bottom].into_iter().all(f64::is_finite)
    {
        return Err("invalid stock grid");
    }
    let step = nx.max(ny).div_ceil(120);
    let vertex = |i: usize, j: usize| {
        // Only the sample index is clamped. The outer edge reaches the full extent.
        let k = j.min(ny - 1) * nx + i.min(nx - 1);
        [x0 + i as f64 * dx, y0 + j as f64 * dy, surface.heights[k]]
    };
    let mut polygons = Vec::new();
    let mut add = |points: &[Point], color| {
        let mut vertices = [[0.; 3]; 4];
        let mut sum = 0.;
        for (dst, &p) in vertices.iter_mut().zip(points) {
            *dst = frame.project(p);
            sum += dst[2];
        }
        polygons.push(Polygon {
            color,
            depth: sum / points.len() as f64,
            vertices,
            count: points.len(),
        });
    };
    for j in (0..ny).step_by(step) {
        for i in (0..nx).step_by(step) {
            let i1 = nx.min(i + step);
            let j1 = ny.min(j + step);
            let a = vertex(i, j);
            let b = vertex(i1, j);
            let c = vertex(i1, j1);
            let d = vertex(i, j1);
            add(&[a, b, c], [0x9d, 0xaa, 0xb5]);
            add(&[a, c, d], [0xa6, 0xb3, 0xbd]);
        }
    }
    let mut wall = |a: Point, b: Point, color| {
        add(&[a, b, [b[0], b[1], bottom], [a[0], a[1], bottom]], color);
    };
    for i in (0..nx).step_by(step) {
        for j in [0, ny] {
            wall(
                vertex(i, j),
                vertex(nx.min(i + step), j),
                [0x64, 0x75, 0x83],
            );
        }
    }
    for j in (0..ny).step_by(step) {
        for i in [0, nx] {
            wall(
                vertex(i, j),
                vertex(i, ny.min(j + step)),
                [0x73, 0x85, 0x94],
            );
        }
    }
    if polygons
        .iter()
        .any(|p| !p.depth.is_finite() || p.points().iter().flatten().any(|n| !n.is_finite()))
    {
        return Err("invalid stock projection");
    }
    // Canvas sorts stably: equal depths retain insertion order, including +/-0.
    polygons.sort_by(|a, b| {
        a.depth
            .partial_cmp(&b.depth)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    Ok(polygons)
}
