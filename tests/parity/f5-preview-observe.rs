//! Read-only experiment on the archived F5 editor. Input is a list of requests.
//! Save touches only the standalone editor's in-memory row. No project or NC output.
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::editor::Editor;
use serde_json::{json, Value};

fn calculate(editor: &mut Editor) -> Result<(), String> {
    let job = editor.begin()?;
    editor.finish(job.run(|| false))
}

fn inspect(request: &Value) -> Result<Value, String> {
    let target = Target {
        project: "f5-test".into(),
        setup: "1".into(),
        revision: 1,
    };
    let mut editor = Editor::open(request.clone(), target, Some(6), 3, Language::Pt)?;
    assert_eq!(editor.setting("meshMode"), Some("adaptive"));
    assert_eq!(editor.setting("pathControl"), Some("continuous"));
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
    let mut fixed = request["p"].clone();
    assert_eq!(fixed["meshMode"], "fixed");
    // Keep pathControl constant across the transition to isolate meshMode.
    fixed["pathControl"] = json!("continuous");
    editor.change(fixed.clone(), None)?;
    assert!(editor.preview().is_none());
    calculate(&mut editor)?;
    let paths = editor.preview().unwrap()["paths"].clone();
    assert_eq!(editor.commit()?, 6);
    assert_eq!(editor.saved().unwrap()["parameters"], fixed);
    editor.edit()?;
    let mut effective = fixed.clone();
    effective["meshMode"] = json!("adaptive");
    assert_eq!(editor.parameters(), Some(&effective));
    let retained = editor.preview().is_some_and(|data| data["paths"] == paths);
    let absent = editor.preview().is_none();
    let second_save = editor.commit();
    if !retained {
        assert!(absent);
        assert_eq!(second_save, Err("CALCULATION_REQUIRED".into()));
    }
    let saved_previous = second_save == Ok(6)
        && editor.saved().unwrap()["parameters"] == effective
        && editor.result().is_some_and(|data| data["paths"] == paths);
    if second_save.is_ok() {
        editor.edit()?;
    }
    let recalculation = calculate(&mut editor);
    let can_save = editor.preview().is_some();
    if recalculation.is_err() {
        assert!(!can_save);
        assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
    }
    // A change always invalidates the pending reply. Check the actual editor,
    // including a fixed result delivered after switching the mesh back.
    editor.change(fixed, None)?;
    let late = editor.begin()?.run(|| false);
    editor.change(effective, None)?;
    assert_eq!(editor.finish(late), Err("REQUEST_EXPIRED".into()));
    assert!(editor.preview().is_none());
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
    Ok(json!({
        "paths":paths, "retained":retained, "savedPrevious":saved_previous,
        "recalculationError":recalculation.err(), "canSaveAfterCalculation":can_save
    }))
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn observe(request: &str) -> Result<String, String> {
    let request = serde_json::from_str(request).map_err(|_| "invalid fixture")?;
    let observed = inspect(&request)?;
    serde_json::to_string(&observed).map_err(|_| "invalid observation".into())
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    let inputs: Vec<Value> = serde_json::from_reader(std::io::stdin().lock()).unwrap();
    for request in inputs {
        println!("{}", inspect(&request).unwrap());
    }
}
