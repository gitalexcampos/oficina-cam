//! Windows egui input probe. The oracle is read only by the comparator.
//! Every case starts from a fresh draft, including the 6.35 mm oracle.
#![cfg(target_os = "windows")]

#[path = "../examples/command_support/mod.rs"]
mod command_support;

use command_support::{fonts, CommandProbe};
use egui::{pos2, vec2, Event, Key, Modifiers, PointerButton};
use egui_kittest::Harness;
use std::{env, fs, path::PathBuf};

fn setup_fonts(ctx: &egui::Context) {
    let dir = PathBuf::from(env::var_os("WINDIR").expect("Windows directory")).join("Fonts");
    fonts(
        ctx,
        fs::read(dir.join("segoeui.ttf")).expect("Segoe UI"),
        fs::read(dir.join("segoeuib.ttf")).expect("Segoe UI Bold"),
    );
}

fn click_center(harness: &mut Harness<'_, CommandProbe>, [x, y, w, h]: [f32; 4]) {
    let pos = pos2(x + 0.5 * w, y + 0.5 * h);
    harness.input_mut().events.push(Event::PointerMoved(pos));
    for pressed in [true, false] {
        harness.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        harness.run_steps(2);
    }
}

#[test]
fn edit_tab_and_calculate() {
    let dir = PathBuf::from(env::var_os("OFICINA_UI_EVIDENCE").expect("OFICINA_UI_EVIDENCE"))
        .join("command");
    for (mode, width, height, touch, diameter, button) in [
        (
            "classic",
            1440,
            900,
            false,
            [1096., 374.6875, 159.5, 35.],
            [1091., 757.40625, 166.5, 32.],
        ),
        (
            "landscape",
            1024,
            768,
            true,
            [721., 335.1875, 140.5, 44.],
            [717., 614.40625, 146.5, 44.],
        ),
        (
            "portrait",
            768,
            1024,
            true,
            [465., 335.1875, 140.5, 44.],
            [461., 870.40625, 146.5, 44.],
        ),
    ] {
        let request = fs::read(dir.join(format!("{mode}.request"))).expect("Faceamento request");
        for (raw, canonical, oracle) in [
            ("6,5", "6.5", Some("draft")),
            ("1/4 in", "6.35", Some("edit")),
            ("1/0", "NaN", None),
        ] {
            let mut harness = Harness::builder()
                .with_size(vec2(width as f32, height as f32))
                .with_pixels_per_point(1.)
                .with_render_cursor(false)
                .with_context_setup(setup_fonts)
                .wgpu()
                .build_ui_state(
                    |ui, probe: &mut CommandProbe| probe.ui(ui),
                    CommandProbe::new(touch, request.clone()),
                );
            harness.run();
            click_center(&mut harness, diameter);
            assert_eq!(harness.state().state(), "4|2|Some(0)|idle", "{mode} {raw}");
            harness.key_press_modifiers(
                Modifiers {
                    ctrl: true,
                    command: true,
                    ..Modifiers::NONE
                },
                Key::A,
            );
            harness.run_steps(2);
            harness.input_mut().events.push(Event::Text(raw.into()));
            harness.run_steps(2);
            harness.key_press(Key::Tab);
            harness.run_steps(4);
            assert_eq!(
                harness.state().state(),
                format!("{canonical}|2|Some(1)|idle"),
                "{mode} {raw} after Tab"
            );
            assert!(
                harness.state().output().is_empty(),
                "{mode} {raw} before click"
            );

            // The full 6.5 mm viewport is the sole capture for each layout.
            if oracle == Some("draft") {
                let image = harness.render().expect("render the Windows command probe");
                assert_eq!(image.dimensions(), (width, height));
                image.save(dir.join(format!("windows-{mode}.png"))).unwrap();
            }

            click_center(&mut harness, button);
            let bytes = harness.state().output();
            if let Some(label) = oracle {
                assert_eq!(
                    harness.state().state(),
                    format!("{canonical}|2|None|ok"),
                    "{mode} {raw}"
                );
                let expected = fs::read(dir.join(format!("{mode}-{label}.oracle")))
                    .expect("captured Faceamento transfer");
                assert!(!expected.is_empty(), "{mode} {raw} empty oracle");
                assert_eq!(bytes.len(), expected.len(), "{mode} {raw} transfer length");
                if let Some(i) = bytes.iter().zip(&expected).position(|(a, b)| a != b) {
                    panic!(
                        "{mode} {raw} byte {i}: got {}, expected {}",
                        bytes[i], expected[i]
                    );
                }
            } else {
                assert_eq!(
                    harness.state().state(),
                    "NaN|2|None|Não foi possível calcular: Faceamento · Parâmetros devem ser números positivos até 1000000.",
                    "{mode} division by zero"
                );
                assert!(bytes.is_empty(), "{mode} rejected command emitted output");
            }
        }
    }
}
