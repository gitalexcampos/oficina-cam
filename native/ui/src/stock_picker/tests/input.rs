//! Event routing, including tablet primary touch. The portable screenshot
//! supplies no pixels, button locations or expected state to this widget.
use super::*;
use egui::{Event, Key, Modifiers, PointerButton, TouchDeviceId, TouchId, TouchPhase};
use egui_kittest::Harness;
use oficina_parity::{
    cam::work_origin::Parameters,
    editor::{draft::ProjectChanges, stock_origin::DraftOrigin},
};

struct Pick {
    draft: DraftOrigin<'static, (), u64>,
    confirmations: Vec<[f64; 3]>,
    focus: Option<usize>,
}

fn picker(w: f32, h: f32, tablet: bool) -> Harness<'static, Pick> {
    let t = setup(w, h);
    let viewport = Rect::from_min_size(Pos2::ZERO, vec2(w, h + if tablet { 84. } else { 0. }));
    let height = if tablet { 147. } else { 117. };
    let bar = Rect::from_min_size(
        pos2((w - 430.) / 2., viewport.bottom().round() - height - 12.),
        vec2(430., height),
    );
    let state = Pick {
        draft: DraftOrigin {
            size: [72., 72., 14.53082010059234],
            parameters: Parameters {
                origin_ref: Some("stock"),
                origin_point: Some(0.),
                origin_z: Some("model-top"),
                origin_axis: Some("x+"),
                margin_x: Some(0.),
                margin_y: Some(0.),
                top: Some(0.),
                bottom_margin: Some(0.),
                ..Parameters::default()
            },
            geometry: None,
            preview: Some(7),
            project: ProjectChanges {
                revision: 4,
                dirty: true,
            },
            calculation_version: 7,
            picking: true,
        },
        confirmations: vec![],
        focus: None,
    };
    let mut h = Harness::builder()
        .with_size(viewport.size())
        .with_context_setup(|ctx| {
            // Only event/command checks here. These are not typography captures.
            let mut defs = egui::FontDefinitions::default();
            let root = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
            let mut body = vec![];
            for name in ["segoeui", "seguisym"] {
                let font = std::fs::read(root.join(format!("{name}.ttf")))
                    .expect("Windows reference typeface");
                defs.font_data
                    .insert(name.into(), egui::FontData::from_owned(font).into());
                body.push(name.to_owned());
            }
            defs.families
                .insert(egui::FontFamily::Proportional, body.clone());
            defs.families
                .insert(egui::FontFamily::Name(crate::timeline::BODY.into()), body);
            ctx.set_fonts(defs);
        })
        .build_ui_state(
            move |ui, s: &mut Pick| {
                if !s.draft.picking {
                    return;
                }
                t.paint_canvas(ui);
                let response = t.show_buttons(ui, viewport, &[bar]);
                if tablet && hint::Hint::layout(viewport, true).show(ui) {
                    let source = oficina_parity::editor::stock_origin::Cancel::TabletFooter;
                    assert!(s.draft.cancel_stock_picker(source).is_some());
                }
                s.focus = response.focus;
                if let Some((plane, point)) = response.chosen {
                    let choice = s.draft.choose(point, plane, false, false).unwrap();
                    s.confirmations.push(choice.origin.unwrap().position);
                }
            },
            state,
        );
    h.run_steps(3);
    h
}

fn hit(h: &mut Harness<'_, Pick>, pos: Pos2, tablet: bool) {
    gesture(h, pos, pos, tablet);
}

fn gesture(h: &mut Harness<'_, Pick>, start: Pos2, end: Pos2, tablet: bool) {
    for pressed in [true, false] {
        let pos = if pressed { start } else { end };
        let events = &mut h.input_mut().events;
        if tablet {
            events.push(Event::Touch {
                device_id: TouchDeviceId(1),
                id: TouchId(1),
                phase: if pressed {
                    TouchPhase::Start
                } else {
                    TouchPhase::End
                },
                pos,
                force: None,
            });
        }
        if pressed || start != end {
            events.push(Event::PointerMoved(pos));
        }
        events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        if tablet && !pressed {
            events.push(Event::PointerGone);
        }
        h.run_steps(2);
    }
}

#[test]
fn mouse_or_touch_applies_the_centre_of_the_base_exactly_once() {
    for (w, h, tablet) in [
        (820., 682.703125, false),
        (1024., 554., true),
        (768., 810., true),
    ] {
        let mut harness = picker(w, h, tablet);
        hit(
            &mut harness,
            setup(w, h).bounds(13).unwrap().center(),
            tablet,
        );
        let state = harness.state();
        assert_eq!(state.confirmations, [[36., 36., -14.53082010059234]]);
        assert_eq!(state.draft.project.revision, 5);
        assert!(state.draft.preview.is_none() && !state.draft.picking);
    }
}

#[test]
fn timeline_and_corner_leave_the_publication_untouched() {
    let t = setup(820., 682.703125);
    let mut h = picker(820., 682.703125, false);
    for p in [
        t.bounds(11).unwrap().center(),
        t.bounds(4).unwrap().left_top() + vec2(1., 1.),
    ] {
        hit(&mut h, p, false);
        assert_eq!(h.state().draft.preview, Some(7));
        assert!(h.state().confirmations.is_empty());
    }
}

