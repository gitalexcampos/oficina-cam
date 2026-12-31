//! WebAssembly test transport for the same GPU passes as desktop.
#![cfg(target_arch = "wasm32")]
#![forbid(unsafe_code)]
mod scene_support;
use scene_support::Probe;
#[cfg(target_arch = "wasm32")]
mod web {
    use super::*;
    use wasm_bindgen::prelude::*;

    #[wasm_bindgen]
    pub struct Gpu(Probe);

    #[wasm_bindgen]
    impl Gpu {
        pub async fn start(canvas: web_sys::HtmlCanvasElement, gl: bool) -> Result<Gpu, JsValue> {
            Ok(Gpu(Probe::new(canvas, gl).await?))
        }
        pub fn backend(&self) -> String {
            self.0.backend.clone()
        }
        pub fn poll(&self) -> Result<(), JsValue> {
            self.0.poll().map_err(JsValue::from)
        }
        pub async fn draw(&self, bytes: Vec<u8>) -> Result<Vec<u8>, JsValue> {
            Ok(self.0.render(&bytes).await?)
        }
    }
}
