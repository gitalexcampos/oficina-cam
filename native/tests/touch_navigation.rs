use oficina_parity::editor::{
    gestures::{Projection, Rect},
    touch_navigation::{
        Frame, Input, Navigation,
        Phase::{Cancel, End, Move, Start},
        Target::{Covered, Handle, Scene},
    },
    view_preset::Camera,
};

const VIEW: Rect = Rect {
    left: 5.,
    top: 25.,
    width: 200.,
    height: 100.,
};

fn camera(zoom: f64) -> Camera {
    Camera {
        angles: [0., 0., 0.25],
        projection: Projection {
            zoom,
            pan_x: 10.,
            pan_y: -5.,
        },
    }
}

fn start(
    id: u64,
    x: f64,
    y: f64,
    target: oficina_parity::editor::touch_navigation::Target,
) -> Input {
    Input {
        id,
        phase: Start,
        point: [x, y],
        target,
    }
}

fn movement(
    id: u64,
    phase: oficina_parity::editor::touch_navigation::Phase,
    x: f64,
    y: f64,
) -> Input {
    // Only a start should consult its target. Capture survives covered hits.
    Input {
        id,
        phase,
        point: [x, y],
        target: Covered,
    }
}

fn frame(nav: &mut Navigation, camera: &mut Camera, input: &[Input]) -> (bool, u32, bool, bool) {
    let Frame {
        focus,
        edits,
        block_click,
        rotating,
    } = nav.frame(input, camera, VIEW, -10.);
    (focus, edits, block_click, rotating)
}

#[test]
fn overlay_release_does_not_reclaim_focus_from_the_legend() {
    let mut nav = Navigation::default();
    let mut view = camera(1.);
    frame(&mut nav, &mut view, &[start(1, 10., 10., Scene)]);
    assert!(nav.captures(1));
    frame(&mut nav, &mut view, &[movement(1, End, 10., 10.)]);
    assert!(!nav.captures(1));
    frame(&mut nav, &mut view, &[start(2, 20., 20., Covered)]);
    assert!(!nav.captures(2));
    frame(&mut nav, &mut view, &[movement(2, End, 20., 20.)]);
    assert!(!nav.captures(2));
    frame(&mut nav, &mut view, &[start(2, 10., 10., Scene)]);
    assert!(nav.captures(2));
    nav.reset();
    assert!(!nav.captures(2));
}

fn approx(actual: f64, expected: f64) {
    assert!((actual - expected).abs() < 1e-12, "{actual} != {expected}");
}

#[test]
fn one_finger_accumulates_at_nine_and_keeps_dragging_after_returning() {
    let mut nav = Navigation::default();
    let mut view = camera(1.);
    let initial = view;
    assert_eq!(
        frame(&mut nav, &mut view, &[start(1, 10., 10., Scene)]),
        (true, 0, false, true)
    );
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(1, Move, 18., 10.)]),
        (false, 0, false, true)
    );
    assert_eq!(view, initial);
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[movement(1, Move, 19., 10.), movement(1, Move, 22., 14.)],
        ),
        (false, 2, false, true)
    );
    assert_eq!(view.angles, [9. * 0.006 + 3. * 0.006, 4. * 0.006, 0.25]);
    assert_eq!(view.projection, initial.projection);
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(1, Move, 10., 10.)]),
        (false, 1, false, true)
    );
    approx(view.angles[0], 0.);
    approx(view.angles[1], 0.);
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(1, Move, 11., 10.)]),
        (false, 1, false, true)
    );
    approx(view.angles[0], 0.006);
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(1, End, 11., 10.)]),
        (false, 0, false, false)
    );
}

#[test]
fn second_contact_transfers_ownership_and_third_never_steers_the_pair() {
    let mut nav = Navigation::default();
    let mut view = camera(1.);
    frame(&mut nav, &mut view, &[start(1, 0., 0., Scene)]);
    frame(&mut nav, &mut view, &[movement(1, Move, 10., 0.)]);
    let rotated = view;
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[start(2, 110., 0., Covered), start(3, 300., 0., Scene)],
        ),
        (false, 0, true, false)
    );
    assert_eq!(view, rotated);

    // Process both moves in one frame. Half the pan must not arm a pinch.
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[
                movement(2, Move, 140., 20.),
                movement(1, Move, 40., 20.),
                movement(3, Move, 600., 0.),
            ],
        ),
        (false, 1, true, false)
    );
    assert_eq!(view.angles, rotated.angles);
    assert_eq!(
        view.projection,
        Projection {
            zoom: 1.,
            pan_x: 40.,
            pan_y: 15.,
        }
    );
    let panned = view;
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[
                movement(2, End, 140., 20.),
                movement(3, Move, 700., 0.),
                movement(1, Move, 400., 20.),
            ],
        ),
        (false, 0, true, false)
    );
    assert_eq!(view, panned);
    frame(&mut nav, &mut view, &[movement(3, End, 700., 0.)]);
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[start(4, 500., 20., Handle), movement(4, Move, 502., 20.)],
        ),
        (false, 1, true, false)
    );
    assert_eq!(view.projection.pan_x, 41.);
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[movement(1, End, 400., 20.), movement(4, End, 502., 20.)],
        ),
        (false, 0, true, false)
    );
    assert_eq!(frame(&mut nav, &mut view, &[]), (false, 0, true, false));
    assert_eq!(
        frame(&mut nav, &mut view, &[start(5, 10., 10., Handle)]),
        (false, 0, false, false)
    );
    let before_handle_move = view;
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(5, Move, 40., 30.)]),
        (false, 0, false, false)
    );
    assert_eq!(view, before_handle_move);
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(5, End, 40., 30.)]),
        (false, 0, false, false)
    );
}

