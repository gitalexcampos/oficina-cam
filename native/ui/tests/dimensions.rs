//! XYZ example with mouse, keyboard and focus in the real egui scene. Real egui input and
//! GPU readback. No calculation, save transport or machine output.
#![cfg(all(target_os = "windows", feature = "inspector-save"))]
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
        env::var_os("OFICINA_OVERLAYS")
            .map(|_| fs::read(dir.join("arialbd.ttf")).expect("Arial Bold")),
        cfg!(feature = "inspector-save")
            .then(|| fs::read(dir.join("seguisb.ttf")).expect("Segoe UI Semibold")),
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

use std::path::Path;
#[test]
fn viewport_size_group_and_toggle() {
    let base = PathBuf::from(env::var_os("OFICINA_UI_EVIDENCE").unwrap());
    let dir = base.join("size-egui");
    for (mode, width, height, touch) in [
        ("classic", 1440., 900., false),
        ("landscape", 1024., 768., true),
        ("portrait", 768., 1024., true),
    ] {
        use egui_kittest::wgpu::{create_render_state, default_wgpu_setup, WgpuTestRenderer};
        let state = create_render_state(
            default_wgpu_setup(),
            egui_wgpu::RendererOptions::PREDICTABLE,
        );
        let renderer = WgpuTestRenderer::from_render_state(state.clone());
        let input = |suffix: &str| {
            fs::read(base.join("typed-check").join(format!("{mode}.{suffix}"))).unwrap()
        };
        let mut setup = Some((state, input("view")));
        let mut probe = CommandProbe::new(touch, input("request"));
        let project =
            fs::read(base.join(format!("project-oracle/sample/{mode}-before.ofcam"))).unwrap();
        probe.set_project(&project).unwrap();
        let mut harness = Harness::builder()
            .with_size(vec2(width, height))
            .with_pixels_per_point(1.)
            .with_render_cursor(false)
            .with_context_setup(setup_fonts)
            .renderer(renderer)
            .build_ui_state(
                move |ui, probe: &mut CommandProbe| {
                    if let Some((state, view)) = setup.take() {
                        probe.attach(ui.ctx(), state, &view).unwrap();
                    }
                    probe.ui(ui);
                },
                probe,
            );
        harness.run();
        verify(&mut harness, mode, &dir);
    }
}

fn verify(h: &mut Harness<'_, CommandProbe>, mode: &str, dir: &Path) {
    let stages: &[&str] = if mode == "classic" {
        &["open", "group"]
    } else {
        &["start", "open", "group", "closed", "space", "enter"]
    };
    for stage in stages {
        let key = format!("{mode}-{stage}");
        let raw = fs::read_to_string(dir.join(format!("{key}.size"))).unwrap();
        let mut lines = raw.lines();
        let vector = |s: &str| {
            s.split(',')
                .map(|n| n.parse::<f32>().unwrap())
                .collect::<Vec<_>>()
        };
        match lines.next().unwrap() {
            "start" | "open" => {}
            "space" => h.key_press(Key::Space),
            "enter" => h.key_press(Key::Enter),
            point => click_center(h, vector(point).try_into().unwrap()),
        }
        h.run_steps(4);
        h.render()
            .unwrap()
            .save(dir.join(format!("windows-{key}.png")))
            .unwrap();
        assert_eq!(
            h.state().measures().as_slice(),
            vector(lines.next().unwrap()),
            "{key}"
        );
        assert_eq!(h.state().state(), "4|2|None|idle", "{key}");
        assert_eq!(h.state().draft_state(), [0; 3], "{key}");
        assert!(h.state().output().is_empty());
        assert!(h.state().added().unwrap().state.is_empty());
    }
}
