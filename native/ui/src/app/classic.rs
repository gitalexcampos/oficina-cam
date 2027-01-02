//! Classic format. Gathers the state for `shell` and sends each control to
//! the same commands the tablet layout uses. No command exists only here.
use super::panels::panel;
use super::*;
use crate::{
    operation_status,
    shell::{
        header::{self, Header},
        inspector::{self, Inspector, Note, Tab},
        ribbon::Ribbon as Commands,
        scene::{self, Scene as Desk},
        tabs::{self, Tabs},
        tree::{self, Row, Tree},
        Hits,
    },
};
use egui::{OpenUrl, Popup, ScrollArea, Sense};
use oficina_parity::editor::{preferences::Language as Locale, view_preset::Preset};

const STATUS: f32 = 29.;

impl App {
    pub(super) fn classic(&mut self, ui: &mut Ui) {
        let screen = ui.ctx().content_rect();
        let running = matches!(self.dialog, Some(Dialog::Preview | Dialog::Recalculate));
        if running && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.restore = "cancel".into();
        }
        let popup = self.nav.open() || self.menu.is_open() || Popup::is_any_open(ui.ctx());
        if !self.locked() && !popup && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.close_panel();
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
            self.body(ui, body, &mut hits);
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
            touch: false,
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

    fn body(&mut self, ui: &mut Ui, body: Rect, hits: &mut Hits) {
        let active = self.client.active() || self.ribbon == Ribbon::Settings;
        let left = body.left() + tree::WIDTH;
        let right = body.right() - if active { inspector::WIDTH } else { 0. };
        self.navigator(ui, body.with_max_x(left), hits);
        let center = Rect::from_min_max(pos2(left, body.top()), pos2(right, body.bottom()));
        self.view(ui, center, hits);
        if active {
            let side = body.with_min_x(right + 1.);
            if self.ribbon == Ribbon::Settings {
                self.settings(ui, side, hits);
            } else {
                self.operation(ui, side, hits);
            }
            Desk::edge(ui, right, body);
        }
        self.menus(ui);
        // The preview keeps its progress and its cancel button in the panel.
        if self.dialog != Some(Dialog::Preview) {
            self.progress(ui, center.with_min_y(center.top() + scene::TITLE));
        }
    }

    pub(super) fn navigator(&mut self, ui: &mut Ui, area: Rect, hits: &mut Hits) {
        let l = self.language;
        let enabled = !self.locked() && !self.client.active();
        let rows = self.cards();
        let mut folds = std::mem::take(&mut self.folds);
        let project = self.document_name();
        let project = if project.is_empty() {
            l.text("Projeto CAM")
        } else {
            project
        };
        let model = self.model_name().unwrap_or_default();
        let [processor, units] = self.machine();
        let view = Tree {
            lang: l,
            project,
            units,
            processor,
            model: &model,
            enabled,
            idle: !self.locked(),
            rows: &rows,
            draft: self.client.active()
                && self.client.editing().is_none()
                && (self.client.diameter() != 4. || self.client.preview().is_some()),
            footer: self.shelter(),
            files: &[],
        };
        view.show(ui, area, &mut folds, hits);
        self.folds = folds;
        for row in &rows {
            let key = format!("row{}", row.id);
            if let Some(hit) = hits.0.iter().find(|h| h.id == key) {
                self.nav.row(&hit.response, row.id, enabled, false);
            }
        }
    }

    /// The client gives the estimate of one result: the highlighted row, or
    /// the first ready one. Another ready row shows no time of its own.
    pub(super) fn cards(&self) -> Vec<Row> {
        let l = self.language;
        let rows = self.client.rows();
        let time = self.client.estimate().filter(|_| !self.client.active());
        let owner = rows
            .iter()
            .find(|r| r.highlighted && r.state == "ready")
            .or_else(|| rows.iter().find(|r| r.state == "ready"))
            .map(|r| r.id);
        rows.iter()
            .enumerate()
            .map(|(index, row)| {
                let ready = row.state == "ready";
                let known = time.filter(|_| owner == Some(row.id));
                let size = row.diameter.to_string();
                let passes = ready.then(|| known.map_or(0, |t| t.passes as u32));
                let mut detail = l.face_reopen_detail(1, &size, passes);
                if ready && known.is_none() {
                    detail = detail.rsplit_once(" · ").map_or("", |d| d.0).to_owned();
                }
                let time = match known {
                    Some(t) => Some(l.face_reopen_timing(Some(t.seconds))),
                    None if ready => None,
                    None => Some(l.face_reopen_timing(None)),
                };
                Row {
                    id: row.id,
                    title: l.face_reopen_title(index as u32 + 1),
                    detail,
                    time,
                    state: row.state,
                    selected: row.selected,
                    highlighted: row.highlighted,
                }
            })
            .collect()
    }

