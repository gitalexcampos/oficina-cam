//! ARQ-955809B8A92C, simulation-stock-clearance.test.mjs:7-48, shank subset.
//! No conclusions here about the cutter on rapids, holders or other obstacles.
#![cfg(feature = "region-playback")]

use oficina_parity::cam::region_grid::DetailGrid;
use oficina_parity::cam::region_playback::{Cut, DetailPlayback, Profile};
use oficina_parity::cam::region_seed::DetailSeed;
use oficina_parity::cam::shank_contact::{shank_contact, Contact, InvalidContact, Shank};

const SHANK: Shank = Shank {
    flute: 4.,
    reach: 7.,
    radius: 1.,
};
const X: f64 = 12.125;
const Y: f64 = 10.125;

fn stock(cells: [usize; 2], pitch: f64, bottom: f64, heights: Vec<f64>) -> DetailPlayback {
    let grid = DetailGrid {
        cells,
        pitch: [pitch; 2],
        origin_xy: [0.; 2],
        requested_spacing: pitch,
        effective_spacing: pitch,
        sampling_limited: false,
        undercut: false,
        barrel_bands: false,
    };
    let seed = DetailSeed {
        top: 0.,
        bottom,
        initial_heights: heights,
        max_initial_height: 0.,
        source_resolution: None,
    };
    DetailPlayback::new(grid, seed).unwrap()
}

fn block() -> DetailPlayback {
    stock([96, 80], 0.25, -15., vec![0.; 96 * 80])
}

fn pillar() -> DetailPlayback {
    let mut heights = vec![-15.; 96 * 80];
    heights[40 * 96 + 48] = 0.;
    stock([96, 80], 0.25, -15., heights)
}

fn feed(from: [f64; 3], to: [f64; 3]) -> Cut {
    Cut {
        from,
        to,
        radius: 1.,
        profile: Profile::Flat,
    }
}

fn probe(stock: &DetailPlayback, cut: Cut) -> Option<Contact> {
    shank_contact(stock, 0., cut, SHANK, 1.).unwrap()
}

#[test]
fn full_flute_depth_is_touching_not_penetrating() {
    let s = block();
    let at = |z| probe(&s, feed([X, Y, z], [X, Y, z]));
    assert_eq!(at(-2.), None);
    assert_eq!(
        at(-3.5),
        Some(Contact {
            collision: false,
            gap: 0.5,
            fraction: 0.
        })
    );
    assert_eq!(
        at(-4.),
        Some(Contact {
            collision: false,
            gap: 0.,
            fraction: 0.
        })
    );
    assert!(!at(-4.0000001).unwrap().collision);
    assert!(at(-4.0000002).unwrap().collision);
    assert_eq!(
        at(-4.1),
        Some(Contact {
            collision: true,
            gap: 0.,
            fraction: 0.
        })
    );
}

#[test]
fn prior_cut_is_limited_to_the_actual_downfeed_radius() {
    let mut s = block();
    let plunge = feed([X, Y, 1.], [X, Y, -5.]);
    assert_eq!(shank_contact(&s, 0., plunge, SHANK, 0.).unwrap(), None);
    let wide = Shank {
        radius: 1.5,
        ..SHANK
    };
    let hit = shank_contact(&s, 0., plunge, wide, 0.).unwrap().unwrap();
    assert!(hit.collision);
    assert!((hit.fraction - (5. + 1e-7) / 6.).abs() < 1e-12);
    // A real pocket clears the same shank: test current heights, not the seed.
    s.cut(Cut {
        radius: 5.,
        to: [X, Y, -9.],
        ..plunge
    })
    .unwrap();
    assert_eq!(probe(&s, feed([X, Y, -8.], [X, Y, -8.])), None);
}

#[test]
fn swept_disk_hits_a_thin_column_between_clear_endpoints_in_both_directions() {
    let s = pillar();
    let left = [X - 10., Y, -5.];
    let right = [X + 10., Y, -5.];
    for (a, b) in [(left, right), (right, left)] {
        assert_eq!(probe(&s, feed(a, a)), None);
        let hit = probe(&s, feed(a, b)).unwrap();
        assert!(hit.collision);
        assert!((hit.fraction - (9. + 1e-7) / 20.).abs() < 1e-12);
    }
    let d = probe(&s, feed([X - 10., Y - 10., -5.], [X + 10., Y + 10., -5.])).unwrap();
    assert!(d.collision);
    assert!((d.fraction - (10. - (1. - 1e-7) / 2_f64.sqrt()) / 20.).abs() < 1e-12);
    let tangent = feed([X - 5., Y + 1., -5.], [X + 5., Y + 1., -5.]);
    assert_eq!(
        probe(&s, tangent),
        Some(Contact {
            collision: false,
            gap: 0.,
            fraction: 0.5
        })
    );
    assert_eq!(shank_contact(&s, 0., tangent, SHANK, 0.).unwrap(), None);
}

