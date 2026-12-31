//! Display-only mesh of src/ui/model-renderer.js. Never weld the CAM geometry.
use std::collections::BTreeMap;

#[derive(Clone, Debug)]
pub struct DisplayMesh {
    pub vertices: Vec<[f32; 6]>,
    pub min: [f64; 3],
    pub max: [f64; 3],
}

fn length([x, y, z]: [f64; 3]) -> f64 {
    (x * x + y * y + z * z).sqrt()
}

fn point_key(p: [f64; 3]) -> [u64; 3] {
    p.map(|value| if value == 0. { 0 } else { value.to_bits() })
}

pub fn model_renderer_mesh(
    triangles: &[[f64; 9]],
    crease_degrees: f64,
) -> Result<DisplayMesh, &'static str> {
    if triangles.is_empty() {
        return Err("Modelo STL vazio.");
    }
    let threshold = (crease_degrees * std::f64::consts::PI / 180.).cos();
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    let mut vertices = Vec::with_capacity(3 * triangles.len());
    let mut normals = Vec::with_capacity(triangles.len());
    let mut groups = BTreeMap::<[u64; 3], Vec<usize>>::new();
    for (face, t) in triangles.iter().enumerate() {
        if !t.iter().all(|n| n.is_finite()) {
            return Err("Geometria STL inválida.");
        }
        let [a, b, c] = [t[3] - t[0], t[4] - t[1], t[5] - t[2]];
        let [d, e, f] = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
        let cross = [b * f - c * e, c * d - a * f, a * e - b * d];
        let area = length(cross);
        let normal = if area > 0. {
            cross.map(|v| v / area)
        } else {
            [0., 0., 1.]
        };
        normals.push((normal, area));
        for xyz in t.chunks_exact(3) {
            for k in 0..3 {
                if xyz[k] < min[k] {
                    min[k] = xyz[k];
                }
                if xyz[k] > max[k] {
                    max[k] = xyz[k];
                }
            }
            let key = point_key([xyz[0], xyz[1], xyz[2]]);
            groups.entry(key).or_default().push(face);
        }
    }
    // Preserve the reference's reverse corner order, including duplicate corners.
    for (face, t) in triangles.iter().enumerate() {
        let (normal, area) = normals[face];
        for xyz in t.chunks_exact(3) {
            let point = [xyz[0], xyz[1], xyz[2]];
            let adjacent = &groups[&point_key(point)];
            let mut sum = normal;
            if adjacent.len() <= 64 && area > 0. {
                sum = [0.; 3];
                for &other in adjacent.iter().rev() {
                    let (n, weight) = normals[other];
                    let dot = normal[0] * n[0] + normal[1] * n[1] + normal[2] * n[2];
                    if dot.abs() + 1e-12 >= threshold {
                        let signed = if dot < 0. { -weight } else { weight };
                        for i in 0..3 {
                            sum[i] += n[i] * signed;
                        }
                    }
                }
            }
            let norm = length(sum);
            let divisor = if norm > 0. { norm } else { 1. };
            let [x, y, z] = point.map(|v| v as f32);
            let [nx, ny, nz] = sum.map(|v| (v / divisor) as f32);
            vertices.push([x, y, z, nx, ny, nz]);
        }
    }
    Ok(DisplayMesh { vertices, min, max })
}

#[derive(Clone, Copy, Debug)]
pub enum Reach {
    Reachable,
    Unreachable,
    Unknown,
}

/// Input face indices belong to the display mesh, not the stock or a machining path.
pub fn model_reach_flags(
    faces: usize,
    selected: &[usize],
    eligible: &[usize],
    reach: Option<&[Reach]>,
) -> Vec<f32> {
    let mut flags = vec![0.; faces * 3];
    for &i in eligible.iter().filter(|&&i| i < faces) {
        flags[3 * i..3 * i + 3].fill(5.);
    }
    if let Some(status) = reach {
        for (i, f) in flags.chunks_exact_mut(3).enumerate() {
            f.fill(match status.get(i) {
                Some(Reach::Reachable) => 2.,
                Some(Reach::Unreachable) => 3.,
                _ => 4.,
            });
        }
    } else {
        for &i in selected.iter().filter(|&&i| i < faces) {
            flags[3 * i..3 * i + 3].fill(1.);
        }
    }
    flags
}
