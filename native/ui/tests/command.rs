//! Windows egui input probe. The oracle is read only by the comparator.
//! Every case starts from a fresh draft, including the 6.35 mm oracle.
#![cfg(target_os = "windows")]

#[cfg(feature = "client")]
#[path = "command/client.rs"]
mod client;
#[path = "../examples/command_support/mod.rs"]
mod command_support;
#[cfg(feature = "client")]
#[path = "command/languages.rs"]
mod languages;
#[cfg(feature = "inspector-reopen")]
#[path = "command/reopen.rs"]
mod reopen;
#[cfg(feature = "inspector-time")]
#[path = "command/typed.rs"]
mod typed;

use command_support::{fonts_with_symbols, CommandProbe};
use egui::{pos2, vec2, Event, Key, Modifiers, PointerButton};
use egui_kittest::Harness;
use std::{
    env, fs,
    path::{Path, PathBuf},
};

fn setup_fonts(ctx: &egui::Context) {
    let dir = PathBuf::from(env::var_os("WINDIR").expect("Windows directory")).join("Fonts");
    fonts_with_symbols(
        ctx,
        fs::read(dir.join("segoeui.ttf")).expect("Segoe UI"),
        fs::read(dir.join("segoeuib.ttf")).expect("Segoe UI Bold"),
        env::var_os("OFICINA_OVERLAYS")
            .map(|_| fs::read(dir.join("arialbd.ttf")).expect("Arial Bold")),
        cfg!(feature = "inspector-save")
            .then(|| fs::read(dir.join("seguisb.ttf")).expect("Segoe UI Semibold")),
        cfg!(feature = "inspector-reopen")
            .then(|| fs::read(dir.join("seguisym.ttf")).expect("Segoe UI Symbol")),
    );
    #[cfg(feature = "client")]
    command_support::client::fallback(ctx, fs::read(dir.join("msjh.ttc")).unwrap());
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

#[derive(Clone, Copy)]
struct FaceProfile {
    mode: &'static str,
    size: [u32; 2],
    touch: bool,
    diameter: [f32; 4],
    generate: [f32; 4],
}

const FACE_PROFILES: [FaceProfile; 3] = [
    FaceProfile {
        mode: "classic",
        size: [1440, 900],
        touch: false,
        diameter: [1096., 374.6875, 159.5, 35.],
        generate: [1091., 757.40625, 166.5, 32.],
    },
    FaceProfile {
        mode: "landscape",
        size: [1024, 768],
        touch: true,
        diameter: [721., 335.1875, 140.5, 44.],
        generate: [717., 614.40625, 146.5, 44.],
    },
    FaceProfile {
        mode: "portrait",
        size: [768, 1024],
        touch: true,
        diameter: [465., 335.1875, 140.5, 44.],
        generate: [461., 870.40625, 146.5, 44.],
    },
];

const CHECKOUT_EVIDENCE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../artifacts/131");

fn command_harness(
    profile: FaceProfile,
    inputs: &Path,
    _projects: &Path,
    initialize: fn(&mut CommandProbe),
    _require_dx12: bool,
) -> Harness<'static, CommandProbe> {
    let FaceProfile {
        mode,
        size: [width, height],
        touch,
        ..
    } = profile;
    let request = fs::read(inputs.join(format!("{mode}.request"))).expect("Faceamento request");
    let builder = Harness::builder()
        .with_size(vec2(width as f32, height as f32))
        .with_pixels_per_point(1.)
        .with_render_cursor(false)
        .with_context_setup(setup_fonts);
    #[cfg(feature = "inspector-scene")]
    let (builder, mut attach) = {
        use egui_kittest::wgpu::{create_render_state, default_wgpu_setup, WgpuTestRenderer};
        let state = create_render_state(
            default_wgpu_setup(),
            egui_wgpu::RendererOptions::PREDICTABLE,
        );
        if _require_dx12 {
            assert_eq!(state.adapter.get_info().backend, wgpu::Backend::Dx12);
        }
        let renderer = WgpuTestRenderer::from_render_state(state.clone());
        let view = fs::read(inputs.join(format!("{mode}.view"))).unwrap();
        (builder.renderer(renderer), Some((state, view)))
    };
    #[cfg(not(feature = "inspector-scene"))]
    let builder = builder.wgpu();
    #[cfg(feature = "inspector-project")]
    let project = fs::read(_projects.join(format!("{mode}-before.ofcam"))).unwrap();
    let mut first = true;
    let mut harness = builder.build_ui_state(
        move |ui, probe: &mut CommandProbe| {
            if first {
                #[cfg(feature = "inspector-scene")]
                {
                    let (state, view) = attach.take().unwrap();
                    probe.attach(ui.ctx(), state, &view).unwrap();
                }
                #[cfg(feature = "inspector-project")]
                probe.set_project(&project).unwrap();
                initialize(probe);
                first = false;
            }
            probe.ui(ui)
        },
        CommandProbe::new(touch, request),
    );
    harness.run();
    harness
}