    /// Post processor and display unit of the admitted sample.
    pub(super) fn machine(&self) -> [&'static str; 2] {
        let Ok(source) = self.client.source().identification() else {
            return ["", ""];
        };
        let processor = if source.processor == "mach3" {
            "Mach3"
        } else {
            ""
        };
        [processor, if source.units == "in" { "in" } else { "mm" }]
    }

    /// Where the work is kept. A named project came from a file or went to one.
    pub(super) fn shelter(&self) -> &'static str {
        if self.document_name().is_empty() {
            return self.language.text(
                "Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.",
            );
        }
        #[cfg(target_arch = "wasm32")]
        {
            let text =
                "Projeto aberto. Recuperação local automática ativa; este navegador atualiza o arquivo somente ao usar Salvar projeto.";
            self.language.text(text)
        }
        // The desktop text names an automatic save that does not exist here.
        #[cfg(not(target_arch = "wasm32"))]
        ""
    }

    // Title, scene and its controls, in the Tab order of the original page.
    pub(super) fn view(&mut self, ui: &mut Ui, area: Rect, hits: &mut Hits) {
        let l = self.language;
        let allowed = !self.chooser && self.saving.is_none();
        let model = self.model_name().unwrap_or_default();
        let [processor, units] = self.machine();
        let desk = Desk {
            lang: l,
            model: &model,
            processor,
            units,
            enabled: allowed,
        };
        let touch = self.tablet;
        let mut view = area;
        if !touch {
            let bar = Rect::from_min_size(area.min, vec2(area.width(), scene::TITLE));
            desk.title(ui, bar);
            view = area.with_min_y(bar.bottom());
        }
        self.viewport(ui, view);
        if let Ok(size) = self.client.source().xyz_dimensions() {
            self.readout.set_language(l);
            self.readout.show(ui, view, touch, size);
        }
        let buttons = if touch {
            // Up to 400 px the views take a second row, beside "Bloco".
            let tools = if view.width() <= 400. {
                view.with_min_y(view.top() + 50.)
                    .with_max_x(view.right() + 2.)
            } else {
                view
            };
            let buttons = crate::view_buttons::show_localized(ui, tools, true, l);
            crate::shell::tablet::scene(ui, view, l, buttons.rects[0], hits);
            buttons
        } else {
            desk.views(ui, view, hits)
        };
        for (id, rect) in ["iso", "top", "side", "fit"].into_iter().zip(buttons.rects) {
            self.targets.insert(id.into(), (rect, allowed));
        }
        let mut camera = buttons.action;
        // A press on the panel must not turn the scene below it.
        if let Some(rect) = self.legend_rect {
            let id = ui.make_persistent_id("legend-panel");
            ui.interact(rect, id, Sense::CLICK | Sense::DRAG);
        }
        let mut paths = self.scene.show_paths;
        let legend = self.legend.show_editor(ui, view, touch, &mut paths, l);
        self.legend_rect = legend.panel;
        self.scene.show_paths = paths;
        self.scene.show_limits = self.legend.visible_planes();
        if !touch {
            desk.hint(ui, view);
        }
        let pointer = ui.input(|i| i.pointer.latest_pos());
        let free = allowed
            && !self.nav.open()
            && !self.menu.is_open()
            && !self.touch.is_open()
            && pointer.is_none_or(|at| {
                let layer = ui.ctx().layer_id_at(at);
                layer.is_none_or(|layer| layer == ui.layer_id())
            });
        let blocked = [view];
        let covered: &[Rect] = if free { &[] } else { &blocked };
        let rotation = self.scene.rotation();
        let cube = self.cube.show_below(ui, view, touch, rotation, covered);
        if free && pointer.is_some_and(|at| cube.captures(at)) {
            let id = ui.make_persistent_id("cube-panel");
            ui.interact(cube.rect.union(cube.home), id, Sense::CLICK | Sense::DRAG);
        }
        if let Some(angles) = cube.selected {
            self.scene.turn(angles);
            ui.ctx().request_repaint();
        }
        if let Some(preset) = camera.take() {
            self.scene.preset(preset);
            ui.ctx().request_repaint();
        }
    }

    pub(super) fn settings(&mut self, ui: &mut Ui, area: Rect, hits: &mut Hits) {
        let l = self.language;
        let title = l.text("Configurações do aplicativo");
        let close = (l.text("Fechar painel de opções"), !self.locked());
        let touch = self.tablet;
        let rest = inspector::heading(ui, area, title, close, touch, hits);
        let mut page = panel(ui, "inspector", rest.shrink2(vec2(7., 0.)));
        ScrollArea::vertical().show(&mut page, |ui| {
            ui.add_space(7.);
            self.nav.settings(ui, l);
            ui.add_space(12.);
            self.restore_button(ui);
        });
    }

    /// An edit holds something once it changed or has a result of its own.
    fn touched(&self) -> bool {
        let fresh = self.client.editing().is_none() && self.client.preview().is_some();
        self.client.active() && (self.client.can_commit() || fresh || self.client.busy())
    }

    pub(super) fn operation(&mut self, ui: &mut Ui, area: Rect, hits: &mut Hits) {
        let l = self.language;
        let running = self.dialog == Some(Dialog::Preview);
        let touched = self.touched();
        let note = if running {
            Note::Busy(l.text("Calculando o percurso. Aguarde; você pode cancelar."))
        } else if !self.refusal.is_empty() && self.refusal == self.message {
            Note::Error(&self.message)
        } else {
            Note::None
        };
        let view = Inspector {
            lang: l,
            tab: self.tab,
            form: &self.form,
            editing: self.client.editing().is_some(),
            touched,
            idle: !self.locked(),
            running,
            commit: !self.locked() && self.client.can_commit(),
            limits: self.scene.limits(),
            calculated: touched && !running && self.client.preview().is_some(),
            note,
            touch: self.tablet,
        };
        let (next, row) = view.show(ui, area, &mut self.editor, hits);
        if let Some((row, clip)) = row {
            self.cutter(row, clip);
        }
        if let Some(tab) = next {
            self.tab = tab;
            self.restore = tab.id().into();
            self.wake();
        }
    }

    /// Esc and the close button. An edit with changes stays open: the client
    /// cannot keep it aside, and closing would lose it.
    pub(super) fn close_panel(&mut self) {
        if self.ribbon == Ribbon::Settings {
            self.ribbon = Ribbon::None;
            self.restore = "settings".into();
        } else if self.client.active() && !self.touched() {
            self.discard();
        }
    }

    pub(super) fn model_name(&self) -> Option<String> {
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
    pub(super) fn total(&self) -> String {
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

    pub(super) fn dispatch(&mut self, ui: &Ui, hits: Hits) {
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
            "model" => self.scene.preset(Preset::Fit),
            "recalc" => self.begin(true, None),
            "draft-discard" => self.discard(),
            "save" => self.prompt(),
            "face" => self.choose_operation("face"),
            "zlevel" => self.choose_operation("zContour"),
            "settings" if !settings => self.ribbon = Ribbon::Settings,
            "settings" | "operations" => self.ribbon = Ribbon::None,
            "inspector-close" => self.close_panel(),
            "calculate" => self.begin(false, None),
            "commit" => self.commit(),
            "discard" => self.discard(),
            "cancel" => self.cancel(),
            "view-limits" => {
                self.legend.set_visible_planes(true);
                self.scene.preset(Preset::Side);
            }
            _ if Tab::from_id(id).is_some() => self.tab = Tab::from_id(id).unwrap(),
            _ if id.contains("tab") => self.tab_command(id),
            _ => self.row_command(id),
        }
        self.wake();
    }

    /// Controls of a card: `select`, `row`, `up`, `down`, `edit` and `remove`.
    fn row_command(&mut self, key: &str) {
        let digits = key.trim_start_matches(|c: char| c.is_ascii_lowercase());
        let Ok(id) = digits.parse::<u64>() else {
            return;
        };
        let result = match key.strip_suffix(digits) {
            Some("select") => {
                let rows = self.client.rows();
                let Some(row) = rows.iter().find(|r| r.id == id) else {
                    return;
                };
                self.client.select(id, !row.selected)
            }
            Some("row" | "edit") => return self.edit(Some(id)),
            Some("up") => self.client.reorder(id, -1),
            Some("down") => self.client.reorder(id, 1),
            Some("remove") => {
                self.message.clear();
                self.client.remove(id)
            }
            _ => return,
        };
        if let Err(e) = result {
            self.refuse(e, "model");
        }
    }
}
