//! Orthographic camera in millimetres, from src/ui/spacemouse-camera.js.
//! The optional session supplies input state. The platform owns transport,
//! viewport and notifications. No device or machining access here.
pub mod automatic;
pub mod data;
pub mod session;
#[cfg(test)]
mod session_tests;
use super::view_preset::{Camera, Preset};
use crate::render::guides::{Frame, Point, Rotation};

const UNAVAILABLE: &str = "Vista 3D indisponível.";
type Checked<T> = Result<T, &'static str>;
type Trig = fn(f64) -> (f64, f64);

#[derive(Clone, Copy)]
pub struct Scene {
    pub view: Camera,
    pub frame: Frame,
    pub model: [f64; 6],
}

impl Scene {
    fn check(&self) -> Checked<()> {
        let [w, h] = self.frame.viewport();
        let [mx, my] = self.frame.midpoint();
        let scale = self.frame.scale();
        if w <= 0.
            || h <= 0.
            || scale <= 0.
            || !valid(&[w, h, mx, my, scale])
            || !valid(&self.frame.center())
        {
            return Err(UNAVAILABLE);
        }
        Ok(())
    }

    fn radius(&self) -> Checked<f64> {
        let [x, y, z, a, b, c] = self.model;
        if !valid(&self.model) || a < x || b < y || c < z {
            return Err(UNAVAILABLE);
        }
        Ok((a - x).hypot(b - y).hypot(c - z).max(1.))
    }

    pub fn extents(&self) -> Checked<[f64; 6]> {
        self.check()?;
        let [w, h] = self.frame.viewport();
        let x = w / (2. * self.frame.scale());
        let y = h / (2. * self.frame.scale());
        let r = self.radius()? * 10.;
        Ok([-x, -y, -r, x, y, r])
    }
}

fn valid(values: &[f64]) -> bool {
    values.iter().all(|v| v.abs() <= 1e9)
}

fn dot(a: Point, b: Point) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// Columns of the camera-to-world matrix. Only viewport Y points down.
fn basis(rotation: Rotation) -> [Point; 3] {
    let axes = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|v| rotation.direction(v));
    [axes.map(|v| v[0]), axes.map(|v| -v[1]), axes.map(|v| v[2])]
}

fn orientation(m: &[f64], previous_yaw: f64, trig: Trig) -> Option<Point> {
    if m.len() != 16 || !valid(m) {
        return None;
    }
    let r = [m[0], m[1], m[2]];
    let u = [m[4], m[5], m[6]];
    let b = [m[8], m[9], m[10]];
    let cross = [
        r[1] * u[2] - r[2] * u[1],
        r[2] * u[0] - r[0] * u[2],
        r[0] * u[1] - r[1] * u[0],
    ];
    if [r, u, b].iter().any(|&a| (dot(a, a) - 1.).abs() > 1e-3)
        || dot(r, u).abs() + dot(r, b).abs() + dot(u, b).abs() > 1e-3
        || m[3].abs() + m[7].abs() + m[11].abs() + (m[15] - 1.).abs() > 1e-5
        || dot(cross, b) < 0.999
    {
        return None;
    }
    let pitch = b[2].clamp(-1., 1.).asin();
    let yaw = if b[0].hypot(b[1]) > 1e-8 {
        (-b[0]).atan2(-b[1])
    } else {
        previous_yaw
    };
    let [right, up, _] = basis(Rotation::from_angles(yaw, pitch, 0., trig));
    Some([yaw, pitch, dot(r, up).atan2(dot(r, right))])
}

#[derive(Default, Clone, Copy)]
pub struct SpaceMouseCamera {
    depth: Option<f64>,
    pivot: Option<Point>,
}

