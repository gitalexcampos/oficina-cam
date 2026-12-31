//! Target-specific acceptance fixture. No server, persistent data or machining commands.
#![cfg(target_arch = "wasm32")]
use egui::{pos2, vec2, FontData, FontDefinitions, FontFamily, Rect};
use oficina_ui::{tablet_layout, FacingEditor, Preference};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct BrowserProbe {
    runner: eframe::WebRunner,
    trace: Rc<RefCell<String>>,
}

struct Inspector {
    tool: FacingEditor,
    touch: bool,
    trace: Rc<RefCell<String>>,
    gpu: String,
}

impl eframe::App for Inspector {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        let screen = ui.ctx().content_rect();
        let layout = tablet_layout(
            self.touch,
            screen.width() as u32,
            screen.height() as u32,
            Preference::Auto,
        );
        let (panel, pad, top, height) = if layout.active {
            (layout.editor as f32, 12., 313., 66.1875)
        } else {
            (360., 15., 351.6875, 58.)
        };
        let grid = Rect::from_min_size(
            pos2(screen.right() - panel + 1. + pad, top),
            vec2(panel - 2. * pad - 1., height),
        );
        let response = oficina_ui::tool_row(
            &mut self.tool,
            ui,
            grid,
            layout.active,
            ["Diâmetro · mm", "Número de cortes"],
        );
        *self.trace.borrow_mut() = format!(
            "{}|{}|{}|{}|{}|{}|{:?}|{}",
            self.gpu,
            self.tool.values().vc,
            self.tool.values().feed,
            self.tool.diameter().validity().step_mismatch,
            self.tool.diameter().presentation_pt_br(),
            self.tool.values().flutes,
            response.focus,
            self.tool.diameter().number()
        );
    }
}

#[wasm_bindgen]
impl BrowserProbe {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            runner: eframe::WebRunner::new(),
            trace: Rc::default(),
        }
    }

    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        font: Vec<u8>,
        touch: bool,
        gl_only: bool,
    ) -> Result<(), JsValue> {
        let trace = self.trace.clone();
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
                    let mut fonts = FontDefinitions::empty();
                    fonts
                        .font_data
                        .insert("Segoe UI".into(), FontData::from_owned(font).into());
                    for family in [FontFamily::Proportional, FontFamily::Monospace] {
                        fonts.families.insert(family, vec!["Segoe UI".into()]);
                    }
                    cc.egui_ctx.set_fonts(fonts);
                    let render = cc.wgpu_render_state.as_ref().ok_or("no render state")?;
                    let device = render.device.limits();
                    let adapter = render.adapter.limits();
                    let gpu = format!(
                        "{:?}/{}/{}/{}/{}/{}/{}",
                        render.adapter.get_info().backend,
                        adapter.max_texture_dimension_2d,
                        device.max_texture_dimension_2d,
                        adapter.max_texture_dimension_3d,
                        device.max_texture_dimension_3d,
                        device.max_compute_workgroup_size_x,
                        device.max_storage_buffers_per_shader_stage
                    );
                    Ok(Box::new(Inspector {
                        tool: FacingEditor::metric_face(
                            oficina_parity::cam::cutting::CuttingFields {
                                diameter: "4".into(),
                                flutes: "2".into(),
                                feed: "1800".into(),
                                rpm: "15000".into(),
                                ..Default::default()
                            },
                        ),
                        touch,
                        trace,
                        gpu,
                    }))
                }),
            )
            .await
    }

    pub fn state(&self) -> String {
        self.trace.borrow().clone()
    }

    pub fn stop(&self) {
        self.runner.destroy();
    }
}
