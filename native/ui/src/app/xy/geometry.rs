//! P49: the mesh and dimensions belong to the SHA-pinned, unchanged XYZ example.
//! No toolpath, saved projection or reference value enters the facet calculation.
use oficina_parity::render::guides::{Frame, Point, Rotation};
use oficina_project_probe::Example;

pub(super) type Corner = [f64; 2];
pub(super) type Region = [Corner; 2];
pub(super) type Triangle = [Point; 3];
const EPS: f64 = 1e-7;

pub(super) struct Facet {
    pub vertices: Vec<Point>,
    pub direction: Point,
}

pub(super) struct Surface {
    pub size: Point,
    pub triangles: Vec<Triangle>,
}

impl Surface {
    pub fn read(source: &Example) -> Option<Self> {
        let size = source.xyz_dimensions().ok()?.model;
        let data = source.sample_triangle_data().as_bytes();
        // Every 9 f64 values occupy exactly 96 characters; no trailing padding.
        if data.len() != 1152 * 96 {
            return None;
        }
        let mut triangles = Vec::new();
        for chunk in data.chunks_exact(96) {
            let mut bytes = [0; 72];
            for (src, dst) in chunk.chunks_exact(4).zip(bytes.chunks_exact_mut(3)) {
                let bits = src.iter().try_fold(0u32, |acc, &c| {
                    let digit = match c {
                        b'A'..=b'Z' => c - b'A',
                        b'a'..=b'z' => c - b'a' + 26,
                        b'0'..=b'9' => c - b'0' + 52,
                        b'+' => 62,
                        b'/' => 63,
                        _ => return None,
                    };
                    Some((acc << 6) | u32::from(digit))
                })?;
                dst.copy_from_slice(&bits.to_be_bytes()[1..]);
            }
            let mut triangle = [[0.; 3]; 3];
            for (v, raw) in triangle.iter_mut().flatten().zip(bytes.chunks_exact(8)) {
                *v = f64::from_le_bytes(raw.try_into().ok()?);
                if !v.is_finite() {
                    return None;
                }
            }
            triangles.push(triangle);
        }
        Some(Self { size, triangles })
    }

    /// Stock top, model bottom, G54 X+, no margins, fixture, leads or overrun.
    pub fn frame(&self, viewport: Corner, top: bool) -> Option<Frame> {
        let [w, d, z] = self.size;
        let (yaw, pitch) = if top {
            (0., std::f64::consts::FRAC_PI_2)
        } else {
            (-0.65, 0.8)
        };
        let rotation = Rotation::from_angles(yaw, pitch, 0., f64::sin_cos);
        let mut bounds = vec![[0., 0., w.max(d) * 0.16]];
        for x in [0., w] {
            for y in [0., d] {
                bounds.extend([[x, y, -z], [x, y, 10.]]);
            }
        }
        Frame::fit(self.size, viewport, rotation, [0.; 2], 1., bounds).ok()
    }

    /// fixtures-view.js::pointOnFixturePlane followed by geometry-feedback.js::regionCorner.
    pub fn pick(&self, f: &Frame, [x, y]: Corner) -> Option<Corner> {
        let [[ux, vx, _, ax], [uy, vy, _, ay]] = f.rows();
        let det = ux * vy - uy * vx;
        if det.abs() < EPS || !x.is_finite() || !y.is_finite() {
            return None;
        }
        Some([
            (((x - ax) * vy - (y - ay) * vx) / det).clamp(0., self.size[0]),
            (((y - ay) * ux - (x - ax) * uy) / det).clamp(0., self.size[1]),
        ])
    }

    /// z-contour.js::zContourFacets for the plain example, ball Ø4, stock and rectangle only.
    pub fn facets(&self, rect: Region, [min, max]: Corner) -> Vec<Facet> {
        let [lo, hi] = bounds(rect);
        let mut facets = Vec::new();
        let floor = (-self.size[2] * 1000.).ceil() / 1000.;
        for &vertices in &self.triangles {
            if vertices.iter().all(|p| p[2] < floor - EPS)
                || vertices.iter().all(|p| p[2] > 2. + EPS)
            {
                continue;
            }
            let [x, y, z] = normal(vertices);
            let xy = x.hypot(y);
            let slope = xy.atan2(z.abs()).to_degrees();
            if xy.hypot(z) < 1e-13 || slope < min - EPS || slope > max + EPS {
                continue;
            }
            let mut polygon = vertices.to_vec();
            for i in 0..2 {
                polygon = clip(&polygon, i, lo[i], 1.);
                polygon = clip(&polygon, i, hi[i], -1.);
            }
            if polygon.len() >= 3 {
                let norm = xy.hypot(z);
                let direction = [x, y, z].map(|v| v / norm * if z < 0. { -1. } else { 1. });
                facets.push(Facet {
                    vertices: polygon,
                    direction,
                });
            }
        }
        facets
    }
}

pub(super) fn normal([a, b, c]: Triangle) -> Point {
    let [x, y, z]: Point = std::array::from_fn(|i| b[i] - a[i]);
    let [u, v, w]: Point = std::array::from_fn(|i| c[i] - a[i]);
    [y * w - z * v, z * u - x * w, x * v - y * u]
}

pub(super) fn bounds([a, b]: Region) -> Region {
    [
        std::array::from_fn(|i| a[i].min(b[i])),
        std::array::from_fn(|i| a[i].max(b[i])),
    ]
}

pub(super) fn contains(previous: Region, current: Region) -> bool {
    let [lo, hi] = bounds(previous);
    current
        .iter()
        .all(|v| (0..2).all(|i| v[i] >= lo[i] && v[i] <= hi[i]))
}

fn clip(poly: &[Point], axis: usize, limit: f64, sign: f64) -> Vec<Point> {
    let mut out = Vec::new();
    for (i, a) in poly.iter().enumerate() {
        let b = poly[(i + 1) % poly.len()];
        let u = sign * (a[axis] - limit);
        let v = sign * (b[axis] - limit);
        if u >= 0. {
            out.push(*a);
        }
        if (u < 0.) != (v < 0.) {
            let t = u / (u - v);
            out.push(std::array::from_fn(|j| a[j] + (b[j] - a[j]) * t));
        }
    }
    out
}
