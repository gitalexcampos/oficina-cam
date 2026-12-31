//! Windows offscreen counterpart of tests/parity/detail-timeline.cjs.
//! Real egui input in three viewport layouts. Never resume from a collision.
#![cfg(all(target_os = "windows", feature = "detail-scene"))]
// The other probe consumes the trace and font adapters in this shared module.
#[allow(dead_code, unused_imports)]
#[path = "../examples/detail_support/mod.rs"]
mod detail_support;

use detail_support::timeline::{fonts, Player};
use egui::{pos2, vec2, Event, Key, Modifiers, PointerButton, Pos2};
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

type Timeline<'a> = Harness<'a, Option<Player>>;

// Order of the first 9 rectangles in Player::snapshot and the DOM oracle.
const HANDLE: usize = 1;
const RESTORE: usize = 2;
const RESET: usize = 3;

fn setup_fonts(ctx: &egui::Context) {
    let dir = PathBuf::from(env::var_os("WINDIR").unwrap()).join("Fonts");
    let names = [
        "arial", "arialbd", "seguisb", "segoeui", "seguisym", "consola", "consolab", "segoeuib",
        "timesbd",
    ];
    let files = names.map(|name| fs::read(dir.join(format!("{name}.ttf"))).expect("timeline font"));
    fonts(ctx, Vec::from(files));
}

fn center(h: &Timeline<'_>, index: usize) -> Pos2 {
    let values = h.state().as_ref().unwrap().snapshot();
    let [x, y, w, height]: [f64; 4] = values[4 * index..4 * index + 4].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    pos2((x + w / 2.) as f32, (y + height / 2.) as f32)
}

fn pointer(h: &mut Timeline<'_>, pos: Pos2, pressed: bool) {
    h.input_mut().events.push(Event::PointerButton {
        pos,
        button: PointerButton::Primary,
        pressed,
        modifiers: Modifiers::NONE,
    });
    h.run_steps(2);
}

fn move_to(h: &mut Timeline<'_>, pos: Pos2) {
    h.input_mut().events.push(Event::PointerMoved(pos));
    h.run_steps(2);
}

fn click(h: &mut Timeline<'_>, index: usize) {
    let pos = center(h, index);
    move_to(h, pos);
    pointer(h, pos, true);
    pointer(h, pos, false);
}

fn drag(h: &mut Timeline<'_>) {
    let pos = center(h, HANDLE);
    let start = pos2(pos.x.floor(), pos.y.floor());
    let delta = vec2(62., -95.);
    move_to(h, start);
    pointer(h, start, true);
    for step in 1..=5 {
        move_to(h, start + delta * (step as f32 / 5.));
    }
    pointer(h, start + delta, false);
}

fn save_words(path: PathBuf, values: &[f64]) {
    let bytes: Vec<_> = values.iter().flat_map(|v| v.to_le_bytes()).collect();
    File::create_new(path).unwrap().write_all(&bytes).unwrap();
}

fn record(h: &mut Timeline<'_>, dir: &Path, mode: &str, state: &str) -> Vec<f64> {
    h.run_steps(2);
    let player = h.state().as_ref().unwrap();
    let range = dir.parent().unwrap().ends_with("detail-range");
    let values = if range {
        player.range()
    } else {
        player.snapshot()
    };
    assert!(values.len() >= 9 * 4);
    assert!(values[..36].iter().all(|x| x.is_finite()));
    let base = dir.join(format!("windows-{mode}-{state}"));
    save_words(base.with_extension("metrics"), &values);
    if range {
        File::create_new(base.with_extension("labels"))
            .unwrap()
            .write_all(player.labels().as_bytes())
            .unwrap();
    }
    if matches!(
        state,
        "pause" | "drag" | "reset" | "middle" | "back" | "dwell" | "hit"
    ) {
        save_words(base.with_extension("heights"), player.heights());
        let image = h.render().unwrap();
        let mut file = File::create_new(base.with_extension("png")).unwrap();
        image.write_to(&mut file, image::ImageFormat::Png).unwrap();
    }
    values
}

fn exercise(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let paused = record(h, dir, mode, "pause");
    let material = h.state().as_ref().unwrap().heights().to_vec();
    let (x, y) = (paused[0], paused[1]);
    click(h, HANDLE);
    h.key_press(Key::ArrowUp);
    let up = record(h, dir, mode, "up");
    h.key_press_modifiers(Modifiers::SHIFT, Key::ArrowLeft);
    let left = record(h, dir, mode, "left");
    h.key_press(Key::Home);
    let home = record(h, dir, mode, "home");
    drag(h);
    let dragged = record(h, dir, mode, "drag");
    click(h, RESTORE);
    let restored = record(h, dir, mode, "restore");
    assert!(h.state().as_ref().unwrap().heights() == material.as_slice());
    click(h, RESET);
    let reset = record(h, dir, mode, "reset");

    // The portrait player already spans the entire width between margins.
    let fixed_x = mode == "portrait";
    assert_eq!(up[..2], [x, y - 10.]);
    assert_eq!(left[..2], [if fixed_x { x } else { x - 40. }, y - 10.]);
    assert_eq!(home[..4], paused[..4]);
    assert_eq!(dragged[..2], [if fixed_x { x } else { x + 62. }, y - 95.]);
    assert_eq!(restored[..4], paused[..4]);
    assert!(reset[3] < paused[3]);
    assert!(h.state().as_ref().unwrap().heights() != material.as_slice());
}