#[test]
fn crossing_the_disc_boundary_does_not_change_the_origin() {
    let mut h = picker(820., 682.703125, false);
    let centre = setup(820., 682.703125).bounds(4).unwrap().center();
    // Inside the bounding box both times, but only the release hits r=15.
    for (start, end) in [(11., 10.), (10., 11.)] {
        gesture(
            &mut h,
            centre + vec2(start, start),
            centre + vec2(end, end),
            false,
        );
        assert!(h.state().confirmations.is_empty());
        assert_eq!(h.state().draft.preview, Some(7));
    }
}

#[test]
fn tab_traverses_both_faces_and_enter_confirms_only_the_focused_handle() {
    let mut h = picker(820., 682.703125, false);
    for i in 0..14 {
        h.key_press(Key::Tab);
        h.run_steps(3);
        assert_eq!(h.state().focus, Some(i));
        assert!(h.state().confirmations.is_empty());
    }
    h.key_press(Key::Enter);
    h.run_steps(2);
    assert_eq!(h.state().confirmations, [[36., 36., -14.53082010059234]]);
}

// web/events.rs in eframe 0.38.1 sends the primary position even on a
// second finger's down/up. The order is PointerButton, PointerGone on up,
// then changedTouches. A cancelled contact can have no pointer-up at all.
fn touch(h: &mut Harness<'_, Pick>, at: Pos2, id: u64, phase: TouchPhase) {
    let e = &mut h.input_mut().events;
    if phase != TouchPhase::Cancel {
        e.push(Event::PointerButton {
            pos: at,
            button: PointerButton::Primary,
            pressed: phase == TouchPhase::Start,
            modifiers: Modifiers::NONE,
        });
        if phase == TouchPhase::End {
            e.push(Event::PointerGone)
        }
    }
    e.push(Event::Touch {
        device_id: TouchDeviceId(0),
        id: TouchId(id),
        phase,
        pos: if id == 2 { at + vec2(80., 60.) } else { at },
        force: None,
    });
}

#[test]
fn lifting_a_second_finger_on_the_base_cannot_confirm_an_origin() {
    let at = setup(768., 810.).bounds(13).unwrap().center();
    for same_frame in [false, true] {
        let mut h = picker(768., 810., true);
        touch(&mut h, at, 1, TouchPhase::Start);
        h.run_steps(1);
        touch(&mut h, at, 2, TouchPhase::Start);
        if !same_frame {
            h.run_steps(1);
        }
        touch(&mut h, at, 2, TouchPhase::End);
        h.run_steps(1);
        assert!(
            h.state().confirmations.is_empty(),
            "second finger, same frame {same_frame}"
        );
        touch(&mut h, at, 1, TouchPhase::End);
        h.run_steps(2);
        assert!(h.state().confirmations.is_empty());
        assert_eq!(h.state().draft.preview, Some(7));
        assert_eq!(h.state().draft.project.revision, 4);
        assert_eq!(h.state().draft.calculation_version, 7);
        hit(&mut h, at, true);
        assert_eq!(h.state().confirmations, [[36., 36., -14.53082010059234]]);
    }
}

#[test]
fn cancellation_disarms_a_late_primary_release_but_not_the_next_tap() {
    let at = setup(768., 810.).bounds(13).unwrap().center();
    let mut h = picker(768., 810., true);
    touch(&mut h, at, 1, TouchPhase::Start);
    h.run_steps(1);
    touch(&mut h, at, 1, TouchPhase::Cancel);
    h.run_steps(1);
    h.input_mut().events.push(Event::PointerButton {
        pos: at,
        button: PointerButton::Primary,
        pressed: false,
        modifiers: Modifiers::NONE,
    });
    h.run_steps(2);
    assert_eq!(h.state().draft.preview, Some(7));
    assert!(h.state().confirmations.is_empty());
    hit(&mut h, at, true);
    assert_eq!(h.state().confirmations, [[36., 36., -14.53082010059234]]);
}

#[test]
fn two_pixels_above_cancel_belong_to_the_bar_not_the_button() {
    for (w, h) in [(1024., 554.), (768., 810.)] {
        let mut harness = picker(w, h, true);
        let footer = hint::Hint::layout(Rect::from_min_size(Pos2::ZERO, vec2(w, h + 84.)), true);
        let finish = footer.finish.unwrap();
        let near = pos2(w - 45., h + 19.);
        let inside = near + vec2(0., 4.);
        assert_eq!(near.y, finish.top() - 2.);
        assert!(footer.panel.contains(near) && finish.contains(inside));
        for (down, up) in [(near, near), (near, inside), (inside, near)] {
            gesture(&mut harness, down, up, true);
            assert!(harness.state().draft.picking);
            assert_eq!(harness.state().draft.preview, Some(7));
        }
        hit(&mut harness, finish.center(), true);
        assert!(!harness.state().draft.picking);
        assert_eq!(harness.state().draft.preview, Some(7));
        assert!(harness.state().confirmations.is_empty());
    }
}
