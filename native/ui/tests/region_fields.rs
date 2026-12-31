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
    let plunge = env::var_os("OFICINA_REGION_PLUNGE").is_some();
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
            assert_eq!(bytes.len(), if plunge { 52 * 8 } else { 11 * 8 });
            let input: Vec<_> = bytes
                .chunks_exact(8)
                .map(|v| f64::from_le_bytes(v.try_into().unwrap()))
                .collect();
            let size = vec2(
                input[8] as f32 + 16.,
                if mode == "classic" { 146. } else { 160. },
            );
            let face = fs::read(&font).unwrap();
            let mut h = Harness::builder()
                .with_size(size)
                .with_pixels_per_point(1.)
                .with_render_cursor(false)
                .with_context_setup(move |ctx| region_support::fonts(ctx, face.clone()))
                .renderer(WgpuTestRenderer::from_render_state(renderer))
                .build_ui_state(
                    |ui, model: &mut region_support::Inspector| model.draw(ui),
                    region_support::Inspector::new(&input),
                );
            h.run();
            for (stage, keys) in [
                ("advanced", &[][..]),
                ("i1", &[Key::Tab, Key::ArrowDown][..]),
                ("whole", &[Key::ArrowUp][..]),
                ("standard", &[Key::Tab, Key::Home][..]),
                ("finish", &[Key::End][..]),
                ("detail", &[Key::ArrowUp][..]),
            ] {
                for &event in keys {
                    h.key_press(event);
                    h.run_steps(3);
                }
                h.run_steps(2);
                let model = h.state();
                let base = dir.join(format!("windows-{key}-{stage}"));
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
