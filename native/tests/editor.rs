//! Cases mirrored from fe9df17. Keep upstream tests intact and independently runnable.
use oficina_parity::editor::gestures::{move_view_drag, within_tap, Drag, DragMode, Pointer, View};
use oficina_parity::editor::layout::{
    move_tablet_shortcut, tablet_layout, tablet_shortcut_ids, Preference,
};
use oficina_parity::editor::operation::{operation_state, OperationFacts};

/// tests/auto/ui/operation-state.test.mjs:5
#[test]
fn a_calculated_badge_requires_a_current_approved_unmodified_operation() {
    let empty = OperationFacts::default();
    let result = OperationFacts {
        has_paths: true,
        ..empty
    };
    let state = |facts| operation_state(&facts, || true).key();
    assert_eq!(state(empty), "pending");
    assert_eq!(state(result), "ready");
    assert_eq!(operation_state(&result, || false).key(), "stale");
    assert_eq!(
        state(OperationFacts {
            stale_reason: Some("stock"),
            ..empty
        }),
        "stale"
    );
    assert_eq!(
        state(OperationFacts {
            edited: true,
            ..result
        }),
        "dirty"
    );
    assert_eq!(
        state(OperationFacts {
            running: true,
            ..result
        }),
        "calculating"
    );
    assert_eq!(
        state(OperationFacts {
            needs_area_review: true,
            ..result
        }),
        "review"
    );
    assert_eq!(
        state(OperationFacts {
            collision_blocked: true,
            ..result
        }),
        "collision"
    );
    assert_eq!(
        state(OperationFacts {
            calculation_failure: Some("bad"),
            stale_reason: Some("bad"),
            ..empty
        }),
        "error"
    );
}

/// tests/auto/ui/tablet-web.test.mjs:11. The boundary adapter for non-array
/// preferences is still required. This test starts with the typed equivalent.
#[test]
fn tablet_shortcuts_keep_order() {
    let known = ["contours2d", "parallel", "face", "trace", "rotary-trace"];
    let defaults = ["contours2d", "parallel"];
    assert_eq!(tablet_shortcut_ids(None, &known), defaults);
    assert!(tablet_shortcut_ids(Some(&[]), &known).is_empty());
    let input = ["face", "face", "stale", "rotary-trace", "trace"];
    assert_eq!(
        tablet_shortcut_ids(Some(&input), &known),
        ["face", "rotary-trace", "trace"]
    );
    let updated = move_tablet_shortcut(&defaults, "face", true, Some("parallel"));
    assert_eq!(updated, ["contours2d", "face", "parallel"]);
    assert_eq!(
        move_tablet_shortcut(&updated, "parallel", true, Some("face")),
        ["contours2d", "parallel", "face"]
    );
    assert_eq!(
        move_tablet_shortcut(&updated, "face", true, Some("face")),
        updated
    );
    assert_eq!(
        move_tablet_shortcut(&updated, "face", false, None),
        defaults
    );
    assert!(move_tablet_shortcut(&["face"], "face", false, None).is_empty());
}

/// tests/auto/ui/tablet-web.test.mjs:26. Unknown preference parsing is a host boundary.
#[test]
fn automatic_layout_respects_preferences() {
    for w in [600, 768, 800, 1024, 1180, 1280, 1366, 1376, 2560] {
        assert_eq!(
            tablet_layout(false, w, 800, Preference::Auto).active,
            w < 950
        );
        assert!(tablet_layout(false, w, 559, Preference::Auto).active);
        assert!(!tablet_layout(true, w, 350, Preference::Classic).active);
        assert!(tablet_layout(false, w, 800, Preference::Tablet).active);
        let normal = tablet_layout(true, w, 800, Preference::Auto);
        assert!(normal.active && !normal.short);
        assert!(w - normal.editor >= w - 320);
        assert!(tablet_layout(true, w, 350, Preference::Auto).short);
    }
}

/// tests/auto/ui/touch-gestures.test.mjs:112
#[test]
fn finger_jitter_and_returning_drag() {
    let start = [10., 10.];
    let view = View {
        yaw: 0.,
        pitch: 0.,
        pan_x: 0.,
        pan_y: 0.,
    };
    let finger = Pointer {
        pointer_type: "touch",
        client_x: 18.,
        client_y: 10.,
    };
    for pointer_type in ["pen", "mouse"] {
        assert!(within_tap(
            start,
            Pointer {
                pointer_type,
                client_x: 14.,
                ..finger
            }
        ));
        assert!(!within_tap(
            start,
            Pointer {
                pointer_type,
                client_x: 15.,
                ..finger
            }
        ));
    }
    for picking_zero in [true, false] {
        let mut drag = Drag {
            mode: DragMode::Rotate,
            x: 10.,
            y: 10.,
            moved: false,
        };
        assert!(within_tap(start, finger));
        assert_eq!(
            move_view_drag(&mut drag, start, finger, view, picking_zero),
            None
        );
        assert!(!drag.moved);
        let next = move_view_drag(
            &mut drag,
            start,
            Pointer {
                client_x: 19.,
                ..finger
            },
            view,
            picking_zero,
        )
        .unwrap();
        assert_ne!(next.yaw, view.yaw);
        let _ = move_view_drag(
            &mut drag,
            start,
            Pointer {
                client_x: 10.,
                ..finger
            },
            next,
            picking_zero,
        );
        assert!(drag.moved);
    }
}
