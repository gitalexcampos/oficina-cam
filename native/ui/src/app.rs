//! F3. One editor, tree and scene in both eframe applications. The only
//! admitted sample is XYZ. No executable output, simulation or machine services.
mod classic;
mod files;
mod form;
mod navigation;
mod observations;
mod panels;
mod scene;
mod tablet;
mod xy;
pub use crate::host_fonts::fallback;
use crate::{
    framing::Setup,
    legend::Legend,
    save_flow::SaveFlow,
    shell::{
        inspector::{Form, Tab},
        ribbon::Menu,
        tree::Folds,
    },
    view_cube::Orientation,
    workspace::dimensions::Readout,
};
use crate::{localization::Language, FacingEditor};
use egui::{pos2, vec2, Key, Rect, Ui, UiBuilder};
use navigation::Navigation;
use oficina_parity::{
    cam::cutting::CuttingFields,
    editor::tablet_dock::{Drawer, Request},
};
use oficina_project_probe::{
    face_host::client::{Client, Error, Work},
    portable::Revision,
    Example,
};
use scene::Scene;
use std::{cell::RefCell, collections::BTreeMap, rc::Rc};
#[cfg(target_arch = "wasm32")]
pub use xy::pointer::Capture as XyCapture;
use xy::Xy;

pub type Shared = Rc<RefCell<App>>;
#[derive(Clone, Copy, PartialEq)]
enum Page {
    Start,
    Workspace,
    Area,
}
#[derive(Clone, Copy, PartialEq)]
enum Dialog {
    Preview,
    Recalculate,
    Cancelled,
    Done,
}
#[derive(Clone, Copy, PartialEq)]
enum Ribbon {
    Project,
    Operations,
    Settings,
    None,
}

pub struct App {
    files: files::Files,
    client: Client,
    scene: Scene,
    pub save: Rc<RefCell<SaveFlow>>,
    nav: Navigation,
    area: Xy,
    page: Page,
    ribbon: Ribbon,
    menu: Menu,
    folds: Folds,
    legend: Legend,
    legend_rect: Option<Rect>,
    readout: Readout,
    cube: Orientation,
    tab: Tab,
    form: Form,
    ctx: Option<egui::Context>,
    editor: FacingEditor,
    job: Option<Work>,
    dialog: Option<Dialog>,
    // A test transport may defer delivery. There is no external setter for results.
    pub defer: bool,
    old: Option<Work>,
    stale: usize,
    pub language: Language,
    coarse: bool,
    #[cfg(target_arch = "wasm32")]
    pointer: Option<web_sys::MediaQueryList>,
    tablet: bool,
    /// Tablet wider than tall: the editor of the tablet stylesheet.
    landscape: bool,
    touch: crate::shell::tablet::Menus,
    chooser: bool,
    request: bool,
    session: u64,
    saving: Option<Revision>,
    pub message: String,
    // Last refusal. The panel repeats it while it is still the message.
    refusal: String,
    focus: String,
    restore: String,
    targets: BTreeMap<String, (Rect, bool)>,
    pub failure: Option<String>,
}

fn fields(d: f64) -> FacingEditor {
    FacingEditor::metric_face(CuttingFields {
        diameter: d.to_string(),
        flutes: "2".into(),
        feed: "1800".into(),
        rpm: "15000".into(),
        ..Default::default()
    })
}

impl App {
    pub fn new(
        source: Example,
        canvas: (egui_wgpu::RenderState, Setup, Vec<f64>),
        save: Rc<RefCell<SaveFlow>>,
        touch: bool,
        language: Language,
    ) -> Result<Self, String> {
        let mut nav = Navigation::default();
        nav.panel(Request::BeginSelection, false);
        let client = Client::new(source);
        let mut scene = Scene::new(canvas)?;
        scene.reset(client.camera());
        Ok(Self {
            files: Default::default(),
            client,
            scene,
            save,
            nav,
            area: Default::default(),
            #[cfg(target_arch = "wasm32")]
            pointer: web_sys::window()
                .and_then(|w| w.match_media("(pointer: coarse)").ok().flatten()),
            page: Page::Start,
            ribbon: Ribbon::None,
            menu: Default::default(),
            folds: Default::default(),
            legend: Default::default(),
            legend_rect: None,
            readout: Default::default(),
            cube: Default::default(),
            tab: Default::default(),
            form: Default::default(),
            ctx: None,
            editor: fields(4.),
            job: None,
            dialog: None,
            defer: false,
            old: None,
            stale: 0,
            language,
            coarse: touch,
            tablet: touch,
            landscape: false,
            touch: Default::default(),
            chooser: false,
            request: false,
            session: 1,
            saving: None,
            message: String::new(),
            refusal: String::new(),
            focus: String::new(),
            restore: String::new(),
            targets: Default::default(),
            failure: None,
        })
    }

