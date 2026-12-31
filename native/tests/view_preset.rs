use oficina_parity::editor::{
    gestures::Projection,
    view_preset::{Camera, Preset},
};
use oficina_parity::render::guides::Rotation;
use std::f64::consts::{FRAC_PI_2, PI};

fn initial() -> Camera {
    Camera {
        angles: [0.4, 0.5, 0.6],
        projection: Projection {
            zoom: 2.75,
            pan_x: 31.,
            pan_y: -21.,
        },
    }
}

#[test]
fn each_orientation_uses_the_current_work_axis_and_keeps_pan_and_zoom() {
    let start = initial();
    for a in [0., FRAC_PI_2, PI, -FRAC_PI_2] {
        for (preset, yaw, pitch) in [
            (Preset::Isometric, -0.65 - a, 0.8),
            (Preset::Top, -a, FRAC_PI_2),
            (Preset::Side, -a, 0.),
        ] {
            let camera = start.apply(preset, a);
            assert_eq!(camera.angles, [yaw, pitch, 0.]);
            assert_eq!(camera.projection, start.projection);
        }
    }
}

#[test]
fn fit_alone_preserves_roll_and_resets_the_projection() {
    let start = initial();
    let fit = start.apply(Preset::Fit, FRAC_PI_2);
    assert_eq!(fit.angles, start.angles);
    assert_eq!(
        fit.projection,
        Projection {
            zoom: 1.,
            pan_x: 0.,
            pan_y: 0.
        }
    );
    assert_eq!(fit.apply(Preset::Fit, 0.), fit);
}

// tests/auto/core/zero-axes.test.mjs:26–27 (projection assertions only).
#[test]
fn camera_orientation_is_not_mirrored() {
    for yaw in [-2., -0.65, 0., 1., PI] {
        for pitch in [0., 0.8, FRAC_PI_2] {
            let rot = Rotation::from_angles(yaw, pitch, 0., f64::sin_cos);
            let b = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|v| rot.direction(v));
            let r = b.map(|v| v[0]);
            let u = b.map(|v| -v[1]);
            let d = b.map(|v| v[2]);
            let cross = [
                r[1] * u[2] - r[2] * u[1],
                r[2] * u[0] - r[0] * u[2],
                r[0] * u[1] - r[1] * u[0],
            ];
            assert!((cross.iter().zip(d).map(|(a, b)| a * b).sum::<f64>() - 1.).abs() < 1e-12);
            if yaw == 0. && pitch == FRAC_PI_2 {
                assert!(r[0] > 0. && u[1] > 0.);
            }
        }
    }
}
