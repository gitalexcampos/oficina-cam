//! Numeric callbacks of src/ui/spacemouse.js. The host maps failed reads to
//! empty slices and checks focus and client identity before accepting updates.
use super::{dot, valid};

pub const IDENTITY: [f64; 16] = [
    1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.,
];
pub const COORDINATE_SYSTEM: [f64; 16] = [
    1., 0., 0., 0., 0., 0., -1., 0., 0., 1., 0., 0., 0., 0., 0., 1.,
];
pub const DEFAULT_BOX: [f64; 6] = [-50., -50., -50., 50., 50., 50.];
pub const UNITS_TO_METERS: f64 = 0.001;
pub const PERSPECTIVE: bool = false;
pub const VIEW_ROTATABLE: bool = true;
pub const SELECTION_EMPTY: bool = true;

/// Column-major affine matrix. The camera applies its own stricter checks
/// before using a controller update to change the editor view.
pub fn matrix(value: &[f64]) -> bool {
    if value.len() != 16 || !valid(value) {
        return false;
    }
    if value[3].abs() + value[7].abs() + value[11].abs() + (value[15] - 1.).abs() > 1e-5 {
        return false;
    }
    let x = [value[0], value[1], value[2]];
    let y = [value[4], value[5], value[6]];
    let z = [value[8], value[9], value[10]];
    let det = x[0] * (y[1] * z[2] - y[2] * z[1]) - y[0] * (x[1] * z[2] - x[2] * z[1])
        + z[0] * (x[1] * y[2] - x[2] * y[1]);
    [
        dot(x, x) - 1.,
        dot(y, y) - 1.,
        dot(z, z) - 1.,
        dot(x, y),
        dot(x, z),
        dot(y, z),
        det - 1.,
    ]
    .into_iter()
    .all(|error| error.abs() <= 0.005)
}

/// Model bounds may degenerate to a plane. The visible box must have
/// strictly positive extent in all three dimensions.
pub fn bounds(value: &[f64], strict: bool) -> bool {
    value.len() == 6
        && valid(value)
        && (0..3).all(|i| {
            if strict {
                value[i + 3] > value[i]
            } else {
                value[i + 3] >= value[i]
            }
        })
}

pub fn vector(value: &[f64]) -> bool {
    value.len() == 3 && valid(value)
}

pub fn aperture(value: f64) -> bool {
    (0.0..=1e9).contains(&value)
}

pub fn transaction(value: f64) -> bool {
    (0.0..=9_007_199_254_740_991.).contains(&value) && value.fract() == 0.
}

/// getLookAt has no cached fallback.
pub fn look_at(value: &[f64]) -> Option<[f64; 3]> {
    vector(value).then(|| [value[0], value[1], value[2]])
}

/// Last valid reads belong to the controller. Only getters use this cache.
/// Connection preflight and all setters validate the current input directly.
#[derive(Clone, Debug)]
pub struct Readings {
    view: [f64; 16],
    front: [f64; 16],
    system: [f64; 16],
    visible: [f64; 6],
    model: [f64; 6],
    pivot: [f64; 3],
    target: [f64; 3],
}

impl Default for Readings {
    fn default() -> Self {
        Self {
            view: IDENTITY,
            front: IDENTITY,
            system: COORDINATE_SYSTEM,
            visible: DEFAULT_BOX,
            model: DEFAULT_BOX,
            pivot: [0.; 3],
            target: [0.; 3],
        }
    }
}

fn read<const N: usize>(last: &mut [f64; N], input: &[f64], check: fn(&[f64]) -> bool) -> [f64; N] {
    if check(input) {
        last.copy_from_slice(input);
    }
    *last
}

impl Readings {
    pub fn view_matrix(&mut self, value: &[f64]) -> [f64; 16] {
        read(&mut self.view, value, matrix)
    }

    pub fn front_view(&mut self, value: &[f64]) -> [f64; 16] {
        read(&mut self.front, value, matrix)
    }

    pub fn coordinate_system(&mut self, value: &[f64]) -> [f64; 16] {
        read(&mut self.system, value, matrix)
    }

    pub fn view_extents(&mut self, value: &[f64]) -> [f64; 6] {
        read(&mut self.visible, value, |v| bounds(v, true))
    }

    pub fn model_extents(&mut self, value: &[f64]) -> [f64; 6] {
        read(&mut self.model, value, |v| bounds(v, false))
    }

    pub fn selection_extents(&mut self, value: &[f64]) -> [f64; 6] {
        self.model_extents(value)
    }

    pub fn pivot_position(&mut self, value: &[f64]) -> [f64; 3] {
        read(&mut self.pivot, value, vector)
    }

