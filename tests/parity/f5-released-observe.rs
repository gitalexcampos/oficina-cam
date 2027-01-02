//! WASM-only test of the editor's worker boundary for a released roughing.
//! The editor calculates the request again and accepts only the same text.
//! Any other reply leaves no preview and nothing to save. All saves are in
//! memory, and each failure returns the name of its reply.
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::{
    compare,
    editor::{Editor, OrdinaryJob},
};
use serde_json::{json, Value};

const ROWS: [&str; 3] = ["paths", "pathEntryHeights", "pathRetractHeights"];

fn open(input: &Value) -> Result<Editor, String> {
    let target = Target {
        project: "f5-released".into(),
        setup: "1".into(),
        revision: 1,
    };
    Editor::open(input.clone(), target, Some(6), 3, Language::Pt)
}

fn require(holds: bool, what: &str) -> Result<(), String> {
    holds.then_some(()).ok_or_else(|| what.into())
}

fn start(editor: &mut Editor) -> Result<OrdinaryJob, String> {
    let job = OrdinaryJob::separate(editor.begin()?).map_err(|_| "unexpected local job")?;
    let request: Value = serde_json::from_str(&job.request()?).map_err(|_| "invalid request")?;
    require(request["p"]["meshMode"] == "adaptive", "adaptive request")?;
    require(
        editor.parameters() == Some(&request["p"]),
        "same parameters",
    )?;
    Ok(job)
}

/// What the worker does with the request of a job, here in the same thread.
fn worker(input: &Value) -> Result<Value, String> {
    let mut editor = open(input)?;
    let job = start(&mut editor)?;
    let request = serde_json::from_str(&job.request()?).map_err(|_| "invalid request")?;
    compare(request, || false)
}

fn list<'a>(data: &'a mut Value, key: &str) -> &'a mut Vec<Value> {
    data[key].as_array_mut().unwrap()
}

fn nudge(v: &mut Value, by: f64) {
    *v = json!(v.as_f64().unwrap() + by);
}

/// Replies which the calculation of this request never gives.
fn altered(data: &Value, others: Vec<(&'static str, Value)>) -> Vec<(&'static str, String)> {
    let mut out: Vec<_> = others
        .into_iter()
        .map(|(k, v)| (k, v.to_string()))
        .collect();
    let mut add = |name, change: &dyn Fn(&mut Value)| {
        let mut v = data.clone();
        change(&mut v);
        out.push((name, v.to_string()));
    };
    add("last row", &|v| {
        for key in ROWS {
            list(v, key).pop();
        }
    });
    add("first row", &|v| {
        for key in ROWS {
            list(v, key).remove(0);
        }
    });
    add("point inside a row", &|v| {
        let inner = |r: &&mut Value| r.as_array().unwrap().len() > 2;
        let row = list(v, "paths").iter_mut().find(inner).unwrap();
        row.as_array_mut().unwrap().remove(1);
    });
    add("other sign of a zero", &|v| {
        v["origin"]["axes"][0][0] = json!(-0.)
    });
    add("row without heights", &|v| {
        list(v, "paths").pop();
    });
    add("repeated row", &|v| {
        for key in ROWS {
            let last = list(v, key).last().unwrap().clone();
            list(v, key).push(last);
        }
    });
    add("lower point", &|v| nudge(&mut v["paths"][1][0][2], -0.001));
    add("higher point", &|v| nudge(&mut v["paths"][1][0][2], 0.5));
    add("moved point", &|v| nudge(&mut v["paths"][1][0][0], 0.001));
    add("lower entry", &|v| nudge(&mut v[ROWS[1]][1], -0.001));
    add("higher retraction", &|v| nudge(&mut v[ROWS[2]][1], 0.001));
    add("other origin", &|v| {
        nudge(&mut v["origin"]["position"][0], 0.001)
    });
    add("other limits", &|v| {
        nudge(&mut v["limits"]["bottom"], -0.001)
    });
    add("other size", &|v| nudge(&mut v["modelSize"][0], 0.001));
    add("no heights", &|v| {
        v.as_object_mut().unwrap().remove(ROWS[1]);
    });
    add("new field", &|v| v["note"] = json!(0));
    add("no motion", &|v| v["paths"] = json!([]));
    add("no object", &|v| *v = json!([]));
    let whole = data.to_string();
    out.push(("cut text", whole[..whole.len() - 1].into()));
    out
}

/// The input is a saved roughing. The other one has the same model and blank
/// with another cutter. `every` also sends each altered reply, and one
/// request is enough for them.
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn check_released(input: &str, other: &str, every: bool) -> Result<String, String> {
    let input: Value = serde_json::from_str(input).map_err(|_| "invalid fixture")?;
    let other: Value = serde_json::from_str(other).map_err(|_| "invalid fixture")?;
    let data = worker(&input)?;
    let mut fixed = input.clone();
    fixed["p"]["meshMode"] = json!("fixed");
    fixed["p"]["pathControl"] = json!("continuous");
    // 1.2 mm keeps the four layers of 1.17 mm.
    let mut deeper = input.clone();
    deeper["p"]["depth"] = json!(1.2);
    let deeper = worker(&deeper)?;
    let rows = |v: &Value| v["paths"].as_array().map(Vec::len);
    require(rows(&deeper) == rows(&data), "rows of the other depth")?;
    let others = vec![
        ("fixed grid", compare(fixed, || false)?),
        ("other cutter", worker(&other)?),
        ("other depth", deeper),
    ];
    let whole = data.to_string();
    let replies = if every {
        altered(&data, others)
    } else {
        others
            .into_iter()
            .map(|(k, v)| (k, v.to_string()))
            .collect()
    };
    let mut editor = open(&input)?;
    let mut refused = Vec::new();
    for (name, reply) in replies {
        require(reply != whole, name)?;
        let job = start(&mut editor)?;
        let result = editor.finish(job.complete(Ok(reply)));
        require(result == Err("INVALID_PATH".into()), name)?;
        let empty = !editor.busy() && editor.preview().is_none() && editor.result().is_none();
        require(empty, name)?;
        let save = editor.commit();
        require(save == Err("CALCULATION_REQUIRED".into()), name)?;
        refused.push(name);
    }
    // A late reply of a cancelled job does not reach the current one.
    let old = start(&mut editor)?;
    require(editor.cancel(), "cancelled job")?;
    let current = start(&mut editor)?;
    let late = editor.finish(old.complete(Ok(whole.clone())));
    require(late == Err("REQUEST_EXPIRED".into()), "late reply")?;
    require(
        editor.busy() && editor.preview().is_none(),
        "after a late reply",
    )?;
    editor.finish(current.complete(Ok(whole)))?;
    require(editor.preview() == Some(&data), "own reply")?;
    require(editor.commit() == Ok(6), "saved own reply")?;
    // The saved operation reopens with its result, and a change drops it.
    editor.edit()?;
    require(editor.preview() == Some(&data), "reopened result")?;
    editor.set_number("depth", 1.)?;
    let empty = editor.preview().is_none() && editor.result().is_none();
    require(empty, "after an edit")?;
    let save = editor.commit();
    require(
        save == Err("CALCULATION_REQUIRED".into()),
        "save after an edit",
    )?;
    Ok(json!({"result": data, "refused": refused}).to_string())
}
