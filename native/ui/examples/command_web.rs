//! WASM test transport. The editor, button and preview share the native code.
#![cfg(target_arch = "wasm32")]
mod command_support;
use command_support::{fonts_with_symbols, CommandProbe};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

#[cfg(feature = "inspector-reopen")]
type Opening = Rc<RefCell<command_support::reopen::Flow>>;

#[wasm_bindgen]
pub struct BrowserCommand {
    #[cfg(feature = "client")]
    client: Rc<RefCell<Option<command_support::client::Shared>>>,
    #[cfg(feature = "client")]
    launch: RefCell<Option<(oficina_ui::localization::Language, Vec<u8>)>>,
    #[cfg(feature = "inspector-reopen")]
    reopen: Rc<RefCell<Option<Opening>>>,
    #[cfg(feature = "inspector-reopen")]
    fresh: std::cell::Cell<bool>,
    #[cfg(feature = "inspector-save")]
    save: Rc<RefCell<command_support::save::SaveFlow>>,
    runner: eframe::WebRunner,
    trace: Rc<RefCell<String>>,
    #[cfg(feature = "inspector-project")]
    draft: Rc<std::cell::Cell<[u32; 3]>>,
    #[cfg(feature = "inspector-project")]
    measures: Rc<std::cell::Cell<[f32; 12]>>,
    output: Rc<RefCell<Vec<u8>>>,
    guides: Rc<RefCell<Vec<u8>>>,
    session: Rc<RefCell<(Vec<u32>, Vec<u8>)>>,
    #[cfg(feature = "inspector-time")]
    status: Rc<RefCell<(String, String, Option<f64>)>>,
    added: Rc<RefCell<(String, String, Vec<u8>)>>,
}

