//! WASM test transport. The editor, button and preview share the native code.
#![cfg(target_arch = "wasm32")]
mod command_support;
use command_support::{fonts, CommandProbe};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct BrowserCommand {
    runner: eframe::WebRunner,
    trace: Rc<RefCell<String>>,
    output: Rc<RefCell<Vec<u8>>>,
    guides: Rc<RefCell<Vec<u8>>>,
}

struct Inspector {
    probe: CommandProbe,
    trace: Rc<RefCell<String>>,
    output: Rc<RefCell<Vec<u8>>>,
    guides: Rc<RefCell<Vec<u8>>>,
    gpu: String,
}
impl eframe::App for Inspector {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.probe.ui(ui);
        let state = format!("{}|{}", self.gpu, self.probe.state());
        if *self.trace.borrow() != state {
            *self.trace.borrow_mut() = state;
            *self.guides.borrow_mut() = self.probe.guides();
            *self.output.borrow_mut() = self.probe.output().to_vec();
        }
    }
}
#[wasm_bindgen]
impl BrowserCommand {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            runner: eframe::WebRunner::new(),
            trace: Rc::default(),
            output: Rc::default(),
            guides: Rc::default(),
        }
    }
    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        font: Vec<u8>,
        bold: Vec<u8>,
        fixture: Vec<u8>,
        touch: bool,
        gl_only: bool,
        view: Vec<u8>,
        labels: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        let trace = self.trace.clone();
        let output = self.output.clone();
        let guides = self.guides.clone();
        let mut options = eframe::WebOptions::default();
        if gl_only {
            let eframe::egui_wgpu::WgpuSetup::CreateNew(config) =
                &mut options.wgpu_options.wgpu_setup
            else {
                return Err(JsValue::from_str("a fresh adapter is required"));
            };
            config.instance_descriptor.backends = eframe::wgpu::Backends::GL;
        }
        self.runner
            .start(
                canvas,
                options,
                Box::new(move |cc| {
                    fonts(&cc.egui_ctx, font, bold, labels);
                    let render = cc.wgpu_render_state.as_ref().ok_or("no render state")?;
                    let gpu = format!("{:?}", render.adapter.get_info().backend);
                    let probe = CommandProbe::new(touch, fixture);
                    #[cfg(feature = "inspector-scene")]
                    let probe = {
                        let mut p = probe;
                        p.attach(&cc.egui_ctx, render.clone(), &view)?;
                        p
                    };
                    #[cfg(not(feature = "inspector-scene"))]
                    let _ = view;
                    Ok(Box::new(Inspector {
                        probe,
                        trace,
                        output,
                        guides,
                        gpu,
                    }))
                }),
            )
            .await
    }
    pub fn state(&self) -> String {
        self.trace.borrow().clone()
    }
    pub fn output(&self) -> Vec<u8> {
        self.output.borrow().clone()
    }
    pub fn guides(&self) -> Vec<u8> {
        self.guides.borrow().clone()
    }
    pub fn stop(&self) {
        self.runner.destroy();
    }
}
