//! CSS-sized region inspection controls driven through real egui key events.
#![cfg(all(target_os = "windows", feature = "detail-scene"))]
#[path = "../examples/region_support/mod.rs"]
mod region_support;
use egui::{pos2, vec2, Event, Key, Modifiers, PointerButton};
use egui_kittest::{
    wgpu::{create_render_state, default_wgpu_setup, WgpuTestRenderer},
    Harness,
};
use std::{
    env,
    fs::{self, File},
    io::Write,
    path::{Path, PathBuf},
};
fn save(path: &Path, data: &[u8]) {
    File::create_new(path).unwrap().write_all(data).unwrap();
}
fn encode(data: &[f64]) -> Vec<u8> {
    data.iter().flat_map(|n| n.to_le_bytes()).collect()
}

#[test]
fn select_inspection_window_and_quality() {
    let dir =
        PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").expect("isolated evidence directory"));
    let font = PathBuf::from(env::var_os("WINDIR").unwrap()).join("Fonts/segoeui.ttf");
    let preview = env::var_os("OFICINA_REGION_FRAME").is_some();
    let commands = env::var_os("OFICINA_REGION_COMMANDS").is_some();
    assert!(!commands || preview);
    let plunge = preview || env::var_os("OFICINA_REGION_PLUNGE").is_some();
    for mode in ["classic", "landscape", "portrait"] {
        for op in ["parallel", "face"] {
            if plunge && op == "face" {
                continue;
            }
            let renderer = create_render_state(
                default_wgpu_setup(),
                egui_wgpu::RendererOptions::PREDICTABLE,
            );
            assert_eq!(renderer.adapter.get_info().backend, wgpu::Backend::Dx12);
            let key = format!("{mode}-{op}");
            let bytes = fs::read(dir.join(format!("{key}.input"))).unwrap();
            assert_eq!(
                bytes.len(),
                if preview {
                    77 * 8
                } else if plunge {
                    52 * 8
                } else {
                    11 * 8
                }
            );
            let input: Vec<_> = bytes
                .chunks_exact(8)
                .map(|v| f64::from_le_bytes(v.try_into().unwrap()))
                .collect();
            let size = if preview {
                vec2(
                    (input[52] + if mode == "classic" { 360. } else { 316. }) as f32,
                    input[53].round() as f32,
                )
            } else {
                vec2(
                    input[8] as f32 + 16.,
                    if mode == "classic" { 146. } else { 160. },
                )
            };
            let face = fs::read(&font).unwrap();
            let local = |name: &str| {
                if preview {
                    fs::read(font.with_file_name(name)).unwrap()
                } else {
                    vec![]
                }
            };
            let tool = local("arial.ttf");
            let bold = local("arialbd.ttf");
            let semibold = local("seguisb.ttf");
            let model = region_support::Inspector::new(&input, &renderer);
            let mut h = Harness::builder()
                .with_size(size)
                .with_pixels_per_point(1.)
                .with_render_cursor(false)
                .with_context_setup(move |ctx| {
                    region_support::fonts(
                        ctx,
                        face.clone(),
                        tool.clone(),
                        bold.clone(),
                        semibold.clone(),
                    )
                })
                .renderer(WgpuTestRenderer::from_render_state(renderer))
                .build_ui_state(
                    |ui, model: &mut region_support::Inspector| model.draw(ui),
                    model,
                );
            h.run();
            for (stage, keys) in [
                ("advanced", &[][..]),
                ("enlarged", &[][..]),
                ("i1", &[Key::Tab, Key::ArrowDown][..]),
                ("reduced", &[][..]),
                ("whole", &[Key::ArrowUp][..]),
                ("standard", &[Key::Tab, Key::Home][..]),
                ("finish", &[Key::End][..]),
                ("detail", &[Key::ArrowUp][..]),
                ("toggle", &[][..]),
                ("restore", &[][..]),
                ("top", &[][..]),
                ("side", &[][..]),
                ("iso", &[][..]),
                ("fit", &[][..]),
            ] {
                let click = match stage {
                    "toggle" | "restore" => Some(if mode == "classic" { 3 } else { 0 }),
                    "iso" => Some(4),
                    "top" => Some(5),
                    "side" => Some(6),
                    "fit" => Some(7),
                    _ => None,
                };
                if commands && matches!(stage, "reduced" | "standard" | "finish" | "detail") {
                    continue;
                }
                if let Some(i) = click {
                    if !commands {
                        continue;
                    }
                    let offset = 2 + i * 4;
                    let [x, y, w, hgt]: [f64; 4] =
                        h.state().controls()[offset..offset + 4].try_into().unwrap();
                    assert!(w > 0. && hgt > 0.);
                    let pos = pos2((x + w / 2.) as f32, (y + hgt / 2.) as f32);
                    h.input_mut().events.push(Event::PointerMoved(pos));
                    h.run_steps(2);
                    for pressed in [true, false] {
                        h.input_mut().events.push(Event::PointerButton {
                            pos,
                            button: PointerButton::Primary,
                            pressed,
                            modifiers: Modifiers::NONE,
                        });
                        h.run_steps(2);
                    }
                    h.input_mut().events.push(Event::PointerMoved(pos2(1., 1.)));
                    h.run_steps(3);
                }
                if stage == "enlarged" || stage == "reduced" {
                    if !preview {
                        continue;
                    }
                    h.input_mut().events.push(Event::PointerMoved(pos2(
                        input[52] as f32 / 2.,
                        input[53] as f32 / 2.,
                    )));
                    h.run_steps(2);
                    h.input_mut().events.push(Event::MouseWheel {
                        unit: egui::MouseWheelUnit::Point,
                        phase: egui::TouchPhase::Move,
                        source: egui::MouseWheelSource::Unknown,
                        delta: vec2(0., if stage == "enlarged" { 120. } else { -60. }),
                        modifiers: Modifiers::NONE,
                    });
                    h.run_steps(3);
                }
                for &event in keys {
                    h.key_press(event);
                    h.run_steps(3);
                }
                h.run_steps(2);
                let model = h.state();
                let base = dir.join(format!("windows-{key}-{stage}"));
                if commands {
                    save(&base.with_extension("controls"), &encode(model.controls()));
                }
                let m = &model.metrics;
                println!(
                    "{key} {stage} fields {:?} grid {:?}",
                    &m[24..28],
                    &m[31..33]
                );
                save(&base.with_extension("metrics"), &encode(m));
                save(&base.with_extension("labels"), model.text.as_bytes());
                save(&base.with_extension("heights"), &encode(model.heights()));
                let mut file = File::create_new(base.with_extension("png")).unwrap();
                h.render()
                    .unwrap()
                    .write_to(&mut file, image::ImageFormat::Png)
                    .unwrap();
            }
            if op == "parallel" && env::var_os("OFICINA_REGION_POINTER").is_some() {
                let height = if mode == "classic" { 37. } else { 44. };
                let top = input[9] as f32 + 23. + height * 0.5;
                let region = pos2(size.x * 0.5, top);
                let quality = pos2(region.x, top + height + 33.);
                use Key::{ArrowDown, ArrowUp, Enter, Escape};
                enum Input {
                    Press(Key),
                    Click(egui::Pos2),
                }
                use Input::{Click, Press};
                let inputs = [
                    Click(region),
                    Press(Escape),
                    Click(region),
                    Press(ArrowDown),
                    Press(Enter),
                    Click(region),
                    Press(ArrowUp),
                    Press(Escape),
                    Click(quality),
                    Press(Escape),
                    Click(quality),
                    Press(ArrowDown),
                    Press(Enter),
                    Click(quality),
                    Press(ArrowUp),
                    Press(Escape),
                ];
                for (step, event) in inputs.into_iter().enumerate() {
                    match event {
                        Press(key) => h.key_press(key),
                        Click(pos) => {
                            h.input_mut().events.push(Event::PointerMoved(pos));
                            h.run_steps(2);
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
                    }
                    h.run_steps(5);
                    let state = h.state();
                    let path = dir.join(format!("windows-{mode}-popup-{step}"));
                    save(
                        &path.with_extension("popup"),
                        &encode(&state.pointer_snapshot()),
                    );
                    save(&path.with_extension("heights"), &encode(state.heights()));
                }
            }
        }
    }
}
