#![cfg(target_arch = "wasm32")]
mod camera_support;
use camera_support::Panel;
use oficina_project_probe::machining::read_input;
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn replay(bytes: &[u8]) -> Result<String, JsValue> {
    Ok(camera_support::replay(bytes)?)
}

type Shared = Rc<RefCell<Panel>>;
struct App(Shared);

impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.0.borrow_mut().ui(ui);
    }
}

#[wasm_bindgen]
pub struct CameraView {
    panel: Shared,
    runner: eframe::WebRunner,
    ctx: Rc<RefCell<Option<egui::Context>>>,
}

#[wasm_bindgen]
impl CameraView {
    #[wasm_bindgen(constructor)]
    pub fn new(data: &[u8], lang: &str, tablet: bool) -> Result<Self, JsValue> {
        let panel = Panel::new(&read_input(data)?, lang, tablet)?;
        Ok(Self {
            panel: Rc::new(RefCell::new(panel)),
            runner: eframe::WebRunner::new(),
            ctx: Default::default(),
        })
    }

    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        cjk: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        let panel = self.panel.clone();
        let ctx = self.ctx.clone();
        let mut options = eframe::WebOptions::default();
        let eframe::egui_wgpu::WgpuSetup::CreateNew(cfg) = &mut options.wgpu_options.wgpu_setup
        else {
            return Err(JsValue::from_str("adapter"));
        };
        cfg.instance_descriptor.backends = eframe::wgpu::Backends::GL;
        self.runner
            .start(
                canvas,
                options,
                Box::new(move |cc| {
                    if let Some(font) = cjk {
                        cc.egui_ctx.add_font(egui::FontInsert::new(
                            "Microsoft JhengHei",
                            egui::FontData::from_owned(font),
                            vec![egui::InsertFontFamily {
                                family: egui::FontFamily::Proportional,
                                priority: egui::FontPriority::Lowest,
                            }],
                        ));
                    }
                    ctx.replace(Some(cc.egui_ctx.clone()));
                    Ok(Box::new(App(panel)))
                }),
            )
            .await
    }

    pub fn event(&self, data: &[u8]) -> Result<String, JsValue> {
        let value = self.panel.borrow_mut().event(&read_input(data)?)?;
        if let Some(ctx) = self.ctx.borrow().as_ref() {
            ctx.request_repaint();
        }
        Ok(value.to_string())
    }

    pub fn screen(&self) -> Result<String, JsValue> {
        Ok(self.panel.borrow().screen()?.to_string())
    }

    pub fn stop(&self) {
        self.ctx.take();
        self.runner.destroy();
    }
}
