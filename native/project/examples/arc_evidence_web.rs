#![cfg(target_arch = "wasm32")]
mod arc_evidence;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(raw: &str) -> String {
    arc_evidence::inspect(raw)
}
