//! Test transport only. State is retained across commands, including simulated failed writes.
use oficina_project_probe::tooling::{fusion_message, validate_preset, validate_tool, Library};
use serde_json::{json, Value};

fn dispatch(lib: &mut Library, event: &Value) -> Result<Value, String> {
    let p = &event["params"];
    let id = event["id"].as_str().unwrap_or("");
    match event["command"].as_str().unwrap() {
        "seed" => {
            lib.seed_defaults(p)?;
            Ok(json!(lib.tools()))
        }
        "migrate" => {
            lib.migrate_cutting(p)?;
            Ok(json!(lib.tools()))
        }
        "default" => lib.default_tool(id, event["subtype"].as_str()),
        "identity" => Ok(oficina_project_probe::tooling::project_tool_key(p)),
        "factory" => {
            *lib = Library::factory()?;
            Ok(Value::Null)
        }
        "reset" => {
            *lib = Library::default();
            Ok(Value::Null)
        }
        "reopen" => {
            *lib = lib.backup().open()?;
            let backup = lib.backup();
            let parse = |s: &str| serde_json::from_str::<Value>(s).unwrap();
            Ok(json!([
                parse(&backup.tools),
                parse(&backup.presets),
                parse(&backup.migrated)
            ]))
        }
        "sync" => {
            lib.sync()?;
            Ok(Value::Null)
        }
        "tool" => validate_tool(p),
        "preset" => validate_preset(p),
        "save" => lib.save_tool(p, event.get("original"), id),
        "delete" => {
            lib.delete_tool(p)?;
            Ok(Value::Null)
        }
        "edit" => lib.save_preset(p, event["prior"].as_str(), id),
        "backup" => lib.import_presets(event["raw"].as_str().unwrap(), event["replace"] == true),
        "import" => lib.import_file(
            event["raw"].as_str().unwrap(),
            || id.into(),
            |_| {
                if let Some(message) = event["failure"].as_str() {
                    Err(message.into())
                } else {
                    Ok(())
                }
            },
        ),
        "copy" => lib.copy_tool(id, &event["shown"], p),
        "apply" => lib
            .preview(id, event.get("shown").unwrap_or(p))?
            .apply(lib, p, event["busy"] == true),
        "materials" => Ok(json!(lib.materials(p))),
        "proposal" => lib.proposal(id, p),
        "message" => Ok(json!(fusion_message(id, p))),
        unknown => panic!("Unknown command {unknown}"),
    }
}

#[cfg_attr(target_arch = "wasm32", wasm_bindgen::prelude::wasm_bindgen)]
pub fn replay(raw: &str) -> String {
    let events: Vec<Value> = serde_json::from_str(raw).unwrap();
    let mut library = Library::default();
    let replies: Vec<Value> = events
        .iter()
        .map(|e| {
            let before = library.clone();
            match dispatch(&mut library, e) {
                Ok(response) => response,
                Err(message) => {
                    assert_eq!(library, before);
                    json!({"error":message})
                }
            }
        })
        .collect();
    serde_json::to_string(&replies).unwrap()
}
