use super::*;
use oficina_project_probe::machining::{read_input, Value};
use oficina_ui::placement::Placement;

pub(super) fn equal(actual: &Value, expected: &Value, at: &str) {
    near(actual, expected, 0., at);
}

fn near(actual: &Value, expected: &Value, within: f64, at: &str) {
    match (actual, expected) {
        (Value::Array(a), Value::Array(b)) => {
            assert_eq!(a.len(), b.len(), "{at}");
            for (i, (x, y)) in a.iter().zip(b).enumerate() {
                near(x, y, within, &format!("{at}.{i}"))
            }
        }
        (Value::Object(a), Value::Object(b)) => {
            assert_eq!(a.len(), b.len(), "{at} keys {:?} {:?}", a.keys(), b.keys());
            for (k, v) in b {
                let x = a.get(k).unwrap_or_else(|| panic!("{at}.{k}: missing"));
                near(x, v, within, &format!("{at}.{k}"));
            }
        }
        (Value::Number(_), Value::Number(_)) => {
            let (a, b) = (actual.as_f64().unwrap(), expected.as_f64().unwrap());
            assert!(a == b || (a - b).abs() <= within, "{at}: {a} != {b}")
        }
        _ => assert_eq!(actual, expected, "{at}"),
    }
}
fn press(h: &mut Harness<'_, Placement>, key: &str, at: &str) {
    let pos = h
        .state()
        .target(key)
        .unwrap_or_else(|| panic!("{at}: missing {key}"));
    assert!(
        (0.0..1180.).contains(&pos.x) && (0.0..820.).contains(&pos.y),
        "{at}: {key} {pos:?}"
    );
    pointer(h, pos, None);
}