struct Inspector {
    #[cfg(feature = "client")]
    _xy_capture: Option<command_support::client::XyCapture>,
    probe: CommandProbe,
    trace: Rc<RefCell<String>>,
    #[cfg(feature = "inspector-project")]
    draft: Rc<std::cell::Cell<[u32; 3]>>,
    #[cfg(feature = "inspector-project")]
    measures: Rc<std::cell::Cell<[f32; 12]>>,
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
        #[cfg(feature = "inspector-project")]
        self.draft.set(self.probe.draft_state());
        #[cfg(feature = "inspector-project")]
        self.measures.set(self.probe.measures());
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
            #[cfg(feature = "client")]
            client: Default::default(),
            #[cfg(feature = "client")]
            launch: Default::default(),
            runner: eframe::WebRunner::new(),
            #[cfg(feature = "inspector-reopen")]
            reopen: Rc::default(),
            #[cfg(feature = "inspector-reopen")]
            fresh: Default::default(),
            #[cfg(feature = "inspector-save")]
            save: Rc::default(),
            trace: Rc::default(),
            #[cfg(feature = "inspector-project")]
            draft: Rc::default(),
            #[cfg(feature = "inspector-project")]
            measures: Rc::default(),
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
        semibold: Option<Vec<u8>>,
        symbols: Option<Vec<u8>>,
    ) -> Result<(), JsValue> {
        #[cfg(not(feature = "inspector-project"))]
        let _ = project;
        #[cfg(feature = "inspector-save")]
        let save = self.save.clone();
        #[cfg(feature = "inspector-reopen")]
        let fresh = self.fresh.get().then(|| self.reopen.clone());
        #[cfg(feature = "client")]
        let launch = self
            .launch
            .borrow_mut()
            .take()
            .map(|(language, font)| (language, font, self.client.clone()));
        #[cfg(feature = "client")]
        let client_canvas = launch.as_ref().map(|_| canvas.clone());
        let added = self.added.clone();
        let session = self.session.clone();
        #[cfg(feature = "inspector-time")]
        let status = self.status.clone();
        let trace = self.trace.clone();
        #[cfg(feature = "inspector-project")]
        let draft = self.draft.clone();
        #[cfg(feature = "inspector-project")]
        let measures = self.measures.clone();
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
                    fonts_with_symbols(&cc.egui_ctx, font, bold, labels, semibold, symbols);
                    let render = cc.wgpu_render_state.as_ref().ok_or("no render state")?;
                    let gpu = format!("{:?}", render.adapter.get_info().backend);
                    let probe = CommandProbe::new(touch, fixture);
                    #[cfg(feature = "inspector-scene")]
                    let probe = {
                        let mut p = probe;
                        #[cfg(feature = "inspector-save")]
                        {
                            p.save = save;
                        }
                        p.attach(&cc.egui_ctx, render.clone(), &view)?;
                        #[cfg(feature = "inspector-project")]
                        if let Some(input) = project {
                            p.set_project(&input)?;
                            #[cfg(feature = "client")]
                            if let Some((lang, cjk, handle)) = launch {
                                command_support::client::fallback(&cc.egui_ctx, cjk);
                                *handle.borrow_mut() = Some(p.start_client(lang)?);
                            }
                            #[cfg(feature = "inspector-reopen")]
                            if let Some(flow) = fresh {
                                p.start_reopen();
                                *flow.borrow_mut() = p.reopen.clone();
                            }
                        }
                        p
                    };
                    #[cfg(not(feature = "inspector-scene"))]
                    let _ = view;
                    #[cfg(feature = "client")]
                    let capture = client_canvas
                        .map(|element| {
                            command_support::client::XyCapture::bind(element, cc.egui_ctx.clone())
                        })
                        .transpose()?;
                    Ok(Box::new(Inspector {
                        #[cfg(feature = "client")]
                        _xy_capture: capture,
                        probe,
                        trace,
                        #[cfg(feature = "inspector-project")]
                        draft,
                        #[cfg(feature = "inspector-project")]
                        measures,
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
    #[cfg(feature = "inspector-project")]
    #[wasm_bindgen(js_name=draftState)]
    pub fn draft_state(&self) -> Vec<u32> {
        self.draft.get().to_vec()
    }
    #[cfg(feature = "inspector-project")]
    pub fn measures(&self) -> Vec<f32> {
        self.measures.get().to_vec()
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
        #[cfg(feature = "inspector-save")]
        if let Some(bytes) = self.save.borrow().bytes() {
            return bytes;
        }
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

#[cfg(feature = "inspector-save")]
#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(catch,js_namespace=window,js_name=requestCopy131)]
    fn download(name: &str, bytes: &[u8]) -> Result<(), JsValue>;
}

#[cfg(feature = "inspector-save")]
#[wasm_bindgen]
impl BrowserCommand {
    #[wasm_bindgen(js_name=saveView)]
    pub fn save_view(&self) -> Vec<f32> {
        self.save.borrow().view.to_vec()
    }
    #[wasm_bindgen(js_name=savePhase)]
    pub fn save_phase(&self) -> String {
        self.save.borrow().phase().into()
    }
    #[wasm_bindgen(js_name=saveFocused)]
    pub fn save_focused(&self) -> bool {
        self.save.borrow().focused()
    }
    #[wasm_bindgen(js_name=saveDefault)]
    pub fn save_default(&self) -> Option<String> {
        self.save.borrow().suggested().map(str::to_owned)
    }
    pub fn answer(&self, entered: Option<String>) {
        self.save.borrow_mut().answer(entered.as_deref(), download);
    }
    #[wasm_bindgen(js_name=saveName)]
    pub fn save_name(&self) -> Option<String> {
        self.save.borrow().record().map(|(name, _)| name.to_owned())
    }
    #[wasm_bindgen(js_name=saveBytes)]
    pub fn save_bytes(&self) -> Option<Vec<u8>> {
        self.save.borrow().record().map(|(_, bytes)| bytes.to_vec())
    }
    pub fn aborted(&self) {
        self.save.borrow_mut().aborted();
    }
    #[wasm_bindgen(js_name=saveNotice)]
    pub fn save_notice(&self) -> String {
        self.save.borrow().notice().to_owned()
    }
    #[wasm_bindgen(js_name=saveBusy)]
    pub fn save_busy(&self) -> bool {
        self.save.borrow().busy()
    }
    #[wasm_bindgen(js_name=saveEnabled)]
    pub fn save_enabled(&self) -> bool {
        self.save.borrow().enabled()
    }
    pub fn recovered(&self, success: bool) {
        self.save.borrow_mut().recovered(success);
    }
    #[wasm_bindgen(js_name=saveTitle)]
    pub fn save_title(&self) -> Option<String> {
        self.save.borrow().receipt().map(|r| r.title.clone())
    }
    #[wasm_bindgen(js_name=saveDirty)]
    pub fn save_dirty(&self) -> bool {
        self.save.borrow().receipt().is_none_or(|r| r.dirty)
    }
}

#[cfg(feature = "client")]
#[wasm_bindgen]
impl BrowserCommand {
    pub fn start_client(&self, code: &str, cjk: Vec<u8>) -> Result<(), String> {
        let lang = oficina_parity::editor::preferences::Language::parse(code)
            .ok_or("unsupported language")?;
        self.launch.replace(Some((lang.into(), cjk)));
        Ok(())
    }
    pub fn recovery(&self, bytes: Vec<u8>) {
        if let Some(client) = self.client.borrow().as_ref() {
            client.borrow_mut().recovery(bytes);
        }
    }
    pub fn begin_file(&self, name: &str, size: f64, dropped: bool) -> u32 {
        if !size.is_finite() || size.fract() != 0. {
            return 0;
        }
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow_mut()
            .begin_file(name, size as u64, dropped)
    }
    pub fn deliver_file(&self, ticket: u32, bytes: &[u8]) -> bool {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow_mut()
            .deliver_file(ticket, bytes)
    }
    pub fn recovery_slot(&self, prefix: &str) -> String {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow_mut()
            .slot(prefix)
    }
    pub fn autosave(&self, now: f64, flush: bool) -> Option<Vec<u8>> {
        self.client
            .borrow()
            .as_ref()?
            .borrow_mut()
            .autosave(now as u64, flush)
    }
    pub fn autosaved(&self, now: f64, ok: bool) {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow_mut()
            .autosaved(now as u64, ok);
    }
    pub fn snapshot(&self) -> String {
        self.client
            .borrow()
            .as_ref()
            .map_or_else(String::new, |app| app.borrow().snapshot())
    }
    pub fn target(&self, id: &str) -> Vec<f32> {
        self.client.borrow().as_ref().unwrap().borrow().target(id)
    }
    pub fn message(&self) -> String {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow()
            .message
            .clone()
    }
    pub fn preview(&self) -> Vec<u8> {
        self.client.borrow().as_ref().unwrap().borrow().preview()
    }
    pub fn project(&self) -> Vec<u8> {
        self.client.borrow().as_ref().unwrap().borrow().bytes()
    }
    pub fn defer_delivery(&self, hold: bool) {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow_mut()
            .hold(hold);
    }
    pub fn gpu_details(&self) -> String {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow()
            .gpu_details()
    }
    pub fn area_state(&self) -> String {
        self.client.borrow().as_ref().unwrap().borrow().area_state()
    }
    pub fn area_paths(&self) -> Vec<f64> {
        self.client.borrow().as_ref().unwrap().borrow().area_paths()
    }
    pub fn area_targets(&self) -> Vec<f32> {
        self.client
            .borrow()
            .as_ref()
            .unwrap()
            .borrow()
            .area_targets()
    }
}

/// No execution, preview or restored path. Only admit the unchanged fixture.
#[cfg(feature = "inspector-save")]
#[wasm_bindgen(js_name=checkRecovery)]
pub fn check_recovery(before: &[u8], candidate: &[u8]) -> Result<u32, JsValue> {
    let input = oficina_project_probe::Example::from_before(before)
        .map_err(|e| JsValue::from_str(&format!("{e:?}")))?;
    let pending = input
        .reopen(candidate)
        .map_err(|e| JsValue::from_str(&format!("{e:?}")))?;
    Ok(pending.operation_id() as u32)
}
#[cfg(feature = "inspector-reopen")]
#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(catch,js_namespace=window,js_name=oficinaOpenProject)]
    fn open_project() -> Result<(), JsValue>;
}
#[cfg(feature = "inspector-reopen")]
#[wasm_bindgen]
impl BrowserCommand {
    pub fn start_reopen(&self) {
        self.fresh.set(true);
    }
    pub fn open_phase(&self) -> String {
        #[cfg(feature = "client")]
        if let Some(app) = self.client.borrow().as_ref() {
            return if app.borrow().choosing() {
                "chooser"
            } else {
                "idle"
            }
            .into();
        }
        self.reopen
            .borrow()
            .as_ref()
            .map_or("starting", |f| f.borrow().phase())
            .to_owned()
    }
    pub fn open_cancel(&self) {
        #[cfg(feature = "client")]
        if let Some(app) = self.client.borrow().as_ref() {
            app.borrow_mut().cancel_open();
            return;
        }
        if let Some(f) = self.reopen.borrow().as_ref() {
            f.borrow_mut().cancel();
        }
    }
    pub fn open_file(&self, bytes: &[u8]) -> Result<(), String> {
        #[cfg(feature = "client")]
        if let Some(app) = self.client.borrow().as_ref() {
            app.borrow_mut().file(bytes);
            return Ok(());
        }
        self.reopen
            .borrow()
            .as_ref()
            .ok_or("no session")?
            .borrow_mut()
            .file(bytes)
    }
    pub fn open_bytes(&self) -> Vec<u8> {
        self.reopen.borrow().as_ref().unwrap().borrow().bytes()
    }
    pub fn open_preview(&self) -> Vec<u8> {
        self.reopen.borrow().as_ref().unwrap().borrow().preview()
    }
    pub fn open_metrics(&self) -> Vec<f64> {
        self.reopen.borrow().as_ref().unwrap().borrow().metrics()
    }
    pub fn open_selection(&self) -> String {
        self.reopen.borrow().as_ref().unwrap().borrow().selection()
    }
    pub fn open_labels(&self) -> String {
        self.reopen.borrow().as_ref().unwrap().borrow().labels()
    }
}
