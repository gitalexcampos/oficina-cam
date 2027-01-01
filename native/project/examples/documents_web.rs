//! Project codec and IndexedDB command transport for the isolated egui host.
#![cfg(target_arch = "wasm32")]
mod recovery_web;
use oficina_project_probe::document::Document;
use serde_json::{json, Value};
use wasm_bindgen::prelude::*;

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
pub fn resume_file(raw: &[u8], index: usize) -> Result<Vec<u8>, String> {
    Document::read(raw, false)
        .and_then(|d| d.resume(index))
        .map(|d| d.bytes().to_owned())
        .map_err(|e| format!("{e:?}"))
}
