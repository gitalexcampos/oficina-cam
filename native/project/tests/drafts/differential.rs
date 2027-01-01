//! A test-only relay of the exact same cases to native Rust and browser WASM.
//! Selection fixtures represent an operator only in this isolated test.
use super::*;
use oficina_parity::editor::preferences::Language;
use oficina_project_probe::drafts::{labels, prepare, resume_family, update_setup};
#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

fn execute(c: &Value) -> Value {
    let p = &c["p"];
    match c["kind"].as_str().unwrap() {
        "shelf" => {
            let mut shelf = Shelf::default();
            let mut states = Vec::new();
            for step in c["steps"].as_array().unwrap() {
                let mut removed = None;
                match step[0].as_str().unwrap() {
                    "park" => shelf.park(step[1].clone(), 1, false).unwrap(),
                    "takeEdit" => removed = shelf.take_edit(step[1].as_u64().unwrap()),
                    "takeNew" => removed = shelf.take_new(step[1].as_u64().unwrap() as usize),
                    "geometry" => shelf.transform(true, |_| {}),
                    "setup" => shelf.update_setup(&step[1]),
                    _ => unreachable!(),
                }
                states.push(json!([
                    shelf.snapshot(),
                    shelf.len(),
                    shelf.count(),
                    shelf.edited(None),
                    shelf.edited(Some(&[1])),
                    shelf.edited(Some(&[2])),
                    shelf.edited(Some(&[])),
                    removed
                ]));
            }
            Value::Array(states)
        }
        "restore" => {
            let restored = Shelf::restore(
                c.get("items"),
                &c["current"],
                c["saved"].as_array().unwrap(),
            );
            restored.map_or(Value::Null, |r| r.snapshot())
        }
        "review" => match confirm_region(p, c["leads"] == true) {
            Ok(()) => json!(true),
            Err(reason) => json!(Language::ALL.map(|lang| reason.message(lang, "lead"))),
        },
        "setup" => {
            let mut next = p.clone();
            update_setup(&mut next, &c["setup"]);
            next
        }
        "prepare" => {
            let mut fields = c["fields"].clone();
            prepare(
                &mut fields,
                &c["defaults"],
                c["operation"].as_str().unwrap(),
                c["dxf"] == true,
            );
            fields
        }
        "resume" => json!(resume_family(
            c["op"].as_str().unwrap(),
            c["request"].as_str().unwrap(),
            c["surface"] == true,
            c["next"] == true
        )),
        "label" => {
            let lang = Language::parse(c["language"].as_str().unwrap()).unwrap();
            let mut shelf = Shelf::default();
            for _ in 0..c["count"].as_u64().unwrap() {
                shelf.park(draft(None), 1, false).unwrap();
            }
            let count = shelf.excluded_count(c["live"] == true, c["program"] == true);
            json!([
                labels::note(lang, c["number"].as_str()),
                labels::excluded(lang, count)
            ])
        }
        "plunge" => {
            let mut choices = PlungeChoices::default();
            let mut result = Vec::new();
            for step in c["steps"].as_array().unwrap() {
                let value = &step["p"];
                let number = step["number"].as_u64().unwrap_or(1);
                let id = step["id"].as_u64();
                match step["action"].as_str().unwrap() {
                    "select" => {
                        let selection = match step["field"].as_str().unwrap() {
                            "tool" => Selection::Tool,
                            "profilePassMode" => Selection::PassMode,
                            "profileRampAngle" => {
                                Selection::RampAngle(step["angle"].as_f64().unwrap())
                            }
                            "library-use" => Selection::LibraryUse,
                            "operation-library-use" => Selection::OperationLibraryUse,
                            _ => Selection::Other,
                        };
                        choices.select(selection, value, number);
                    }
                    "change" => choices.change(step["field"].as_str(), value, number),
                    "edit" => choices.edit(id),
                    "save" => choices.save(id.unwrap(), value, number),
                    "retain" => choices.retain_matching([(id.unwrap(), value, number)]),
                    "use" => result.push(match choices.authorize(value, number, id) {
                        Ok(_) => json!(true),
                        Err(reason) => json!(Language::ALL.map(|lang| reason.message(lang))),
                    }),
                    "matches" => result.push(json!(choices.matches(value, number, id))),
                    _ => unreachable!(),
                }
            }
            Value::Array(result)
        }
        _ => unreachable!(),
    }
}

#[cfg_attr(target_arch = "wasm32", wasm_bindgen)]
pub fn run_draft_cases(payload: &str) -> String {
    let input: Vec<Value> = serde_json::from_str(payload).unwrap();
    serde_json::to_string(&input.iter().map(execute).collect::<Vec<_>>()).unwrap()
}

#[cfg(not(target_arch = "wasm32"))]
#[test]
fn original_cases() {
    let Ok(path) = std::env::var("OFICINA_DRAFT_CASES") else {
        // The standalone cargo run covers the relay. Full oracle comparison is
        // performed only by tests/parity/f1-drafts.mjs.
        let payload = r#"[{"kind":"review","p":{"operation":"drill","drillHoles":[{}]}}]"#;
        assert_eq!(run_draft_cases(payload), "[true]");
        return;
    };
    let cases = std::fs::read_to_string(&path).unwrap();
    let results = run_draft_cases(&cases);
    println!("F1_DRAFT_RESULTS={results}");
}
