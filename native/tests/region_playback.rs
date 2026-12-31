//! Scope: only the two ordinary profiles in the assembly reference.
#![cfg(feature = "region-playback")]
use oficina_cam_core::playback::{Error, HeightField};
use oficina_parity::cam::region_grid::DetailGrid;
use oficina_parity::cam::region_playback::{Cut, DetailPlayback, Profile};
use oficina_parity::cam::region_seed::DetailSeed;

fn blank() -> DetailPlayback {
    let grid = DetailGrid {
        origin_xy: [0.; 2],
        cells: [3, 3],
        pitch: [1.; 2],
        requested_spacing: 1.,
        effective_spacing: 1.,
        sampling_limited: false,
        undercut: false,
        barrel_bands: false,
    };
    let seed = DetailSeed {
        top: 0.,
        bottom: -5.,
        initial_heights: vec![0.; 9],
        max_initial_height: 0.,
        source_resolution: None,
    };
    DetailPlayback::new(grid, seed).unwrap()
}

const PLUNGE: Cut = Cut {
    from: [1.5, 1.5, 1.],
    to: [1.5, 1.5, -9.],
    radius: 1.,
    profile: Profile::Flat,
};

#[test]
fn independent_stocks_and_stable_buffers_across_resets() {
    let mut a = blank();
    let mut b = blank();
    let ptr = a.material().heights().as_ptr();
    assert_ne!(ptr, b.material().heights().as_ptr());
    assert_eq!(a.material().revision(), 1);
    assert!(a.cut(PLUNGE).unwrap());
    assert_eq!(a.material().removed(), 25.);
    assert_eq!(
        a.material().heights(),
        [0., -5., 0., -5., -5., -5., 0., -5., 0.]
    );
    assert!(!a.cut(PLUNGE).unwrap());
    assert_eq!(a.material().revision(), 2);
    assert_eq!(b.material().heights(), [0.; 9]);
    assert!(b
        .cut(Cut {
            profile: Profile::Ball,
            to: [1.5, 1.5, -2.],
            ..PLUNGE
        })
        .unwrap());
    assert_eq!(b.material().removed(), 6.);
    a.reset();
    assert_eq!(a.material().revision(), 3);
    assert_eq!(a.material().removed(), 0.);
    assert_eq!(a.material().heights(), [0.; 9]);
    assert_eq!(a.material().heights().as_ptr(), ptr);
    assert_eq!(b.material().revision(), 2);
    assert_eq!(b.material().removed(), 6.);
}

#[test]
fn reject_invalid_inputs_without_writing_material() {
    assert!(matches!(
        HeightField::new([usize::MAX, 2], [1.; 2], [0.; 2], -1., vec![]),
        Err(Error::InvalidGeometry)
    ));
    assert!(matches!(
        HeightField::new([1, 1], [1.; 2], [0.; 2], -1., vec![]),
        Err(Error::InvalidHeights)
    ));
    assert!(matches!(
        HeightField::new([1, 1], [1.; 2], [0.; 2], -1., vec![f64::NAN]),
        Err(Error::InvalidHeights)
    ));
    let mut s = blank();
    for radius in [-1., 0., f64::NAN, f64::INFINITY] {
        assert_eq!(s.cut(Cut { radius, ..PLUNGE }), Err(Error::InvalidSweep));
    }
    assert_eq!(
        s.cut(Cut {
            to: [f64::NAN; 3],
            ..PLUNGE
        }),
        Err(Error::InvalidSweep)
    );
    assert_eq!(s.material().revision(), 1);
    assert_eq!(s.material().heights(), [0.; 9]);
}

#[test]
fn signed_zero_matches_original_plane() {
    let mut s = HeightField::new([1, 1], [1.; 2], [0.; 2], -0., vec![0.5]).unwrap();
    let mut plunge = |z: f64| {
        s.sweep([0.5, 0.5, 2.], [0.5, 0.5, z], Profile::Flat, 1.)
            .unwrap();
        s.heights()[0].to_bits()
    };
    assert_eq!(plunge(-0.), 0_f64.to_bits());
    assert_eq!(plunge(-1.), (-0_f64).to_bits());
}
