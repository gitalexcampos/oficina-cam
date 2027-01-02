//! Tablet format, landscape and portrait. The state and the commands are the
//! ones of the classic format: only the chrome and the drawers of tablet.js
//! differ.
use super::panels::panel;
use super::*;
use crate::{
    operation_status,
    shell::{
        inspector::Tab,
        tablet::{Menus, Panel, Ribbon as Commands, BAR, TABS},
        tabs::Tabs,
        tree::Tree,
        Hits,
    },
    tablet_dock,
};
use egui::Popup;
use oficina_parity::editor::preferences::Language as Locale;

impl App {
    pub(super) fn tablet_editor(&mut self, ui: &mut Ui) {
        let screen = ui.ctx().content_rect();
        let running = matches!(self.dialog, Some(Dialog::Preview | Dialog::Recalculate));
        if running && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.restore = "cancel".into();
        }
        let popup = self.nav.open()
            || self.menu.is_open()
            || self.touch.is_open()
            || Popup::is_any_open(ui.ctx());
        if !self.locked() && !popup && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.close_panel();
        }
        let mut hits = Hits::default();
        let l = self.language;
        let archive = self.archive();
        let free = !self.locked() && !self.client.active();
        let count = self.client.rows().len();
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
        let list = self.tabs();
        let bar = Rect::from_min_size(screen.min, vec2(screen.width(), TABS));
        let chosen = Tabs {
            lang: l,
            tabs: &list,
            current: self.number(),
            enabled: free,
            touch: true,
        }
        .show(ui, bar, &mut hits);
        if let Some(number) = chosen {
            self.focus_tab(number);
        }
        let pins = self.nav.pins().to_vec();
        let commands = Commands {
            lang: l,
            ready: &ready,
            xyz: self.nav.xyz(),
            pins: &pins,
        };
        let editing = self.touch.shows(Panel::Shortcuts);
        let plan = commands.plan(ui, bar.bottom(), editing);
        commands.background(ui, &plan);
        let locked = !free || archive || count > 0;
        self.nav.tablet_modes(ui, l, locked, plan.bench);
        commands.show(ui, &plan, &mut self.touch, &mut hits);
        let body = Rect::from_min_max(
            pos2(screen.left(), plan.bar.bottom()),
            pos2(
                screen.right(),
                screen.bottom() - operation_status::height(ui, true),
            ),
        );
        self.drawers(ui, body, &ready, &mut hits);
        self.menus(ui);
        if let Some(change) = self.touch.show(ui, l, &plan, &ready, &pins, &mut hits) {
            self.nav.pin(change.id, change.pin, change.before);
        }
        debug_assert_eq!(plan.bar.height(), BAR);
        operation_status::show(ui, true, &self.message, &self.total());
        self.tablet_dispatch(ui, hits);
    }

    // Scene between the two drawers, and the tabs that open the closed ones.
    fn drawers(&mut self, ui: &mut Ui, body: Rect, ready: &[&str], hits: &mut Hits) {
        let settings = self.ribbon == Ribbon::Settings;
        let active = self.client.active();
        let archive = self.archive();
        let columns = self
            .nav
            .drawer
            .columns(body.width() as _, body.height() as _);
        let editor = Drawer::Inspector.columns(body.width() as _, body.height() as _);
        let tree = (!settings && self.nav.drawer == Drawer::Project)
            .then(|| body.with_max_x(body.left() + columns.tree as f32));
        let side = (settings || active && self.nav.drawer == Drawer::Inspector)
            .then(|| body.with_min_x(body.right() - editor.inspector as f32));
        // Below 600 px the drawers lie over the scene, which keeps the whole width.
        let overlay = body.width() < 600.;
        let center = if overlay {
            body
        } else {
            Rect::from_min_max(
                pos2(tree.map_or(body.left(), |r| r.right()), body.top()),
                pos2(side.map_or(body.right(), |r| r.left()), body.bottom()),
            )
        };
        if let Some(area) = tree.filter(|_| !overlay) {
            self.tablet_tree(ui, area, ready, hits);
        }
        self.covers = [tree, side]
            .into_iter()
            .flatten()
            .filter(|_| overlay)
            .collect();
        if archive {
            let mut page = panel(ui, "archive", center);
            self.archive_body(&mut page);
        } else {
            self.view(ui, center, hits);
        }
        if let Some(area) = tree.filter(|_| overlay) {
            cover(ui, area);
            self.tablet_tree(ui, area, ready, hits);
        }
        if let Some(area) = side {
            if overlay {
                cover(ui, area);
            }
            let inner = area.with_min_x(area.left() + 1.);
            if settings {
                self.settings(ui, inner, hits);
            } else {
                self.operation(ui, inner, hits);
            }
            crate::shell::scene::Scene::edge(ui, area.left() - 1., body);
        }
        let l = self.language;
        let tabs = tablet_dock::rects(body, tree, side);
        if let Some(rect) = tabs.project {
            let r = tablet_dock::project_tab(ui, rect, l.text("Projeto"));
            hits.push("project", &r);
        }
        if let (Some(rect), true) = (tabs.restore, active && side.is_none()) {
            let r = tablet_dock::restore_tab(ui, rect, l.text("Operação de usinagem"));
            hits.push("restore", &r);
        }
        if self.dialog != Some(Dialog::Preview) || side.is_none() {
            self.progress(ui, center);
        }
    }

    fn tablet_tree(&mut self, ui: &mut Ui, area: Rect, ready: &[&str], hits: &mut Hits) {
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
            files: ready,
        };
        view.show_touch(ui, area, &mut folds, hits);
        self.folds = folds;
        for row in &rows {
            let find = |key: &str| {
                let key = format!("{key}{}", row.id);
                hits.0.iter().find(|h| h.id == key).map(|h| &h.response)
            };
            let more = find("more").is_some_and(|r| r.clicked());
            if let Some(node) = find("row") {
                self.nav.row(node, row.id, enabled, more);
            }
        }
    }

    // The tablet controls first, then the commands shared with the desktop.
    fn tablet_dispatch(&mut self, ui: &Ui, hits: Hits) {
        let Some(id) = hits.clicked().map(str::to_owned) else {
            return self.dispatch(ui, hits);
        };
        let active = self.client.active();
        let mut shared = false;
        match id.as_str() {
            "project" => self.nav.panel(Request::ShowProject, active),
            "fold" => {
                self.nav.panel(Request::FoldProject, active);
                self.restore = "project".into();
            }
            "collapse" => {
                self.nav.panel(Request::FoldInspector, true);
                self.restore = "restore".into();
            }
            "restore" => {
                self.nav.panel(Request::RestoreInspector, true);
                self.restore = if self.tab == Tab::Tool {
                    "tool"
                } else {
                    "geometry"
                }
                .into();
            }
            "quick-face" => self.choose_operation("face"),
            "quick-z" => self.choose_operation("zContour"),
            // The panels already changed their own state.
            "operations" | "simulate-menu" | "more" | "shortcuts" | "done-pins" => {}
            code => match Locale::ALL.into_iter().find(|l| l.code() == code) {
                Some(l) => self.language = l.into(),
                None => shared = true,
            },
        }
        if shared {
            if matches!(id.as_str(), "settings" | "face" | "zlevel") {
                self.touch.close();
            }
            return self.dispatch(ui, hits);
        }
        for hit in &hits.0 {
            self.track(&hit.id, &hit.response);
        }
        self.wake();
    }

    /// Menus do not survive a change of format.
    pub(super) fn leave_tablet(&mut self) {
        self.touch = Menus::default();
        self.covers.clear();
    }
}

/// A drawer over the scene: a press on it must not reach the view.
fn cover(ui: &mut Ui, area: Rect) {
    ui.interact(
        area,
        ui.make_persistent_id(("drawer", area.left() as i32)),
        egui::Sense::click_and_drag(),
    );
    let fill = egui::Color32::from_rgb(41, 51, 64);
    ui.painter().rect_filled(area, 0., fill);
}
