use oficina_parity::render::guides::{Frame, Rotation, Stock};
use std::f64::consts::{FRAC_PI_2, PI};

// TST-740364FA016C, geometry part. There is no renderer cache in this test.
#[test]
fn grid_and_stock_coordinates() {
    let mut s = Stock {
        size: [10., 20., 3.],
        margin: [1., 2.],
        top: 3.,
        bottom: -4.,
    };
    let g = s.grid();
    let e = s.edges(None);
    assert_eq!(g.len(), 42);
    assert_eq!(g[0], [[-13., -8., -3.], [-13., 28., -3.]]);
    assert_eq!(e.len(), 12);
    assert_eq!(
        s.corners(None),
        [[-1., -2.], [11., -2.], [11., 22.], [-1., 22.]]
    );
    let r = Some([4., 7., 0., 6.]);
    assert_ne!(e, s.edges(r));
    assert_eq!(s.edges(r)[2], [[4., 0., -4.], [4., 0., 3.]]);
    assert_ne!(s.corners(r), s.corners(Some([1., 7., 0., 6.])));
    assert_eq!(g, s.grid());
    s.size[2] = 7.;
    assert_ne!(g, s.grid());
}

// GRP-42F7F29CD106, tests/auto/core/zero-axes.test.mjs:26–27.
#[test]
fn right_cross_up_faces_the_camera() {
    for yaw in [-2., -0.65, 0., 1., PI] {
        for pitch in [0., 0.8, FRAC_PI_2] {
            let rotation = Rotation::from_angles(yaw, pitch, 0., f64::sin_cos);
            let b = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|p| rotation.direction(p));
            let right = b.map(|p| p[0]);
            let up = b.map(|p| -p[1]);
            let depth = b.map(|p| p[2]);
            let dot: f64 = (0..3)
                .map(|i| {
                    let j = (i + 1) % 3;
                    let k = (i + 2) % 3;
                    (right[j] * up[k] - right[k] * up[j]) * depth[i]
                })
                .sum();
            assert!((dot - 1.).abs() < 1e-12);
        }
    }
    let top = Rotation::from_angles(0., FRAC_PI_2, 0., f64::sin_cos);
    assert!(top.direction([1., 0., 0.])[0] > 0.);
    assert!(top.direction([0., 1., 0.])[1] < 0.);
}

#[test]
fn empty_or_nonfinite_bounds_are_not_a_view() {
    let build = |p: Vec<_>| {
        Frame::fit(
            [10., 20., 3.],
            [820., 682.703125],
            Rotation::from_angles(-0.65, 0.8, 0., f64::sin_cos),
            [0.; 2],
            1.,
            p,
        )
    };
    assert!(build(vec![]).is_err());
    assert!(build(vec![[0., f64::NAN, 0.]]).is_err());
    assert_eq!(
        build(vec![[5., 10., 0.]]).unwrap().project([5., 10., 0.]),
        [410., 341.3515625, 0.]
    );
}
