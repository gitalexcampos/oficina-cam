//! Direct assertions from ARQ-FAB521FA2229 lines 32–36, plus boundary cases.
use oficina_parity::cam::assembly_region::{region, Part, Region, RegionError};
use oficina_parity::render::guides::Stock;

const SIZE: [f64; 3] = [400., 200., 20.];
const PARTS: [Part<'static>; 2] = [
    Part {
        id: "first",
        min: [0., 0., -20.],
        max: [20., 20., 0.],
    },
    Part {
        id: "second",
        min: [251., 81., -20.],
        max: [271., 101., -1.],
    },
];
// Resolved profiles of the original flat Ø4 and ball Ø2 tools.
const PROGRAM: [Result<f64, &str>; 2] = [Ok(2.), Ok(1.)];

#[test]
fn second_includes_the_larger_tool() {
    assert_eq!(
        region("second", &PARTS, SIZE, SIZE, PROGRAM),
        Ok(Some(Region {
            id: "second",
            bounds: [249., 273., 79., 103.],
        }))
    );
}

#[test]
fn first_clips_to_the_model() {
    let first = region("first", &PARTS, SIZE, SIZE, PROGRAM)
        .unwrap()
        .unwrap();
    assert_eq!(first.bounds[0], 0.);
    assert_eq!(first.bounds, [0., 22., 0., 22.]);
}

#[test]
fn whole_stock_needs_no_profile() {
    assert_eq!(region("", &PARTS, SIZE, SIZE, PROGRAM), Ok(None));
    assert_eq!(region("", &[], SIZE, [0.; 3], [Err("unused")]), Ok(None));
}

#[test]
fn missing_part() {
    assert_eq!(
        region("missing", &PARTS, SIZE, SIZE, PROGRAM),
        Err(RegionError::InvalidLayout)
    );
}

#[test]
fn invalid_dimensions_precede_profile_resolution() {
    for size in [[401., 200., 20.], [400., 200., 21.]] {
        assert_eq!(
            region("second", &PARTS, size, SIZE, PROGRAM),
            Err(RegionError::InvalidLayout)
        );
    }
    let unused = std::iter::once_with(|| -> Result<f64, ()> { panic!("premature profile") });
    assert_eq!(
        region("second", &PARTS, [0.; 3], SIZE, unused),
        Err(RegionError::InvalidLayout)
    );
}

#[test]
fn empty_program_radius_floor_and_first_matching_part() {
    let parts = [
        PARTS[1],
        Part {
            id: "second",
            ..PARTS[0]
        },
    ];
    for radii in [vec![], vec![Ok::<_, ()>(0.1)]] {
        let r = region("second", &parts, SIZE, SIZE, radii)
            .unwrap()
            .unwrap();
        assert_eq!(r.bounds, [250.5, 271.5, 80.5, 101.5]);
    }
}

#[test]
fn standalone_result_and_viewport_ignore_extra_margins() {
    let stock = Stock {
        size: [72., 72., 12.],
        margin: [8., 6.],
        top: 1.,
        bottom: -12.,
    };
    let part = Part {
        id: "i1",
        min: [0., 0., -12.],
        max: [72., 72., 0.],
    };
    let r = region("i1", &[part], stock.size, stock.size, [Ok::<_, ()>(2.)])
        .unwrap()
        .unwrap();
    assert_eq!(r.bounds, [0., 72., 0., 72.]);
    assert_eq!(
        stock.corners(Some(r.bounds)),
        [[0., 0.], [72., 0.], [72., 72.], [0., 72.]]
    );
}

#[test]
fn profile_errors_and_non_finite_values_are_not_silenced() {
    let radii = [Ok(f64::NAN), Ok(1.), Err("profile")];
    assert_eq!(
        region("second", &PARTS, SIZE, SIZE, radii),
        Err(RegionError::Profile("profile"))
    );
    let radii = [Ok::<_, ()>(f64::NAN), Ok(1.)];
    let r = region("second", &PARTS, SIZE, SIZE, radii)
        .unwrap()
        .unwrap();
    assert!(r.bounds.iter().all(|v| v.is_nan()));
}
