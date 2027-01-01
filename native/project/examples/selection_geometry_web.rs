#![cfg(target_arch = "wasm32")]
mod selection_geometry;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn inspect(line: &str) -> String {
    selection_geometry::inspect(line)
}
