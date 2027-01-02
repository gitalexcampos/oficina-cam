//! Operator actions. The host supplies no operation, job, path or selection.
use super::*;
use egui::{Button, Color32, Response};
use oficina_parity::editor::preferences::Language as Locale;

pub(super) fn panel(ui: &mut Ui, id: &str, rect: Rect) -> Ui {
    let mut child = ui.new_child(UiBuilder::new().id_salt(id).max_rect(rect.shrink(8.)));
    child.set_clip_rect(rect);
    child.painter().rect_filled(
        rect,
        0.,
        if ui.visuals().dark_mode {
            Color32::from_rgb(48, 56, 68)
        } else {
            ui.visuals().panel_fill
        },
    );
    child
}

impl App {
    pub(super) fn track(&mut self, id: &str, r: &Response) {
        let rect = r.interact_rect;
        if rect.is_positive() {
            self.targets.insert(id.into(), (rect, r.enabled()));
        }
        if self.restore == id && r.enabled() {
            r.request_focus();
            self.restore.clear();
        }
        if r.has_focus() {
            self.focus = id.into();
        }
    }
    pub(super) fn button(
        &mut self,
        ui: &mut Ui,
        id: &str,
        key: &'static str,
        enabled: bool,
    ) -> bool {
        let r = ui
            .push_id(id, |ui| {
                ui.add_enabled(enabled, Button::new(self.language.text(key)))
            })
            .inner;
        self.track(id, &r);
        r.clicked()
    }

    pub(super) fn language(&mut self, ui: &mut Ui) {
        let names = [
            "Português",
            "English",
            "Español",
            "Deutsch",
            "Italiano",
            "Français",
            "Русский",
            "Türkçe",
            "Polski",
            "繁體中文（台灣）",
        ];
        let current = self.language as usize;
        let title = ui.label(self.language.text("Idioma"));
        let r = egui::ComboBox::from_id_salt("language")
            .selected_text(names[current])
            .width(115.)
            .height(480.)
            .show_ui(ui, |ui| {
                for (i, l) in Locale::ALL.into_iter().enumerate() {
                    let r = ui.selectable_label(current == i, names[i]);
                    self.track(l.code(), &r);
                    if r.clicked() {
                        self.language = l.into();
                    }
                }
            });
        self.track("language", &r.response.labelled_by(title.id));
    }

    pub(super) fn startup(&mut self, ui: &mut Ui) {
        let screen = ui.ctx().content_rect();
        let width = screen.width().min(520.);
        let mut body = panel(
            ui,
            "startup",
            Rect::from_center_size(screen.center(), vec2(width, 300.)),
        );
        body.vertical_centered(|ui| {
            ui.add_space(10.);
            ui.heading("OFICINA CAM");
            self.language(ui);
            ui.add_space(20.);
            ui.heading(self.language.text("Como deseja começar?"));
            ui.add_space(12.);
            if self.button(ui, "start", "Começar sem salvar", !self.chooser)
                || (!self.chooser && ui.input(|i| i.key_pressed(Key::Escape)))
            {
                self.page = Page::Workspace;
                self.message = self
                    .language
                    .text("Modelo de exemplo pronto. Revise os parâmetros e calcule o percurso.")
                    .into();
                self.wake();
            }
            if self.button(ui, "open", "Abrir projeto existente", !self.chooser) {
                self.choose();
            }
            self.restore_button(ui);
            ui.label(&self.message);
        });
    }

    pub(super) fn choose_operation(&mut self, id: &str) {
        if self.locked() || self.client.active() || !self.nav.xyz() {
            return;
        }
        match id {
            "face" => self.edit(None),
            "zContour" if self.client.rows().is_empty() => {
                self.area = Default::default();
                self.page = Page::Area;
                self.ribbon = Ribbon::None;
                self.wake();
            }
            _ => {}
        }
    }

    /// Diameter and flutes came from the row both layouts draw.
    pub(super) fn cutter(&mut self, row: crate::RowResponse, clip: Rect) {
        let idle = !self.locked();
        for (i, key) in ["diameter", "flutes"].into_iter().enumerate() {
            let rect = row.boxes[i].intersect(clip);
            if rect.is_positive() {
                self.targets.insert(key.into(), (rect, idle));
            }
            if row.focus == Some(i) {
                self.focus = key.into();
            }
        }
        if !row.changed.into_iter().any(|b| b) {
            return;
        }
        let d = if self.editor.values().flutes == "2" {
            self.editor.diameter().number()
        } else {
            f64::NAN
        };
        if let Err(e) = self.client.change(d) {
            self.refuse(e, "diameter");
        }
        let text = "Parâmetros alterados. Calcule novamente o percurso.";
        self.message = self.language.text(text).into();
    }

    pub(super) fn progress(&mut self, ui: &mut Ui, view: Rect) {
        let Some(state) = self.dialog else { return };
        let running = matches!(state, Dialog::Preview | Dialog::Recalculate);
        let rect = Rect::from_min_size(
            view.min + vec2(8., 8.),
            vec2((view.width() - 16.).min(300.), 112.),
        );
        let mut ui = panel(ui, "progress", rect);
        ui.heading(self.language.text(match state {
            Dialog::Preview => "Calculando…",
            Dialog::Recalculate => "Recalculando percursos",
            Dialog::Cancelled => "Recálculo cancelado",
            Dialog::Done => "Percursos atualizados",
        }));
        if running {
            if self.button(&mut ui, "cancel", "Cancelar", true) {
                self.cancel();
            }
        } else if self.button(&mut ui, "close", "Fechar", true)
            || ui.input(|i| i.key_pressed(Key::Escape))
        {
            self.dialog = None;
            self.restore = "model".into();
            self.wake();
        }
    }

    /// Menus over the tree and the ribbon, after both are drawn.
    pub(super) fn menus(&mut self, ui: &mut Ui) {
        let active = self.client.active();
        if let Some(id) = self.nav.show(ui.ctx(), self.language) {
            self.begin(true, Some(id));
        }
        for (key, rect) in self.nav.command_rects() {
            let enabled = !matches!(key, "indexed" | "continuous")
                || (!active && self.client.rows().is_empty() && !self.locked());
            self.targets.insert(key.into(), (rect, enabled));
        }
        if let Some(rect) = self.nav.menu_rect() {
            self.targets.insert("update".into(), (rect, !self.locked()));
        }
    }

    pub(super) fn viewport(&mut self, ui: &mut Ui, view: Rect) {
        self.targets.insert("scene".into(), (view, true));
        let allow_view = !self.chooser && self.saving.is_none();
        // The scene reads raw gestures: one that starts on a panel is not its own.
        let at = ui.input(|i| i.pointer.press_origin().or(i.pointer.latest_pos()));
        let mut covers = self.covers.iter().copied().chain(self.touch.area());
        let covered = at.is_some_and(|at| covers.any(|r| r.contains(at)));
        let interactive = allow_view && !covered && !self.nav.open() && !self.menu.is_open();
        // viewport-layers.js: the cutter widens the framing only in face milling,
        // which the page selects at the first operation and keeps afterwards.
        let face = self.client.active() || !self.client.rows().is_empty();
        let diameter = if face {
            self.client.diameter()
        } else {
            f64::NAN
        };
        let result = self.scene.paint(
            ui,
            view,
            diameter,
            self.client.preview(),
            self.language,
            interactive,
        );
        if let Err(error) = result {
            self.failure = Some(error);
        }
    }

    pub(super) fn workspace(&mut self, ui: &mut Ui) {
        if self.tablet {
            self.tablet_editor(ui);
        } else {
            self.classic(ui);
        }
    }
}
