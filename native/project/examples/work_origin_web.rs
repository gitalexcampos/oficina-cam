//! WASM counterpart of the Windows fixture.
#![cfg(target_arch = "wasm32")]
mod origin_contract;

#[wasm_bindgen::prelude::wasm_bindgen]
pub fn work_origins(input: &[u8]) -> Vec<u8> {
    origin_contract::compare(input)
}
