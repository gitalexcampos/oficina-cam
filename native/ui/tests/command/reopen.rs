//! Windows replay of the Faceamento file-open and recalculation controls.
#[path = "selection.rs"]
mod selection;
use super::*;
use egui::{MouseWheelSource, MouseWheelUnit, Pos2, TouchDeviceId, TouchId, TouchPhase};
use std::{
    fmt::Write as _,
    fs::{File, OpenOptions},
    io::Write as _,
    path::Path,
};

const LABELS: usize = 12;
const METRICS: usize = 72;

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

fn save_face(root: &Path, out: &Path, profile: FaceProfile) {
    let mode = profile.mode;
    let inputs = root.join("save-dock");
    let projects = root.join("project-oracle/sample");
    let save_dir = out.join("save-native").join(mode);
    fs::create_dir(&save_dir)
        .unwrap_or_else(|error| panic!("create {}: {error}", save_dir.display()));

    let mut h = command_harness(profile, &inputs, &projects, |_| {}, true);
    edit_diameter(&mut h, mode, profile.diameter, "6,5", "6.5");
    verify_add(
        &mut h,
        mode,
        &inputs,
        &save_dir,
        profile.generate,
        Some("draft"),
    );
    let copy = verify_save(&mut h, mode, &inputs, &save_dir, &projects);
    let reference = fs::read(root.join(format!("ref-{mode}/demo.ofcam"))).unwrap();
    assert!(
        copy == reference,
        "{mode}: this run's named copy differs from the portable download"
    );
    write_new(&out.join(format!("{mode}-saved.native.ofcam")), &copy);
}

fn replay(root: &Path, out: &Path, profile: FaceProfile) {
    let FaceProfile {
        mode, size, touch, ..
    } = profile;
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

    save_face(root, out, profile);
    // Start from a fresh host only after Save has finished in the previous one.
    let copy = fs::read(out.join(format!("{mode}-saved.native.ofcam"))).unwrap();
    if env::var_os("OFICINA_F1_SELECTION").is_some() {
        selection::check(root, out, profile, &copy);
    }
    let save = root.join("save-dock");
    let expected_preview = fs::read(save.join(format!("{mode}-draft.oracle"))).unwrap();
    let mut h = command_harness(
        profile,
        &save,
        &root.join("project-oracle/sample"),
        CommandProbe::start_reopen,
        true,
    );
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
    assert!(only
        .as_deref()
        .is_none_or(|mode| FACE_PROFILES.iter().any(|p| p.mode == mode)));
    fs::create_dir_all(out.join("save-native")).unwrap();
    for profile in FACE_PROFILES {
        if only.as_deref().is_none_or(|filter| filter == profile.mode) {
            replay(&root, &out, profile);
        }
    }
}
