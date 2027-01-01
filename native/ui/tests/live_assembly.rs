//! Windows DX12 counterpart of region-live.cjs and region-stop.cjs.
//! Only the bounded resume exercise can acknowledge the first collision.
#![cfg(all(target_os = "windows", feature = "detail-scene"))]
#[allow(dead_code, unused_imports)]
#[path = "../examples/detail_support/mod.rs"]
mod detail_support;
#[path = "live_assembly/drag.rs"]
mod drag;
#[path = "live_assembly/orbit.rs"]
mod orbit;
#[path = "live_assembly/origin.rs"]
mod origin;
#[path = "live_assembly/playing.rs"]
mod playing;
#[path = "live_assembly/resume.rs"]
mod resume;
#[path = "live_assembly/stop_quality.rs"]
mod stop_quality;
#[path = "live_assembly/stop_switch.rs"]
mod stop_switch;
#[path = "live_assembly/focus.rs"]
mod view_focus;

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

type Live<'a> = Harness<'a, Option<Player>>;

fn setup_fonts(ctx: &egui::Context) {
    let dir = PathBuf::from(env::var_os("WINDIR").unwrap()).join("Fonts");
    let names = [
        "arial", "arialbd", "seguisb", "segoeui", "seguisym", "consola", "consolab", "segoeuib",
        "timesbd",
    ];
    let files = names.map(|name| fs::read(dir.join(format!("{name}.ttf"))).expect("timeline font"));
    fonts(ctx, Vec::from(files));
}

fn metrics(h: &Live<'_>) -> Vec<f64> {
    let m = h.state().as_ref().unwrap().live_metrics();
    assert_eq!(m.len(), 102);
    assert_eq!(m[89], 0., "no playback during a direct seek");
    m
}

fn save(h: &mut Live<'_>, dir: &Path, mode: &str, state: &str) -> Vec<f64> {
    let image = h.render().expect("read back completed DX12 frame");
    let m = metrics(h);
    let player = h.state().as_ref().unwrap();
    let output =
        |ext: &str| File::create_new(dir.join(format!("{mode}-{state}.native.{ext}"))).unwrap();
    if [
        "OFICINA_LIVE_ORBIT",
        "OFICINA_LIVE_DRAG",
        "OFICINA_LIVE_FOCUS",
    ]
    .iter()
    .any(|name| env::var_os(name).is_some())
    {
        let cube = player.cube();
        writeln!(output("cube"), "{} {}", cube[8], cube[9]).unwrap();
    }
    let words = m.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
    writeln!(output("txt"), "{words}\n{}", player.labels()).unwrap();
    assert_eq!(player.heights().len(), (m[86] * m[87]) as usize);
    let heights: Vec<u8> = player
        .heights()
        .iter()
        .flat_map(|v| v.to_le_bytes())
        .collect();
    output("bin").write_all(&heights).unwrap();
    image
        .write_to(&mut output("png"), image::ImageFormat::Png)
        .unwrap();
    println!(
        "{mode} {state}: progress {}, grid {}x{}, t={}",
        m[40], m[86], m[87], m[39]
    );
    m
}

fn move_to(h: &mut Live<'_>, pos: Pos2) {
    h.input_mut().events.push(Event::PointerMoved(pos));
    h.run_steps(2);
}

fn reset(h: &mut Live<'_>, park: Pos2) {
    let m = metrics(h);
    let [x, y, w, height]: [f64; 4] = m[12..16].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    move_to(h, pos);
    for pressed in [true, false] {
        h.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        h.run_steps(2);
    }
    move_to(h, park);
    let after = metrics(h);
    assert_eq!(after[36], 3.);
    assert_eq!(after[37], m[37] + 1.);
    assert_eq!(after[38..42], [0.; 4]);
    assert_eq!(after[88], 0.);
    assert!(h
        .state()
        .as_ref()
        .unwrap()
        .heights()
        .iter()
        .all(|z| *z == 0.));
}

// (metric, focus code) in the timeline and inspector respectively.
const PROGRESS: (usize, f64) = (36, 4.);
const REGION: (usize, f64) = (83, 1.);
const QUALITY: (usize, f64) = (83, 2.);

fn focus(h: &mut Live<'_>, (field, code): (usize, f64), reverse: bool) {
    let before = metrics(h);
    assert_eq!(
        before[88], 0.,
        "reset is the only input allowed after a stop"
    );
    for _ in 0..40 {
        let m = metrics(h);
        assert_eq!(m[37..42], before[37..42], "Tab must not seek");
        if m[field] == code {
            return;
        }
        if reverse {
            h.key_press_modifiers(Modifiers::SHIFT, Key::Tab);
        } else {
            h.key_press(Key::Tab);
        }
        h.run_steps(2);
    }
    panic!("unreachable Tab stop at metric {field} with code {code}");
}