    pub fn view_target(&mut self, value: &[f64]) -> [f64; 3] {
        read(&mut self.target, value, vector)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn controller_and_camera_keep_distinct_rotation_limits() {
        let mut m = IDENTITY;
        m[4] = 0.005;
        assert!(matrix(&m));
        assert!(super::super::orientation(&m, 0., f64::sin_cos).is_none());
        m[4] = 0.0050001;
        assert!(!matrix(&m));
        m[4] = 0.004;
        m[8] = 0.004;
        assert!(matrix(&m));
        m[3] = 1e-5;
        assert!(matrix(&m));
        m[7] = 1e-10;
        assert!(!matrix(&m));
        for scale in [-1., 1.002, 0.998] {
            let mut scaled = IDENTITY;
            for axis in [0, 5, 10] {
                scaled[axis] = scale;
            }
            assert!(!matrix(&scaled));
        }
        let mut reflected = IDENTITY;
        reflected[0] = -1.;
        assert!(!matrix(&reflected));
    }

    #[test]
    fn invalid_components_lengths_and_limits() {
        assert!(!matrix(&IDENTITY[..15]));
        assert!(!matrix(&[0.; 17]));
        assert!(!bounds(&DEFAULT_BOX[..5], false));
        assert!(!bounds(&[0.; 7], false));
        assert!(!vector(&[0.; 2]));
        assert!(!vector(&[0.; 4]));
        let mut m = IDENTITY;
        m[12..15].copy_from_slice(&[-1e9, 1e9, 0.]);
        assert!(matrix(&m));
        assert!(vector(&m[12..15]));
        for bad in [
            f64::NAN,
            f64::INFINITY,
            f64::NEG_INFINITY,
            1e9 + 1.,
            -1e9 - 1.,
        ] {
            for i in 0..16 {
                let mut v = IDENTITY;
                v[i] = bad;
                assert!(!matrix(&v));
            }
            for i in 0..6 {
                let mut v = DEFAULT_BOX;
                v[i] = bad;
                assert!(!bounds(&v, false));
                assert!(!bounds(&v, true));
            }
            assert!(!vector(&[1., 2., bad]));
            assert!(look_at(&[bad, 2., 3.]).is_none());
        }
    }

    #[test]
    fn matrix_defaults_and_last_reads_are_private_copies() {
        let mut r = Readings::default();
        assert_eq!(r.view_matrix(&[]), IDENTITY);
        assert_eq!(r.front_view(&[]), IDENTITY);
        assert_eq!(r.coordinate_system(&[]), COORDINATE_SYSTEM);
        assert!(matrix(&COORDINATE_SYSTEM));
        let mut m = IDENTITY;
        m[12] = 15.;
        let mut copy = r.view_matrix(&m);
        assert_eq!(copy, m);
        copy[12] = 999.;
        m[12] = -7.;
        assert_eq!(r.view_matrix(&[f64::NAN; 16])[12], 15.);
        assert_eq!(r.front_view(&copy)[12], 999.);
        assert_eq!(r.coordinate_system(&m)[12], -7.);
        assert_eq!(r.view_matrix(&[])[12], 15.);
        assert_eq!(r.front_view(&[0.; 16]), copy);
        assert_eq!(r.coordinate_system(&[0.; 16]), m);
    }

    #[test]
    fn selection_and_model_share_a_box_but_view_is_strict() {
        let mut r = Readings::default();
        assert_eq!(r.selection_extents(&[]), DEFAULT_BOX);
        let view = [-30., -20., -200., 30., 20., 200.];
        assert_eq!(r.view_extents(&view), view);
        for i in 0..3 {
            let mut flat = view;
            flat[i + 3] = flat[i];
            assert_eq!(r.view_extents(&flat), view);
            assert_eq!(r.model_extents(&flat), flat);
            assert_eq!(r.selection_extents(&[]), flat);
            flat[i + 3] -= 1.;
            assert!(!bounds(&flat, false));
            assert!(!bounds(&flat, true));
        }
        assert_eq!(r.selection_extents(&[0.; 6]), [0.; 6]);
        assert_eq!(r.model_extents(&[]), [0.; 6]);
        assert_eq!(r.view_extents(&[]), view);
    }

    #[test]
    fn pivot_and_target_are_independent_and_look_at_expires() {
        let mut r = Readings::default();
        let point = [1., 2., 3.];
        let target = [4., 5., 6.];
        assert_eq!(r.pivot_position(&[]), [0.; 3]);
        assert_eq!(r.view_target(&[]), [0.; 3]);
        assert_eq!(r.pivot_position(&point), point);
        assert_eq!(r.view_target(&target), target);
        assert_eq!(look_at(&point), Some(point));
        assert_eq!(look_at(&[]), None);
        assert_eq!(r.pivot_position(&[0.; 2]), point);
        assert_eq!(r.view_target(&[0.; 2]), target);
    }

    #[test]
    fn aperture_and_transaction_accept_different_ranges() {
        for bad in [-1., f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(!aperture(bad));
            assert!(!transaction(bad));
        }
        assert!(aperture(0.));
        assert!(aperture(0.5));
        assert!(aperture(1e9));
        assert!(!aperture(1e9 + 1.));
        assert!(transaction(-0.));
        assert!(!transaction(0.5));
        assert!(transaction(9_007_199_254_740_991.));
        assert!(!transaction(9_007_199_254_740_992.));
    }
}
