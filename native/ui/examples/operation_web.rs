//! Local F5 editor probe. JS provides resolved input and can inspect output.
//! Intent selection and all calculations stay inside Rust.
#![cfg(target_arch = "wasm32")]
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::machining::editor::Pending;
use oficina_project_probe::machining::read_input;
use oficina_ui::{operation_editor::OperationPanel, placement::Placement};
#[path = "operation_web/dispatch.rs"]
mod dispatch;
#[path = "shared/rotation.rs"]
mod rotation;
use dispatch::{Flight, Stats};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

enum Screen {
    Operation(Box<OperationPanel>),
    Placement(Box<Placement>),
}
type Shared = Rc<RefCell<Screen>>;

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
    /// Commands from the page need a new frame, as no pointer moved.
    view: Rc<RefCell<Option<egui::Context>>>,
    panel: Shared,
    input: RefCell<Option<InputGuard>>,
    stats: Rc<Stats>,
}
struct App {
    panel: Shared,
    pending: Option<Flight>,
    indexed: Option<dispatch::Running>,
    stats: Rc<Stats>,
}
impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        let mut screen = self.panel.borrow_mut();
        let panel = match &mut *screen {
            Screen::Placement(view) => {
                view.ui(ui);
                dispatch::indexed(&mut self.indexed, view, ui.ctx(), &self.stats);
                return;
            }
            Screen::Operation(panel) => panel,
        };
        let job = panel.ui(ui);
        if let Some(job) = job {
            self.pending = Flight::start(job, panel, ui.ctx(), self.stats.clone());
            ui.ctx().request_repaint();
        } else if let Some(work) = self.pending.take() {
            self.pending = work.poll(panel, ui.ctx(), &self.stats);
        }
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
        let request = read_input(&request)?;
        let screen = if matches!(request["probe"].as_str(), Some("instances" | "poses")) {
            Screen::Placement(Box::new(Placement::new(request, lang.into())?))
        } else {
            let panel = OperationPanel::open(request, target, id.map(u64::from), number.into(), lang)?;
            Screen::Operation(Box::new(panel))
        };
        Ok(Self {
            runner: eframe::WebRunner::new(),
            view: Rc::default(),
            input: RefCell::default(),
            panel: Rc::new(RefCell::new(screen)),
            stats: Rc::default(),
        })
    }
    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        cjk: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        let input = InputGuard::attach(canvas.clone())?;
        let panel = self.panel.clone();
        let stats = self.stats.clone();
        let view = self.view.clone();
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
                    view.replace(Some(cc.egui_ctx.clone()));
                    let renderer = cc.wgpu_render_state.as_ref().ok_or("no render state")?;
                    match &mut *panel.borrow_mut() {
                        Screen::Operation(p) => {
                            p.bind_step_canvas(renderer, rotation::host_trig, rotation::host_exp)?
                        }
                        Screen::Placement(p) => {
                            p.bind_step_canvas(renderer, rotation::host_trig, rotation::host_exp)
                        }
                    }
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
                        indexed: None,
                        stats,
                    }))
                }),
            )
            .await?;
        self.input.replace(Some(input));
        Ok(())
    }
    pub fn action(&self, id: &str) -> Vec<f32> {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.target(id),
            Screen::Placement(p) => p.target(id),
        }
        .map(|p| vec![p.x, p.y])
        .unwrap_or_default()
    }
    pub fn text(&self, key: &str) -> String {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.text(key).unwrap_or_default().to_owned(),
            Screen::Placement(p) => p.text(key),
        }
    }
    /// Machine form or operation editor of the host. True when refused.
    pub fn host(&self, command: &str) -> Result<bool, JsValue> {
        let command = read_input(command.as_bytes())?;
        if let Some(view) = &*self.view.borrow() {
            view.request_repaint();
        }
        match &mut *self.panel.borrow_mut() {
            Screen::Placement(p) => Ok(p.host(&command).is_err()),
            Screen::Operation(_) => Err("INVALID_ARGUMENT".into()),
        }
    }
    pub fn error(&self) -> String {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.failure().unwrap_or_default().to_owned(),
            Screen::Placement(p) => p.error(),
        }
    }
    // Read the saved inputs in the test harness. No results or worker authority.
    pub fn edge_selection(&self) -> String {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.edge_selection().map(|v| v.to_string()).unwrap_or_default(),
            Screen::Placement(_) => String::new(),
        }
    }

    pub fn face_selection(&self) -> String {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.mapped_selection().map(|v|v.to_string()).unwrap_or_default(),
            Screen::Placement(_) => String::new(),
        }
    }

    pub fn program_rows(&self) -> String {
        match &*self.panel.borrow() {
            Screen::Operation(p) if p.editor().has_setup_program() => {
                oficina_project_probe::machining::Value::Array(p.editor().setup_rows().cloned().collect()).to_string()
            }
            _ => String::new(),
        }
    }

    pub fn output(&self) -> Vec<u8> {
        match &*self.panel.borrow() {
            Screen::Operation(p) => p.editor().result_bytes().unwrap_or_default(),
            Screen::Placement(p) => p.output().to_string().into_bytes(),
        }
    }
    pub fn polls(&self) -> u32 {
        self.stats.polls.get()
    }
    pub fn cancelled(&self) -> u32 {
        self.stats.cancelled.get()
    }
    pub fn stop(&self) {
        self.runner.destroy();
        self.input.take();
    }
}
