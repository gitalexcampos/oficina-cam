//! Windows reference, real egui + wgpu renderer. Only the two ported controls are exported.
use egui::{
    pos2, vec2, Event, FontData, FontDefinitions, FontFamily, Key, Modifiers, PointerButton, Rect,
};
use egui_kittest::Harness;
use oficina_ui::{tablet_layout, FacingEditor, Preference, RowResponse};
use std::{env, fs, path::PathBuf};

struct Case {
    tool: FacingEditor,
    response: Option<RowResponse>,
}

fn font(ctx: &egui::Context) {
    let mut fonts = FontDefinitions::empty();
    let path = PathBuf::from(env::var_os("WINDIR").unwrap()).join("Fonts/segoeui.ttf");
    fonts.font_data.insert(
        "Segoe UI".into(),
        FontData::from_owned(fs::read(path).unwrap()).into(),
    );
    for family in [FontFamily::Proportional, FontFamily::Monospace] {
        fonts.families.insert(family, vec!["Segoe UI".into()]);
    }
    ctx.set_fonts(fonts);
}

#[test]
#[cfg(target_os = "windows")]
fn edit_and_tab() {
    for (mode, width, height, touch, top, left, y, w, h) in [
        (
            "classic", 1440, 900, false, 351.6875, 1096., 374.6875, 159.5, 35.,
        ),
        (
            "landscape",
            1024,
            768,
            true,
            313.,
            721.,
            335.1875,
            140.5,
            44.,
        ),
        (
            "portrait", 768, 1024, true, 313., 465., 335.1875, 140.5, 44.,
        ),
    ] {
        let layout = tablet_layout(touch, width, height, Preference::Auto);
        let (panel, pad) = if layout.active {
            (layout.editor as f32, 12.)
        } else {
            (360., 15.)
        };
        let grid = Rect::from_min_size(
            pos2(width as f32 - panel + 1. + pad, top),
            vec2(panel - 2. * pad - 1., y + h - top),
        );
        let state = Case {
            tool: FacingEditor::metric_face(oficina_parity::cam::cutting::CuttingFields {
                diameter: "4".into(),
                flutes: "2".into(),
                feed: "1800".into(),
                rpm: "15000".into(),
                ..Default::default()
            }),
            response: None,
        };
        let mut harness = Harness::builder()
            .with_size(vec2(width as f32, height as f32))
            .with_pixels_per_point(1.)
            .with_render_cursor(false)
            .with_context_setup(font)
            .wgpu()
            .build_ui_state(
                |ui, case: &mut Case| {
                    case.response = Some(oficina_ui::tool_row(
                        &mut case.tool,
                        ui,
                        grid,
                        layout.active,
                        ["Diâmetro · mm", "Número de cortes"],
                    ));
                },
                state,
            );
        harness.run();
        let pos = pos2(left + w * 0.5, y + h * 0.5);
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
        assert_eq!(harness.state().response.as_ref().unwrap().focus, Some(0));
        harness.key_press_modifiers(
            Modifiers {
                ctrl: true,
                command: true,
                ..Modifiers::NONE
            },
            Key::A,
        );
        harness.run_steps(2);
        harness.input_mut().events.push(Event::Text("6,5".into()));
        harness.run_steps(2);
        assert_eq!(harness.state().tool.diameter().number(), 6.5);
        harness.key_press(Key::Tab);
        harness.run_steps(4);
        let resp = harness.state().response.as_ref().unwrap();
        eprintln!("{mode} {:?} {:?}", resp.focus, resp.boxes);
        assert_eq!(resp.focus, Some(1));
        assert_eq!(harness.state().tool.diameter().presentation_pt_br(), "6,5");
        assert_eq!(harness.state().tool.values().flutes, "2");
        assert_eq!(harness.state().tool.values().vc, "306.305283725");
        assert_eq!(harness.state().tool.values().tooth, "0.06");
        assert_eq!(harness.state().tool.values().feed, "1800");
        for (i, rect) in resp.boxes.iter().enumerate() {
            let expected = Rect::from_min_size(pos2(left + (w + 10.) * i as f32, y), vec2(w, h));
            for d in [rect.min - expected.min, rect.max - expected.max] {
                assert!(
                    d.x.abs() <= 0.5 && d.y.abs() <= 0.5,
                    "{rect:?} vs {expected:?}"
                );
            }
        }
        if let Some(root) = env::var_os("OFICINA_UI_EVIDENCE") {
            let root = PathBuf::from(root);
            let folder = root.join("comparison");
            fs::create_dir_all(&folder).unwrap();
            let native = harness.render().unwrap();
            let reference = image::open(root.join(format!("ref-{mode}/05-tab-3.png")))
                .unwrap()
                .to_rgba8();
            assert_eq!(native.dimensions(), (width, height));
            assert_eq!(reference.dimensions(), native.dimensions());
            let x = left as u32 - 6;
            let y0 = top.round() as u32 - 6;
            let mut images = vec![];
            for (name, img) in [("main", reference), ("rust", native)] {
                let crop = image::imageops::crop_imm(
                    &img,
                    x,
                    y0,
                    grid.width() as u32 + 12,
                    (y + h).round() as u32 + 6 - y0,
                )
                .to_image();
                crop.save(folder.join(format!("{mode}-{name}.png")))
                    .unwrap();
                images.push(crop);
            }
            let mut count = 0;
            let mut large = 0;
            for (a, b) in images[0].pixels().zip(images[1].pixels()) {
                if a != b {
                    count += 1;
                }
                if (0..3).any(|i| a[i].abs_diff(b[i]) > 16) {
                    large += 1;
                }
            }
            println!(
                "{mode} n={} different={count} gt16={large}",
                images[0].width() * images[0].height()
            );
        }
        // The Tab destination really is editable, including automatic selection.
        harness.input_mut().events.push(Event::Text("3".into()));
        harness.run_steps(2);
        assert_eq!(harness.state().tool.values().flutes, "3");
        assert_eq!(harness.state().tool.values().feed, "2700");
        harness.key_press(Key::ArrowDown);
        harness.run_steps(2);
        assert_eq!(harness.state().tool.values().feed, "1800");
        for (raw, canonical, speed) in [
            ("1/0", "NaN", ""),
            ("1/4 in", "6.35", "299.236700254"),
            ("0", "0", ""),
            ("6.5", "6.5", "306.305283725"),
        ] {
            harness.key_press_modifiers(
                Modifiers {
                    shift: true,
                    ..Modifiers::NONE
                },
                Key::Tab,
            );
            harness.run_steps(3);
            assert_eq!(harness.state().response.as_ref().unwrap().focus, Some(0));
            harness.input_mut().events.push(Event::Text(raw.into()));
            harness.run_steps(2);
            if raw == "1/4 in" {
                harness.key_press(Key::ArrowUp);
                harness.run_steps(2);
                assert_eq!(harness.state().tool.diameter().canonical(), "6.45");
                harness.key_press(Key::ArrowDown);
                harness.run_steps(2);
            }
            harness.key_press(Key::Tab);
            harness.run_steps(3);
            let row = &harness.state().tool;
            assert_eq!(row.values().diameter, canonical);
            assert_eq!(row.values().vc, speed);
            assert_eq!(row.diameter().validity().custom_error, raw == "1/0");
            assert_eq!(row.diameter().validity().range_underflow, raw == "0");
            assert_eq!(row.diameter().validity().step_mismatch, raw == "1/4 in");
        }
    }
}
