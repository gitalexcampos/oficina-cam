//! ARQ-FAB521FA2229 · Invalid windows at L37 and sampling at L43–47.
use oficina_parity::cam::assembly_region::Region;
use oficina_parity::cam::region_grid::{detail_grid, Band, InvalidRegion, Stage};

const SIZE: [f64; 3] = [400., 200., 20.];
const WINDOW: Region = Region {
    id: "second",
    bounds: [249., 273., 79., 103.],
};
const ROUGH: Stage = Stage {
    section_width: 4.,
    parallel_step: Some(1.),
    band: Band::None,
};
const FINISH: Stage = Stage {
    section_width: 2.,
    parallel_step: Some(0.2),
    band: Band::None,
};

#[test]
fn original_invalid_windows_are_rejected() {
    for (index, value) in [(0, 300.), (1, 401.), (2, -1.), (3, f64::NAN)] {
        let mut r = WINDOW;
        r.bounds[index] = value;
        assert_eq!(
            detail_grid(SIZE, [0.; 2], &r, &[ROUGH, FINISH]),
            Err(InvalidRegion)
        );
    }
}

#[test]
fn all_stages_and_both_axes_contribute() {
    let g = detail_grid(SIZE, [0.; 2], &WINDOW, &[ROUGH, FINISH]).unwrap();
    assert_eq!(g.origin_xy, [249., 79.]);
    assert_eq!(g.cells, [900, 900]);
    assert_eq!(g.requested_spacing, 0.2 / 8.);
    assert_eq!(g.pitch, [24. / 900.; 2]);
    assert!(g.sampling_limited);
    assert_eq!(
        g,
        detail_grid(SIZE, [0.; 2], &WINDOW, &[FINISH, ROUGH]).unwrap()
    );
}

#[test]
fn a_region_never_uses_whole_stock_ribbon_refinement() {
    let r = Region {
        id: "thin",
        bounds: [-2., 402., -1., -0.99],
    };
    let g = detail_grid(SIZE, [2., 1.], &r, &[FINISH]).unwrap();
    assert_eq!(g.cells, [900, 1]);
    assert_eq!(g.origin_xy, [-2., -1.]);
    assert_eq!(
        detail_grid(SIZE, [1., 1.], &r, &[FINISH]),
        Err(InvalidRegion)
    );
}

#[test]
fn resolved_lip_is_independent_of_section_diameter() {
    let tool = Stage {
        band: Band::Barrel { lip: 0.14 },
        ..ROUGH
    };
    let g = detail_grid(SIZE, [0.; 2], &WINDOW, &[tool]).unwrap();
    assert!(g.undercut && g.barrel_bands && g.sampling_limited);
    assert_eq!(g.requested_spacing, 0.14 / 14.);
}
