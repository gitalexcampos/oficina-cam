use super::*;
use oficina_parity::editor::commands::{restricted_mode, Model};
#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

fn snapshot(p: &Program<u64>) -> Value {
    json!([
        p.ordered().map(|v| &v["id"]).collect::<Vec<_>>(),
        p.chosen(),
        p.eligible(|_| true),
        states(p)
    ])
}
fn undo(c: &Value) -> Value {
    let mut p = open(&[row(1, "face")]);
    let mut journal = Journal::default();
    let mut keys = vec![];
    let toggle = |p: &mut Program<u64>| p.select(1, p.chosen().is_empty()).unwrap();
    for _ in 0..c["turns"].as_u64().unwrap() {
        let (_, key) = journal.record(&mut p, 1, |p| {
            for _ in 0..c["edits"].as_u64().unwrap() {
                toggle(p);
            }
        });
        keys.push(key.unwrap());
    }
    if c["probe"] == "outside" {
        toggle(&mut p);
    }
    if c["probe"] == "tab" {
        p.set_guards(Guards {
            inactive: true,
            ..Default::default()
        });
    }
    let mut traces = vec![];
    let mut restore = |p: &mut Program<u64>, key: &_, busy| {
        let state = match journal.restore(p, key, busy) {
            Ok(()) => "undone",
            Err(UndoError::Busy) => "undoBusy",
            Err(UndoError::Expired) => "undoExpired",
            Err(UndoError::Tab) => "undoTab",
            Err(UndoError::Changed) => "undoChanged",
        };
        traces.push(json!([
            state,
            !p.chosen().is_empty(),
            p.changes().revision,
            p.autosave_paused()
        ]));
    };
    let first = if c["probe"] == "oldest" {
        &keys[0]
    } else {
        keys.last().unwrap()
    };
    restore(&mut p, first, c["probe"] == "busy");
    p.set_guards(Guards::default());
    for key in keys.iter().rev() {
        restore(&mut p, key, false);
    }
    Value::Array(traces)
}
fn execute(c: &Value) -> Value {
    let kind = c["kind"].as_str().unwrap();
    let flag = |s: &str| c[s] == true;
    let kind = if kind == "contact" { "batch" } else { kind };
    match kind {
        "undo" => return undo(c),
        "tree" => {
            let mut p = open(&[]);
            let mut defaults = row(1, "face");
            defaults["parameters"]["diameter"] = json!(6);
            p.start(defaults).unwrap();
            p.change(row(1, "face")["parameters"].clone(), Some("diameter"))
                .unwrap();
            if flag("ready") {
                let job = p.calculate().unwrap();
                p.finish(&job, ok(10), None).unwrap();
            }
            let id = p.save(|_| true).unwrap();
            let mut trace = Vec::new();
            for i in 0..3 {
                if i > 0 {
                    p.select(id, i == 2).unwrap();
                }
                let op = p.operation(id).unwrap();
                trace.push(json!([
                    id,
                    op["parameters"]["diameter"],
                    op["selected"],
                    p.highlight(),
                    p.editing_id(),
                    p.state(id).unwrap().key(),
                    p.result(id).is_some(),
                    p.eligible(|_| true)
                ]));
            }
            return Value::Array(trace);
        }
        "access" => {
            return json!(format!(
                "{:?}",
                restricted_mode(
                    c["global"].as_str().unwrap_or(""),
                    c["agent"].as_str(),
                    c["request"].as_str()
                )
            )
            .to_lowercase())
        }
        "family" => {
            return json!(Model {
                dxf: flag("dxf"),
                assembly: flag("assembly"),
                indexed: flag("indexed")
            }
            .new_operation(c["family"].as_str().unwrap()))
        }
        "external" => {
            return json!(external_dependency(
                c["rows"].as_array().unwrap(),
                c["id"].clone()
            ))
        }
        _ => {}
    }
    let mut p = open(c["rows"].as_array().unwrap());
    let mut outputs = vec![];
    let mut job = p.recalculate(None).unwrap();
    loop {
        let id = job.id().unwrap();
        if kind == "batch" && job.input().is_ok() {
            outputs.push(snapshot(&p));
        }
        let source = if kind != "rotary" || flag("sources") {
            "radial-1"
        } else {
            "radial-old"
        };
        let guarded = kind == "rotary" && id == 2;
        let mut result = Ok(Outcome::checked(
            id,
            true,
            !guarded || flag("holder"),
            !guarded || flag("fixture"),
        )
        .rotary(format!("radial-{id}"), vec![source.into()]));
        if kind == "batch" && c["at"] == id {
            match c["state"].as_str().unwrap() {
                "error" => result = Err(Failure::Calculation("test".into())),
                "collision" => result = Err(Failure::Collision("fixture".into())),
                "cancel" => {
                    p.cancel();
                    assert_eq!(p.finish(&job, result, None).unwrap_err(), Refusal::Stale);
                    break;
                }
                _ => {}
            }
        }
        let Some(next) = p.finish(&job, result, None).unwrap() else {
            break;
        };
        job = next;
    }
    if kind == "batch" {
        outputs.push(snapshot(&p));
        return Value::Array(outputs);
    }
    if kind == "rotary" {
        p.select(1, flag("first")).unwrap();
        p.select(2, flag("last")).unwrap();
        return snapshot(&p);
    }
    let id = c["id"].as_u64().unwrap();
    match c["change"].as_str().unwrap() {
        "remove" => p.remove(id).unwrap(),
        "up" | "down" => p.move_row(id, c["change"] == "up").unwrap(),
        "exclude" => p.select(id, false).unwrap(),
        "recalculate" => {
            p.recalculate(Some(id)).unwrap();
            p.cancel();
        }
        "name" | "diameter" => {
            p.edit(id).unwrap();
            if c["change"] == "name" {
                p.metadata("B", 1, None).unwrap();
            } else {
                let mut v = p.active().unwrap()["parameters"].clone();
                v["diameter"] = json!(7);
                p.change(v, None).unwrap();
            }
            p.save(|_| true).unwrap();
        }
        _ => unreachable!(),
    }
    snapshot(&p)
}

#[cfg_attr(target_arch = "wasm32", wasm_bindgen)]
pub fn run_program_cases(payload: &str) -> String {
    let input: Vec<Value> = serde_json::from_str(payload).unwrap();
    serde_json::to_string(&input.iter().map(execute).collect::<Vec<_>>()).unwrap()
}

#[cfg(not(target_arch = "wasm32"))]
#[test]
fn relay() {
    if let Ok(path) = std::env::var("OFICINA_PROGRAM_CASES") {
        println!(
            "F1_PROGRAM_RESULTS={}",
            run_program_cases(&fs::read_to_string(path).unwrap())
        );
    } else {
        assert_eq!(
            run_program_cases(r#"[{"kind":"access","global":"read"}]"#),
            r#"["read"]"#
        );
    }
}
