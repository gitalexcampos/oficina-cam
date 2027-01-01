#![cfg(target_arch = "wasm32")]
mod sweep_evidence;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(line: &str) -> String {
    sweep_evidence::inspect(line)
}