#[test]
fn vertical_and_diagonal_approaches_do_not_latch_a_collision() {
    let s = pillar();
    let vertical = feed([X + 1.5, Y, -2.], [X + 1.5, Y, -6.]);
    assert_eq!(
        probe(&s, vertical),
        Some(Contact {
            collision: false,
            gap: 0.5,
            fraction: 0.5
        })
    );
    let retract = feed(vertical.to, vertical.from);
    assert_eq!(
        probe(&s, retract),
        Some(Contact {
            collision: false,
            gap: 0.5,
            fraction: 0.
        })
    );
    let diagonal = feed([X, Y, -3.], [X + 2., Y, -4.]);
    let near = probe(&s, diagonal).unwrap();
    assert!(!near.collision);
    // Nearest point to the cylinder rim minimizes (2t-1)^2 + (1-t)^2.
    assert!((near.fraction - 0.6).abs() < 0.0002);
    assert!((near.gap - 0.2_f64.sqrt()).abs() < 1e-6);
    assert_eq!(probe(&s, feed([X, Y, -32.], [X, Y, -33.])), None);
}

// UI-7D2980227142: detail-scene.cjs, parallel D4, fixed assembly i1.
// The synthetic continuation extends past the recorded stop. The original
// full segment and clock must be checked separately by the host.
#[test]
fn ball_four_first_contact_matches_the_recorded_x_without_truncating_input() {
    let mut s = stock([576; 2], 0.125, -14.53082010059234, vec![0.; 576 * 576]);
    let shank = Shank {
        flute: 12.,
        reach: 40.,
        radius: 2.,
    };
    let plunge = Cut {
        from: [69.5, 3., 10.],
        to: [69.5, 3., -12.253],
        radius: 2.,
        profile: Profile::Ball,
    };
    let first = shank_contact(&s, 0., plunge, shank, 1.).unwrap();
    assert!(!first.is_some_and(|contact| contact.collision));
    assert!(s.cut(plunge).unwrap());
    let motion = Cut {
        from: plunge.to,
        to: [69., 3., -12.248],
        ..plunge
    };
    let before = (s.material().revision(), s.material().removed());
    let hit = shank_contact(&s, 0., motion, shank, 1.).unwrap().unwrap();
    assert!(hit.collision);
    assert_eq!(hit.gap, 0.);
    let x = motion.from[0] + (motion.to[0] - motion.from[0]) * hit.fraction;
    // Two uncut samples (540,19) and (540,28) are symmetric about Y=3.
    for row in [19, 28] {
        assert_eq!(s.material().heights()[row * 576 + 540], 0.);
    }
    let expected = 67.5625 + ((2_f64 - 1e-7).powi(2) - 0.5625_f64.powi(2)).sqrt();
    assert!((x - expected).abs() < 1e-12);
    assert_eq!(x, 69.48176896239167);
    assert_eq!((s.material().revision(), s.material().removed()), before);
}

#[test]
fn invalid_geometry_or_motion_cannot_report_clearance() {
    let s = block();
    let cut = feed([X, Y, -4.], [X, Y, -5.]);
    for shank in [
        Shank {
            radius: 0.,
            ..SHANK
        },
        Shank { reach: 4., ..SHANK },
        Shank {
            flute: f64::NAN,
            ..SHANK
        },
    ] {
        assert_eq!(shank_contact(&s, 0., cut, shank, 1.), Err(InvalidContact));
    }
    let bad = Cut {
        profile: Profile::Ball,
        radius: 5.,
        ..cut
    };
    assert_eq!(shank_contact(&s, 0., bad, SHANK, 1.), Err(InvalidContact));
    let bad = Cut {
        to: [X, Y, f64::INFINITY],
        ..cut
    };
    assert_eq!(shank_contact(&s, 0., bad, SHANK, 1.), Err(InvalidContact));
    assert_eq!(shank_contact(&s, 0., cut, SHANK, -1.), Err(InvalidContact));
    assert_eq!(
        shank_contact(&s, f64::NAN, cut, SHANK, 1.),
        Err(InvalidContact)
    );
}
