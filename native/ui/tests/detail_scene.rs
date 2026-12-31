//! Offscreen viewport only. The complete user interface is not under test.
#![cfg(all(target_os = "windows", feature = "detail-scene"))]
#[path = "../examples/detail_support/mod.rs"]
mod detail_support;

use detail_support::Scene;
use egui::vec2;
use egui_kittest::{
    wgpu::{create_render_state, default_wgpu_setup, WgpuTestRenderer},
    Harness,
};
use std::{env, fs, path::PathBuf};

fn save(path: PathBuf, values: &[f64]) {
    let data: Vec<u8> = values.iter().flat_map(|x| x.to_le_bytes()).collect();
    assert!(!path.exists());
    fs::write(path, data).unwrap();
}

#[test]
fn measured_viewports() {
    let dir = PathBuf::from(env::var_os("OFICINA_DETAIL_SCENE").expect("isolated test directory"));
    for mode in ["classic", "landscape", "portrait"] {
        for route in ["face", "parallel"] {
            let name = format!("{mode}-{route}");
            let data = fs::read(dir.join(format!("{name}.input"))).unwrap();
            let v: Vec<_> = data
                .chunks_exact(8)
                .map(|x| f64::from_le_bytes(x.try_into().unwrap()))
                .collect();
            let size = vec2(v[13].ceil() as f32, v[14].ceil() as f32);
            let state = create_render_state(
                default_wgpu_setup(),
                egui_wgpu::RendererOptions::PREDICTABLE,
            );
            println!("wgpu {:?}", state.adapter.get_info().backend);
            let renderer = WgpuTestRenderer::from_render_state(state.clone());
            let mut harness = Harness::builder()
                .with_size(size)
                .with_pixels_per_point(1.)
                .with_render_cursor(false)
                .renderer(renderer)
                .build_ui_state(
                    move |ui, layer: &mut Option<Scene>| {
                        layer
                            .get_or_insert_with(|| Scene::prepare(ui.ctx(), &state, &v))
                            .paint(ui.ctx());
                    },
                    None,
                );
            harness.run();
            let scene = harness.state().as_ref().unwrap();
            let base = dir.join(format!("windows-{name}"));
            save(base.with_extension("trace"), &scene.trace());
            save(
                base.with_extension("heights"),
                scene.playback.material().heights(),
            );
            save(base.with_extension("metrics"), &scene.metrics());
            assert!(!base.with_extension("png").exists());
            harness
                .render()
                .unwrap()
                .save(base.with_extension("png"))
                .unwrap();
        }
    }
}
