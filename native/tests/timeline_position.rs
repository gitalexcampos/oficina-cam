//! State and placement from tests/auto/simulation/simulation-timeline.test.mjs.
//! Host tests still own focus, propagation, capture, JSON decoding and storage.
use oficina_parity::editor::timeline_position::{Save, TimelinePosition, STORAGE_KEY, VERSION};

const VIEW: [f64; 2] = [800., 500.];
const PANEL: [f64; 2] = [460., 100.];
const START: [f64; 2] = [100., 100.];

fn fixture() -> TimelinePosition {
    let mut state = TimelinePosition::default();
    assert_eq!(state.layout(VIEW, PANEL), Some([170., 388.]));
    assert_eq!(state.take_save(), None);
    state
}

#[test]
fn only_the_primary_handle_pointer_can_move_or_release() {
    let mut state = fixture();
    // A range interaction never calls pointer_down on the handle.
    assert!(!state.pointer_move(7, [300., 10.]));
    assert!(!state.pointer_down(7, START, 2, true));
    assert!(!state.pointer_down(7, START, 0, false));
    assert!(!state.pointer_down(7, [f64::NAN, 10.], 0, true));
    assert!(state.pointer_down(7, START, 0, true));
    assert!(!state.pointer_down(99, START, 0, true));
    assert!(!state.pointer_move(99, [500., 10.]));
    assert!(!state.pointer_move(7, [500., f64::INFINITY]));
    assert!(!state.pointer_end(99));
    assert_eq!(state.position(), Some([170., 388.]));
    assert!(state.pointer_move(7, [180., -60.]));
    assert_eq!(state.layout(VIEW, PANEL), Some([250., 228.]));
    assert!(state.dragging());
    assert!(state.pointer_move(7, [10000., -10000.]));
    assert_eq!(state.position(), Some([328., 12.]));
    assert_eq!(state.take_save(), None);
    assert!(state.pointer_end(7));
    assert!(!state.dragging());
    assert_eq!(state.take_save(), Some(Save::Store([1., 0.])));
    assert_eq!(state.take_save(), None);
    assert_eq!(state.layout([500., 220.], PANEL), Some([28., 12.]));
    assert_eq!(state.layout([900., 650.], PANEL), Some([428., 12.]));
}

#[test]
fn keyboard_moves_and_home_restores_the_automatic_anchor() {
    let mut state = TimelinePosition::restored(1, [1., 0.]);
    state.layout([900., 650.], PANEL);
    assert!(state.key("ArrowLeft", false, false));
    assert_eq!(state.position(), Some([418., 12.]));
    assert!(state.key("ArrowDown", true, false));
    assert_eq!(state.position(), Some([418., 52.]));
    assert_eq!(
        state.take_save(),
        Some(Save::Store([406. / 416., 40. / 526.]))
    );
    assert!(!state.key("ArrowLeft", false, true));
    assert!(!state.key("Home", true, true));
    assert!(!state.key("End", false, false));
    assert_eq!(state.position(), Some([418., 52.]));
    assert_eq!(state.take_save(), None);
    assert!(state.key("Home", false, false));
    assert_eq!(state.position(), Some([220., 538.]));
    assert_eq!(state.take_save(), Some(Save::Clear));
    assert_eq!(state.layout([700., 650.], PANEL), Some([120., 538.]));
}

