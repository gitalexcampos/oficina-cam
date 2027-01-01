#![cfg(target_arch = "wasm32")]
use oficina_project_probe::machining;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    pub type Signal;
    #[wasm_bindgen(method)]
    fn cancelled(this: &Signal) -> bool;
}

/// Read a worker-local cancellation signal while the calculation is active.
/// An interrupted pass cannot be published as a completed result.
#[wasm_bindgen]
pub fn calculate_interruptible(raw: &str, signal: &Signal) -> Result<String, String> {
    let input = serde_json::from_str(raw).map_err(|_| "INVALID_ARGUMENT")?;
    let output = machining::compare(input, || signal.cancelled())?;
    serde_json::to_string(&output).map_err(|e| e.to_string())
}

#[wasm_bindgen]
pub fn calculate(raw: &str, stop_at: u32) -> Result<String, String> {
    let input = serde_json::from_str(raw).map_err(|_| "INVALID_ARGUMENT")?;
    let polls = std::cell::Cell::new(0);
    let output = machining::compare(input, || {
        polls.set(polls.get() + 1);
        stop_at != 0 && polls.get() >= stop_at
    })?;
    serde_json::to_string(&output).map_err(|e| e.to_string())
}
