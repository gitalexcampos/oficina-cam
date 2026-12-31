//! Camera branches of rebuildSimulationQuality only. Stock and rendering stay independent.
use oficina_parity::cam::assembly_region::{region, Region};
use oficina_parity::editor::assembly_region::{Display, RegionView, Simulation::*, View};
use oficina_parity::editor::gestures::Projection;

const A: Region = Region {
    id: "a",
    bounds: [1., 45., 1., 37.],
};
const B: Region = Region { id: "b", ..A };
const ORIGINAL: View = View {
    projection: Projection {
        zoom: 2.5,
        pan_x: -12.,
        pan_y: 8.,
    },
    display: Display::Model,
};
const MOVED: View = View {
    projection: Projection {
        zoom: 0.75,
        pan_x: 4.,
        pan_y: -3.,
    },
    display: Display::Model,
};
const RESET: View = View {
    projection: Projection {
        zoom: 1.,
        pan_x: 0.,
        pan_y: 0.,
    },
    display: Display::Stock,
};
const INITIAL: RegionView = RegionView {
    active: ORIGINAL,
    whole: None,
};
const INSIDE: RegionView = RegionView {
    active: MOVED,
    whole: Some(ORIGINAL),
};

#[test]
fn missing_simulation_and_unchanged_whole_do_nothing() {
    assert_eq!(INITIAL.after_switch(Missing, Some(&A)), INITIAL);
    assert_eq!(INITIAL.after_switch(Whole, None), INITIAL);
}

#[test]
fn first_entry_saves_pan_zoom_and_mode() {
    let detail = INITIAL.after_switch(Whole, Some(&A));
    assert_eq!(detail.active, RESET);
    assert_eq!(detail.whole, Some(ORIGINAL));
    assert_eq!(detail.after_switch(Detail(&A), None), INITIAL);
}

#[test]
fn same_id_keeps_intermediate_edits_even_if_bounds_differ() {
    let other = Region {
        bounds: [0.; 4],
        ..A
    };
    assert_eq!(INSIDE.after_switch(Detail(&A), Some(&other)), INSIDE);
}

#[test]
fn different_id_resets_even_with_equal_bounds_and_preserves_first_view() {
    let next = INSIDE.after_switch(Detail(&A), Some(&B));
    assert_eq!(next.active, RESET);
    assert_eq!(next.whole, Some(ORIGINAL));
    let whole = next.after_switch(Detail(&B), None);
    assert_eq!(whole, INITIAL);
    let edited = RegionView {
        active: MOVED,
        ..whole
    };
    assert_eq!(edited.after_switch(Whole, Some(&A)).whole, Some(MOVED));
}

#[test]
fn absent_snapshot_preserves_active_view_on_return_and_captures_on_switch() {
    assert_eq!(INITIAL.after_switch(Detail(&A), None), INITIAL);
    assert_eq!(
        INITIAL.after_switch(Detail(&A), Some(&B)).whole,
        Some(ORIGINAL)
    );
}

#[test]
fn failed_resolution_never_means_return_to_whole() {
    let size = [96., 88., 12.];
    let mut current = INSIDE;
    let result = region::<()>("missing", &[], size, size, []).map(|next| {
        current = current.after_switch(Detail(&A), next.as_ref());
    });
    assert!(result.is_err());
    assert_eq!(current, INSIDE);
}
