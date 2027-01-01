#![cfg(target_arch = "wasm32")]
mod tool_numbers;
use oficina_project_probe::machining;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(raw: &str) -> Result<String, String> {
    tool_numbers::inspect(machining::read_input(raw.as_bytes())?).map(|v| v.to_string())
}