fn key(h: &mut Live<'_>, k: Key) {
    assert_eq!(metrics(h)[88], 0., "no keyboard input after a stop");
    h.key_press(k);
    h.run_steps(3);
}

fn live(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    move_to(h, park);
    let orbit = env::var_os("OFICINA_LIVE_ORBIT").is_some();
    let drag = env::var_os("OFICINA_LIVE_DRAG").is_some();
    let origin = if orbit || drag {
        metrics(h)
    } else {
        save(h, dir, mode, "origin")
    };
    assert_eq!(origin[37..42], [1., 0., 0., 0., 0.]);
    assert_eq!(origin[84..89], [1., 0., 288., 288., 0.]);
    focus(h, PROGRESS, false);
    for step in 1..=18 {
        key(h, Key::ArrowRight);
        let m = metrics(h);
        assert_eq!(m[40], f64::from(step));
        assert_eq!(m[88], 0.);
    }
    let advance = save(h, dir, mode, "advance");
    assert_eq!(advance[37], 2.);
    assert!(advance[38] > 0. && advance[48] < 0.);
    if drag {
        drag::run(h, dir, mode, park);
        return;
    }
    if orbit {
        orbit::run(h, dir, mode, park);
        return;
    }
    focus(h, REGION, false);
    key(h, Key::ArrowDown);
    let part = save(h, dir, mode, "i1");
    assert_eq!(part[83..89], [1., 1., 1., 576., 576., 0.]);
    assert_eq!(part[39..41], advance[39..41]);
    assert_eq!(part[45..49], advance[45..49]);

    focus(h, PROGRESS, true);
    key(h, Key::ArrowRight);
    let step = save(h, dir, mode, "step");
    assert_eq!([step[37], step[40]], [3., 19.]);
    focus(h, REGION, false);
    key(h, Key::ArrowUp);
    let whole = save(h, dir, mode, "whole");
    assert_eq!(whole[83..89], [1., 1., 0., 288., 288., 0.]);
    assert_eq!(whole[37], 2.);
    assert_eq!(whole[45..49], step[45..49]);
    focus(h, QUALITY, false);
    for (command, name, quality, side) in [
        (Key::Home, "fast", 0., 100.),
        (Key::End, "fine", 2., 576.),
        (Key::ArrowUp, "detail", 1., 288.),
    ] {
        key(h, command);
        let m = save(h, dir, mode, name);
        assert_eq!(m[83..89], [2., quality, 0., side, side, 0.]);
        assert_eq!(m[39..41], step[39..41]);
        assert_eq!(m[45..49], step[45..49]);
        assert_eq!(m[37], 2.);
    }
    reset(h, park);
    save(h, dir, mode, "reset");
}

fn stops(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    let mut times = Vec::new();
    for (command, name, quality, side) in [
        (Key::Home, "stop-standard", 0., 100.),
        (Key::ArrowDown, "stop-detail", 1., 288.),
        (Key::End, "stop-finish", 2., 576.),
        (Key::ArrowUp, "stop-i1", 1., 576.),
    ] {
        focus(h, QUALITY, false);
        key(h, command);
        let part = name == "stop-i1";
        if part {
            focus(h, REGION, true);
            key(h, Key::ArrowDown);
        }
        let before = metrics(h);
        assert_eq!(before[37..42], [1., 0., 0., 0., 0.]);
        assert_eq!(before[84..89], [quality, f64::from(part), side, side, 0.]);
        focus(h, PROGRESS, true);
        key(h, Key::End);
        let m = save(h, dir, mode, name);
        assert_eq!(m[84..88], before[84..88]);
        assert_eq!(
            [m[36], m[37], m[41], m[44], m[45], m[88]],
            [4., 3., 1., 1000., 2., 1.]
        );
        assert!(m[38] > 0. && m[39] > 7.470891010582769 && m[39] < 7.5366689552894925);
        assert!(m[40] < 1000.);
        assert!(m[96] > 0. && m[96] < 1.);
        assert_eq!(m[97], 0.);
        times.push(m[39]);
        if !part {
            reset(h, park);
        }
    }
    assert!(times[0] > times[1] && times[1] > times[2]);
    assert_eq!(times[2], times[3]);
}

