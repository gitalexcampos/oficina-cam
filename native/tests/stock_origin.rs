use oficina_parity::{
    cam::work_origin::{OriginError, Parameters, Plane},
    editor::{
        draft::ProjectChanges,
        stock_origin::{editor_planes, DraftOrigin, Refusal},
    },
};

fn paused() -> DraftOrigin<'static, &'static str, (u64, u64)> {
    DraftOrigin {
        size: [72., 72., 14.53082010059234],
        parameters: Parameters {
            origin_ref: Some("custom"),
            origin_x: Some(8.),
            origin_y: Some(-2.),
            origin_axis: Some("y-"),
            origin_z: Some("custom"),
            origin_z_value: Some(42.),
            margin_x: Some(2.),
            margin_y: Some(5.),
            top: Some(1.),
            bottom_margin: Some(3.),
            ..Parameters::default()
        },
        geometry: Some("bound"),
        preview: Some((7, 3)),
        calculation_version: 7,
        project: ProjectChanges {
            revision: 4,
            dirty: false,
        },
        picking: true,
    }
}

#[test]
fn all_handles_change_only_the_binding_and_discard_calculation_and_simulation() {
    for point in 0..9 {
        for plane in [Plane::Top, Plane::Bottom] {
            let mut state = paused();
            let before = state.parameters;
            let change = state.choose(point, plane, false, false).unwrap();
            assert_eq!(
                state.parameters,
                Parameters {
                    origin_ref: Some("stock"),
                    origin_z: Some(plane.reference()),
                    origin_point: Some(f64::from(point)),
                    ..before
                }
            );
            let resolved = change.origin.unwrap();
            assert_eq!(resolved.axis_x, "y-");
            assert_eq!(
                resolved.position,
                [
                    [-2., 36., 74.][point as usize % 3],
                    [-5., 36., 77.][point as usize / 3],
                    if plane == Plane::Top {
                        1.
                    } else {
                        -state.size[2] - 3.
                    }
                ]
            );
            assert!(change.message.contains(resolved.z_label));
            assert!(state.geometry.is_none() && state.preview.is_none() && !state.picking);
            assert_eq!(
                state.project,
                ProjectChanges {
                    revision: 5,
                    dirty: true
                }
            );
            assert_eq!(state.calculation_version, 8);
            assert_eq!(
                state.choose(point, plane, false, false).unwrap_err(),
                Refusal::Closed
            );
            assert_eq!(state.project.revision, 5);
        }
    }
}

#[test]
fn refusal_does_not_drop_a_live_preview_or_change_revision() {
    for (open, io, recalc, point, reason) in [
        (false, false, false, 4, Refusal::Closed),
        (true, true, false, 4, Refusal::ProjectIo),
        (true, false, true, 4, Refusal::Recalculating),
        (true, false, false, 9, Refusal::InvalidPoint),
    ] {
        let mut state = paused();
        state.picking = open;
        assert_eq!(
            state.choose(point, Plane::Bottom, io, recalc).unwrap_err(),
            reason
        );
        assert_eq!(state.picking, open);
        assert_eq!(state.geometry, paused().geometry);
        assert_eq!(state.preview, paused().preview);
        assert_eq!(state.calculation_version, 7);
        assert_eq!(state.project, paused().project);
        assert_eq!(state.parameters, paused().parameters);
    }
}

#[test]
fn reselect_and_unresolved_coordinates_still_invalidate() {
    let mut state = paused();
    state.parameters.top = None;
    for revision in [5, 6] {
        state.picking = true;
        state.preview = Some((state.calculation_version, 3));
        let result = state.choose(4, Plane::Top, false, false).unwrap();
        assert_eq!(result.origin, Err(OriginError::Coordinates));
        assert_eq!(
            result.message,
            "XY: centro do bloco. Z: confira o painel. Recalcule o percurso."
        );
        assert!(state.preview.is_none() && !state.picking);
        assert_eq!(state.project.revision, revision);
    }
}

