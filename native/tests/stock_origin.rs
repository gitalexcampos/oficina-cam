use oficina_parity::{
    cam::work_origin::{OriginError, Parameters, Plane},
    editor::{
        draft::ProjectChanges,
        stock_origin::{DraftOrigin, Refusal},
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
