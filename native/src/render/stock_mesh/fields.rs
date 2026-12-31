//! src/simulation/stock-renderer.js:5-29,123-133. Compute differences in
//! f64, store center normals in f32, then sum those rounded normals in f64.
use super::{Mesh, Surface};

pub(super) struct Fields {
    blocked: Vec<[bool; 2]>,
    pub(super) normals: Vec<[f32; 3]>,
}

fn steep(delta: f64, before: f64, after: f64, spacing: f64) -> bool {
    let same_direction = |v: f64| if delta * v > 0. { v.abs() } else { 0. };
    let flank = same_direction(before).max(same_direction(after));
    delta.abs() > (2. * spacing).max(3. * flank).max(1e-6)
}

fn normal(v: [f64; 3]) -> [f32; 3] {
    // Three-argument Math.hypot scales by the largest absolute component and
    // compensates the sum of squares before rounding to the vertex format.
    let scale = v[0].abs().max(v[1].abs()).max(v[2].abs());
    if scale == 0. {
        return v.map(|n| n as f32);
    }
    let [a, b, c] = v.map(|n| {
        let component = n / scale;
        component * component
    });
    let ab = a + b;
    let error = (ab - a) - b;
    let length = (ab + (c - error)).sqrt() * scale;
    v.map(|n| (n / length) as f32)
}

impl Fields {
    pub(super) fn build(s: &Surface<'_>) -> Result<(Self, f64, usize), &'static str> {
        let [nx, ny] = s.cells;
        let [dx, dy] = s.pitch;
        let [x0, y0] = s.origin_xy;
        let h = s.heights;
        if nx == 0
            || ny == 0
            || nx.checked_mul(ny) != Some(h.len())
            || h.len() > 1_100_000
            || ![dx, dy, x0, y0, s.bottom].into_iter().all(f64::is_finite)
            || dx <= 0.
            || dy <= 0.
        {
            return Err("invalid stock grid");
        }
        let mut max_height = s.bottom;
        for &height in h {
            if !height.is_finite() || height < s.bottom - 1e-6 {
                return Err("invalid stock height");
            }
            max_height = max_height.max(height);
        }
        let mut blocked = vec![[false; 2]; h.len()];
        let mut edges = 0;
        for (k, flags) in blocked.iter_mut().enumerate() {
            for (axis, pos, count, stride) in [(0, k % nx, nx, 1), (1, k / nx, ny, nx)] {
                if pos + 1 == count {
                    continue;
                }
                let delta = h[k + stride] - h[k];
                let before = if pos > 0 { h[k] - h[k - stride] } else { 0. };
                let after = if pos + 2 < count {
                    h[k + 2 * stride] - h[k + stride]
                } else {
                    0.
                };
                flags[axis] = steep(delta, before, after, s.pitch[axis]);
                edges += flags[axis] as usize;
            }
        }
        let mut normals = Vec::with_capacity(h.len());
        for k in 0..h.len() {
            let slope = |axis: usize, pos: usize, count: usize, stride: usize| {
                let left = pos > 0 && !blocked[k - stride][axis];
                let right = pos + 1 < count && !blocked[k][axis];
                let step = s.pitch[axis];
                match (left, right) {
                    (true, true) => (h[k + stride] - h[k - stride]) / (2. * step),
                    (false, true) => (h[k + stride] - h[k]) / step,
                    (true, false) => (h[k] - h[k - stride]) / step,
                    (false, false) => 0.,
                }
            };
            let gx = slope(0, k % nx, nx, 1);
            let gy = slope(1, k / nx, ny, nx);
            normals.push(normal([-gx, -gy, 1.]));
        }
        Ok((Self { blocked, normals }, max_height, edges))
    }

    /// Slots go around the corner in the reference order. Each connected
    /// group gets one vertex, even when a tile boundary divides the group.
    pub(super) fn corner(&self, s: &Surface<'_>, mesh: &mut Mesh, i: usize, j: usize) -> [u32; 4] {
        let [nx, ny] = s.cells;
        let adjacent = [
            (i > 0 && j > 0).then(|| (j - 1) * nx + i - 1),
            (i < nx && j > 0).then(|| (j - 1) * nx + i),
            (i < nx && j < ny).then(|| j * nx + i),
            (i > 0 && j < ny).then(|| j * nx + i - 1),
        ];
        let mut roots = [0usize, 1, 2, 3];
        for (a, b, lower, axis) in [(0, 1, 0, 0), (1, 2, 1, 1), (2, 3, 3, 0), (3, 0, 0, 1)] {
            if adjacent[a].is_none() || adjacent[b].is_none() {
                continue;
            }
            if let Some(k) = adjacent[lower] {
                if !self.blocked[k][axis] {
                    let (from, to) = (roots[b], roots[a]);
                    for root in &mut roots {
                        if *root == from {
                            *root = to;
                        }
                    }
                }
            }
        }
        let mut sums = [[0.; 5]; 4];
        for (slot, index) in adjacent.into_iter().enumerate() {
            if let Some(k) = index {
                let sum = &mut sums[roots[slot]];
                sum[0] += s.heights[k];
                for axis in 0..3 {
                    sum[1 + axis] += f64::from(self.normals[k][axis]);
                }
                sum[4] += 1.;
            }
        }
        let x = s.origin_xy[0] + i as f64 * s.pitch[0];
        let y = s.origin_xy[1] + j as f64 * s.pitch[1];
        let mut ids = [0; 4];
        for (slot, [z, a, b, c, count]) in sums.into_iter().enumerate() {
            if count > 0. {
                ids[slot] = mesh.vertex([x, y, z / count], normal([a, b, c]));
            }
        }
        roots.map(|root| ids[root])
    }
}