#[test]
fn cancellation_lost_capture_hide_and_dispose_end_drag() {
    let mut state = fixture();
    state.layout([700., 650.], PANEL);
    assert!(state.pointer_down(7, START, 0, true));
    state.pointer_move(7, [160., 80.]);
    assert!(state.pointer_end(7)); // pointercancel
    assert_eq!(state.position(), Some([180., 518.]));
    let saved = Some(Save::Store([168. / 216., 506. / 526.]));
    assert_eq!(state.take_save(), saved);
    assert!(state.pointer_down(7, START, 0, true));
    assert!(state.pointer_end(7)); // lostpointercapture
    assert!(!state.pointer_end(7));
    assert_eq!(state.take_save(), saved);
    assert!(state.pointer_down(7, START, 0, true));
    state.set_visible(false);
    assert!(!state.dragging());
    assert_eq!(state.take_save(), saved);
    assert_eq!(state.layout([600., 650.], PANEL), None);
    assert!(!state.pointer_down(7, START, 0, true));
    assert!(!state.key("ArrowUp", false, false));
    state.set_visible(true);
    assert!((12.0..=128.0).contains(&state.position().unwrap()[0]));
    state.reset();
    assert_eq!(state.position(), Some([70., 538.]));
    assert_eq!(state.take_save(), Some(Save::Clear));
    assert_eq!(state.layout([300., 70.], PANEL), Some([0., 0.]));
    assert_eq!(state.layout(VIEW, PANEL), Some([170., 388.]));
    assert!(state.pointer_down(7, START, 0, true));
    state.dispose();
    state.set_visible(false);
    assert!(!state.dragging());
    assert!(!state.pointer_down(7, START, 0, true));
    assert!(!state.key("ArrowRight", false, false));
    assert_eq!(state.position(), Some([170., 388.]));
}

#[test]
fn restored_coordinates_require_a_known_version_and_finite_unit_values() {
    assert_eq!(STORAGE_KEY, "oficina-cam-simulation-timeline-v1");
    let mut restored = TimelinePosition::restored(VERSION, [0.25, 0.75]);
    assert_eq!(restored.layout(VIEW, PANEL), Some([91., 294.]));
    for (version, xy) in [
        (1, [9., 0.]),
        (1, [0., -1.]),
        (1, [f64::NAN, 0.]),
        (1, [0., f64::INFINITY]),
        (2, [0., 0.]),
    ] {
        let mut trial = TimelinePosition::restored(version, xy);
        assert_eq!(trial.layout(VIEW, PANEL), Some([170., 388.]));
        assert_eq!(trial.take_save(), None);
    }
}

#[test]
fn unavailable_storage_or_capture_does_not_block_in_memory_actions() {
    let mut state = fixture();
    state.pointer_down(7, START, 0, true);
    state.pointer_move(7, [110., 50.]);
    state.pointer_end(7);
    let _ = state.take_save();
    assert_eq!(state.position(), Some([180., 338.]));
    state.key("ArrowLeft", false, false);
    let _ = state.take_save();
    state.reset();
    assert_eq!(state.position(), Some([170., 388.]));
}

#[test]
fn panel_resize_stops_drag_and_preserves_a_collapsed_axis() {
    let mut state = TimelinePosition::restored(1, [0.25, 0.75]);
    assert_eq!(state.layout([0., 500.], PANEL), None);
    assert!(!state.pointer_down(7, START, 0, true));
    assert_eq!(state.layout([470., 500.], PANEL), Some([5., 294.]));
    assert!(state.pointer_down(7, START, 0, true));
    state.pointer_move(7, [500., 6.]);
    assert_eq!(state.position(), Some([5., 200.]));
    assert_eq!(state.layout([470., 500.], [460., 120.]), Some([5., 190.]));
    assert!(!state.dragging());
    assert_eq!(state.take_save(), Some(Save::Store([0.25, 0.5])));
    assert_eq!(state.layout(VIEW, PANEL), Some([91., 200.]));
}

#[test]
fn measured_ready_and_paused_positions_follow_panel_height() {
    let mut state = TimelinePosition::default();
    for (view, width, x, ready, paused) in [
        ([820., 683.], 430., 195., [103., 568.], [117., 554.]),
        ([708., 638.], 430., 139., [119., 507.], [147., 479.]),
        ([452., 894.], 428., 12., [119., 763.], [147., 735.]),
    ] {
        for [height, y] in [ready, paused, ready] {
            assert_eq!(state.layout(view, [width, height]), Some([x, y]));
        }
    }
}