mod picker {
    use super::paused;
    use oficina_parity::editor::{
        gestures::Projection,
        stock_origin::{Cancel, Dismissal, StockContext},
        view_preset::{Camera, Preset},
    };

    const AVAILABLE: StockContext = StockContext {
        rotary: false,
        xyz_workbench: true,
        button_disabled: false,
        simulation_active: true,
        panel_open: true,
    };
    const TOP: Camera = Camera {
        angles: [1.3, std::f64::consts::FRAC_PI_2, 0.4],
        projection: Projection {
            pan_x: 6.,
            pan_y: -7.,
            zoom: 1.5,
        },
    };

    #[test]
    fn editor_requires_completed_empty_search_and_no_playback() {
        for (preview, candidates) in [
            (Some((7, 3)), Some([0; 3])),
            (None, None),
            (None, Some([1, 0, 0])),
            (None, Some([0, 1, 0])),
            (None, Some([0, 0, 1])),
        ] {
            let mut draft = paused();
            draft.picking = false;
            draft.preview = preview;
            let mut camera = TOP;
            assert!(!draft.open_editor_picker(&mut camera, 0., f64::sin_cos, candidates));
            assert!(!draft.picking);
            assert_eq!(camera, TOP);
            assert_eq!(draft.preview, preview);
            assert_eq!(draft.geometry, paused().geometry);
            assert_eq!(draft.parameters, paused().parameters);
            assert_eq!(draft.project, paused().project);
            assert_eq!(draft.calculation_version, paused().calculation_version);
        }
    }

    #[test]
    fn empty_editor_picker_reuses_iso_and_keeps_draft_until_confirmation() {
        let mut draft = paused();
        draft.preview = None;
        draft.picking = false;
        let axis = std::f64::consts::FRAC_PI_2;
        let mut camera = TOP;
        assert!(draft.open_editor_picker(&mut camera, axis, f64::sin_cos, Some([0; 3])));
        assert!(draft.picking);
        assert_eq!(camera, TOP.apply(Preset::Isometric, axis));
        assert_eq!(camera.projection, TOP.projection);
        assert_eq!(draft.geometry, paused().geometry);
        assert_eq!(draft.parameters, paused().parameters);
        assert_eq!(draft.calculation_version, 7);
        assert_eq!(draft.project, paused().project);
        assert!(!draft.open_editor_picker(&mut camera, axis, f64::sin_cos, Some([0; 3])));
        assert_eq!(
            draft.cancel_stock_picker(Cancel::Toggle),
            Some(Dismissal::KeepToggleFocus)
        );
        assert!(draft.open_editor_picker(&mut camera, axis, f64::sin_cos, Some([0; 3])));
        assert_eq!(camera, TOP.apply(Preset::Isometric, axis));
    }

    #[test]
    fn denied_entry_does_not_touch_clock_or_camera() {
        for context in [
            StockContext {
                rotary: true,
                ..AVAILABLE
            },
            StockContext {
                button_disabled: true,
                ..AVAILABLE
            },
            StockContext {
                xyz_workbench: false,
                ..AVAILABLE
            },
            StockContext {
                simulation_active: false,
                panel_open: false,
                ..AVAILABLE
            },
        ] {
            let mut s = paused();
            s.picking = false;
            let mut c = TOP;
            assert!(!s.open_stock_picker(context, &mut c, 0., f64::sin_cos, |_| panic!("blocked")));
            assert_eq!(c, TOP);
            assert!(!s.picking);
            assert_eq!(s.preview, Some((7, 3)));
        }
    }

