//! Initial heights only. The JS tests also exercise playback and cutting.
use oficina_parity::cam::assembly_region::Region;
use oficina_parity::cam::region_grid::{detail_grid, Band, DetailGrid, Stage, MAX_AXIS};
use oficina_parity::cam::region_seed::{
    seed_detail, RestStock, SeedError, SeedParams, StockEnvelope,
};

const STOCK: SeedParams<'static> = SeedParams {
    top: 1.,
    stock_top: Some(-2.),
    bottom_margin: 0.,
    allowance: 0.,
    envelope: None,
    rest: None,
};

fn grid(cells: [usize; 2], pitch: [f64; 2]) -> DetailGrid {
    DetailGrid {
        cells,
        pitch,
        origin_xy: [0.; 2],
        requested_spacing: pitch[0],
        effective_spacing: pitch[0].max(pitch[1]),
        sampling_limited: false,
        undercut: false,
        barrel_bands: false,
    }
}

#[test]
fn flat_stock_preserves_the_bottom_margin_and_optional_stock_top() {
    let g = grid([3, 2], [0.5, 1.]);
    for (stock_top, expected) in [(None, 1.), (Some(-2.), -2.)] {
        let params = SeedParams {
            stock_top,
            bottom_margin: 0.75,
            ..STOCK
        };
        let seed = seed_detail(&g, [4., 3., 4.], params).unwrap();
        assert_eq!(seed.top, expected);
        assert_eq!(seed.bottom, -4.75);
        assert_eq!(seed.initial_heights, [expected; 6]);
        assert_eq!(seed.max_initial_height, expected);
        assert_eq!(seed.source_resolution, None);
    }
}

// ARQ-FAB521FA2229, assembly-simulation.test.mjs:72-77.
#[test]
fn second_part_samples_both_sources_in_model_coordinates() {
    let size = [400., 200., 20.];
    let region = Region {
        id: "second",
        bounds: [249., 273., 79., 103.],
    };
    let finish = Stage {
        section_width: 2.,
        parallel_step: Some(0.2),
        band: Band::None,
    };
    let g = detail_grid(size, [0.; 2], &region, &[finish]).unwrap();
    let mut heights = vec![-1.; 400 * 200];
    heights[79 * 400 + 249] = -4.;
    let rest = RestStock {
        origin_xy: [0.; 2],
        cells: [400, 200],
        h: 1.,
        heights: &heights,
    };
    let envelope = StockEnvelope {
        cells: rest.cells,
        h: rest.h,
        heights: &heights,
    };
    let params = SeedParams {
        top: 0.,
        stock_top: None,
        rest: Some(rest),
        ..STOCK
    };
    let prepared = SeedParams {
        top: 0.,
        stock_top: Some(-5.),
        envelope: Some(envelope),
        ..STOCK
    };
    for input in [params, prepared] {
        let seed = seed_detail(&g, size, input).unwrap();
        assert_eq!(seed.initial_heights.len(), 900 * 900);
        assert_eq!(seed.initial_heights[0], -4.);
        assert_eq!(seed.initial_heights.last(), Some(&-1.));
        assert_eq!(seed.max_initial_height, -1.);
    }
}

// ARQ-DE3617722153, simulation-quality.test.mjs:61-66, prepared STL peaks.
#[test]
fn prepared_stock_keeps_peak_allowance_within_model_and_block_top() {
    let mut heights = [-3.; 16];
    for idx in [5, 6, 9, 10] {
        heights[idx] = -0.2;
    }
    let params = SeedParams {
        allowance: 0.2,
        envelope: Some(StockEnvelope {
            cells: [4, 4],
            h: 1.,
            heights: &heights,
        }),
        ..STOCK
    };
    let mut g = grid([5, 2], [1.5, 2.]);
    g.origin_xy = [-1.5, 0.];
    let seed = seed_detail(&g, [4., 4., 3.], params).unwrap();
    assert_eq!(
        seed.initial_heights,
        [-2., 0., 0., -2., -2., -2., 0., 0., -2., -2.]
    );
    assert_eq!(seed.max_initial_height, 0.);
    let capped = seed_detail(
        &g,
        [4., 4., 3.],
        SeedParams {
            allowance: 2.,
            ..params
        },
    )
    .unwrap();
    assert_eq!(capped.max_initial_height, 1.);
}

