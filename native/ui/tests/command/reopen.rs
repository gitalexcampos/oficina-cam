//! Windows replay of the Faceamento file-open and recalculation controls.
use super::*;
use egui::{MouseWheelSource, MouseWheelUnit, Pos2, TouchDeviceId, TouchId, TouchPhase};
use egui_kittest::wgpu::{create_render_state, default_wgpu_setup, WgpuTestRenderer};
use std::{
    fmt::Write as _,
    fs::{File, OpenOptions},
    io::{self, Write as _},
    path::Path,
};

const LABELS: usize = 12;
const METRICS: usize = 72;

fn existing(path: &Path) -> Option<Vec<u8>> {
    match fs::read(path) {
        Ok(bytes) => Some(bytes),
        Err(error) if error.kind() == io::ErrorKind::NotFound => None,
        Err(error) => panic!("read {}: {error}", path.display()),
    }
}

fn qualified_copy(root: &Path, mode: &str) -> Vec<u8> {
    let expected = fs::read(root.join(format!("ref-{mode}/demo.ofcam"))).unwrap();
    let sample = root.join("project-oracle/sample");
    assert!(
        fs::read(sample.join(format!("{mode}-opened.ofcam"))).unwrap() == expected,
        "{mode}: canonical copy differs from the real download"
    );

    // Save Dock records the document before naming. Its named-copy receipt was
    // checked in memory by verify_save, and the project test can emit a copy.
    let saved = root.join(format!("save-dock/add-windows-{mode}-ready.bin"));
    if let Some(bytes) = existing(&saved) {
        assert!(
            bytes == fs::read(sample.join(format!("{mode}-committed.ofcam"))).unwrap(),
            "{mode}: Save Dock confirmed a different unnamed document"
        );
    }
    let candidate = root.join(format!("project-oracle/candidate/{mode}-opened.ofcam"));
    if let Some(bytes) = existing(&candidate) {
        assert!(
            bytes == expected,
            "{mode}: generated candidate copy differs"
        );
        bytes
    } else {
        expected
    }
}

fn point(x: &str, y: &str, [w, h]: [u32; 2]) -> Pos2 {
    let [x, y] = [x, y].map(|value| value.parse::<f32>().expect("recorded coordinate"));
    assert!(x >= 0. && x < w as f32 && y >= 0. && y < h as f32);
    pos2(x, y)
}

fn pointer(h: &mut Harness<'_, CommandProbe>, pos: Pos2, touch: bool) {
    if !touch {
        h.input_mut().events.push(Event::PointerMoved(pos));
    }
    for pressed in [true, false] {
        let events = &mut h.input_mut().events;
        if touch {
            events.push(Event::Touch {
                device_id: TouchDeviceId(1),
                id: TouchId(1),
                phase: if pressed {
                    TouchPhase::Start
                } else {
                    TouchPhase::End
                },
                pos,
                force: None,
            });
            if pressed {
                events.push(Event::PointerMoved(pos));
            }
        }
        events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        if touch && !pressed {
            events.push(Event::PointerGone);
        }
        h.run_steps(2);
    }
}

fn wheel(h: &mut Harness<'_, CommandProbe>, pos: Pos2, delta: f32) {
    let events = &mut h.input_mut().events;
    events.push(Event::PointerMoved(pos));
    events.push(Event::MouseWheel {
        unit: MouseWheelUnit::Point,
        phase: TouchPhase::Move,
        source: MouseWheelSource::Unknown,
        delta: vec2(0., -delta),
        modifiers: Modifiers::NONE,
    });
    h.run_steps(2);
}

fn new_file(path: &Path) -> File {
    OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)
        .unwrap_or_else(|error| panic!("create {}: {error}", path.display()))
}

fn write_new(path: &Path, bytes: &[u8]) {
    new_file(path).write_all(bytes).unwrap();
}

