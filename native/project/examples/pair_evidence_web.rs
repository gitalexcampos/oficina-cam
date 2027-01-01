#![cfg(target_arch = "wasm32")]
mod pair_evidence;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(line: &str) -> String {
    pair_evidence::inspect(line)
}