#[test]
fn live_assembly_switch_and_first_stops() {
    let dir =
        PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").expect("isolated evidence folder"));
    let scenarios = [
        "OFICINA_LIVE_ORBIT",
        "OFICINA_LIVE_DRAG",
        "OFICINA_LIVE_PLAYING",
        "OFICINA_LIVE_FOCUS",
        "OFICINA_LIVE_RESUME",
        "OFICINA_LIVE_STOP_QUALITY",
        "OFICINA_LIVE_STOP_SWITCH",
        "OFICINA_LIVE_PICKER",
    ];
    assert!(
        scenarios
            .iter()
            .filter(|name| env::var_os(name).is_some())
            .count()
            <= 1
    );
    let only = env::var("OFICINA_ONLY").ok();
    let mut ran = false;
    for mode in ["classic", "landscape", "portrait"] {
        if only.as_deref().is_some_and(|name| name != mode) {
            continue;
        }
        ran = true;
        let source = fs::read_to_string(dir.join(format!("{mode}.input"))).unwrap();
        let input: Vec<f64> = source
            .split_whitespace()
            .map(|w| w.parse().unwrap())
            .collect();
        assert_eq!(input[0], 5.);
        let tablet = mode != "classic";
        let width = input[13].round() as f32;
        let height = input[14].round() as f32;
        let reopen = matches!(
            env::var("OFICINA_LIVE_PICKER").as_deref(),
            Ok("reopen" | "editor-legend" | "editor-empty" | "editor-empty-input")
        );
        let full = !tablet
            && matches!(
                env::var("OFICINA_LIVE_PICKER").as_deref(),
                Ok("classic-tree"
                    | "machine"
                    | "machine-finish"
                    | "exit"
                    | "editor-zero"
                    | "reopen"
                    | "editor-legend"
                    | "editor-empty"
                    | "editor-empty-input")
            );
        let empty = matches!(
            env::var("OFICINA_LIVE_PICKER").as_deref(),
            Ok("editor-empty" | "editor-empty-input")
        );
        let mut size = if reopen {
            if tablet {
                vec2(width + 316., height + 56.)
            } else {
                vec2(width + 620., height + 117.)
            }
        } else if full {
            vec2(width + 260. + 360., height + 35.)
        } else {
            vec2(width + if tablet { 316. } else { 360. }, height)
        };
        if empty {
            size.y += if tablet { 30. } else { 29. };
        }
        let park = pos2(width / 2., height / 2.);
        let state = create_render_state(
            default_wgpu_setup(),
            egui_wgpu::RendererOptions::PREDICTABLE,
        );
        assert_eq!(state.adapter.get_info().backend, wgpu::Backend::Dx12);
        let renderer = WgpuTestRenderer::from_render_state(state.clone());
        let origin = env::var_os("OFICINA_LIVE_PICKER").is_some().then(|| {
            std::rc::Rc::new(std::cell::RefCell::new({
                let mut probe = detail_support::timeline::origin::Probe::default();
                if reopen {
                    probe.enable_simulation_command();
                    if empty {
                        probe.reserve_status();
                    }
                }
                probe
            }))
        });
        let probe = origin.clone();
        let mut h = Harness::builder()
            .with_context_setup(setup_fonts)
            .with_size(size)
            .with_pixels_per_point(1.)
            .with_render_cursor(false)
            .renderer(renderer)
            .build_ui_state(
                move |ui, player: &mut Option<Player>| {
                    if let Some(probe) = &probe {
                        let mut probe = probe.borrow_mut();
                        if player.is_none()
                            && probe.layer.is_none()
                            && probe.confirmed.is_none()
                            && !probe.returned()
                        {
                            *player = Some(Player::new(ui.ctx(), &state, &input, tablet));
                        }
                        probe.ui(ui, player);
                    } else {
                        player
                            .get_or_insert_with(|| Player::new(ui.ctx(), &state, &input, tablet))
                            .ui(ui);
                    }
                    // Each egui step can queue an independent stock draw.
                    // Wait for it here so the renderer's 10 s image-readback
                    // timeout measures that readback, not earlier seek work.
                    state
                        .device
                        .poll(wgpu::PollType::Wait {
                            submission_index: None,
                            timeout: Some(std::time::Duration::from_secs(60)),
                        })
                        .expect("DX12 stock submission");
                },
                None,
            );
        h.run();
        if let Some(probe) = origin {
            origin::run(&mut h, &dir, mode, park, probe);
            continue;
        }
        if env::var_os("OFICINA_LIVE_STOP_SWITCH").is_some() {
            stop_switch::run(&mut h, &dir, mode, park);
            continue;
        }
        if env::var_os("OFICINA_LIVE_STOP_QUALITY").is_some() {
            stop_quality::run(&mut h, &dir, mode, park);
            continue;
        }
        if env::var_os("OFICINA_LIVE_RESUME").is_some() {
            resume::run(&mut h, &dir, mode, park);
            continue;
        }
        if env::var_os("OFICINA_LIVE_FOCUS").is_some() {
            view_focus::run(&mut h, &dir, mode, park);
            continue;
        }
        if env::var_os("OFICINA_LIVE_PLAYING").is_some() {
            assert!(env::var_os("OFICINA_LIVE_ORBIT").is_none());
            playing::run(&mut h, &dir, mode, park);
            continue;
        }
        live(&mut h, &dir, mode, park);
        if env::var_os("OFICINA_LIVE_ORBIT").is_none() && env::var_os("OFICINA_LIVE_DRAG").is_none()
        {
            stops(&mut h, &dir, mode, park);
        }
    }
    assert!(ran, "OFICINA_ONLY must name classic, landscape or portrait");
}
