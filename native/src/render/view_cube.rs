//! Geometry of src/ui/view-cube.js in its 176 × 176 SVG viewBox.
//! Screen Y points down. Face indices follow the original SVG paint order.
use super::guides::{Point, Rotation};
use std::f64::consts::{FRAC_PI_2, PI};

pub type P = [f64; 2];

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cube {
    pub faces: [Option<Face>; 5],
    pub axes: [Axis; 3],
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Face {
    pub vertices: [P; 4],
    pub grid: [[P; 2]; 4],
    /// SVG text transform [a, b, c, d, e, f].
    pub matrix: [f64; 6],
    pub pressed: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Axis {
    pub line: [P; 2],
    pub label: P,
    /// Only the label is hidden when the projection is too short.
    pub visible: bool,
}

const X: Point = [1., 0., 0.];
const Y: Point = [0., 1., 0.];
const Z: Point = [0., 0., 1.];
const NEG_X: Point = [-1., 0., 0.];
const NEG_Y: Point = [0., -1., 0.];
const NEG_Z: Point = [0., 0., -1.];

// Normal, local right and local down for each face.
const BASES: [[Point; 3]; 5] = [
    [Z, X, NEG_Y],
    [NEG_Y, X, NEG_Z],
    [X, Y, NEG_Z],
    [Y, NEG_X, NEG_Z],
    [NEG_X, NEG_Y, NEG_Z],
];

/// [yaw, pitch] for top, front, right, back, left and the home button.
pub fn angles(index: usize) -> Option<[f64; 2]> {
    match index {
        0 => Some([0., FRAC_PI_2]),
        1 => Some([0., 0.]),
        2 => Some([-FRAC_PI_2, 0.]),
        3 => Some([PI, 0.]),
        4 => Some([FRAC_PI_2, 0.]),
        5 => Some([-0.65, 0.8]),
        _ => None,
    }
}

// Number(x.toFixed(3)) for the positive coordinates of this viewBox.
// A fused midpoint comparison avoids rounding x*1000 onto a false tie.
fn fixed3(x: f64) -> f64 {
    let lower = (x * 1000.).floor();
    if x.mul_add(1000., -(lower + 0.5)) >= 0. {
        (lower + 1.) / 1000.
    } else {
        lower / 1000.
    }
}

pub fn project(rotation: Rotation, hypot: fn(f64, f64) -> f64) -> Cube {
    let screen = |point| {
        let [x, y, _] = rotation.direction(point);
        [88. + 28. * x, 78. + 28. * y]
    };
    let faces = BASES.map(|[n, u, v]| {
        let depth = rotation.direction(n)[2];
        if depth <= 1e-6 {
            return None;
        }
        let at = |a: f64, b: f64| screen(std::array::from_fn(|i| n[i] + a * u[i] + b * v[i]));
        let vertices =
            [at(-1., -1.), at(1., -1.), at(1., 1.), at(-1., 1.)].map(|point| point.map(fixed3));
        let grid = std::array::from_fn(|i| {
            let t = if i < 2 { -1. / 3. } else { 1. / 3. };
            if i % 2 == 0 {
                [at(t, -1.), at(t, 1.)]
            } else {
                [at(-1., t), at(1., t)]
            }
        });
        let [ux, uy, _] = rotation.direction(u);
        let [vx, vy, _] = rotation.direction(v);
        let [cx, cy] = screen(n);
        Some(Face {
            vertices,
            grid,
            matrix: [ux, uy, vx, vy, cx, cy],
            pressed: depth > 1. - 1e-6,
        })
    });

    let origin = [-1.; 3];
    let start = screen(origin);
    let axes = std::array::from_fn(|i| {
        let mut end = origin;
        end[i] += if i == 2 { 2.65 } else { 2.5 };
        let p = screen(end);
        let dx = p[0] - start[0];
        let dy = p[1] - start[1];
        let len = hypot(dx, dy);
        let offset = if len > 1. {
            [dx / len, dy / len]
        } else {
            [0., -1.]
        };
        Axis {
            line: [start, p],
            label: std::array::from_fn(|k| (p[k] + offset[k] * 10.).clamp(8., 168.)),
            visible: len > 2.,
        }
    });
    Cube { faces, axes }
}

/// Nonzero SVG fill rule, including the boundary of the rounded polygon.
/// Adjacent faces may share an edge. The last painted face wins that hit.
pub fn contains(vertices: &[P; 4], [x, y]: P) -> bool {
    let mut winding = 0;
    let [mut ax, mut ay] = vertices[3];
    for &[bx, by] in vertices {
        let dx = bx - ax;
        let dy = by - ay;
        let side = dx * (y - ay) - dy * (x - ax);
        // Allow only floating point noise from interpolation at viewBox scale.
        let error = 4. * f64::EPSILON * 176. * (dx.abs() + dy.abs());
        if side.abs() <= error
            && (ax.min(bx)..=ax.max(bx)).contains(&x)
            && (ay.min(by)..=ay.max(by)).contains(&y)
        {
            return true;
        }
        if ay <= y && by > y && side > 0. {
            winding += 1;
        } else if ay > y && by <= y && side < 0. {
            winding -= 1;
        }
        [ax, ay] = [bx, by];
    }
    winding != 0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn view([yaw, pitch]: P) -> Cube {
        project(
            Rotation::from_angles(yaw, pitch, 0., f64::sin_cos),
            f64::hypot,
        )
    }

    #[test]
    fn face_selection_and_home_visibility() {
        let presets = [
            [0., PI / 2.],
            [0., 0.],
            [-PI / 2., 0.],
            [PI, 0.],
            [PI / 2., 0.],
        ];
        for (selected, preset) in presets.into_iter().enumerate() {
            assert_eq!(angles(selected), Some(preset));
            for (i, face) in view(preset).faces.into_iter().enumerate() {
                assert_eq!(face.map(|f| f.pressed), (i == selected).then_some(true));
            }
        }
        assert_eq!(angles(5), Some([-0.65, 0.8]));
        assert_eq!(angles(6), None);
        let home = view(angles(5).unwrap());
        assert_eq!(
            home.faces.map(|f| f.map(|face| face.pressed)),
            [Some(false), Some(false), Some(false), None, None]
        );
        assert!(view([0., -FRAC_PI_2]).faces.iter().all(Option::is_none));
    }

    #[test]
    fn front_projection_keeps_grid_precision_and_hides_degenerate_y_label() {
        let cube = view([0., 0.]);
        let face = cube.faces[1].unwrap();
        assert_eq!(face.matrix, [1., 0., 0., 1., 88., 78.]);
        assert_eq!(
            face.vertices,
            [[60., 50.], [116., 50.], [116., 106.], [60., 106.]]
        );
        let x = 88. + 28. * (-1. / 3.);
        assert_eq!(face.grid[0], [[x, 50.], [x, 106.]]);
        assert_eq!(cube.axes.map(|a| a.visible), [true, false, true]);
        assert_eq!(cube.axes[1].line, [[60., 106.]; 2]);
        assert_eq!(cube.axes[1].label, [60., 96.]);
        assert_eq!(cube.axes[0].label, [140., 106.]);
        assert_eq!(fixed3(78.0625), 78.063);
        assert_eq!(fixed3(78.0025), 78.002);
    }

    #[test]
    fn hits_include_corners_and_shared_sloping_edges() {
        let cube = view(angles(5).unwrap());
        let top = cube.faces[0].unwrap().vertices;
        let front = cube.faces[1].unwrap().vertices;
        let middle = std::array::from_fn(|i| (top[2][i] + top[3][i]) / 2.);
        assert!(contains(&top, middle));
        assert!(contains(&front, middle));
        assert!(contains(&top, top[0]));
        assert!(!contains(&front, [0., 0.]));
        let mut face = view([0., 0.]).faces[1].unwrap().vertices;
        assert!(contains(&face, [88., 78.]));
        face.reverse();
        assert!(contains(&face, [88., 78.]));
        assert!(!contains(&face, [59.999, 78.]));
    }
}