    fn wake(&self) {
        if let Some(ctx) = &self.ctx {
            ctx.request_repaint();
        }
    }

    fn locked(&self) -> bool {
        self.chooser
            || self.files_locked()
            || self.dialog.is_some()
            || matches!(self.save.borrow().phase(), "prompt" | "requested")
    }

    fn refuse(&mut self, err: Error, control: &str) {
        let why = match err {
            Error::Rejected(reason) => reason,
            _ => "Operação inválida.",
        };
        self.message = if control == "calculate" {
            format!(
                "{} {} · {}",
                self.language.text("Não foi possível calcular:"),
                self.language.text("Faceamento"),
                self.language.translated(why)
            )
        } else {
            self.language.translated(why).to_string()
        };
        self.refusal.clone_from(&self.message);
        self.restore = control.to_owned();
        self.wake();
    }

    fn edit(&mut self, id: Option<u64>) {
        if self.locked() || self.client.active() {
            return;
        }
        if let Err(e) = self.client.edit(id) {
            return self.refuse(e, "face");
        }
        self.editor = fields(self.client.diameter());
        self.form = form::read(&self.client);
        self.tab = Tab::Strategy;
        self.ribbon = Ribbon::None;
        self.nav.panel(Request::RestoreInspector, true);
        self.message.clear();
        // The page asks for the calculation as soon as a new operation opens.
        if id.is_none() {
            let text = "Parâmetros alterados. Calcule novamente o percurso.";
            self.message = self.language.text(text).into();
        }
        self.wake();
    }

    fn close_editor(&mut self) {
        self.tab = Tab::Strategy;
        self.nav.panel(Request::ShowProject, false);
        self.restore = "model".into();
        // tablet.js folds the drawers when the panel of the operation closes.
        if self.landscape {
            self.nav.panel(Request::FoldProject, false);
            self.restore.clear();
        }
        self.wake();
    }

    fn discard(&mut self) {
        match self.client.discard() {
            Ok(()) => {
                self.close_editor();
                self.message.clear();
            }
            Err(e) => self.refuse(e, "discard"),
        }
    }

    fn commit(&mut self) {
        if self.locked() || !self.client.can_commit() {
            return;
        }
        match self.client.commit() {
            Ok(_) => {
                self.message=self.language.text(if self.client.preview().is_some(){
                    "Operação salva. Use Simular selecionadas para conferir."
                }else{"Operação salva. Use Recalcular operações abaixo da árvore para gerar o percurso."}).into();
                self.close_editor();
            }
            Err(e) => self.refuse(e, "commit"),
        }
    }

    fn begin(&mut self, recalc: bool, id: Option<u64>) {
        if self.locked() {
            return;
        }
        let result = match id {
            None => self.client.start(recalc),
            Some(id) => self.client.start_row(id),
        };
        match result {
            Ok(task) => {
                self.job = Some(task);
                self.dialog = Some(if recalc {
                    Dialog::Recalculate
                } else {
                    Dialog::Preview
                });
                self.restore = "cancel".into();
                self.message = self.language.text("Calculando…").into();
                self.wake();
            }
            Err(e) => self.refuse(e, if recalc { "recalc" } else { "calculate" }),
        }
    }

    fn cancel(&mut self) {
        if !self.client.cancel() {
            return;
        }
        self.old = self.job.take();
        self.message = self
            .language
            .text(if self.dialog == Some(Dialog::Preview) {
                "Cálculo cancelado. Ajuste os parâmetros e calcule novamente."
            } else {
                "Recálculo cancelado"
            })
            .into();
        if self.dialog == Some(Dialog::Preview) {
            self.dialog = None;
            self.restore = "calculate".into();
        } else {
            self.dialog = Some(Dialog::Cancelled);
            self.restore = "close".into();
        }
        self.wake();
    }

