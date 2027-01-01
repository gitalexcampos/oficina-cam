//! Local F5 editor probe. JS provides resolved input and can inspect output.
//! Intent selection and all calculations stay inside Rust.
#![cfg(target_arch = "wasm32")]
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::editor::{Editor, Pending};
use oficina_ui::operation_editor::OperationPanel;
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

type Shared = Rc<RefCell<OperationPanel>>;

// Egui text edits no longer carry Event.isTrusted. Preserve that distinction
// at the browser boundary, including the hidden input owned by eframe.
struct InputGuard {
    window: web_sys::Window,
    filter: Closure<dyn Fn(web_sys::Event)>,
}
impl InputGuard {
    const EDITS: &[&str] = &[
        "keydown",
        "keyup",
        "input",
        "beforeinput",
        "paste",
        "cut",
        "compositionstart",
        "compositionupdate",
        "compositionend",
    ];
    fn attach(canvas: web_sys::HtmlCanvasElement) -> Result<Self, JsValue> {
        let window = web_sys::window().ok_or("window")?;
        let document = window.document().ok_or("document")?;
        let filter = Closure::new(move |event: web_sys::Event| {
            if event.is_trusted() {
                return;
            }
            let Some(active) = document.active_element() else {
                return;
            };
            if active.is_same_node(Some(&canvas))
                || canvas.next_sibling().is_some_and(|input| {
                    input.node_name() == "INPUT" && input.is_same_node(Some(&active))
                })
            {
                event.stop_immediate_propagation();
            }
        });
        let guard = Self { window, filter };
        for name in Self::EDITS {
            guard.window.add_event_listener_with_callback_and_bool(
                name,
                guard.filter.as_ref().unchecked_ref(),
                true,
            )?;
        }
        Ok(guard)
    }
}
impl Drop for InputGuard {
    fn drop(&mut self) {
        for name in Self::EDITS {
            let _ = self.window.remove_event_listener_with_callback_and_bool(
                name,
                self.filter.as_ref().unchecked_ref(),
                true,
            );
        }
    }
}
#[wasm_bindgen]
pub struct BrowserOperation {
    runner: eframe::WebRunner,
    panel: Shared,
    input: RefCell<Option<InputGuard>>,
}
struct App {
    panel: Shared,
    pending: Option<Pending>,
}
impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        let mut panel = self.panel.borrow_mut();
        let job = panel.ui(ui);
        if let Some(work) = self.pending.take() {
            if panel.editor().busy() {
                panel.receive(work.run(|| false));
                ui.ctx().request_repaint();
            }
        }
        if job.is_some() {
            ui.ctx().request_repaint();
        }
        self.pending = job;
    }
}
#[wasm_bindgen]
impl BrowserOperation {
    #[wasm_bindgen(constructor)]
    pub fn new(
        request: Vec<u8>,
        code: &str,
        id: Option<u32>,
        number: u32,
    ) -> Result<Self, JsValue> {
        let lang = Language::parse(code).ok_or("INVALID_ARGUMENT")?;
        let target = Target {
            project: "example".into(),
            setup: "1".into(),
            revision: 1,
        };
        let editor =
            Editor::from_request(&request, target, id.map(u64::from), number.into(), lang)?;
        Ok(Self {
            runner: eframe::WebRunner::new(),
            input: RefCell::default(),
            panel: Rc::new(RefCell::new(OperationPanel::new(editor))),
        })
    }
    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        cjk: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        let input = InputGuard::attach(canvas.clone())?;
        let panel = self.panel.clone();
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
                        // This panel uses only the proportional family.
                        cc.egui_ctx.add_font(egui::FontInsert::new(
                            "Microsoft JhengHei",
                            egui::FontData::from_owned(font),
                            vec![egui::InsertFontFamily {
                                family: egui::FontFamily::Proportional,
                                priority: egui::FontPriority::Lowest,
                            }],
                        ));
                    }
                    Ok(Box::new(App {
                        panel,
                        pending: None,
                    }))
                }),
            )
            .await?;
        self.input.replace(Some(input));
        Ok(())
    }
    pub fn action(&self, id: &str) -> Vec<f32> {
        self.panel
            .borrow()
            .target(id)
            .map(|p| vec![p.x, p.y])
            .unwrap_or_default()
    }
    pub fn text(&self, key: &str) -> String {
        self.panel.borrow().text(key).unwrap_or_default().to_owned()
    }
    pub fn error(&self) -> String {
        self.panel.borrow().failure().unwrap_or_default().to_owned()
    }
    pub fn output(&self) -> Vec<u8> {
        self.panel
            .borrow()
            .editor()
            .result_bytes()
            .unwrap_or_default()
    }
    pub fn stop(&self) {
        self.runner.destroy();
        self.input.take();
    }
}
