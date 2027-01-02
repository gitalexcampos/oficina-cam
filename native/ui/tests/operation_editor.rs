#![cfg(all(feature = "client", target_os = "windows"))]
use egui::{vec2, Event, Key, Modifiers, PointerButton};
use egui_kittest::Harness;
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::editor::{Editor, Pending};
use oficina_ui::operation_editor::OperationPanel;
use std::process::Command;

#[path = "operation_editor/centers.rs"]
mod centers;
#[path = "operation_editor/setup_tools.rs"]
mod setup_tools;
#[path = "operation_editor/tools.rs"]
mod tools;
#[path = "../examples/command_support/mod.rs"]
#[allow(dead_code)]
mod command_support;
#[path = "operation_editor/placement.rs"]
mod placement;

fn fonts(ctx: &egui::Context) {
    let dir = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
    let read = |file: &str| std::fs::read(dir.join(file)).unwrap();
    command_support::fonts_with_symbols(
        ctx,
        read("segoeui.ttf"),
        read("segoeuib.ttf"),
        Some(read("arialbd.ttf")),
        None,
        Some(read("seguisym.ttf")),
    );
    command_support::client::fallback(ctx, read("msjh.ttc"));
}

struct View {
    panel: OperationPanel,
    work: Option<Pending>,
}

fn click(h: &mut Harness<'_, View>, key: &str) {
    let pos = h
        .state()
        .panel
        .target(key)
        .unwrap_or_else(|| panic!("missing {key}"));
    click_at(h, pos);
}
fn click_at(h: &mut Harness<'_, View>, pos: egui::Pos2) {
    h.input_mut().events.push(Event::PointerMoved(pos));
    for pressed in [true, false] {
        h.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        h.run_steps(2);
    }
}
fn enter(h: &mut Harness<'_, View>, key: &str, s: &str) {
    click(h, key);
    h.key_press_modifiers(
        Modifiers {
            ctrl: true,
            command: true,
            ..Modifiers::NONE
        },
        Key::A,
    );
    h.run_steps(2);
    if s.is_empty() {
        h.key_press(Key::Backspace)
    } else {
        h.input_mut().events.push(Event::Text(s.into()))
    }
    h.run_steps(2);
    // TPI is reformatted on blur. Check the typed text here, then the
    // reference's formatted field and unrounded pitch in the next steps.
    if key.ends_with("-tpi") {
        assert_eq!(h.state().panel.text(key), Some(s));
    }
    h.key_press(Key::Tab);
    h.run_steps(3);
    if !key.ends_with("-tpi") {
        assert_eq!(h.state().panel.text(key), Some(s));
    }
}
#[test]
fn vertical_profile_with_cancel_and_stale_reply() {
    let script = r#"
      import {authorizedCases} from './tests/parity/f5/profile.mjs';
      const {input}=authorizedCases()[0];
      Object.assign(input.p,{profilePassMode:'multiple',profileRampAngle:2});
      console.log(JSON.stringify(input));
    "#;
    let reference = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", script])
        .output()
        .unwrap();
    assert!(reference.status.success());
    for language in Language::ALL {
        let target = Target {
            project: "A".into(),
            setup: "1".into(),
            revision: 3,
        };
        let editor = Editor::from_request(&reference.stdout, target, None, 3, language).unwrap();
        let view = View {
            panel: OperationPanel::new(editor),
            work: None,
        };
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(vec2(800., 540.))
            .build_ui_state(
                |ui, s: &mut View| {
                    if let Some(job) = s.panel.ui(ui) {
                        assert!(s.work.replace(job).is_none())
                    }
                },
                view,
            );
        h.run_steps(4);
        enter(&mut h, "profileRampAngle", "90");
        assert_eq!(h.state().panel.text("plunge"), Some(""));
        assert!(h.state().panel.target("calculate").is_none());
        enter(&mut h, "plunge", "300");
        click(&mut h, "calculate");
        let expired = h.state_mut().work.take().unwrap().run(|| false);
        click(&mut h, "cancel");
        assert!(!h.state().panel.editor().busy());
        click(&mut h, "calculate");
        let current = h.state_mut().work.take().unwrap();
        h.state_mut().panel.receive(expired);
        assert!(h.state().panel.editor().busy());
        assert!(h.state().panel.editor().preview().is_none());
        let thread = std::thread::spawn(move || current.run(|| false));
        h.state_mut().panel.receive(thread.join().unwrap());
        h.run_steps(3);
        assert_eq!(h.state().panel.failure(), None);
        let first = h.state().panel.editor().result_bytes().unwrap();
        assert_eq!(h.state().panel.editor().counts().unwrap().0, 4);
        click(&mut h, "save");
        assert_eq!(h.state().panel.editor().result_bytes().unwrap(), first);
        click(&mut h, "edit");
        assert_eq!(h.state().panel.editor().editing_id(), Some(1));
        enter(&mut h, "marginX", "0.125");
        assert!(h.state().panel.editor().preview().is_none());
        assert!(h.state().panel.target("save").is_none());
        assert_eq!(h.state().panel.editor().field("marginX"), Some(0.125));
        enter(&mut h, "feed", "");
        assert!(h.state().panel.editor().preview().is_none());
        assert!(h.state().panel.target("save").is_none());
        enter(&mut h, "feed", "954.125");
        click(&mut h, "calculate");
        let next = h.state_mut().work.take().unwrap().run(|| false);
        h.state_mut().panel.receive(next);
        h.run_steps(3);
        click(&mut h, "save");
        assert_ne!(h.state().panel.editor().result_bytes().unwrap(), first);
    }
}
