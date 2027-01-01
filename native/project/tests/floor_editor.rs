#![cfg(all(feature = "host", not(target_arch = "wasm32")))]
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::editor::Editor;
use serde_json::{json, Value};
use std::{cell::Cell, process::Command};

fn equal(a: &Value, b: &Value) {
    match (a, b) {
        (Value::Number(x), Value::Number(y)) => assert_eq!(x.as_f64(), y.as_f64()),
        (Value::Array(xs), Value::Array(ys)) => {
            assert_eq!(xs.len(), ys.len());
            for (x, y) in xs.iter().zip(ys) {
                equal(x, y);
            }
        }
        (Value::Object(xs), Value::Object(ys)) => {
            assert_eq!(xs.len(), ys.len());
            for (k, y) in ys {
                equal(xs.get(k).unwrap(), y);
            }
        }
        _ => assert_eq!(a, b),
    }
}
fn inactive(editor: &mut Editor) {
    assert!(editor.result().is_none());
    assert!(!editor.busy());
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
}

#[test]
fn interrupted_changed_late_and_reopened() {
    let js = r#"
        import {original} from './tests/parity/f5-floor-panel.mjs';
        console.log(JSON.stringify(await original()));
    "#;
    let output = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", js])
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let rows: Vec<Value> = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(rows.len(), 2);
    for row in rows {
        let input = &row["input"];
        let target = Target {
            project: "floor".into(),
            setup: "1".into(),
            revision: 1,
        };
        let mut editor =
            Editor::open(input["request"].clone(), target, None, 362, Language::Pt).unwrap();
        editor.update_setup(&input["setup"]).unwrap();
        let old = editor.begin().unwrap().run(|| false);
        assert!(editor.cancel());
        inactive(&mut editor);
        let in_flight = editor.begin().unwrap();
        assert_eq!(editor.finish(old), Err("REQUEST_EXPIRED".into()));
        assert!(editor.busy());
        let polls = Cell::new(0);
        let reply = in_flight.run(|| {
            polls.set(polls.get() + 1);
            polls.get() >= 45000
        });
        assert!(editor.finish(reply).is_err());
        assert!(polls.get() >= 45000);
        inactive(&mut editor);

        let stale = editor.begin().unwrap().run(|| false);
        editor.update_setup(&json!({"marginY":0.421})).unwrap();
        assert_eq!(editor.finish(stale), Err("REQUEST_EXPIRED".into()));
        inactive(&mut editor);
        let bad = editor.begin().unwrap().run(|| false);
        assert_eq!(editor.finish(bad), Err("UNSUPPORTED_OPERATION".into()));
        inactive(&mut editor);
        editor
            .update_setup(&json!({"marginY":row["fresh"]["p"]["marginY"]}))
            .unwrap();
        for key in ["fresh", "edited"] {
            if key == "edited" {
                editor.edit().unwrap();
            }
            let answer = editor.begin().unwrap().run(|| false);
            editor.finish(answer).unwrap();
            equal(editor.preview().unwrap(), &row[key]);
            assert_eq!(editor.commit().unwrap(), 1);
            equal(editor.result().unwrap(), &row[key]);
        }
    }
}
