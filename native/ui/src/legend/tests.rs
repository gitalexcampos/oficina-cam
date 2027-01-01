//! REG-ZERO-40, interactive state and CSS bounds only. The integrated
//! comparison uses the actual Segoe UI files for typography and pixels.
#![cfg(target_os = "windows")]
use super::*;
use egui::{pos2, Modifiers, PointerButton, TouchDeviceId, TouchId, TouchPhase};
use egui_kittest::Harness;

struct Editor {
    legend: Legend,
    display: Display,
    paths: bool,
    picking: bool,
}

fn editor(width: f32, height: f32, tablet: bool) -> Harness<'static, Editor> {
    let size = vec2(width, height);
    let view = Rect::from_min_size(egui::Pos2::ZERO, size);
    let mut h = Harness::builder()
        .with_size(size)
        .with_context_setup(|ctx| {
            let mut fonts = egui::FontDefinitions::default();
            let root = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
            let mut body = Vec::new();
            for name in ["segoeui", "seguisym"] {
                let font = std::fs::read(root.join(format!("{name}.ttf")))
                    .expect("Windows reference typeface");
                fonts
                    .font_data
                    .insert(name.into(), egui::FontData::from_owned(font).into());
                body.push(name.to_owned());
            }
            fonts
                .families
                .insert(FontFamily::Proportional, body.clone());
            fonts.families.insert(FontFamily::Name(BODY.into()), body);
            ctx.set_fonts(fonts);
        })
        .build_ui_state(
            move |ui, s: &mut Editor| {
                s.display = s.legend.show_editor_picking(
                    ui,
                    view,
                    tablet,
                    &mut s.paths,
                    Language::Pt,
                    s.picking,
                );
            },
            Editor {
                legend: Legend::default(),
                display: Display::default(),
                paths: true,
                picking: false,
            },
        );
    h.run_steps(3);
    h
}

fn hit(h: &mut Harness<'_, Editor>, area: Rect, touch: bool) {
    let pos = area.center();
    for pressed in [true, false] {
        let events = &mut h.input_mut().events;
        if pressed {
            events.push(Event::PointerMoved(pos));
        }
        events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        if touch {
            if !pressed {
                events.push(Event::PointerGone);
            }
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
        h.run_steps(2);
    }
}

#[test]
fn classic_labels_accept_space_but_not_enter() {
    let mut h = editor(1180., 682.703125, false);
    let d = h.state().display;
    assert_eq!(d.panel.unwrap().size(), vec2(169.765625, 146.));
    assert_eq!(d.checkbox.unwrap().size(), vec2(13., 13.));
    assert!(d.trigger.is_none());
    hit(&mut h, d.checkbox.unwrap(), false);
    assert!(!h.state().legend.visible_planes());
    h.key_press(Key::Enter);
    h.run_steps(2);
    assert!(!h.state().legend.visible_planes());
    assert!(h.state().display.focused && h.state().display.ring);
    h.key_press(Key::Space);
    h.run_steps(2);
    assert!(h.state().legend.visible_planes());
    hit(&mut h, d.paths_label.unwrap(), false);
    assert!(!h.state().paths);
    h.key_press(Key::Enter);
    h.run_steps(2);
    assert!(!h.state().paths);
    assert!(h.state().display.paths_focused && h.state().display.paths_ring);
    h.key_press(Key::Space);
    h.run_steps(2);
    assert!(h.state().paths);
    h.state_mut().picking = true;
    h.run_steps(2);
    assert!(h.state().display.panel.is_none());
}

#[test]
fn tablet_keeps_the_open_row_and_hides_only_the_trigger_during_picking() {
    for (w, h, width, x) in [
        (1024., 638., 689.34375, 477.640625),
        (768., 894., 651.171875, 439.46875),
    ] {
        let mut session = editor(w, h, true);
        let closed = session.state().display;
        let trigger = Rect::from_min_size(pos2(9., h - 82.), vec2(59.234375, 44.));
        assert_eq!(closed.trigger, Some(trigger));
        assert_eq!(closed.aria_expanded, None);
        assert!(closed.panel.is_none());
        hit(&mut session, trigger, true);
        let open = session.state().display;
        assert!(open.expanded && open.trigger_focused);
        assert_eq!(
            open.panel,
            Some(Rect::from_min_size(pos2(9., h - 148.), vec2(width, 60.)))
        );
        assert_eq!(open.paths_label.unwrap().left(), x);
        assert_eq!(open.paths_checkbox.unwrap().size(), vec2(20., 20.));
        hit(&mut session, open.rows[0].unwrap(), true);
        assert!(session.state().paths && session.state().legend.visible_planes());
        hit(&mut session, open.label.unwrap(), true);
        assert!(!session.state().legend.visible_planes());
        hit(&mut session, open.paths_checkbox.unwrap(), true);
        assert!(!session.state().paths);
        session.key_press(Key::Escape);
        session.run_steps(2);
        assert!(session.state().display.expanded);
        hit(&mut session, trigger, true);
        assert_eq!(session.state().display.aria_expanded, Some(false));
        hit(&mut session, trigger, true);
        assert!(!session.state().paths && !session.state().legend.visible_planes());
        session.state_mut().picking = true;
        session.run_steps(2);
        let hidden = session.state().display;
        assert_eq!(hidden.panel, open.panel);
        assert_eq!(hidden.aria_expanded, Some(true));
        assert_eq!(hidden.trigger, None);
        session.state_mut().picking = false;
        session.run_steps(2);
        assert_eq!(session.state().display.trigger, Some(trigger));
        assert!(session.state().display.expanded);
    }
}