#[test]
fn timeline_handle_keys_drag_restore_and_reset() {
    let dir = PathBuf::from(env::var_os("OFICINA_DETAIL_SCENE").expect("isolated test directory"));
    for mode in ["classic", "landscape", "portrait"] {
        let bytes = fs::read(dir.join(format!("{mode}-parallel.input"))).unwrap();
        assert_eq!(bytes.len() % 8, 0);
        let input: Vec<_> = bytes
            .chunks_exact(8)
            .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
            .collect();
        let size = vec2(input[13].ceil() as f32, input[14].ceil() as f32);
        let tablet = mode != "classic";
        let state = create_render_state(
            default_wgpu_setup(),
            egui_wgpu::RendererOptions::PREDICTABLE,
        );
        assert_eq!(state.adapter.get_info().backend, wgpu::Backend::Dx12);
        let renderer = WgpuTestRenderer::from_render_state(state.clone());
        let mut h = Harness::builder()
            .with_context_setup(setup_fonts)
            .with_size(size)
            .with_pixels_per_point(1.)
            .with_render_cursor(false)
            .renderer(renderer)
            .build_ui_state(
                move |ui, player: &mut Option<Player>| {
                    player
                        .get_or_insert_with(|| Player::new(ui.ctx(), &state, &input, tablet))
                        .ui(ui);
                },
                None,
            );
        h.run();
        if dir.parent().unwrap().ends_with("detail-manual") {
            manual::exercise_manual(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-play") {
            play::exercise_play(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-cube") {
            cube::exercise_cube(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-legend") {
            legend::exercise_legend(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-panel") {
            panel::exercise_panel(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-camera") {
            exercise_camera(&mut h, &dir, mode);
        } else if dir.parent().unwrap().ends_with("detail-range") {
            exercise_range(&mut h, &dir, mode);
        } else {
            exercise(&mut h, &dir, mode);
        }
    }
}
fn exercise_range(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let initial = record(h, dir, mode, "pause");
    click(h, 7);
    let mid = record(h, dir, mode, "middle");
    assert_eq!(mid[37..42], initial[37..42]);
    click(h, 7);
    record(h, dir, mode, "mouse");
    for (key, state) in [
        (Key::End, "end"),
        (Key::ArrowLeft, "back"),
        (Key::ArrowRight, "partial"),
        (Key::Home, "zero"),
        (Key::ArrowRight, "dwell"),
        (Key::PageUp, "forward"),
        (Key::PageDown, "start"),
        (Key::End, "hit"),
    ] {
        h.key_press(key);
        let v = record(h, dir, mode, state);
        assert_eq!(v[36], 4., "slider focus");
        if state == "hit" {
            assert_eq!(v[38..42], initial[38..42]);
        }
    }
}
fn exercise_camera(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let material = h.state().as_ref().unwrap().heights().to_vec();
    for (name, index) in [
        ("pause", None),
        ("topview", Some(1)),
        ("sideview", Some(2)),
        ("iso", Some(0)),
        ("fit", Some(3)),
    ] {
        if let Some(i) = index {
            let v = h.state().as_ref().unwrap().camera();
            let [x, y, w, height]: [f64; 4] = v[4 * i..4 * i + 4].try_into().unwrap();
            let point = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
            move_to(h, point);
            pointer(h, point, true);
            pointer(h, point, false);
            h.run_steps(2);
        }
        let player = h.state().as_ref().unwrap();
        assert!(player.heights() == material.as_slice());
        let base = dir.join(format!("windows-{mode}-{name}"));
        save_words(base.with_extension("metrics"), &player.camera());
        if index.is_none() {
            save_words(base.with_extension("heights"), player.heights());
        }
        let mut file = File::create_new(base.with_extension("png")).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut file, image::ImageFormat::Png)
            .unwrap();
    }
}

#[path = "timeline/cube.rs"]
mod cube;
#[path = "timeline/legend.rs"]
mod legend;
#[path = "timeline/manual.rs"]
mod manual;
#[path = "timeline/panel.rs"]
mod panel;
#[path = "timeline/play.rs"]
mod play;