// ARQ-9725EC1EEA17, rest-simulation.test.mjs:11-39. Independent overlap
// oracle in physical coordinates, not a copy of the source index conversion.
fn expected(rest: RestStock<'_>, a: [f64; 2], step: [f64; 2]) -> f64 {
    let [x, y] = rest.origin_xy;
    let [nx, ny] = rest.cells;
    let [xa, ya] = a;
    let xb = xa + step[0];
    let yb = ya + step[1];
    let eps = 1e-9;
    if xa < x - eps
        || ya < y - eps
        || xb > x + nx as f64 * rest.h + eps
        || yb > y + ny as f64 * rest.h + eps
    {
        return STOCK.top;
    }
    let mut peak = f64::NEG_INFINITY;
    for j in 0..ny {
        let bottom = y + j as f64 * rest.h;
        for i in 0..nx {
            let left = x + i as f64 * rest.h;
            if xb.min(left + rest.h) - xa.max(left) > eps
                && yb.min(bottom + rest.h) - ya.max(bottom) > eps
            {
                let value = rest.heights[j * nx + i];
                peak = peak.max(if value.is_finite() { value } else { STOCK.top });
            }
        }
    }
    if peak.is_finite() {
        peak.clamp(-4., STOCK.top)
    } else {
        STOCK.top
    }
}

#[test]
fn predecessor_wins_over_envelope_and_preserves_thin_strips() {
    type Case = (f64, f64, usize, usize, fn(usize, usize) -> f64);
    let cases: [Case; 6] = [
        (0., 0.125, 32, 24, |x, y| match (x, y) {
            (9, _) => 0.8,
            (_, 7) => 0.4,
            _ => -3.,
        }),
        (-1., 0.5, 12, 10, |x, y| -3. + ((x + 2 * y) % 4) as f64),
        (0., 2., 2, 2, |x, y| if x == y { 0.6 } else { -2. }),
        (
            -0.1,
            0.3,
            14,
            11,
            |x, y| if x == 5 && y == 6 { 0.9 } else { -2.5 },
        ),
        (0.5, 0.5, 6, 4, |_, _| -3.),
        (0., 0.5, 8, 6, |x, y| match (x, y) {
            (2, 2) => f64::NAN,
            (3, 2) => 50.,
            (4, 2) => -50.,
            _ => -1.,
        }),
    ];
    for (case, (origin, h, nx, ny, value)) in cases.into_iter().enumerate() {
        let heights: Vec<_> = (0..nx * ny).map(|k| value(k % nx, k / nx)).collect();
        let rest = RestStock {
            origin_xy: [origin; 2],
            h,
            cells: [nx, ny],
            heights: &heights,
        };
        let params = SeedParams {
            rest: Some(rest),
            envelope: Some(StockEnvelope {
                cells: [1; 2],
                h: 4.,
                heights: &[1.],
            }),
            ..STOCK
        };
        for g in [grid([8, 6], [0.5; 2]), grid([80, 30], [0.05, 0.1])] {
            let seed = seed_detail(&g, [4., 3., 4.], params).unwrap();
            assert_eq!(seed.source_resolution, Some(h));
            assert_eq!(seed.top, 1.);
            assert_ne!(seed.initial_heights.as_ptr(), heights.as_ptr());
            for (k, z) in seed.initial_heights.iter().enumerate() {
                let x = (k % g.cells[0]) as f64 * g.pitch[0];
                let y = (k / g.cells[0]) as f64 * g.pitch[1];
                assert_eq!(
                    *z,
                    expected(rest, [x, y], g.pitch),
                    "source {case}, cell {k}"
                );
            }
            if case == 0 && g.cells[0] == 8 {
                assert!(seed
                    .initial_heights
                    .chunks_exact(8)
                    .all(|row| row[2] == 0.8));
                assert!(seed.initial_heights.contains(&-3.));
            }
        }
    }
}

#[test]
fn reject_invalid_inputs_without_falling_back_to_a_full_block() {
    let size = [4., 3., 4.];
    let g = grid([8, 6], [0.5; 2]);
    let source = RestStock {
        origin_xy: [0.; 2],
        h: 1.,
        cells: [2; 2],
        heights: &[-3.; 4],
    };
    // GRP-A479CE4C5972. Fractional dimensions must be rejected by the host
    // before converting to usize.
    for rest in [
        RestStock { h: 0., ..source },
        RestStock {
            heights: &[0.],
            ..source
        },
        RestStock {
            origin_xy: [f64::NAN, 0.],
            ..source
        },
        RestStock {
            cells: [usize::MAX, 2],
            ..source
        },
    ] {
        let params = SeedParams {
            rest: Some(rest),
            ..STOCK
        };
        assert_eq!(
            seed_detail(&g, size, params),
            Err(SeedError::InvalidRestStock)
        );
    }
    let envelope = StockEnvelope {
        cells: [2, 2],
        h: 1.,
        heights: &[0.],
    };
    let params = SeedParams {
        envelope: Some(envelope),
        ..STOCK
    };
    assert_eq!(
        seed_detail(&g, size, params),
        Err(SeedError::InvalidEnvelope)
    );
    let invalid = grid([MAX_AXIS + 1, 1], [1.; 2]);
    assert_eq!(
        seed_detail(&invalid, size, STOCK),
        Err(SeedError::InvalidGrid)
    );
    assert_eq!(
        seed_detail(&g, [4., 3., f64::NAN], STOCK),
        Err(SeedError::InvalidStock)
    );
}