fn pointer(h: &mut Harness<'_, Placement>, pos: egui::Pos2, wheel: Option<f64>) {
    h.input_mut().events.push(Event::PointerMoved(pos));
    for pressed in [true, false] {
        h.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        h.run_steps(2);
        if let Some(delta) = wheel.filter(|_| pressed) {
            h.input_mut().events.push(Event::MouseWheel {
                unit: egui::MouseWheelUnit::Point,
                source: egui::MouseWheelSource::Unknown,
                phase: egui::TouchPhase::Move,
                delta: vec2(0., delta as f32),
                modifiers: Modifiers::NONE,
            });
            h.run_steps(3);
        }
    }
}
pub(super) fn scenarios(group: &str) -> Value {
    let script = r#"
    const group=process.argv[1];
    const file=['floor','profile-note'].includes(group)?'./tests/parity/f5-'+group:'./tests/parity/f5/'+group;
    const mod=await import(file+'-panel.mjs');
    process.stdout.write(JSON.stringify(await mod.scenarios()));
    "#;
    let source = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", script, group])
        .output()
        .unwrap();
    assert!(
        source.status.success(),
        "{}",
        String::from_utf8_lossy(&source.stderr)
    );
    read_input(&source.stdout).unwrap()
}
fn replay(group: &str) {
    let renderer = matches!(group, "assembly-canvas" | "assembly-pick").then(|| {
        pollster::block_on(egui_wgpu::RenderState::create(
            &Default::default(),
            &wgpu::Instance::default(),
            None,
            Default::default(),
        ))
        .unwrap()
    });
    let scenarios = scenarios(group);
    let rows = scenarios.as_array().unwrap();
    assert!(!rows.is_empty());
    for row in rows {
        let id = row["id"].as_str().unwrap();
        let lang = Language::parse(row["locale"].as_str().unwrap()).unwrap();
        let mut view = Placement::new(row["request"].clone(), lang.into())
            .unwrap_or_else(|e| panic!("{id}: {e}"));
        if let Some(state) = &renderer {
            view.bind_step_canvas(state, f64::sin_cos, f64::exp);
        }
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(vec2(1180., 820.))
            .build_ui_state(|ui, s: &mut Placement| s.ui(ui), view);
        h.run_steps(5);
        for (i, step) in row["steps"].as_array().unwrap().iter().enumerate() {
            let at = format!("{id}.{i}");
            if let Some(key) = step["click"].as_str() {
                press(&mut h, key, &at);
            } else if step["escape"] == true {
                h.key_press(Key::Escape);
                h.run_steps(3);
            } else if let Some(coords) = step["canvas"].as_array() {
                let min = h.state().target("step-canvas-min").expect(&at);
                let max = h.state().target("step-canvas-max").expect(&at);
                let [x, y, w, d]: [f64; 4] = std::array::from_fn(|i| coords[i].as_f64().unwrap());
                let scale = ((f64::from(max.x - min.x) - 80.) / w)
                    .min((f64::from(max.y - min.y) - 65.) / d);
                let pos = min + (max - min) * 0.5 + vec2((x * scale) as f32, (y * scale) as f32);
                assert!(egui::Rect::from_min_max(min, max).contains(pos), "{at}");
                pointer(&mut h, pos, step["wheelWhileHeld"].as_f64());
                h.run_steps(3);
            } else if let Some(key) = step["key"].as_str() {
                press(&mut h, key, &at);
                h.key_press_modifiers(
                    Modifiers {
                        ctrl: true,
                        command: true,
                        ..Modifiers::NONE
                    },
                    Key::A,
                );
                h.run_steps(2);
                let text = step["type"].as_str().unwrap();
                if text.is_empty() {
                    h.key_press(Key::Backspace)
                } else {
                    h.input_mut().events.push(Event::Text(text.into()))
                }
                h.run_steps(2);
                if let Some(via) = step["leaveVia"].as_str() {
                    press(&mut h, via, &at);
                } else {
                    h.key_press(if step["enter"] == true {
                        Key::Enter
                    } else {
                        Key::Tab
                    });
                }
                h.run_steps(4);
            } else if let Some(key) = step["field"].as_str() {
                assert_eq!(
                    h.state().text(key),
                    step["text"].as_str().unwrap(),
                    "{at}.{key}"
                );
            } else if let Some(error) = step["error"].as_str() {
                assert_eq!(h.state().error(), error, "{at}");
            } else if let Some(key) = step["enabled"].as_str() {
                let point = h
                    .state()
                    .target(key)
                    .unwrap_or_else(|| panic!("{at}.{key} absent"));
                assert!(
                    (0.0..1180.).contains(&point.x) && (0.0..820.).contains(&point.y),
                    "{at}.{key}"
                );
            } else if step["interrupted"].is_object() {
                // Windows calculates within the click. Edge cancels for real.
                break;
            } else if step["host"].is_object() {
                // The machine form and the operation editor live outside.
                let refused = h.state_mut().host(&step["host"]).is_err();
                assert_eq!(refused, step["refusal"] == true, "{at}");
                h.run_steps(3);
            } else if let Some(key) = step["disabled"].as_str() {
                assert!(h.state().target(key).is_none(), "{at}.{key}");
            } else {
                let within = step["within"].as_f64().unwrap_or(0.);
                near(&h.state().output(), &step["expected"], within, &at);
            }
        }
    }
}
#[test]
fn assembly_controls() {
    replay("assembly")
}
#[test]
fn assembly_step() {
    replay("assembly-step")
}
#[test]
fn assembly_matching() {
    replay("assembly-matching")
}
#[test]
fn assembly_centers() {
    replay("assembly-centers")
}
#[test]
fn assembly_heights() {
    replay("assembly-heights")
}
#[test]
fn assembly_canvas() {
    replay("assembly-canvas")
}
#[test]
fn assembly_pick() {
    replay("assembly-pick")
}
#[test]
fn assembly_links() {
    replay("assembly-links")
}
#[test]
fn assembly_copies() {
    replay("assembly-copies")
}
#[test]
fn assembly_targets() {
    replay("assembly-targets")
}
#[test]
fn rotary_controls() {
    replay("rotary")
}
#[test]
fn rotary_sequence() {
    replay("rotary-sequence")
}
