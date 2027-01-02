//! File and recovery events shared by both eframe hosts. The original
//! Faceamento gate alone can create a calculable workspace.
use super::*;
use crate::shell::tabs::Tab as Label;
use oficina_project_probe::{
    configurations::Command,
    document::{
        open::{Intake, Intent},
        Document,
    },
    machining::Value,
    recovery::{Autosave, Ticket},
};
use std::mem::{replace, swap};

#[derive(Default)]
struct Tab {
    number: u64,
    title: String,
    archive: Option<Document>,
    revision: u64,
    dirty: bool,
    timer: Autosave,
    seen: u64,
    slot: String,
}
struct Parked {
    tab: Tab,
    client: Client,
}
pub(super) struct Files {
    intake: Intake,
    ticket: Option<u32>,
    tab: Tab,
    inactive: Vec<Parked>,
    next: u64,
    closing: bool,
    pub(super) close_after: bool,
    recovery: Option<Vec<u8>>,
    saving: Option<Ticket>,
}

impl Default for Files {
    fn default() -> Self {
        Self {
            intake: Default::default(),
            ticket: None,
            tab: Tab {
                number: 1,
                ..Default::default()
            },
            inactive: vec![],
            next: 2,
            closing: false,
            close_after: false,
            recovery: None,
            saving: None,
        }
    }
}
impl App {
    pub fn document_count(&self) -> usize {
        self.files.inactive.len() + usize::from(self.page != Page::Start)
    }
    pub fn number(&self) -> u64 {
        self.files.tab.number
    }
    pub fn document_name(&self) -> &str {
        &self.files.tab.title
    }
    pub fn document_bytes(&self) -> Vec<u8> {
        self.files.tab.archive.as_ref().map_or_else(
            || self.client.bytes().unwrap_or_default(),
            |d| d.bytes().to_owned(),
        )
    }
    pub(super) fn archive(&self) -> bool {
        self.files.tab.archive.is_some()
    }
    /// Active setup of a project that opened without the calculable sample.
    pub(super) fn archived(&self) -> Option<&Value> {
        self.files.tab.archive.as_ref().map(Document::active)
    }
    pub(super) fn dirty(&self) -> bool {
        self.files.tab.dirty || self.client.dirty()
    }
    pub(super) fn file_version(&self) -> u64 {
        if self.archive() {
            self.files.tab.revision
        } else {
            self.client.revision()
        }
    }
    pub(super) fn files_locked(&self) -> bool {
        self.files.closing || self.files.saving.is_some()
    }
    fn reset_tab(&mut self) {
        self.session += 1;
        self.nav.reset_project();
        *self.save.borrow_mut() = Default::default();
        self.page = Page::Workspace;
        self.ribbon = Ribbon::None;
        self.nav.panel(Request::ShowProject, false);
        self.scene.reset(self.client.camera());
        self.message.clear();
        self.restore = "model".into();
        self.wake();
    }
    fn add_tab(&mut self, client: Client, title: String, archive: Option<Document>) {
        let tab = Tab {
            number: self.files.next,
            title,
            archive,
            ..Default::default()
        };
        self.files.next += 1;
        let prior = Parked {
            tab: replace(&mut self.files.tab, tab),
            client: replace(&mut self.client, client),
        };
        if self.page != Page::Start {
            self.files.inactive.push(prior);
        }
        self.reset_tab();
    }
    pub(super) fn admit(&mut self, bytes: &[u8]) -> bool {
        let Ok(doc) = Document::read(bytes, false) else {
            self.message = self.language.text("Projeto inválido.").into();
            self.wake();
            return false;
        };
        self.install(doc);
        true
    }
    fn install(&mut self, doc: Document) {
        let mut client = self.client.sibling();
        let name = doc.title().to_owned();
        let archive = if client.open(doc.bytes()).is_ok() {
            None
        } else {
            Some(doc)
        };
        self.add_tab(client, name, archive);
    }
    fn revision(&self) -> Revision {
        Revision {
            session: self.session,
            version: self.file_version(),
        }
    }
    pub(super) fn cancel_read(&mut self) {
        if let Some(ticket) = self.files.ticket.take() {
            self.files.intake.cancel(ticket);
        }
    }
    pub fn begin_file(&mut self, name: &str, size: u64, dropped: bool) -> u32 {
        if self.files.ticket.is_some()
            || self.client.active()
            || if dropped {
                self.locked()
            } else {
                !self.chooser
            }
        {
            return 0;
        }
        let at = self.revision();
        match self.files.intake.begin(at, Intent::Project, name, size) {
            Ok(ticket) => {
                self.files.ticket = Some(ticket);
                self.chooser = true;
                ticket
            }
            Err(_) => {
                self.cancel_open();
                self.message = self.language.text("Projeto inválido.").into();
                self.wake();
                0
            }
        }
    }
    pub fn deliver_file(&mut self, ticket: u32, bytes: &[u8]) -> bool {
        if self.files.ticket != Some(ticket) {
            return false;
        }
        let at = self.revision();
        let result = self.files.intake.project(ticket, at, bytes);
        self.cancel_open();
        let Ok(doc) = result else {
            self.message = self.language.text("Projeto inválido.").into();
            self.wake();
            return false;
        };
        self.install(doc);
        self.message=self.language.text("Projeto aberto em uma aba independente. Recalcule as operações para simular ou exportar.").into();
        self.restore = "model".into();
        true
    }
    fn switch(&mut self, number: u64) {
        if self.locked() || self.client.active() {
            return;
        }
        let Some(other) = self
            .files
            .inactive
            .iter_mut()
            .find(|t| t.tab.number == number)
        else {
            return;
        };
        swap(&mut other.tab, &mut self.files.tab);
        swap(&mut other.client, &mut self.client);
        self.reset_tab();
    }
    pub(super) fn discard_tab(&mut self) {
        let old = self.number();
        self.files.closing = false;
        self.files.close_after = false;
        if let Some(previous) = self.files.inactive.iter().map(|p| p.tab.number).max() {
            self.switch(previous);
            self.files.inactive.retain(|t| t.tab.number != old);
        } else {
            self.files.tab = Tab {
                number: self.files.next,
                ..Default::default()
            };
            self.files.next += 1;
            self.client = self.client.sibling();
            self.reset_tab();
            self.page = Page::Start;
        }
    }
    pub(super) fn close_dialog(&mut self, ui: &mut Ui) {
        if !self.files.closing {
            return;
        }
        let l = self.language;
        let mut choice = None;
        let response = egui::Modal::new(egui::Id::unique("close-project")).show(ui.ctx(), |ui| {
            ui.heading(l.text("Salvar alterações antes de fechar?"));
            let name = if self.document_name().is_empty() {
                l.text("Projeto CAM")
            } else {
                self.document_name()
            };
            ui.label(
                l.text("O projeto “{name}” tem alterações não salvas.")
                    .replace("{name}", name),
            );
            ui.horizontal_wrapped(|ui| {
                if self.button(ui, "keep", "Manter aberto", true) {
                    choice = Some(0);
                }
                if self.button(ui, "discard-tab", "Descartar e fechar", true) {
                    choice = Some(1);
                }
                if self.button(
                    ui,
                    "save-tab",
                    "Salvar e fechar",
                    self.archive() || self.client.confirmed().is_ok(),
                ) {
                    choice = Some(2);
                }
            });
        });
        if response.should_close() || choice.is_some() {
            self.files.closing = false;
        }
        match choice {
            Some(1) => self.discard_tab(),
            Some(2) => {
                self.prompt();
                self.files.close_after = self.saving.is_some();
            }
            _ => {}
        }
    }
    /// Open projects in the order they were opened.
    pub(super) fn tabs(&self) -> Vec<Label> {
        let current = Label {
            number: self.number(),
            title: self.document_name().to_string(),
            dirty: self.dirty(),
        };
        let others = self.files.inactive.iter().map(|p| Label {
            number: p.tab.number,
            title: p.tab.title.clone(),
            dirty: p.client.dirty() || p.tab.dirty,
        });
        let mut tabs: Vec<_> = others.chain([current]).collect();
        tabs.sort_by_key(|t| t.number);
        tabs
    }
    fn close_tab(&mut self) {
        if self.dirty() {
            self.files.closing = true;
            self.restore = "keep".into();
        } else {
            self.discard_tab();
        }
    }
    pub(super) fn focus_tab(&mut self, number: u64) {
        self.switch(number);
        self.restore = format!("tab-{number}");
    }
    /// Click on `tab-N`, `close-tab`, `close-tab-N` or `new-tab`.
    pub(super) fn tab_command(&mut self, id: &str) {
        if self.locked() || self.client.active() {
            return;
        }
        if id == "new-tab" {
            self.add_tab(self.client.sibling(), String::new(), None);
        } else if let Some(number) = id.strip_prefix("close-tab") {
            if let Some(number) = number.strip_prefix('-').and_then(|n| n.parse().ok()) {
                self.switch(number);
            }
            self.close_tab();
        } else if let Some(number) = id.strip_prefix("tab-").and_then(|n| n.parse().ok()) {
            self.focus_tab(number);
        }
    }
    pub(super) fn strip(&mut self, ui: &mut Ui) {
        let enabled = !self.locked() && !self.client.active();
        let l = self.language;
        let tabs = self.tabs();
        let mut select = None;
        egui::ScrollArea::horizontal()
            .id_salt("project-list")
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    for (i, tab) in tabs.iter().enumerate() {
                        let (num, title, dirty) = (&tab.number, &tab.title, &tab.dirty);
                        let label = if title.is_empty() {
                            l.text("Projeto CAM")
                        } else {
                            title.as_str()
                        };
                        let label = if *dirty {
                            format!("{label} ●")
                        } else {
                            label.to_owned()
                        };
                        let r = ui.add_enabled(
                            enabled,
                            egui::Button::selectable(*num == self.number(), label),
                        );
                        self.track(&format!("tab-{num}"), &r);
                        if r.clicked() {
                            select = Some(*num);
                        }
                        if r.has_focus() && enabled {
                            let idx = ui.input(|input| {
                                if input.key_pressed(Key::Home) {
                                    Some(0)
                                } else if input.key_pressed(Key::End) {
                                    Some(tabs.len() - 1)
                                } else if input.key_pressed(Key::ArrowLeft) {
                                    Some((i + tabs.len() - 1) % tabs.len())
                                } else if input.key_pressed(Key::ArrowRight) {
                                    Some((i + 1) % tabs.len())
                                } else {
                                    None
                                }
                            });
                            if let Some(j) = idx {
                                select = Some(tabs[j].number);
                            }
                        }
                        if *num == self.number() {
                            let close = ui
                                .add_enabled(enabled, egui::Button::new("×"))
                                .on_hover_text(l.text("Fechar projeto"));
                            self.track("close-tab", &close);
                            if close.clicked() {
                                self.close_tab();
                            }
                        }
                    }
                    let new = ui
                        .add_enabled(enabled, egui::Button::new("+"))
                        .on_hover_text(l.text("Novo projeto"));
                    self.track("new-tab", &new);
                    if new.clicked() {
                        self.add_tab(self.client.sibling(), String::new(), None);
                    }
                });
            });
        if let Some(num) = select {
            self.focus_tab(num);
        }
    }
    pub(super) fn archive_ui(&mut self, ui: &mut Ui) {
        let mut body = ui.new_child(UiBuilder::new().max_rect(ui.ctx().content_rect().shrink(12.)));
        self.strip(&mut body);
        let enabled = !self.locked();
        body.horizontal_wrapped(|ui| {
            if self.button(ui, "open", "Abrir projeto", enabled) {
                self.choose();
            }
            if self.button(ui, "save", "Salvar como", enabled) {
                self.prompt();
            }
            self.restore_button(ui);
            self.language(ui);
        });
        self.archive_body(&mut body);
    }
    /// Setups, operations and drafts of a project that cannot be calculated yet.
    pub(super) fn archive_body(&mut self, ui: &mut Ui) {
        let enabled = !self.locked();
        let l = self.language;
        let Some(doc) = self.files.tab.archive.as_ref() else {
            return;
        };
        ui.heading(format!("{} · v{}", doc.title(), doc.version()));
        let mut activate = None;
        let mut resume = None;
        let mut targets = Vec::new();
        egui::ScrollArea::vertical().show(ui, |ui| {
            ui.heading(l.text("Configuração"));
            for (index, r) in doc.setups().iter().enumerate() {
                let label = format!(
                    "{} · {}",
                    r["name"].as_str().unwrap_or_default(),
                    r["workOffset"].as_str().unwrap_or("G54")
                );
                let button = ui.add_enabled(
                    enabled,
                    egui::Button::selectable(std::ptr::eq(&r["state"], doc.active()), label),
                );
                if button.clicked() {
                    activate = r["id"].as_str();
                }
                targets.push((format!("setup-{index}"), button));
            }
            let state = doc.active();
            ui.label(state["modelName"].as_str().unwrap_or_default());
            ui.heading(l.text("Operações"));
            for op in state["operations"].as_array().into_iter().flatten() {
                ui.label(format!(
                    "{} · T{} · {}",
                    op["id"],
                    op["toolNumber"],
                    op["name"].as_str().unwrap_or_default()
                ));
            }
            for (i, draft) in state["drafts"].as_array().into_iter().flatten().enumerate() {
                let label = format!(
                    "{} · T{} · {}",
                    l.text("Editar"),
                    draft["toolNumber"],
                    draft["name"].as_str().unwrap_or_default()
                );
                let button = ui.add_enabled(enabled, egui::Button::new(label));
                if button.clicked() {
                    resume = Some(i);
                }
                targets.push((format!("draft-{i}"), button));
            }
            ui.label(state["draft"]["name"].as_str().unwrap_or_default());
            ui.label(&self.message);
        });
        let update = if let Some(id) = activate {
            Some(doc.configure(Command::Activate(id)))
        } else if let Some(i) = resume {
            Some(doc.resume(i))
        } else {
            None
        };
        for (key, response) in targets {
            self.track(&key, &response);
        }
        let Some(update) = update else { return };
        match update {
            Ok(next) => {
                self.files.tab.archive = Some(next);
                self.files.tab.revision += 1;
                self.files.tab.dirty = true;
            }
            Err(_) => self.message = l.text("Operação inválida.").into(),
        }
    }
    pub(super) fn archive_prompt(&mut self) {
        let at = Revision {
            session: self.session,
            version: self.file_version(),
        };
        if let Ok(doc) = Document::read(&self.document_bytes(), false) {
            self.save
                .borrow_mut()
                .archive(self.ctx.as_ref().unwrap(), doc, at);
            self.saving = Some(at);
        }
    }
    pub(super) fn acknowledge(&mut self, rev: u64, bytes: &[u8]) -> bool {
        if rev != self.file_version() {
            return false;
        }
        let Ok(doc) = Document::read(bytes, false) else {
            return false;
        };
        if !self.archive() && self.client.saved(rev, bytes).is_err() {
            return false;
        }
        self.files.tab.title = doc.title().into();
        if self.archive() {
            self.files.tab.archive = Some(doc);
        }
        self.files.tab.dirty = false;
        self.files.tab.timer.reset();
        self.files.tab.seen = self.file_version();
        self.files.recovery = Some(bytes.to_vec());
        self.message.clear();
        if self.files.close_after {
            self.discard_tab();
        }
        true
    }
    pub fn recovery(&mut self, data: Vec<u8>) {
        self.files.recovery = Some(data);
        self.wake();
    }
    pub(super) fn restore_button(&mut self, ui: &mut Ui) {
        let can = !self.locked() && !self.client.active() && self.files.recovery.is_some();
        if self.button(ui, "recover", "Recuperar cópia local", can) {
            if let Some(bytes) = self.files.recovery.take() {
                if self.admit(&bytes) {
                    self.message = self
                        .language
                        .text("Backup recuperado em uma aba independente. Recalcule os percursos.")
                        .into();
                }
                self.files.recovery = Some(bytes);
            }
        }
    }
    pub fn slot(&mut self, base: &str) -> String {
        let tab = &mut self.files.tab;
        if tab.slot.is_empty() {
            tab.slot = format!("{base}-{}", tab.number);
        }
        tab.slot.clone()
    }
    pub fn autosave(&mut self, now: u64, flush: bool) -> Option<Vec<u8>> {
        if self.page != Page::Workspace || self.locked() || self.client.active() || !self.dirty() {
            return None;
        }
        let version = self.file_version();
        if version != self.files.tab.seen {
            self.files.tab.seen = version;
            self.files.tab.timer.mark_dirty(now);
        }
        let ticket = self.files.tab.timer.begin(now, flush)?;
        let bytes = self.document_bytes();
        if bytes.is_empty() || Document::read(&bytes, false).is_err() {
            self.files.tab.timer.finish(ticket, now, false);
            self.message = self.language.text("Operação inválida.").into();
            return None;
        }
        self.files.saving = Some(ticket);
        Some(bytes)
    }
    pub fn autosaved(&mut self, now: u64, stored: bool) {
        if let Some(ticket) = self.files.saving.take() {
            self.files.tab.timer.finish(ticket, now, stored);
            if !stored {
                self.message = self
                    .language
                    .text("O projeto mudou durante o salvamento.")
                    .into();
            }
            self.wake();
        }
    }
}
