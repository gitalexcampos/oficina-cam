//! WASM-only test of the editor's worker boundary. All saves are in memory.
//! The only successful calculations used here are fixed-grid controls.
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::{
    compare,
    editor::{Editor, OrdinaryJob},
};
use serde_json::{json, Value};

fn open(input: &Value) -> Result<Editor, String> {
    let target = Target {
        project: "f5-reply".into(),
        setup: "1".into(),
        revision: 1,
    };
    Editor::open(input.clone(), target, Some(6), 3, Language::Pt)
}

fn split(editor: &mut Editor, mode: &str) -> Result<OrdinaryJob, String> {
    let job = OrdinaryJob::separate(editor.begin()?).map_err(|_| "unexpected local job")?;
    let request: Value = serde_json::from_str(&job.request()?).map_err(|_| "invalid request")?;
    assert_eq!(request["p"]["meshMode"], mode);
    assert_eq!(editor.parameters(), Some(&request["p"]));
    Ok(job)
}

fn worker(job: &OrdinaryJob) -> Result<String, String> {
    let input = serde_json::from_str(&job.request()?).map_err(|_| "invalid input")?;
    Ok(compare(input, || false)?.to_string())
}

fn blocked(editor: &mut Editor) {
    assert!(!editor.busy());
    assert!(editor.preview().is_none());
    assert!(editor.result().is_none());
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
}

// Use the same bytes as a valid fixed job, or a copy with its final row omitted.
// Record both outcomes so the same test can measure the pre-fix editor.
fn misplaced(input: &Value, payload: String) -> Result<Value, String> {
    let mut editor = open(input)?;
    let active = split(&mut editor, "adaptive")?;
    let result = editor.finish(active.complete(Ok(payload)));
    let preview = editor.preview().is_some();
    let saved = editor.commit();
    if result.is_err() {
        blocked(&mut editor);
    }
    Ok(json!({"error":result.err(), "preview":preview, "saved":saved.ok()}))
}

#[wasm_bindgen::prelude::wasm_bindgen]
pub fn check_reply(input: &str) -> Result<String, String> {
    let input: Value = serde_json::from_str(input).map_err(|_| "invalid fixture")?;
    let mut editor = open(&input)?;
    let mut fixed = input["p"].clone();
    assert_eq!(fixed["meshMode"], "fixed");
    fixed["pathControl"] = json!("continuous");
    editor.change(fixed.clone(), None)?;
    let job = split(&mut editor, "fixed")?;
    let bytes = worker(&job)?;
    editor.finish(job.complete(Ok(bytes.clone())))?;
    let mut data: Value = serde_json::from_str(&bytes).map_err(|_| "invalid worker result")?;
    assert_eq!(editor.preview(), Some(&data));
    assert_eq!(editor.commit(), Ok(6));
    if fixed["operation"] == "parallel" {
        return Ok(json!({"fixed":data["paths"]}).to_string());
    }
    assert_eq!(fixed["operation"], "rough");
    editor.edit()?;
    blocked(&mut editor);
    let old = split(&mut editor, "adaptive")?;
    assert!(editor.cancel());
    let current = split(&mut editor, "adaptive")?;
    let expired = editor.finish(old.complete(Ok(bytes.clone())));
    assert_eq!(expired, Err("REQUEST_EXPIRED".into()));
    assert!(editor.busy());
    let error = worker(&current);
    assert_eq!(error, Err("UNSUPPORTED_OPERATION".into()));
    let failure = editor.finish(current.complete(error));
    assert_eq!(failure, Err("UNSUPPORTED_OPERATION".into()));
    blocked(&mut editor);
    let next = split(&mut editor, "adaptive")?;
    let unavailable = editor.finish(next.complete(Err("WORKER_FAILED".into())));
    assert_eq!(unavailable, Err("WORKER_FAILED".into()));
    blocked(&mut editor);
    let original = data["paths"].clone();
    let rows = data["paths"].as_array_mut().ok_or("no rows")?;
    assert!(rows.len() > 1);
    rows.pop();
    assert!(data.get("pathEntryHeights").is_none());
    assert!(data.get("pathRetractHeights").is_none());
    let complete = misplaced(&input, bytes)?;
    let partial = misplaced(&input, data.to_string())?;
    Ok(json!({"fixed":original,"complete":complete,"partial":partial}).to_string())
}
