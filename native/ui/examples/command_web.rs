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
    session: Rc<RefCell<(Vec<u32>, Vec<u8>)>>,
    #[cfg(feature = "inspector-time")]
    status: Rc<RefCell<(String, String, Option<f64>)>>,
    added: Rc<RefCell<(String, String, Vec<u8>)>>,
}

struct Inspector {
    probe: CommandProbe,
    trace: Rc<RefCell<String>>,
    output: Rc<RefCell<Vec<u8>>>,
    guides: Rc<RefCell<Vec<u8>>>,
    session: Rc<RefCell<(Vec<u32>, Vec<u8>)>>,
    #[cfg(feature = "inspector-time")]
    status: Rc<RefCell<(String, String, Option<f64>)>>,
    added: Rc<RefCell<(String, String, Vec<u8>)>>,
    gpu: String,
}
impl eframe::App for Inspector {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.probe.ui(ui);
        let state = format!("{}|{}", self.gpu, self.probe.state());
        if *self.trace.borrow() != state {
            *self.trace.borrow_mut() = state;
            #[cfg(feature = "inspector-time")]
            {
                *self.status.borrow_mut() = self.probe.status();
            }
            *self.guides.borrow_mut() = self.probe.guides();
            *self.output.borrow_mut() = self.probe.output().to_vec();
            #[cfg(feature = "inspector-project")]
            if let Some(entry) = self.probe.added() {
                let buffer = entry
                    .drawing
                    .as_ref()
                    .map(command_support::face::transfer)
                    .transpose()
                    .expect("previously validated drawing")
                    .unwrap_or_default();
                *self.session.borrow_mut() = (
                    vec![
                        entry.selected_id.unwrap_or(0) as u32,
                        entry.next_id as u32,
                        entry.included as u32,
                    ],
                    buffer,
                );
                *self.added.borrow_mut() = (
                    entry.state.to_owned(),
                    entry.message.to_owned(),
                    entry.document.clone(),
                );
            }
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
            added: Rc::default(),
            session: Rc::default(),
            #[cfg(feature = "inspector-time")]
            status: Rc::default(),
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
        project: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        #[cfg(not(feature = "inspector-project"))]
        let _ = project;
        let added = self.added.clone();
        let session = self.session.clone();
        #[cfg(feature = "inspector-time")]
        let status = self.status.clone();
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
                        #[cfg(feature = "inspector-project")]
                        if let Some(input) = project {
                            p.set_project(&input)?;
                        }
                        p
                    };
                    #[cfg(not(feature = "inspector-scene"))]
                    let _ = view;
                    Ok(Box::new(Inspector {
                        probe,
                        trace,
                        output,
                        guides,
                        added,
                        session,
                        #[cfg(feature = "inspector-time")]
                        status,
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
    #[wasm_bindgen(js_name=addState)]
    pub fn add_state(&self) -> String {
        self.added.borrow().0.clone()
    }
    #[wasm_bindgen(js_name=addMessage)]
    pub fn add_message(&self) -> String {
        self.added.borrow().1.clone()
    }
    #[wasm_bindgen(js_name=documentBytes)]
    pub fn document_bytes(&self) -> Vec<u8> {
        self.added.borrow().2.clone()
    }
    #[wasm_bindgen(js_name=operationSelection)]
    pub fn selection(&self) -> Vec<u32> {
        self.session.borrow().0.clone()
    }
    #[wasm_bindgen(js_name=operationPreview)]
    pub fn operation_preview(&self) -> Vec<u8> {
        self.session.borrow().1.clone()
    }
    #[cfg(feature = "inspector-time")]
    #[wasm_bindgen(js_name=statusText)]
    pub fn status_text(&self) -> String {
        self.status.borrow().0.clone()
    }
    #[cfg(feature = "inspector-time")]
    #[wasm_bindgen(js_name=statusTotal)]
    pub fn status_total(&self) -> String {
        self.status.borrow().1.clone()
    }
    #[cfg(feature = "inspector-time")]
    #[wasm_bindgen(js_name=statusSeconds)]
    pub fn status_seconds(&self) -> Option<f64> {
        self.status.borrow().2
    }

    pub fn stop(&self) {
        self.runner.destroy();
    }
}
