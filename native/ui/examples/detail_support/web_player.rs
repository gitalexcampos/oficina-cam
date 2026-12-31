//! Isolated browser instance for real pointer and keyboard events.
use crate::detail_support::timeline::{fonts, Player};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;
type Shared = Rc<RefCell<Option<Player>>>;

struct App {
    state: Shared,
    adapter: String,
    ready: Rc<RefCell<String>>,
}
impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.state.borrow_mut().as_mut().unwrap().ui(ui);
        *self.ready.borrow_mut() = self.adapter.clone();
    }
}
#[wasm_bindgen]
pub struct TimelineProbe {
    runner: eframe::WebRunner,
    state: Shared,
    ready: Rc<RefCell<String>>,
}
#[wasm_bindgen]
impl TimelineProbe {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            runner: eframe::WebRunner::new(),
            state: Rc::default(),
            ready: Rc::default(),
        }
    }
    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        input: Vec<f64>,
        tablet: bool,
        faces: Vec<JsValue>,
    ) -> Result<(), JsValue> {
        let bytes: Vec<Vec<u8>> = faces
            .into_iter()
            .map(|v| v.unchecked_into::<web_sys::js_sys::Uint8Array>().to_vec())
            .collect();
        let state = self.state.clone();
        let ready = self.ready.clone();
        self.runner
            .start(
                canvas,
                eframe::WebOptions::default(),
                Box::new(move |cc| {
                    fonts(&cc.egui_ctx, bytes);
                    let renderer = cc.wgpu_render_state.as_ref().ok_or("no renderer")?;
                    let adapter = format!("{:?}", renderer.adapter.get_info().backend);
                    *state.borrow_mut() = Some(Player::new(&cc.egui_ctx, renderer, &input, tablet));
                    Ok(Box::new(App {
                        state,
                        adapter,
                        ready,
                    }))
                }),
            )
            .await
    }
    pub fn backend(&self) -> String {
        self.ready.borrow().clone()
    }
    pub fn prepare_resume(&self, feeds: Vec<f64>) {
        self.state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .prepare_resume(&feeds);
    }
    pub fn control_clock(&self, manual: bool) {
        self.state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .control_clock(manual);
    }
    pub fn finish_pause(&self, now_ms: f64) {
        self.state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .finish_pause(now_ms);
    }
    pub fn playback_refusal(&self) -> String {
        self.state.borrow().as_ref().unwrap().playback_refusal()
    }
    pub fn playing(&self) -> bool {
        self.state.borrow().as_ref().unwrap().playing()
    }
    pub fn play_boxes(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().play_boxes()
    }
    pub fn playback_metrics(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().playback_metrics()
    }
    pub fn play_labels(&self) -> String {
        self.state.borrow().as_ref().unwrap().play_labels()
    }
    pub fn sample_ticks(&self, times: Vec<f64>) -> web_sys::js_sys::Array {
        let (data, labels) = self
            .state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .sample_ticks(&times);
        let result = web_sys::js_sys::Array::new();
        result.push(&web_sys::js_sys::Float64Array::from(data.as_slice()));
        result.push(&JsValue::from_str(&labels));
        result
    }
    pub fn cube(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().cube()
    }
    pub fn legend(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().legend()
    }
    pub fn panel(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().panel()
    }
    pub fn measures(&self) -> String {
        self.state.borrow().as_ref().unwrap().measures().to_owned()
    }
    pub fn view_focus(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().view_focus().to_vec()
    }
    pub fn camera(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().camera()
    }
    pub fn snapshot(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().snapshot()
    }
    pub fn live_metrics(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().live_metrics()
    }
    pub fn range(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().range()
    }
    pub fn labels(&self) -> String {
        self.state.borrow().as_ref().unwrap().labels()
    }
    pub fn heights(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().heights().to_vec()
    }
}
