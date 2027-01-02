//! Classic format. Gathers the state for `shell` and sends each control to
//! the same commands the tablet layout uses. No command exists only here.
use super::panels::panel;
use super::*;
use crate::{
    operation_status,
    shell::{
        header::{self, Header},
        ribbon::Ribbon as Commands,
        tabs::{self, Tabs},
        Hits,
    },
    view_buttons,
};
use egui::{OpenUrl, ScrollArea};
use oficina_parity::editor::preferences::Language as Locale;

const TREE: f32 = 260.;
const INSPECTOR: f32 = 360.;
const STATUS: f32 = 29.;

impl App {
    pub(super) fn classic(&mut self, ui: &mut Ui) {
        let screen = ui.ctx().content_rect();
        let running = matches!(self.dialog, Some(Dialog::Preview | Dialog::Recalculate));
        if running && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.restore = "cancel".into();
        }
        let mut hits = Hits::default();
        let top = self.frame(ui, &mut hits);
        let body = Rect::from_min_max(
            pos2(screen.left(), top),
            pos2(screen.right(), screen.bottom() - STATUS),
        );
        if self.archive() {
            let mut page = panel(ui, "archive", body);
            self.archive_body(&mut page);
        } else {
            self.body(ui, body);
        }
        operation_status::show(ui, false, &self.message, &self.total());
        self.dispatch(ui, hits);
    }

    // Header, tabs and ribbon, in the Tab order of the original page.
    fn frame(&mut self, ui: &mut Ui, hits: &mut Hits) -> f32 {
        let screen = ui.ctx().content_rect();
        let l = self.language;
        let archive = self.archive();
        let idle = !self.locked();
        let free = idle && !self.client.active();
        let count = self.client.rows().len();
        let band = |top: f32, height: f32| {
            Rect::from_min_size(pos2(screen.left(), top), vec2(screen.width(), height))
        };
        let title = self.heading();
        let bar = band(screen.top(), header::HEIGHT);
        let picked = Header {
            lang: l,
            title: &title,
            settings: self.ribbon == Ribbon::Settings,
            enabled: idle,
        }
        .show(ui, bar, hits);
        if let Some(index) = picked {
            self.language = Locale::ALL[index].into();
        }
        let list = self.tabs();
        let bar = band(bar.bottom(), tabs::HEIGHT);
        let chosen = Tabs {
            lang: l,
            tabs: &list,
            current: self.number(),
            enabled: free,
        }
        .show(ui, bar, hits);
        if let Some(number) = chosen {
            self.focus_tab(number);
        }
        let mut ready = Vec::new();
        if free {
            ready.push("open");
            if archive || count == 1 && self.client.confirmed().is_ok() {
                ready.push("save");
            }
            if !archive {
                ready.push("face");
                if count == 0 {
                    ready.push("zlevel");
                }
            }
        }
        let commands = Commands {
            lang: l,
            ready: &ready,
            xyz: self.nav.xyz(),
        };
        let plan = commands.plan(ui, bar.bottom());
        commands.background(ui, &plan);
        let locked = !free || archive || count > 0;
        self.nav.classic_modes(ui, l, locked, plan.bench);
        commands.show(ui, &plan, &mut self.menu, hits);
        plan.bar.bottom()
    }

    fn body(&mut self, ui: &mut Ui, body: Rect) {
        let active = self.client.active() || self.ribbon == Ribbon::Settings;
        let left = body.left() + TREE;
        let right = body.right() - if active { INSPECTOR } else { 0. };
        let mut tree = panel(ui, "tree", body.with_max_x(left));
        ScrollArea::vertical().show(&mut tree, |ui| self.tree(ui));
        let view = Rect::from_min_max(pos2(left, body.top()), pos2(right, body.bottom()));
        self.viewport(ui, view);
        self.views(ui, view);
        if active {
            let mut page = panel(ui, "inspector", body.with_min_x(right));
            ScrollArea::vertical().show(&mut page, |ui| {
                if self.ribbon == Ribbon::Settings {
                    self.settings(ui);
                } else {
                    self.inspector(ui);
                }
            });
        }
        self.menus(ui);
        self.progress(ui, view);
    }

    fn views(&mut self, ui: &mut Ui, view: Rect) {
        let allowed = !self.chooser && self.saving.is_none();
        let mut child = ui.new_child(UiBuilder::new().max_rect(view));
        if !allowed {
            child.disable();
        }
        let buttons = view_buttons::show_localized(&mut child, view, false, self.language);
        for (id, rect) in ["iso", "top", "side", "fit"].into_iter().zip(buttons.rects) {
            self.targets.insert(id.into(), (rect, allowed));
        }
        if let Some(preset) = buttons.action {
            self.scene.preset(preset);
        }
    }

    fn settings(&mut self, ui: &mut Ui) {
        ui.heading(self.language.text("Configurações do aplicativo"));
        ui.separator();
        self.nav.settings(ui, self.language);
        ui.add_space(12.);
        self.restore_button(ui);
    }

    fn model_name(&self) -> Option<String> {
        if let Some(state) = self.archived() {
            return state["modelName"].as_str().map(str::to_owned);
        }
        let source = self.client.source().identification().ok()?;
        Some(source.model.to_owned())
    }

    /// src/app/app.js, document-title: project and model.
    fn heading(&self) -> String {
        let name = self.document_name();
        let name = if name.is_empty() {
            self.language.unnamed_project()
        } else {
            name
        };
        match self.model_name() {
            Some(model) => format!("{name} · {model}"),
            None => name.to_owned(),
        }
    }

    // The sequence total joins the moves between operations. The client has
    // the time of one result, so two calculated rows leave the total out.
    fn total(&self) -> String {
        if self.archive() {
            return String::new();
        }
        let l = self.language;
        let rows = self.client.rows();
        let time = self.client.estimate().map(|t| t.seconds);
        if rows.is_empty() {
            return time.map_or_else(String::new, |t| {
                format!(
                    "{}: {}",
                    l.text("Operação atual"),
                    operation_status::hours(t)
                )
            });
        }
        let pending = rows.iter().filter(|r| r.state != "ready").count();
        match (rows.len() - pending, self.client.active()) {
            (0, _) => l.face_reopen_total(None, pending as u32),
            (1, false) => l.face_reopen_total(time, pending as u32),
            _ => String::new(),
        }
    }

    fn dispatch(&mut self, ui: &Ui, hits: Hits) {
        for hit in &hits.0 {
            self.track(&hit.id, &hit.response);
        }
        let Some(id) = hits.clicked() else { return };
        if let Some(url) = header::link(id, self.language) {
            return ui.ctx().open_url(OpenUrl::new_tab(url));
        }
        let settings = self.ribbon == Ribbon::Settings;
        match id {
            "open" => self.choose(),
            "save" => self.prompt(),
            "face" => self.choose_operation("face"),
            "zlevel" => self.choose_operation("zContour"),
            "settings" if !settings => self.ribbon = Ribbon::Settings,
            "settings" | "operations" => self.ribbon = Ribbon::None,
            _ if id.contains("tab") => self.tab_command(id),
            _ => {}
        }
        self.wake();
    }
}
