#![cfg(all(feature = "host", not(target_arch = "wasm32")))]
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::{drafts::plunge::Selection, machining::editor::Editor};
use serde_json::{json, Value};
use std::{process::Command, sync::OnceLock};
#[path = "editor/standards.rs"]
mod standards;
#[path = "editor/step.rs"]
mod step;

fn reference() -> &'static [Value] {
    static DATA: OnceLock<Vec<Value>> = OnceLock::new();
    DATA.get_or_init(|| {
        let js = r#"
        import {authorizedCases} from './tests/parity/f5/profile.mjs';
        import {authorized} from './tests/parity/f5/closed.mjs';
        import {flat} from './tests/parity/f5/editor.mjs';
        import {generate} from './src/cam/engine.js';
        const input=flat();
        const {paths,limits,origin}=generate(input.model,input.p,undefined,{flatDrillAuthorized:true});
        console.log(JSON.stringify([{id:'flat',input,expected:{paths,limits,origin}},...await authorizedCases(),...authorized()]));
        "#;
        let out=Command::new("node").current_dir(concat!(env!("CARGO_MANIFEST_DIR"),"/../.."))
            .args(["--input-type=module","-e",js]).output().unwrap();
        assert!(out.status.success(),"{}",String::from_utf8_lossy(&out.stderr));
        serde_json::from_slice(&out.stdout).unwrap()
    })
}
fn open(request: &Value) -> Result<Editor, String> {
    let target = Target {
        project: "A".into(),
        setup: "1".into(),
        revision: 11,
    };
    Editor::open(request.clone(), target, None, 3, Language::Pt)
}
fn equal(a: &Value, b: &Value, at: &str) {
    match (a, b) {
        (Value::Number(_), Value::Number(_)) => assert_eq!(a.as_f64(), b.as_f64(), "{at}"),
        (Value::Array(aa), Value::Array(bb)) => {
            assert_eq!(aa.len(), bb.len(), "{at}");
            for (i, (x, y)) in aa.iter().zip(bb).enumerate() {
                equal(x, y, &format!("{at}[{i}]"))
            }
        }
        (Value::Object(aa), Value::Object(bb)) => {
            assert_eq!(aa.len(), bb.len(), "{at}");
            for (k, v) in bb {
                equal(&aa[k], v, &format!("{at}.{k}"))
            }
        }
        _ => assert!(a == b, "{at}: mismatching value or type"),
    }
}
fn calculate(editor: &mut Editor) -> Result<(), String> {
    let reply = editor.begin()?.run(|| false);
    editor.finish(reply)
}
fn check(editor: &Editor, row: &Value) {
    let result = editor.preview().unwrap();
    for (key, val) in row["expected"].as_object().unwrap() {
        equal(&result[key], val, &format!("{}.{}", row["id"], key));
    }
}
#[test]
fn authorized_worker_matches_js() {
    assert_eq!(reference().len(), 79);
    let mut errors = Vec::new();
    for row in reference() {
        let outcome = open(&row["input"]).and_then(|mut editor| {
            editor.choose(if row["id"] == "flat" {
                Selection::Tool
            } else {
                Selection::PassMode
            })?;
            calculate(&mut editor)?;
            if row["error"].is_null() {
                check(&editor, row)
            }
            Ok(())
        });
        if outcome.as_ref().err().map(String::as_str) != row["error"].as_str() {
            errors.push(format!("{}: {outcome:?} vs {}", row["id"], row["error"]));
        }
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}
#[test]
fn flat_choice_is_scoped_to_editor_and_tool() -> Result<(), String> {
    let row = &reference()[0];
    let mut ed = open(&row["input"])?;
    assert!(ed.begin().is_err());
    ed.choose(Selection::Tool)?;
    let late = ed.begin()?.run(|| false);
    let mut other = open(&row["input"])?;
    assert!(other.finish(late).is_err());
    assert!(other.begin().is_err());
    assert!(ed.cancel());
    calculate(&mut ed)?;
    check(&ed, row);
    assert_eq!(ed.commit()?, 1);
    ed.edit()?;
    calculate(&mut ed)?;
    ed.metadata("A", 4)?;
    // app.js retains paths for metadata-only changes. The cutter choice is
    // revoked, including when that preview is saved and then reopened.
    assert!(ed.preview().is_some());
    assert_eq!(ed.commit()?, 1);
    assert!(ed.begin().is_err());
    ed.edit()?;
    assert!(ed.begin().is_err());
    ed.choose(Selection::Tool)?;
    let old = ed.begin()?.run(|| false);
    ed.set_number("diameter", 3.)?;
    assert!(ed.finish(old).is_err());
    assert!(ed.begin().is_err());
    assert!(ed.preview().is_none());
    Ok(())
}
#[test]
fn shared_setup_invalidates_saved_and_running_without_granting_choices() -> Result<(), String> {
    let mut editor = open(&reference()[1]["input"])?;
    editor.choose(Selection::PassMode)?;
    calculate(&mut editor)?;
    editor.commit()?;
    let old = editor.result_bytes().unwrap();
    assert!(editor
        .update_setup(&json!({"top":0,"operation":"face"}))
        .is_err());
    assert_eq!(editor.result_bytes().unwrap(), old);
    editor.update_setup(&json!({"originAxis":"y-"}))?;
    assert!(editor.result().is_none());
    let late = editor.begin()?.run(|| false);
    editor.update_setup(&json!({"originAxis":"x-","marginX":0.125}))?;
    assert!(!editor.busy());
    let current = editor.begin()?;
    assert!(editor.finish(late).is_err());
    assert!(editor.busy());
    editor.finish(current.run(|| false))?;
    assert_ne!(editor.result_bytes().unwrap(), old);
    assert_eq!(editor.saved().unwrap()["parameters"]["originAxis"], "x-");
    Ok(())
}
#[test]
fn unavailable_entry_does_not_change_fields() -> Result<(), String> {
    let mut request = reference()[1]["input"].clone();
    request["p"]["profilePassMode"] = json!("multiple");
    request["p"]["profileRampAngle"] = json!(3);
    request["model"]["assemblyIssues"] = json!([]);
    let mut editor = open(&request)?;
    let before = editor.parameters().unwrap().clone();
    assert!(editor.select_pass("vertical").is_err());
    assert_eq!(editor.parameters(), Some(&before));
    Ok(())
}
#[test]
fn angle_transition_requires_fresh_axial_feed() -> Result<(), String> {
    let row = &reference()[1];
    let mut request = row["input"].clone();
    request["p"]["profilePassMode"] = json!("multiple");
    request["p"]["profileRampAngle"] = json!(2);
    let mut ed = open(&request)?;
    ed.contour_angle(90.)?;
    assert_eq!(ed.setting("profilePassMode"), Some("vertical"));
    assert_eq!(ed.field("plunge"), None);
    assert!(ed.begin().is_err());
    ed.set_number("plunge", 300.)?;
    calculate(&mut ed)?;
    check(&ed, row);
    ed.contour_angle(3.)?;
    assert!(ed.preview().is_none());
    assert_eq!(ed.setting("profilePassMode"), Some("multiple"));
    assert_eq!(ed.field("profileRampAngle"), Some(3.));
    Ok(())
}
