use super::*;
use oficina_project_probe::machining::{read_input, Value};
use oficina_ui::placement::Placement;

pub(super) fn equal(actual: &Value, expected: &Value, at: &str) {
    match (actual, expected) {
        (Value::Array(a), Value::Array(b)) => {
            assert_eq!(a.len(), b.len(), "{at}");
            for (i, (x, y)) in a.iter().zip(b).enumerate() {
                equal(x, y, &format!("{at}.{i}"))
            }
        }
        (Value::Object(a), Value::Object(b)) => {
            assert_eq!(a.len(), b.len(), "{at} keys {:?} {:?}", a.keys(), b.keys());
            for (k, v) in b {
                let x = a.get(k).unwrap_or_else(|| panic!("{at}.{k}: missing"));
                equal(x, v, &format!("{at}.{k}"));
            }
        }
        (Value::Number(_), Value::Number(_)) => {
            assert_eq!(actual.as_f64(), expected.as_f64(), "{at}")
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
    h.input_mut().events.push(Event::PointerMoved(pos));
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
pub(super) fn scenarios(group: &str) -> Value {
    let script = r#"
    const mod=await import('./tests/parity/f5/'+process.argv[1]+'-panel.mjs');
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
    let scenarios = scenarios(group);
    let rows = scenarios.as_array().unwrap();
    assert!(!rows.is_empty());
    for row in rows {
        let id = row["id"].as_str().unwrap();
        let lang = Language::parse(row["locale"].as_str().unwrap()).unwrap();
        let view = Placement::new(row["request"].clone(), lang.into())
            .unwrap_or_else(|e| panic!("{id}: {e}"));
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(vec2(1180., 820.))
            .build_ui_state(|ui, s: &mut Placement| s.ui(ui), view);
        h.run_steps(5);
        for (i, step) in row["steps"].as_array().unwrap().iter().enumerate() {
            let at = format!("{id}.{i}");
            if let Some(key) = step["click"].as_str() {
                press(&mut h, key, &at);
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
            } else if let Some(key) = step["disabled"].as_str() {
                assert!(h.state().target(key).is_none(), "{at}.{key}");
            } else {
                equal(&h.state().output(), step.get("expected").unwrap(), &at);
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
fn rotary_controls() {
    replay("rotary")
}
