#![cfg(target_arch = "wasm32")]
mod step_holes;
use oficina_project_probe::machining;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(raw: &str) -> Result<String, String> {
    let input = machining::read_input(raw.as_bytes())?;
    let output = step_holes::inspect(input)?;
    Ok(output.to_string())
}
