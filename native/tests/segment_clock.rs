use oficina_parity::cam::segment_clock::{InvalidClock, Motion, SegmentClock};

const TRAPEZOID: Motion = Motion {
    length: 100.,
    entry_speed: 0.,
    exit_speed: 0.,
    peak_speed: 10.,
    acceleration: 5.,
    acceleration_time: 2.,
    cruise_time: 8.,
    acceleration_distance: 10.,
};

const SEGMENT: SegmentClock = SegmentClock {
    start: 0.,
    end: 12.,
    motion: Some(TRAPEZOID),
};

// ARQ-7B4B8F575032, machine-motion-audit.test.mjs:20-23.
#[test]
fn triangular_and_trapezoidal_motion_preserve_the_original_fractions() {
    let half = 5_f64.sqrt() / 5.;
    let triangle = SegmentClock {
        start: 0.,
        end: 2. * half,
        motion: Some(Motion {
            length: 1.,
            peak_speed: 5_f64.sqrt(),
            acceleration_time: half,
            cruise_time: 0.,
            acceleration_distance: 0.5,
            ..TRAPEZOID
        }),
    };
    for (time, fraction) in [(half / 2., 0.125), (1.5 * half, 0.875)] {
        assert!((triangle.fraction(time).unwrap() - fraction).abs() <= 1e-8);
    }
    for (time, fraction) in [(1., 0.025), (2., 0.1), (6., 0.5), (10., 0.9), (11., 0.975)] {
        assert_eq!(SEGMENT.fraction(time), Ok(fraction));
    }
    for clock in [triangle, SEGMENT] {
        assert_eq!(clock.fraction(-100.), Ok(0.));
        assert_eq!(clock.fraction(1e9), Ok(1.));
    }
}

#[test]
fn missing_or_zero_length_motion_uses_elapsed_time() {
    for motion in [
        None,
        Some(Motion {
            length: 0.,
            ..TRAPEZOID
        }),
    ] {
        let clock = SegmentClock {
            start: 4.,
            end: 8.,
            motion,
        };
        assert_eq!(clock.fraction(5.), Ok(0.25));
        assert_eq!(clock.contact_time(5., 7., 0.5), Ok(6.));
        let instant = SegmentClock { end: 4., ..clock };
        assert_eq!(instant.fraction(4.), Ok(1.));
        assert_eq!(instant.contact_time(4., 8., 0.5), Ok(4.));
    }
}

#[test]
fn partial_span_maps_distance_before_inverting_the_clock() {
    let clock = SegmentClock {
        start: 10.,
        end: 22.,
        ..SEGMENT
    };
    // Halfway between 2.5 mm and 80 mm is 41.25 mm at 5.125 s.
    // The JS floating-point target rounds just above 0.4125.
    assert_eq!(clock.contact_time(11., 19., 0.5), Ok(15.125000000058208));
    assert_eq!(clock.contact_time(11., 19., 0.), Ok(11.));
    assert_eq!(clock.contact_time(11., 19., 1.), Ok(19.));
    assert_eq!(clock.contact_time(11., 100., 1.), Ok(22.));
    assert_eq!(clock.contact_time(11., 11., 0.3), Ok(11.));
    let decel = Motion {
        length: 10.,
        entry_speed: 2.,
        exit_speed: 2.,
        peak_speed: 4.,
        acceleration: 2.,
        acceleration_time: 1.,
        cruise_time: 1.,
        acceleration_distance: 3.,
    };
    let moving = SegmentClock {
        start: 5.,
        end: 8.,
        motion: Some(decel),
    };
    assert_eq!(moving.fraction(5.5), Ok(0.125));
    assert_eq!(moving.fraction(7.5), Ok(0.875));
    assert_eq!(moving.contact_time(5.5, 7.5, 0.5), Ok(6.5));
}

#[test]
fn bisection_returns_the_upper_bound_after_tolerance_or_iteration_limit() {
    let short = SegmentClock {
        start: 0.,
        end: 1e-10,
        motion: None,
    };
    assert_eq!(short.contact_time(0., 1e-10, 0.25), Ok(1e-10));
    assert_eq!(short.contact_time(0., 1e-10, 0.), Ok(0.));
    let long = SegmentClock {
        start: 0.,
        end: 65536.,
        motion: None,
    };
    assert_eq!(
        long.contact_time(0., 65536., 1. / 3.),
        Ok(21845.33333337307)
    );
}

#[test]
fn assembly_ball_four_first_contact_matches_the_measured_clock() {
    let clock = SegmentClock {
        start: 7.470891010582769,
        end: 7.5366689552894925,
        motion: Some(Motion {
            length: 0.5000249993750312,
            entry_speed: 2.6683662650078674,
            exit_speed: 12.535057971016386,
            peak_speed: 12.535057971016386,
            acceleration: 150.,
            acceleration_time: 0.06577794470672346,
            cruise_time: 0.,
            acceleration_distance: 0.5000249993750313,
        }),
    };
    assert_eq!(clock.fraction(clock.end), Ok(0.9999999999999956));
    let fraction = 0.03646207521665357;
    let stop = clock
        .contact_time(clock.start, clock.end, fraction)
        .unwrap();
    assert_eq!(stop, 7.4767566064376565);
    assert!(clock.fraction(stop).unwrap() >= fraction);
    assert!(clock.fraction(stop - 1e-10).unwrap() < fraction);
}

#[test]
fn rejects_invalid_inputs_and_rewind_outside_the_cursor_tolerance() {
    assert_eq!(SEGMENT.fraction(f64::NAN), Err(InvalidClock));
    let bad = SegmentClock {
        motion: Some(Motion {
            length: f64::NAN,
            ..TRAPEZOID
        }),
        ..SEGMENT
    };
    assert_eq!(bad.fraction(0.), Err(InvalidClock));
    assert_eq!(SEGMENT.contact_time(4., 3., 0.), Err(InvalidClock));
    assert_eq!(SEGMENT.contact_time(-1e-9, 1., 0.), Ok(-1e-9));
    assert_eq!(SEGMENT.contact_time(-2e-9, 1., 0.), Err(InvalidClock));
    assert_eq!(SEGMENT.contact_time(0., f64::NAN, 0.), Err(InvalidClock));
    for fraction in [-0.1, 1.1, f64::NAN] {
        assert_eq!(SEGMENT.contact_time(0., 1., fraction), Err(InvalidClock));
    }
}
