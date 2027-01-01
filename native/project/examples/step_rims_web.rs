#![cfg(target_arch = "wasm32")]
mod step_rims;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(raw: &str) -> Result<String, String> {
    let input = serde_json::from_str(raw).map_err(|_| "INVALID_ARGUMENT")?;
    Ok(step_rims::inspect(input)?.to_string())
}