pub enum Change<'a> {
    Matrix(&'a [f64]),
    Extents(&'a [f64]),
    Fit,
}

impl SpaceMouseCamera {
    pub fn pivot(&self, scene: &Scene) -> Point {
        self.pivot
            .unwrap_or_else(|| std::array::from_fn(|i| (scene.model[i] + scene.model[i + 3]) / 2.))
    }

    pub fn set_pivot(&mut self, p: &[f64]) {
        if let [x, y, z] = p {
            if valid(p) {
                self.pivot = Some([*x, *y, *z]);
            }
        }
    }

    pub fn reset(&mut self) {
        *self = Self::default();
    }

    pub fn matrix(&self, scene: &Scene) -> Checked<[f64; 16]> {
        scene.check()?;
        let f = scene.frame;
        let p = scene.view.projection;
        let [r, u, b] = basis(f.rotation());
        let [mx, my] = f.midpoint();
        let (x, y) = (mx - p.pan_x / f.scale(), -my + p.pan_y / f.scale());
        let z = match self.depth {
            Some(value) => value,
            None => scene.radius()? * 2.,
        };
        let center = f.center();
        let position: Point = std::array::from_fn(|i| center[i] + r[i] * x + u[i] * y + b[i] * z);
        let mut matrix = [0.; 16];
        for (to, from) in matrix.chunks_exact_mut(4).zip([r, u, b, position]) {
            to[..3].copy_from_slice(&from);
        }
        matrix[15] = 1.;
        Ok(matrix)
    }

    /// Reframe after orientation, after zoom and finally after moving the origin.
    /// Only a completed change should trigger a camera edit in the host.
    pub fn update(
        &mut self,
        scene: &mut Scene,
        change: Change<'_>,
        trig: Trig,
        mut redraw: impl FnMut(Camera) -> Checked<Frame>,
    ) -> Checked<bool> {
        let mut next = *scene;
        let mut state = *self;
        let mut view = next.view;
        let old = next.frame;
        let position: Option<Point> = match change {
            Change::Matrix(m) => {
                let Some(angles) = orientation(m, view.angles[0], trig) else {
                    return Ok(false);
                };
                next.check()?;
                view.angles = angles;
                next.frame = redraw(view)?;
                next.check()?;
                view.projection.zoom =
                    (view.projection.zoom * old.scale() / next.frame.scale()).clamp(0.25, 20.);
                Some([m[12], m[13], m[14]])
            }
            Change::Extents(e) => {
                if e.len() != 6 || !valid(e) || (0..3).any(|i| e[i + 3] <= e[i]) {
                    return Ok(false);
                }
                let matrix = self.matrix(scene)?;
                let [w, h] = old.viewport();
                let scale = (w / (e[3] - e[0])).min(h / (e[4] - e[1]));
                view.projection.zoom =
                    (view.projection.zoom * scale / old.scale()).clamp(0.25, 20.);
                let (cx, cy) = ((e[0] + e[3]) / 2., (e[1] + e[4]) / 2.);
                Some(std::array::from_fn(|i| {
                    matrix[i + 12] + matrix[i] * cx + matrix[i + 4] * cy
                }))
            }
            Change::Fit => {
                state.reset();
                view = view.apply(Preset::Fit, 0.);
                None
            }
        };
        if let Some(point) = position {
            next.frame = redraw(view)?;
            next.check()?;
            let f = next.frame;
            let [r, u, b] = basis(f.rotation());
            let delta = std::array::from_fn(|i| point[i] - f.center()[i]);
            let [mx, my] = f.midpoint();
            state.depth = Some(dot(b, delta));
            view.projection.pan_x = (mx - dot(r, delta)) * f.scale();
            view.projection.pan_y = (dot(u, delta) + my) * f.scale();
        }
        next.view = view;
        next.frame = redraw(view)?;
        *scene = next;
        *self = state;
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::editor::gestures::Projection;

    fn scene() -> Scene {
        let view = Camera {
            angles: [-0.65, 0.8, 0.23],
            projection: Projection {
                zoom: 2.5,
                pan_x: 93.,
                pan_y: -47.,
            },
        };
        let [y, p, r] = view.angles;
        let frame = Frame::fit(
            [123., 57., 31.],
            [1100., 730.],
            Rotation::from_angles(y, p, r, f64::sin_cos),
            [93., -47.],
            2.5,
            [[0., 0., -31.], [123., 57., 0.]],
        )
        .unwrap();
        Scene {
            view,
            frame,
            model: [0., 0., -31., 123., 57., 0.],
        }
    }

    #[test]
    fn nonfinite_and_reflected_inputs_do_not_reframe() {
        let mut s = scene();
        let mut c = SpaceMouseCamera::default();
        let m = c.matrix(&s).unwrap();
        c.set_pivot(&[8., 9., -10.]);
        for bad in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY, 1e300] {
            c.set_pivot(&[bad, 0., 0.]);
            assert_eq!(c.pivot(&s), [8., 9., -10.]);
            for i in 0..16 {
                let mut input = m;
                input[i] = bad;
                assert!(!c
                    .update(&mut s, Change::Matrix(&input), f64::sin_cos, |_| panic!())
                    .unwrap());
            }
            let mut e = s.extents().unwrap();
            e[5] = bad;
            assert!(!c
                .update(&mut s, Change::Extents(&e), f64::sin_cos, |_| panic!())
                .unwrap());
        }
        let mut flipped = m;
        for x in &mut flipped[..3] {
            *x = -*x;
        }
        assert!(!c
            .update(&mut s, Change::Matrix(&flipped), f64::sin_cos, |_| panic!())
            .unwrap());
        assert_eq!(m, c.matrix(&s).unwrap());
    }

    #[test]
    fn unavailable_frame_and_invalid_bounds() {
        let mut s = scene();
        let mut c = SpaceMouseCamera::default();
        let m = c.matrix(&s).unwrap();
        let original = s.view;
        assert_eq!(
            c.update(&mut s, Change::Matrix(&m), f64::sin_cos, |_| Err(
                UNAVAILABLE
            )),
            Err(UNAVAILABLE)
        );
        assert_eq!(s.view, original);
        s.model[5] = -40.;
        assert_eq!(s.extents(), Err(UNAVAILABLE));
        assert_eq!(c.matrix(&s), Err(UNAVAILABLE));
        s.model = [0.; 6];
        assert_eq!(s.extents().unwrap()[5], 10.);
        s.frame = Frame::fit(
            [1.; 3],
            [2e9, 730.],
            Rotation::from_angles(0., 0., 0., f64::sin_cos),
            [0.; 2],
            1.,
            [[0.; 3]],
        )
        .unwrap();
        assert_eq!(c.matrix(&s), Err(UNAVAILABLE));
    }
}
