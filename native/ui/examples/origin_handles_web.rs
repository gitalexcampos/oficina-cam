//! Test-only origin projection using the same Math imports as detail_web.
#![cfg(target_arch = "wasm32")]
#[path = "../../examples/origin_support/mod.rs"]
mod origin_support;
#[path = "shared/rotation.rs"]
#[allow(dead_code)]
mod rotation;

#[wasm_bindgen::prelude::wasm_bindgen]
pub fn project_handles(input: &[f64]) -> Vec<f64> {
    origin_support::project(input, rotation::host_trig)
}