    #[test]
    fn top_entry_and_cancel_keep_automatic_orientation_and_old_publication() {
        for context in [
            AVAILABLE,
            StockContext {
                panel_open: false,
                ..AVAILABLE
            },
            StockContext {
                simulation_active: false,
                ..AVAILABLE
            },
        ] {
            let mut s = paused();
            s.picking = false;
            let mut c = TOP;
            let mut calls = 0;
            let axis = std::f64::consts::FRAC_PI_2;
            assert!(
                s.open_stock_picker(context, &mut c, axis, f64::sin_cos, |p| {
                    assert_eq!(*p, (7, 3));
                    calls += 1;
                })
            );
            assert_eq!(calls, 1);
            assert!(s.picking);
            assert_eq!(
                s.cancel_stock_picker(Cancel::Toggle),
                Some(Dismissal::KeepToggleFocus)
            );
            assert_eq!(s.cancel_stock_picker(Cancel::Escape), None);
            assert_eq!(c, TOP.apply(Preset::Isometric, axis));
            assert_eq!(c.projection, TOP.projection);
            assert_eq!(s.preview, Some((7, 3)));
            assert_eq!(s.calculation_version, 7);
            assert_eq!(s.project.revision, 4);
            assert!(!s.project.dirty);
            assert_eq!(s.parameters, paused().parameters);
        }
    }

    #[test]
    fn only_escape_propagates_to_the_workspace_and_neither_action_unpublishes_the_job() {
        for (action, effect) in [
            (Cancel::TabletFooter, Dismissal::ReleaseFooterFocus),
            (
                Cancel::Escape,
                Dismissal::FocusToggleThenRequestInspectorClose,
            ),
        ] {
            let mut s = paused();
            assert_eq!(s.cancel_stock_picker(action), Some(effect));
            assert!(!s.picking);
            assert_eq!(s.preview, Some((7, 3)));
            assert_eq!(s.calculation_version, 7);
            assert_eq!(s.project.revision, 4);
            assert_eq!(s.cancel_stock_picker(action), None);
        }
    }

    #[test]
    fn vertical_threshold_is_strict_on_both_sides_and_does_not_require_a_preview() {
        for cos in [-0.12, -0.119, 0.119, 0.12] {
            let mut c = Camera {
                angles: [0., cos, 1.2],
                ..TOP
            };
            let before = c;
            let mut s = paused();
            s.preview = None;
            // Make the exact threshold representable, independent of host libm.
            assert!(s.open_stock_picker(AVAILABLE, &mut c, 0., |v| (0., v), |_| panic!("empty")));
            assert_eq!(
                c,
                if cos.abs() < 0.12 {
                    before.apply(Preset::Isometric, 0.)
                } else {
                    before
                }
            );
        }
    }
}

#[test]
fn machining_planes_round_inward_in_the_selected_g54() {
    let base = -14.53082010059234;
    let input = [0., base, 10.];
    assert_eq!(editor_planes(input, 0.), [0., -14.530, 10.]);

    let [upper, lower, safe] = editor_planes(input, base);
    assert!(upper < input[0] && upper > -0.001);
    assert!((upper - base - 14.530).abs() < 1e-12);
    assert_eq!(lower, base);
    assert_eq!(safe, 10.);
    assert_eq!(format!("{:.3}", safe - base), "24.531");
}

#[test]
fn a_mesh_with_a_possible_top_rim_needs_the_full_feature_search() {
    use oficina_parity::editor::stock_origin::mesh_without_rim_edges as search;
    let mut triangle = [0., 0., 0., 1., 0., -1., 0., 1., -1.];
    assert_eq!(search(&triangle, 0.), Some([0; 3]));
    assert_eq!(search(&triangle, 1.), None);
    assert_eq!(search(&triangle, -1.), None);
    assert_eq!(search(&triangle[..8], 0.), None);
    triangle[5] = -f64::MIN_POSITIVE;
    assert_eq!(search(&triangle, 0.), Some([0; 3]));
    triangle[5] = 0.;
    assert_eq!(search(&triangle, 0.), None);
    triangle[8] = 0.;
    assert_eq!(search(&triangle, 0.), Some([0; 3]));
    triangle[4] = f64::NAN;
    assert_eq!(search(&triangle, 0.), None);
}