fn edit_diameter(
    harness: &mut Harness<'_, CommandProbe>,
    mode: &str,
    diameter: [f32; 4],
    raw: &str,
    canonical: &str,
) {
    click_center(harness, diameter);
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
}

#[test]
fn edit_tab_and_calculate() {
    let dir = PathBuf::from(env::var_os("OFICINA_UI_EVIDENCE").expect("OFICINA_UI_EVIDENCE")).join(
        if env::var_os("OFICINA_TYPED_FACE").is_some() {
            assert!(env::var_os("OFICINA_DEFAULT_FACE").is_some());
            "typed-check"
        } else if env::var_os("OFICINA_RIBBON").is_some() {
            "default-ribbon"
        } else if env::var_os("OFICINA_FRAME").is_some() {
            "default-frame"
        } else if env::var_os("OFICINA_DEFAULT_FACE").is_some() {
            "default-check"
        } else if env::var_os("OFICINA_INITIAL_CHECK").is_some() {
            "initial-check"
        } else if cfg!(feature = "inspector-save") {
            "save-dock"
        } else if cfg!(feature = "inspector-time") {
            "status"
        } else if cfg!(feature = "inspector-project") {
            "add-checkpoint"
        } else if cfg!(feature = "inspector-scene") {
            if env::var_os("OFICINA_OVERLAYS").is_some() {
                "overlays"
            } else if env::var_os("OFICINA_GUIDES").is_some() {
                "guides"
            } else {
                "inspector"
            }
        } else {
            "command"
        },
    );
    let projects = Path::new(CHECKOUT_EVIDENCE).join("project-oracle/sample");
    for profile in FACE_PROFILES {
        let FaceProfile {
            mode,
            size: [width, height],
            diameter,
            generate: button,
            ..
        } = profile;
        let mut cases = [
            ("6,5", "6.5", Some("draft")),
            ("1/4 in", "6.35", Some("edit")),
            ("1/0", "NaN", None),
        ];
        if cfg!(feature = "inspector-project") {
            cases[1] = ("6,5", "6.5", Some("pending"));
        }
        for (raw, canonical, oracle) in cases {
            if cfg!(feature = "inspector-save") && oracle != Some("draft") {
                continue;
            }
            let mut harness = command_harness(profile, &dir, &projects, |_| {}, false);
            #[cfg(feature = "inspector-time")]
            if env::var_os("OFICINA_INITIAL_CHECK").is_some() && oracle == Some("draft") {
                let data = fs::read(dir.join(format!("{mode}-initial.box"))).unwrap();
                assert_eq!(data.len(), 16);
                let initial = std::array::from_fn(|i| {
                    f32::from_le_bytes(data[i * 4..i * 4 + 4].try_into().unwrap())
                });
                harness
                    .render()
                    .unwrap()
                    .save(dir.join(format!("windows-{mode}-initial.png")))
                    .unwrap();
                assert_eq!(
                    harness.state().status().0,
                    fs::read_to_string(dir.join(format!("{mode}-initial.status"))).unwrap()
                );
                click_center(&mut harness, initial);
                assert!(harness.state().added().unwrap().state.is_empty());
                assert!(harness.state().added().unwrap().document.is_empty());
                assert!(harness.state().output().is_empty());
            }
            #[cfg(feature = "inspector-time")]
            if env::var_os("OFICINA_DEFAULT_FACE").is_some() {
                assert!(cfg!(feature = "inspector-save"));
                verify_default_face(&mut harness, mode, &dir, diameter);
                continue;
            }
            edit_diameter(&mut harness, mode, diameter, raw, canonical);

            if cfg!(feature = "inspector-project") {
                #[cfg(feature = "inspector-project")]
                verify_add(&mut harness, mode, &dir, &dir, button, oracle);
                #[cfg(feature = "inspector-save")]
                let _ = verify_save(&mut harness, mode, &dir, &dir, &projects);
                continue;
            }
            let guided =
                env::var_os("OFICINA_GUIDES").is_some() && cfg!(feature = "inspector-scene");
            if guided {
                let target = oracle.unwrap_or("invalid");
                harness
                    .render()
                    .unwrap()
                    .save(dir.join(format!("windows-{mode}-{target}-before.png")))
                    .unwrap();
            }
            if oracle == Some("draft") {
                let image = harness.render().expect("render the Windows command probe");
                assert_eq!(image.dimensions(), (width, height));
                image.save(dir.join(format!("windows-{mode}.png"))).unwrap();
            }

            click_center(&mut harness, button);
            #[cfg(feature = "inspector-scene")]
            {
                let label = oracle.unwrap_or("invalid");
                harness.run_steps(3);
                harness
                    .render()
                    .unwrap()
                    .save(dir.join(format!("windows-{mode}-{label}.png")))
                    .unwrap();
            }
            if guided {
                let target = oracle.unwrap_or("invalid");
                let trace = harness.state().guides();
                if env::var_os("OFICINA_OVERLAYS").is_some() {
                    assert!(trace.len() > 54 * 38)
                } else {
                    assert_eq!(trace.len(), 54 * 38)
                }
                fs::write(dir.join(format!("windows-{mode}-{target}.lines")), trace).unwrap();
            }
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

#[cfg(feature = "inspector-project")]
fn verify_add(
    harness: &mut Harness<'_, CommandProbe>,
    mode: &str,
    inputs: &Path,
    out: &Path,
    button: [f32; 4],
    oracle: Option<&str>,
) {
    let scenario = match oracle {
        Some("draft") => {
            click_center(harness, button);
            harness.run_steps(3);
            assert_eq!(harness.state().state(), "6.5|2|None|ok");
            let bytes = fs::read(inputs.join(format!("{mode}-draft.oracle"))).unwrap();
            assert!(
                harness.state().output() == bytes,
                "wrong preview before addition"
            );
            "ready"
        }
        Some("pending") => "pending",
        None => "invalid",
        _ => unreachable!(),
    };
    let stem = format!("add-windows-{mode}-{scenario}");
    assert_eq!(harness.state().added().unwrap().state, "");
    #[cfg(feature = "inspector-time")]
    record_bar(harness.state(), out, &stem, "before");
    harness
        .render()
        .unwrap()
        .save(out.join(format!("{stem}-before.png")))
        .unwrap();
    let coords = fs::read(inputs.join(format!("{mode}-{scenario}.box"))).unwrap();
    assert_eq!(coords.len(), 16);
    let rect =
        std::array::from_fn(|i| f32::from_le_bytes(coords[4 * i..4 * i + 4].try_into().unwrap()));
    click_center(harness, rect);
    harness.run_steps(4);
    assert_eq!(
        harness.state().state(),
        format!("added|{scenario}"),
        "{mode} {scenario}"
    );
    harness
        .render()
        .unwrap()
        .save(out.join(format!("{stem}-after.png")))
        .unwrap();
    let record = harness.state().added().unwrap();
    assert_eq!(record.state, scenario);
    #[cfg(feature = "inspector-time")]
    record_bar(harness.state(), out, &stem, "after");
    let valid = scenario != "invalid";
    assert_eq!(record.selected_id, valid.then_some(1));
    assert_eq!(record.included, valid);
    assert_eq!(record.next_id, if valid { 2 } else { 1 });
    assert!(harness.state().output().is_empty());
    if scenario == "ready" {
        let bytes = command_support::face::transfer(record.drawing.as_ref().unwrap()).unwrap();
        assert!(bytes == fs::read(inputs.join(format!("{mode}-draft.oracle"))).unwrap());
    } else {
        assert!(record.drawing.is_none())
    }
    assert!(!record.message.is_empty() && !record.document.is_empty());
    fs::write(out.join(format!("{stem}.message")), record.message).unwrap();
    fs::write(out.join(format!("{stem}.bin")), &record.document).unwrap();
    println!("{stem} {}", record.document.len());
}

#[cfg(feature = "inspector-time")]
fn record_bar(probe: &CommandProbe, dir: &std::path::Path, stem: &str, stage: &str) {
    let (message, total, seconds) = probe.status();
    fs::write(
        dir.join(format!("{stem}-{stage}.bar")),
        format!(
            "{message}\n{total}\n{}",
            seconds.map(|s| s.to_string()).unwrap_or_default()
        ),
    )
    .unwrap();
}
#[cfg(feature = "inspector-save")]
fn verify_save(
    h: &mut Harness<'_, CommandProbe>,
    mode: &str,
    inputs: &Path,
    out: &Path,
    projects: &Path,
) -> Vec<u8> {
    let save = h.state().save.clone();
    let capture = |h: &mut Harness<'_, CommandProbe>, stage: &str| {
        h.run_steps(4);
        h.render()
            .unwrap()
            .save(out.join(format!("windows-{mode}-{stage}.png")))
            .unwrap();
    };
    let bounds = |name: &str| {
        let b = fs::read(inputs.join(format!("{mode}-{name}.box"))).unwrap();
        assert_eq!(b.len(), 16);
        std::array::from_fn(|i| f32::from_le_bytes(b[4 * i..4 * i + 4].try_into().unwrap()))
    };
    if mode != "classic" {
        assert_eq!(save.borrow().phase(), "closed");
        capture(h, "added");
        click_center(h, bounds("project"));
        capture(h, "opened");
        assert_eq!(save.borrow().view, bounds("fitted"));
        let before = h.state().guides();
        assert!(!before.is_empty());
        click_center(h, bounds("collapse"));
        capture(h, "settled");
        assert_eq!(save.borrow().phase(), "closed");
        assert_eq!(save.borrow().view, bounds("settled"));
        assert_ne!(h.state().guides(), before);
        click_center(h, bounds("project"));
        capture(h, "reopened");
        assert_eq!(h.state().guides(), before);
        assert!(save.borrow().bytes().unwrap() == h.state().added().unwrap().document);
    }
    capture(h, "before");
    assert_eq!(save.borrow().view, bounds("fitted"));
    assert_eq!(save.borrow().phase(), "idle");
    click_center(h, bounds("save"));
    assert_eq!(save.borrow().phase(), "prompt");
    assert_eq!(save.borrow().suggested(), Some("Projeto CAM"));
    save.borrow_mut().answer(None, |_, _| -> Result<(), ()> {
        panic!("download on cancel")
    });
    capture(h, "cancelled");
    assert_eq!(save.borrow().view, bounds("fitted"));
    assert_eq!(save.borrow().phase(), "cancelled");
    assert!(save.borrow().focused());
    assert!(save.borrow().bytes().unwrap() == h.state().added().unwrap().document);
    click_center(h, bounds("save"));
    assert_eq!(save.borrow().phase(), "prompt");
    // Test port only. No Windows picker or file permission is implied.
    let expected = fs::read(projects.join(format!("{mode}-opened.ofcam"))).unwrap();
    let mut issued = None;
    save.borrow_mut()
        .answer(Some("Controle131"), |name, bytes| {
            assert_eq!(name, "Controle131.ofcam");
            assert!(bytes == expected);
            assert!(issued.replace(bytes.to_vec()).is_none());
            Ok::<(), ()>(())
        });
    let issued = issued.expect("Save must issue the named copy");
    assert_eq!(save.borrow().phase(), "requested");
    assert!(save.borrow().receipt().is_none());
    assert!(save.borrow().record().unwrap().1 == issued);
    save.borrow_mut()
        .answer(Some("Duplicado"), |_, _| -> Result<(), ()> {
            panic!("duplicate")
        });
    save.borrow_mut().recovered(true);
    h.run_steps(3);
    assert_eq!(save.borrow().phase(), "recovered");
    assert!(!save.borrow().focused());
    assert!(!save.borrow().receipt().unwrap().dirty);
    assert!(save.borrow().bytes().unwrap() == issued);
    if inputs != out {
        capture(h, "saved");
    }
    println!(
        "save-windows-{mode}: cancel, simulated transport, receipt, {} bytes",
        issued.len()
    );
    issued
}

#[cfg(feature = "inspector-time")]
fn verify_default_face(
    h: &mut Harness<'_, CommandProbe>,
    mode: &str,
    dir: &std::path::Path,
    diameter: [f32; 4],
) {
    let read = |key: &str| fs::read(dir.join(format!("{mode}-default{key}"))).unwrap();
    let point = |field: &str| {
        let bytes = read(&format!("-{field}.box"));
        assert_eq!(bytes.len(), 16);
        std::array::from_fn(|i| f32::from_le_bytes(bytes[i * 4..i * 4 + 4].try_into().unwrap()))
    };
    let labels = String::from_utf8(read(".bar")).unwrap();
    let lines = labels.lines().collect::<Vec<_>>();
    assert_eq!(lines.len(), 4);
    let seconds = f64::from_le_bytes(read(".seconds").try_into().unwrap());
    let typed = env::var("OFICINA_TYPED_FACE").ok();
    let picture = |h: &mut Harness<'_, CommandProbe>, stage: &str| {
        if let Some(kind) = &typed {
            return typed::observe(h, mode, dir, kind, stage);
        }
        h.render()
            .unwrap()
            .save(dir.join(format!("windows-{mode}-{stage}.png")))
            .unwrap();
    };
    assert_eq!(h.state().state(), "4|2|None|idle");
    picture(h, "tool");
    if let Some(kind) = &typed {
        typed::edit(h, mode, dir, kind, diameter);
    }
    click_center(h, point("generate"));
    h.run_steps(3);
    assert_eq!(h.state().state(), "4|2|None|ok");
    assert!(
        h.state().output() == read(".oracle"),
        "initial preview {mode}"
    );
    assert_eq!(
        h.state().status(),
        (lines[0].into(), lines[1].into(), Some(seconds))
    );
    picture(h, "draft");
    click_center(h, point("add"));
    h.run_steps(4);
    assert_eq!(h.state().state(), "added|ready");
    assert_eq!(
        h.state().status(),
        (lines[2].into(), lines[3].into(), Some(seconds))
    );
    let op = h.state().added().unwrap();
    assert!(op.document == read(".bin"), "initial operation {mode}");
    assert_eq!(
        (op.selected_id, op.next_id, op.included),
        (Some(1), 2, true)
    );
    assert!(
        command_support::face::transfer(op.drawing.as_ref().unwrap()).unwrap() == read(".oracle")
    );
    assert!(h.state().output().is_empty());
    picture(h, "saved");
    println!("initial Ø4 {mode} {seconds}");
}
