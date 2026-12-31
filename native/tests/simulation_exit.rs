use oficina_parity::editor::{
    gestures::Projection,
    simulation_exit::{FocusRequest, Inspector, SavedView},
    view_preset::Camera,
};

fn before() -> SavedView {
    SavedView {
        camera: Camera {
            angles: [-0.41, 0.8, 0.2],
            projection: Projection {
                pan_x: 15.,
                pan_y: -14.,
                zoom: 2.5,
            },
        },
        limits: false,
    }
}

fn panel() -> Inspector {
    Inspector {
        visible: true,
        modal_open: false,
        pack_dialog_open: false,
        return_button_visible: true,
    }
}

#[test]
fn blocked_escape_does_not_request_navigation() {
    let mut saved = Some(before());
    for (inspector, prevented) in [
        (
            Inspector {
                visible: false,
                ..panel()
            },
            false,
        ),
        (
            Inspector {
                modal_open: true,
                ..panel()
            },
            false,
        ),
        (
            Inspector {
                pack_dialog_open: true,
                ..panel()
            },
            false,
        ),
        (panel(), true),
    ] {
        assert!(
            SavedView::close_on_escape(&mut saved, inspector, prevented, || panic!("guard called"))
                .is_none()
        );
        assert_eq!(saved, Some(before()));
    }
}

#[test]
fn deferred_close_retains_the_view_until_accepted_once() {
    for visible in [true, false] {
        let mut saved = Some(before());
        assert!(SavedView::close_on_escape(&mut saved, panel(), false, || false).is_none());
        assert_eq!(saved, Some(before()));
        let inspector = Inspector {
            return_button_visible: visible,
            ..panel()
        };
        let next = SavedView::close_on_escape(&mut saved, inspector, false, || true).unwrap();
        assert_eq!(next.view, before());
        assert!(next.paths && !next.simulation_paths && saved.is_none());
        assert_eq!(
            next.focus,
            if visible {
                FocusRequest::SimulationButton
            } else {
                FocusRequest::OriginButton
            }
        );
        assert!(SavedView::close_on_escape(&mut saved, panel(), false, || panic!()).is_none());
    }
}
