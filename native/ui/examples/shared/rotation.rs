//! Keep the trigonometric host used by the portable projection on each target.
#[cfg(target_arch = "wasm32")]
pub(super) fn host_trig(angle: f64) -> (f64, f64) {
    use wasm_bindgen::prelude::wasm_bindgen;
    #[wasm_bindgen]
    extern "C" {
        #[wasm_bindgen(js_namespace=Math)]
        fn sin(angle: f64) -> f64;
        #[wasm_bindgen(js_namespace=Math)]
        fn cos(angle: f64) -> f64;
    }
    (sin(angle), cos(angle))
}
#[cfg(not(target_arch = "wasm32"))]
pub(super) fn host_trig(angle: f64) -> (f64, f64) {
    angle.sin_cos()
}

#[cfg(target_arch = "wasm32")]
pub(crate) fn host_exp(value: f64) -> f64 {
    use wasm_bindgen::prelude::wasm_bindgen;
    #[wasm_bindgen]
    extern "C" {
        #[wasm_bindgen(js_namespace = Math)]
        fn exp(x: f64) -> f64;
    }
    exp(value)
}

#[cfg(not(target_arch = "wasm32"))]
pub(crate) fn host_exp(value: f64) -> f64 {
    value.exp()
}
