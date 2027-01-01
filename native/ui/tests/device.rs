#![cfg(all(feature = "client", target_os = "windows"))]
#[path = "../examples/device_support/mod.rs"]
#[allow(dead_code)]
mod device_support;
#[path = "../src/test_fonts.rs"]
mod test_fonts;
use device_support::Panel;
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
fn settings_actions_and_status_in_all_languages() {
    let script = concat!(
        "import {scenarios} from '../../tests/parity/device/oracle.mjs';",
        "import {panels} from '../../tests/parity/device/panel.mjs';",
        "console.log(JSON.stringify(await panels(await scenarios())));"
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
        let lang = row["code"].as_str().unwrap();
        let panel = Panel::new(&row["input"], lang).unwrap();
        let size = vec2(860., 600.);
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(size)
            .build_ui_state(|ui, p: &mut Panel| p.ui(ui), panel);
        h.run_steps(5);
        let mut credits = false;
        let mut licenses = 0;
        for step in row["steps"].as_array().unwrap() {
            let key = step["key"].as_str().unwrap();
            match key {
                "initial" => (),
                "start" | "opened" | "created" | "move" => {
                    h.state_mut().event(&step["key"]).unwrap();
                }
                _ => {
                    let pos = h.state().target(key).expect("target on screen");
                    assert!(pos.x >= 0. && pos.y >= 0. && pos.x < size.x && pos.y < size.y);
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
                    if key == "credits" {
                        credits = !credits;
                    }
                    if key == "license" {
                        licenses += 1;
                    }
                }
            }
            h.run_steps(3);
            let screen = h.state().screen();
            let state = &step["expected"];
            let actual = screen["snapshot"].as_object().unwrap();
            let expected = state.as_object().unwrap();
            assert_eq!(actual.len(), expected.len());
            for (field, value) in expected {
                // JavaScript serializes integral delays without a fractional part.
                let got = actual.get(field).unwrap();
                if field == "timeout" && value.is_number() {
                    assert_eq!(got.as_f64(), value.as_f64(), "{lang} {key} {field}");
                } else {
                    assert_eq!(got, value, "{lang} {key} {field}");
                }
            }
            assert_eq!(screen["text"], step["text"], "{lang} {key}");
            if state["manual"] == true {
                assert_eq!(screen["notice"], row["labels"][3], "{lang} {key}");
            } else {
                assert!(screen["notice"].is_null());
            }
            assert_eq!(screen["labels"], row["labels"], "{lang}");
            assert_eq!(screen["credits"], credits);
            assert_eq!(screen["licenses"], licenses);
            let busy = matches!(state["state"].as_str(), Some("connected" | "connecting"));
            for (id, active) in [
                ("auto", true),
                ("credits", true),
                ("license", credits),
                ("connect", !busy),
                ("disconnect", busy),
            ] {
                assert_eq!(h.state().target(id).is_some(), active, "{lang} {key} {id}");
            }
        }
        assert_eq!(licenses, 1);
        let messages = row["announcements"].as_array().unwrap();
        assert_eq!(messages.len(), 12);
        for sample in messages {
            h.state_mut().event(&sample["request"]).unwrap();
            h.run_steps(3);
            let screen = h.state().screen();
            assert_eq!(screen["text"], sample["text"], "{lang}");
            assert_eq!(screen["notice"], sample["notice"], "{lang}");
        }
    }
}