#[test]
fn twelve_pixel_dead_band_and_negative_vertical_anchor_match_the_picker() {
    let mut nav = Navigation::default();
    let mut view = camera(2.);
    frame(
        &mut nav,
        &mut view,
        &[start(1, 50., 100., Scene), start(2, 150., 100., Scene)],
    );
    for (x, pan) in [(161., 15.5), (162., 16.)] {
        assert_eq!(
            frame(&mut nav, &mut view, &[movement(2, Move, x, 100.)]),
            (false, 1, true, false)
        );
        assert_eq!(view.projection.zoom, 2.);
        assert_eq!(view.projection.pan_x, pan);
        assert_eq!(view.projection.pan_y, -5.);
    }
    frame(&mut nav, &mut view, &[movement(2, Move, 186., 100.)]);
    let ratio = 136. / 112.;
    approx(view.projection.zoom, 2. * ratio);
    approx(view.projection.pan_x, 13. + 15. * ratio);
    approx(view.projection.pan_y, 35. - 40. * ratio);
    assert_eq!(view.angles, camera(2.).angles);
}

#[test]
fn short_spans_rearm_and_zoom_respects_both_limits() {
    let mut nav = Navigation::default();
    let mut view = camera(1.);
    frame(
        &mut nav,
        &mut view,
        &[start(1, 0., 0., Scene), start(2, 100., 0., Scene)],
    );
    for (span, zoom) in [
        (109., 1.),
        (115., 1.),
        (138., 1.2),
        (69., 0.6),
        (23., 0.6),
        (24., 0.6),
        (36., 0.6),
        (72., 1.2),
    ] {
        frame(&mut nav, &mut view, &[movement(2, Move, span, 0.)]);
        approx(view.projection.zoom, zoom);
    }

    for (start_zoom, end_span, cap) in [(19., 224., 20.), (0.3, 30., 0.25)] {
        let mut nav = Navigation::default();
        let mut view = camera(start_zoom);
        frame(
            &mut nav,
            &mut view,
            &[start(1, 0., 100., Scene), start(2, 100., 100., Scene)],
        );
        frame(&mut nav, &mut view, &[movement(2, Move, 112., 100.)]);
        frame(&mut nav, &mut view, &[movement(2, Move, end_span, 100.)]);
        assert_eq!(view.projection.zoom, cap);
        approx(view.projection.pan_y, 35. - 40. * (cap / start_zoom));
    }
}

#[test]
fn ending_a_pair_publishes_its_pending_move_but_cancellation_discards_it() {
    for (phase, edits, pan) in [(End, 1, 22.), (Cancel, 0, 10.)] {
        let mut nav = Navigation::default();
        let mut view = camera(1.);
        frame(
            &mut nav,
            &mut view,
            &[start(1, 50., 100., Handle), start(2, 150., 100., Scene)],
        );
        assert_eq!(
            frame(
                &mut nav,
                &mut view,
                &[
                    movement(1, Move, 62., 100.),
                    movement(2, Move, 162., 100.),
                    movement(2, phase, 162., 100.),
                ],
            ),
            (false, edits, true, false)
        );
        assert_eq!(view.projection.pan_x, pan);
        assert_eq!(view.projection.zoom, 1.);
        assert_eq!(view.angles, camera(1.).angles);
        let before = view;
        assert_eq!(frame(&mut nav, &mut view, &[]), (false, 0, true, false));
        assert_eq!(view, before);
        nav.reset();
        assert_eq!(
            frame(&mut nav, &mut view, &[start(3, 20., 20., Scene)]),
            (true, 0, false, true)
        );
    }
}

#[test]
fn covered_first_contact_and_cancelled_single_do_not_resume_rotation() {
    let mut nav = Navigation::default();
    let mut view = camera(1.);
    let initial = view;
    assert_eq!(
        frame(
            &mut nav,
            &mut view,
            &[start(1, 10., 10., Covered), movement(1, Move, 55., 20.)],
        ),
        (false, 0, false, false)
    );
    assert_eq!(view, initial);
    assert_eq!(
        frame(&mut nav, &mut view, &[start(2, 20., 30., Scene)]),
        (true, 0, false, true)
    );
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(2, Cancel, 30., 50.)]),
        (false, 0, false, false)
    );
    assert_eq!(
        frame(&mut nav, &mut view, &[movement(2, Move, 100., 100.)]),
        (false, 0, false, false)
    );
    assert_eq!(view, initial);
    assert_eq!(
        frame(&mut nav, &mut view, &[start(3, 50., 50., Scene)]),
        (true, 0, false, true)
    );
}
