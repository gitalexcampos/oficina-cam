#![cfg(all(feature = "client", target_os = "windows"))]
#[path = "../examples/camera_support/mod.rs"]
#[allow(dead_code)]
mod camera_support;
#[path = "../src/test_fonts.rs"]
mod test_fonts;
use camera_support::Panel;
use egui::{vec2, Event, Modifiers, PointerButton};
use egui_kittest::Harness;
use oficina_parity::editor::preferences::Language;
use oficina_project_probe::machining::read_input;

fn fonts(ctx: &egui::Context) {
    test_fonts::windows_ui_fonts(ctx, &[]);
    let dir = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
    let bytes = std::fs::read(dir.join("msjh.ttc")).unwrap();
    ctx.add_font(egui::FontInsert::new(
        "Microsoft JhengHei",
        egui::FontData::from_owned(bytes),
        vec![egui::InsertFontFamily {
            family: egui::FontFamily::Proportional,
            priority: egui::FontPriority::Lowest,
        }],
    ));
}

#[test]
fn toolbar_and_orthographic_camera() {
    let script = concat!(
        "import {screens} from '../../tests/parity/view/screen-oracle.mjs';",
        "console.log(JSON.stringify(screens()));"
    );
    let rows = std::process::Command::new("node")
        .args(["--input-type=module", "-e", script])
        .output()
        .unwrap();
    assert!(
        rows.status.success(),
        "{}",
        String::from_utf8_lossy(&rows.stderr)
    );
    let inputs = read_input(&rows.stdout).unwrap();
    let list = inputs.as_array().unwrap();
    assert_eq!(list.len(), Language::ALL.len());
    for row in list {
        let lang = row["locale"].as_str().unwrap();
        let panel = Panel::new(&row["input"], lang, row["tablet"].as_bool().unwrap()).unwrap();
        let dimension = |i: usize| row["input"]["viewport"][i].as_f64().unwrap() as f32;
        let size = vec2(dimension(0), dimension(1));
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            // egui_kittest wraps UiState in a frame with an 8 pt outer margin.
            .with_size(size + vec2(16., 16.))
            .build_ui_state(
                move |ui, p: &mut Panel| {
                    assert_eq!(ui.max_rect().size(), size);
                    p.ui(ui);
                },
                panel,
            );
        h.run_steps(5);
        let initial = h.state().screen().unwrap();
        assert_eq!(initial["labels"], row["labels"], "{lang}");
        for step in row["steps"].as_array().unwrap() {
            if let Some(n) = step["button"].as_u64() {
                let r = h.state().targets[n as usize];
                assert!(
                    r.left() >= 8.
                        && r.top() >= 8.
                        && r.right() <= size.x + 8.
                        && r.bottom() <= size.y + 8.
                );
                if row["tablet"] == true {
                    assert!(r.width() >= 43.999 && r.height() >= 44.);
                }
                let pos = r.center();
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
            } else {
                let output = h.state_mut().event(&step["event"]).unwrap();
                assert_eq!(output["accepted"], step["accepted"]);
            }
            h.run_steps(3);
            let screen = h.state().screen().unwrap();
            assert_eq!(screen["painted"], true, "{lang}");
            let state = &screen["state"];
            for key in ["draws", "changes"] {
                assert_eq!(state[key], step[key], "{lang} {key}");
            }
            for key in ["view", "pivot", "pixel"] {
                let actual = state[key].as_array().unwrap();
                let expected = step[key].as_array().unwrap();
                assert_eq!(actual.len(), expected.len());
                for (a, b) in actual.iter().zip(expected) {
                    let delta = (a.as_f64().unwrap() - b.as_f64().unwrap()).abs();
                    assert!(delta <= 1e-7, "{lang} {key}: {a} != {b}");
                }
            }
        }
    }
}
