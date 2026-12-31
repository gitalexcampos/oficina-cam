//! Browser transport for the same isolated region inspector as on Windows.
use super::region_support::{fonts, Inspector};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;
type State = Rc<RefCell<Option<Inspector>>>;
struct App {
    state: State,
    ready: Rc<RefCell<String>>,
    backend: String,
}
impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.state.borrow_mut().as_mut().unwrap().draw(ui);
        *self.ready.borrow_mut() = self.backend.clone();
    }
}
#[wasm_bindgen]
pub struct RegionProbe {
    runner: eframe::WebRunner,
    state: State,
    ready: Rc<RefCell<String>>,
}
#[wasm_bindgen]
impl RegionProbe {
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
        regular: Vec<u8>,
        tool: Vec<u8>,
        bold: Vec<u8>,
        semibold: Vec<u8>,
    ) -> Result<(), JsValue> {
        let state = self.state.clone();
        let ready = self.ready.clone();
        self.runner
            .start(
                canvas,
                eframe::WebOptions::default(),
                Box::new(move |cc| {
                    fonts(&cc.egui_ctx, regular, tool, bold, semibold);
                    let renderer = cc.wgpu_render_state.as_ref().ok_or("no renderer")?;
                    let backend = format!("{:?}", renderer.adapter.get_info().backend);
                    *state.borrow_mut() = Some(Inspector::new(&input, renderer));
                    Ok(Box::new(App {
                        state,
                        ready,
                        backend,
                    }))
                }),
            )
            .await
    }
    pub fn backend(&self) -> String {
        self.ready.borrow().clone()
    }
    pub fn metrics(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().metrics.clone()
    }
    pub fn controls(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().controls().to_vec()
    }
    pub fn pointer_snapshot(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().pointer_snapshot()
    }
    pub fn labels(&self) -> String {
        self.state.borrow().as_ref().unwrap().text.clone()
    }
    pub fn heights(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().heights().to_vec()
    }
}
