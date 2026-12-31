//! Playback mouse adapter for the fixed assembly only. No graphics device needed.
#![cfg(feature = "detail-scene")]
#[path = "../examples/detail_support/timeline/mouse_drag.rs"]
mod mouse_drag;
use egui::{pos2, CursorIcon, Event, Modifiers, PointerButton};
use mouse_drag::MouseDrag;
use oficina_parity::editor::{gestures::Projection, view_preset::Camera};
fn camera() -> Camera {
    Camera {
        angles: [-0.65, 0.8, 0.],
        projection: Projection {
            pan_x: 0.,
            pan_y: 0.,
            zoom: 1.,
        },
    }
}
fn press(button: PointerButton, pressed: bool) -> Event {
    Event::PointerButton {
        pos: pos2(10., 10.),
        button,
        pressed,
        modifiers: Modifiers::NONE,
    }
}

#[test]
fn mouse_capture_respects_overlays_release_and_focus_loss() {
    let mut drag = MouseDrag::default();
    let mut view = camera();
    let down = press(PointerButton::Primary, true);
    let motion = Event::PointerMoved(pos2(40., 22.));
    let up = press(PointerButton::Primary, false);
    assert_eq!(
        drag.update(&[down.clone(), motion.clone()], |_| false, &mut view),
        (false, false)
    );
    assert_eq!(
        drag.update(&[down.clone()], |_| true, &mut view),
        (true, false)
    );
    assert_eq!(
        drag.update(&[motion.clone(), up], |_| false, &mut view),
        (false, true)
    );
    assert_eq!(view.angles, [-0.65 + 30. * 0.006, 0.8 + 12. * 0.006, 0.]);
    assert_eq!(
        drag.update(
            &[down, Event::WindowFocused(false), motion],
            |_| true,
            &mut view
        ),
        (true, false)
    );
    assert!(drag.cursor().is_none());
    let before = view.angles;
    drag.update(
        &[
            press(PointerButton::Secondary, true),
            Event::PointerMoved(pos2(-8., 19.)),
        ],
        |_| true,
        &mut view,
    );
    assert_eq!(view.angles, before);
    assert_eq!(
        view.projection,
        Projection {
            pan_x: -18.,
            pan_y: 9.,
            zoom: 1.
        }
    );
    assert_eq!(drag.cursor(), Some(CursorIcon::Move));
    drag.update(&[Event::PointerGone], |_| true, &mut view);
    assert!(drag.cursor().is_none());
}

#[test]
fn secondary_button_chord_cancels_instead_of_switching_to_pan() {
    let mut drag = MouseDrag::default();
    let mut view = camera();
    let events = [
        press(PointerButton::Primary, true),
        press(PointerButton::Secondary, true),
        Event::PointerMoved(pos2(60., 20.)),
    ];
    assert_eq!(drag.update(&events, |_| true, &mut view), (true, false));
    assert!(drag.cursor().is_none());
    assert_eq!(view.angles, camera().angles);
    assert_eq!(view.projection, camera().projection);
}

#[test]
fn synthesized_touch_pointer_does_not_rotate_as_a_mouse() {
    use egui::{TouchDeviceId, TouchId, TouchPhase};
    let mut drag = MouseDrag::default();
    let mut view = camera();
    let touch = |phase| Event::Touch {
        device_id: TouchDeviceId(1),
        id: TouchId(1),
        phase,
        pos: pos2(10., 10.),
        force: None,
    };
    let down = press(PointerButton::Primary, true);
    let moving = Event::PointerMoved(pos2(95., 35.));
    assert_eq!(
        drag.update(
            &[down.clone(), touch(TouchPhase::Start)],
            |_| true,
            &mut view
        ),
        (false, false)
    );
    assert_eq!(
        drag.update(
            &[moving.clone(), touch(TouchPhase::End)],
            |_| true,
            &mut view
        ),
        (false, false)
    );
    assert_eq!(view.angles, camera().angles);
    assert_eq!(
        drag.update(&[down, moving], |_| true, &mut view),
        (true, true)
    );
}
