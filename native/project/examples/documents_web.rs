//! Project codec and IndexedDB command transport for the isolated egui host.
#![cfg(target_arch = "wasm32")]
mod recovery_web;
use oficina_project_probe::document::settings::{self, Settings, Storage};
use oficina_project_probe::document::Document;
use serde_json::{json, Value};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(catch,js_namespace=window,js_name=settingsGet)]
    fn get(key: &str) -> Result<Option<String>, JsValue>;
    #[wasm_bindgen(catch,js_namespace=window,js_name=settingsWrite)]
    fn write(key: &str, value: Option<String>) -> Result<(), JsValue>;
}
struct Local;
impl Storage for Local {
    fn get(&self, key: &str) -> Result<Option<String>, settings::Error> {
        get(key).map_err(|_| settings::Error::Read)
    }
    fn write(&mut self, key: &str, value: Option<&str>) -> Result<(), settings::Error> {
        write(key, value.map(str::to_owned)).map_err(|_| settings::Error::Read)
    }
}
#[wasm_bindgen]
pub fn settings_snapshot() -> Result<String, String> {
    settings::recover(&mut Local)
        .and_then(|_| settings::snapshot(&Local))
        .map_err(|e| format!("{e:?}"))
}
#[wasm_bindgen]
pub fn settings_import(raw: &str, expected: &str) -> Result<String, String> {
    Settings::read(raw)
        .and_then(|s| s.apply(&mut Local, expected, |_| false))
        .and_then(|_| settings::snapshot(&Local))
        .map_err(|e| format!("{e:?}"))
}

#[wasm_bindgen]
pub fn compare_files(input: &str) -> Result<String, String> {
    let cases: Vec<Value> = serde_json::from_str(input).map_err(|e| e.to_string())?;
    let mut out = vec![];
    for sample in cases {
        let raw = sample["raw"].as_str().ok_or("missing raw")?;
        let result = Document::read(raw.as_bytes(), sample["external"] == true);
        let changed = result
            .as_ref()
            .ok()
            .filter(|doc| doc.bytes() != raw.as_bytes())
            .and_then(|doc| std::str::from_utf8(doc.bytes()).ok());
        let issue = result.as_ref().err().map(|e| format!("{e:?}"));
        out.push(json!({"name":sample["name"],"issue":issue,"changed":changed}));
    }
    serde_json::to_string(&out).map_err(|e| e.to_string())
}

#[wasm_bindgen]
pub fn embedded_stl(bytes: &[u8]) -> Result<Vec<u8>, String> {
    let doc = Document::read(bytes, false).map_err(|e| format!("{e:?}"))?;
    oficina_project_probe::imports::binary_stl(&doc.active()["model"]).map_err(|e| format!("{e:?}"))
}
#[wasm_bindgen]
pub fn resume_file(raw: &[u8], index: usize) -> Result<Vec<u8>, String> {
    Document::read(raw, false)
        .and_then(|d| d.resume(index))
        .map(|d| d.bytes().to_owned())
        .map_err(|e| format!("{e:?}"))
}