fn replay(root: &Path, out: &Path, mode: &str, size: [u32; 2], touch: bool) {
    let actions = fs::read_to_string(out.join(format!("{mode}.actions"))).unwrap();
    let wanted = [
        "clean",
        "project",
        "cancelled",
        "chooser",
        "opened",
        "scrolled",
        "done",
        "returned",
    ]
    .into_iter()
    .filter(|state| touch || *state != "project");
    let states = actions
        .lines()
        .map(|line| line.split_whitespace().next().expect("recorded state"));
    assert!(states.eq(wanted), "{mode}: unexpected replay order");

    let copy = qualified_copy(root, mode);
    let save = root.join("save-dock");
    let request = fs::read(save.join(format!("{mode}.request"))).unwrap();
    let view = fs::read(save.join(format!("{mode}.view"))).unwrap();
    let expected_preview = fs::read(save.join(format!("{mode}-draft.oracle"))).unwrap();
    let before = fs::read(root.join(format!("project-oracle/sample/{mode}-before.ofcam"))).unwrap();
    let state = create_render_state(
        default_wgpu_setup(),
        egui_wgpu::RendererOptions::PREDICTABLE,
    );
    assert_eq!(state.adapter.get_info().backend, wgpu::Backend::Dx12);
    let renderer = WgpuTestRenderer::from_render_state(state.clone());
    let mut attach = Some((state, view));
    let mut h = Harness::builder()
        .with_size(vec2(size[0] as f32, size[1] as f32))
        .with_pixels_per_point(1.)
        .with_render_cursor(false)
        .with_context_setup(setup_fonts)
        .renderer(renderer)
        .build_ui_state(
            move |ui, probe: &mut CommandProbe| {
                if let Some((state, view)) = attach.take() {
                    probe.attach(ui.ctx(), state, &view).unwrap();
                    probe.set_project(&before).unwrap();
                    probe.start_reopen();
                }
                probe.ui(ui)
            },
            CommandProbe::new(touch, request),
        );
    h.run();
    let open = h.state().reopen.as_ref().unwrap().clone();
    let mut log = String::new();
    for line in actions.lines() {
        let parts: Vec<_> = line.split_whitespace().collect();
        let stage = parts[0];
        match parts.as_slice() {
            ["clean"] => {}
            ["opened", "file"] => {
                // Model the response of an authorized file chooser. The App's
                // user-facing Open control must have requested it first.
                assert_eq!(open.borrow().phase(), "chooser");
                open.borrow_mut().file(&copy).expect("open qualified copy");
            }
            ["scrolled", "wheel", x, y, "1200"] => {
                wheel(&mut h, point(x, y, size), 1200.);
            }
            [stage, gesture, x, y]
                if matches!(
                    *stage,
                    "project" | "cancelled" | "chooser" | "done" | "returned"
                ) =>
            {
                let wanted = if touch { "tap" } else { "click" };
                assert_eq!(*gesture, wanted, "{mode}: {stage}");
                pointer(&mut h, point(x, y, size), touch);
                if *stage == "cancelled" {
                    assert_eq!(open.borrow().phase(), "chooser");
                    open.borrow_mut().cancel();
                }
            }
            _ => panic!("{mode}: invalid replay action {parts:?}"),
        }
        h.run_steps(4);

        let flow = open.borrow();
        let phase = flow.phase();
        assert_eq!(
            phase,
            match stage {
                "clean" | "project" | "cancelled" => "clean",
                "chooser" => "chooser",
                "opened" | "scrolled" => "opened",
                "done" => "done",
                "returned" => "returned",
                _ => unreachable!(),
            },
            "{mode}: {stage}"
        );
        let numbers = flow.metrics();
        let labels = flow.labels();
        assert_eq!(numbers.len(), METRICS, "{mode}: {stage}");
        assert!(
            numbers.iter().all(|value| value.is_finite()),
            "{mode}: {stage}"
        );
        assert_eq!(labels.split('\t').count(), LABELS, "{mode}: {stage}");
        assert!(!labels.contains(['|', '\r', '\n']), "{mode}: {stage}");
        let numbers = numbers
            .iter()
            .map(|value| value.to_string())
            .collect::<Vec<_>>()
            .join(" ");
        writeln!(log, "{stage}|{phase}|{numbers}|{labels}").unwrap();

        let stem = format!("{mode}-{stage}.native");
        if matches!(stage, "opened" | "scrolled" | "done" | "returned") {
            let bytes = flow.bytes();
            assert!(bytes == copy, "{mode}: {stage} changed the saved copy");
            write_new(&out.join(format!("{stem}.ofcam")), &bytes);
        }
        let preview = flow.preview();
        if matches!(stage, "done" | "returned") {
            assert!(
                preview == expected_preview,
                "{mode}: {stage} recalculated preview differs from the original"
            );
            write_new(&out.join(format!("{stem}.preview")), &preview);
        } else {
            assert!(
                preview.is_empty(),
                "{mode}: {stage} displayed an early preview"
            );
        }
        drop(flow);

        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size, "{mode}: {stage}");
        image
            .write_to(
                &mut new_file(&out.join(format!("{stem}.png"))),
                image::ImageFormat::Png,
            )
            .unwrap();
    }
    write_new(&out.join(format!("{mode}.native.txt")), log.as_bytes());
    println!(
        "{mode}: {} states from the saved Faceamento",
        actions.lines().count()
    );
}

#[test]
fn reopen_saved_face() {
    let run = env::var("OFICINA_REOPEN_RUN").expect("prepared Faceamento reopen run number");
    assert!(!run.is_empty() && run.bytes().all(|b| b.is_ascii_digit()));
    assert!(
        env::var_os("OFICINA_OVERLAYS").is_some(),
        "enable the captured overlays"
    );
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .join(
            env::var_os("OFICINA_UI_EVIDENCE")
                .expect("absolute or checkout-relative artifacts/131"),
        );
    let out = root.join("face-reopen").join(format!("run-{run}"));
    assert!(out.is_dir(), "prepare the actions in {}", out.display());
    let only = env::var("OFICINA_ONLY").ok();
    let profiles = [
        ("classic", [1440, 900], false),
        ("landscape", [1024, 768], true),
        ("portrait", [768, 1024], true),
    ];
    assert!(only
        .as_deref()
        .is_none_or(|mode| profiles.iter().any(|p| p.0 == mode)));
    for (mode, size, touch) in profiles {
        if only.as_deref().is_none_or(|filter| filter == mode) {
            replay(&root, &out, mode, size, touch);
        }
    }
}