    // Consume a completed response after the frame that dispatched it.
    // A stale delivery goes through the same generation/session checks.
    fn deliver(&mut self) {
        if self.defer {
            return;
        }
        if let Some(work) = self.old.take() {
            if self.client.finish(work).is_ok() {
                self.failure = Some("stale publication".into());
            }
            self.stale += 1;
        }
        if self.job.as_ref().is_some_and(|work| !work.ready()) {
            self.wake();
            return;
        }
        let Some(work) = self.job.take() else { return };
        let recalc = self.dialog == Some(Dialog::Recalculate);
        self.dialog = None;
        if let Err(e) = self.client.finish(work) {
            return self.refuse(e, if recalc { "recalc" } else { "calculate" });
        }
        if recalc {
            self.dialog = Some(Dialog::Done);
            self.restore = "close".into();
            self.message = self.language.text("Percursos atualizados.").into();
        } else if let Some(t) = self.client.estimate() {
            self.message = self
                .language
                .calculated_status(t.passes as u32, t.points as u32);
        }
        self.wake();
    }

    fn prompt(&mut self) {
        if self.locked() || self.client.active() {
            return;
        }
        if self.archive() {
            return self.archive_prompt();
        }
        match self.client.confirmed() {
            Err(e) => self.refuse(e, "save"),
            Ok(doc) => {
                let rev = Revision {
                    session: self.session,
                    version: self.client.revision(),
                };
                self.save
                    .borrow_mut()
                    .prompt(self.ctx.as_ref().unwrap(), doc, rev);
                self.saving = Some(rev);
            }
        }
    }

    fn receipt(&mut self) {
        let Some(at) = self.saving else { return };
        let save = self.save.borrow();
        if matches!(save.phase(), "prompt" | "requested") {
            return;
        }
        self.saving = None;
        let phase = save.phase();
        let bytes = save.receipt().and_then(|_| save.bytes());
        drop(save);
        if phase == "cancelled" {
            self.restore = "save".into();
        } else if bytes.is_some() && at.session == self.session {
            if self.acknowledge(at.version, bytes.as_deref().unwrap()) {
                return;
            }
            self.failure = Some("invalid receipt".into());
        }
        self.files.close_after = false;
    }

    fn choose(&mut self) {
        if self.locked() || self.client.active() {
            return;
        }
        self.chooser = true;
        self.request = true;
    }
    pub fn choosing(&self) -> bool {
        self.chooser
    }
    pub fn cancel_open(&mut self) {
        if self.chooser {
            self.cancel_read();
            self.request = false;
            self.chooser = false;
            self.restore = "open".into();
            self.wake();
        }
    }
    pub fn file(&mut self, bytes: &[u8]) -> bool {
        let ticket = self.begin_file("input.ofcam", bytes.len() as u64, false);
        self.deliver_file(ticket, bytes)
    }

    pub fn show(&mut self, ui: &mut Ui) -> bool {
        if self.ctx.is_none() {
            ui.ctx().set_theme(egui::Theme::Dark);
            // The measured positions are not whole pixels. This is not an error.
            #[cfg(debug_assertions)]
            ui.ctx()
                .all_styles_mut(|style| style.debug.show_unaligned = false);
        }
        self.ctx.get_or_insert_with(|| ui.ctx().clone());
        self.receipt();
        self.targets.clear();
        self.focus.clear();
        #[cfg(target_arch = "wasm32")]
        if let Some(pointer) = &self.pointer {
            self.coarse = pointer.matches();
        }
        self.tablet = self.nav.tablet(ui.ctx(), self.coarse);
        let screen = ui.ctx().content_rect();
        self.landscape = self.tablet && screen.width() > screen.height();
        if !self.landscape {
            self.leave_tablet();
        }
        let pending = self.job.is_some() || self.old.is_some();
        if self.page == Page::Area {
            if self
                .area
                .show(ui, self.tablet, self.language, self.client.source())
            {
                self.page = Page::Workspace;
                self.wake();
            }
            return false;
        }
        ui.spacing_mut().interact_size.y = if self.tablet { 42. } else { 30. };
        ui.spacing_mut().button_padding.x = 8.;
        if self.page == Page::Start {
            self.startup(ui);
        } else if self.archive() && self.tablet && !self.landscape {
            self.archive_ui(ui);
        } else {
            let before = self.scene.camera;
            self.workspace(ui);
            if before != self.scene.camera && self.client.navigate(self.scene.camera).is_err() {
                self.scene.camera = before;
                self.message = self.language.text("Operação inválida.").into();
            }
        }
        self.close_dialog(ui);
        if pending && !ui.input(|i| i.pointer.any_down()) {
            self.deliver();
        }
        std::mem::take(&mut self.request)
    }
}
