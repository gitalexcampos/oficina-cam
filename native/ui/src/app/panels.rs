//! Operator actions. The host supplies no operation, job, path or selection.
use super::*;
use egui::{Button, Color32, Response, ScrollArea};
use oficina_parity::editor::{preferences::Language as Locale, view_preset::Preset};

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

    fn ribbon(&mut self, ui: &mut Ui) {
        let l = self.language;
        let active = self.client.active();
        let idle = !self.locked();
        let empty = self.client.rows().is_empty();
        ui.horizontal(|ui| {
            ui.strong("OFICINA CAM");
            if self.button(ui, "project", "Projeto", idle) {
                if self.tablet {
                    let req = if self.nav.drawer == Drawer::Project {
                        Request::FoldProject
                    } else {
                        Request::ShowProject
                    };
                    self.nav.panel(req, active);
                }
                self.ribbon = Ribbon::Project;
            }
            if self.button(ui, "operations", "Operações", idle) {
                self.ribbon = if self.ribbon == Ribbon::Operations {
                    Ribbon::None
                } else {
                    Ribbon::Operations
                };
            }
            if self.button(ui, "settings", "Configuração", idle) {
                self.ribbon = Ribbon::Settings;
            }
            if self.tablet
                && active
                && self.nav.drawer != Drawer::Inspector
                && self.button(ui, "restore", "Editar", idle)
            {
                self.nav.panel(Request::RestoreInspector, true);
                self.restore = if self.tab == Tab::Tool {
                    "tool"
                } else {
                    "geometry"
                }
                .into();
            }
            if !self.tablet {
                self.language(ui);
            }
        });
        ui.horizontal(|ui| {
            if self.ribbon == Ribbon::Settings {
                self.nav.settings(ui, l);
                if self.tablet {
                    self.language(ui);
                }
                // The experimental profile uses the existing dark workspace.
                return;
            }
            if !self.tablet || self.ribbon == Ribbon::Operations {
                let xyz = self.nav.modes(ui, l, active || !empty || !idle);
                if xyz {
                    let can = idle && !active;
                    if self.button(ui, "face", "Faceamento", can) {
                        self.choose_operation("face");
                    }
                    if self.button(ui, "zlevel", "Contorno 3D em Z", can && empty) {
                        self.choose_operation("zContour");
                    }
                }
            } else {
                let commands = [
                    ("face", "Faceamento", !active && idle),
                    ("zContour", "Contorno 3D em Z", empty && !active && idle),
                ];
                if let Some(id) = self.nav.shortcuts(ui, l, &commands) {
                    self.choose_operation(id);
                }
            }
        });
    }

    pub(super) fn tree(&mut self, ui: &mut Ui) {
        let rows = self.client.rows();
        let count = rows.len();
        let enabled = !self.locked() && !self.client.active();
        let l = self.language;
        if self.tablet {
            if self.button(ui, "open", "Abrir projeto", enabled) {
                self.choose();
            }
            let savable = enabled && count == 1 && self.client.confirmed().is_ok();
            if self.button(ui, "save", "Salvar projeto", savable) {
                self.prompt();
            }
            self.restore_button(ui);
            ui.separator();
        }
        if self.button(ui, "model", "Modelo", enabled) {
            self.scene.preset(Preset::Fit);
        }
        ui.label("XYZ  ·  G54  ·  mm  ·  Mach3");
        ui.heading(l.text("Operações"));
        for (i, row) in rows.into_iter().enumerate() {
            let id = row.id;
            ui.push_id(id, |ui| {
                let mut selected = row.selected;
                let mut body = None;
                let mut more = false;
                ui.horizontal(|ui| {
                    let check = ui
                        .add_enabled(enabled, egui::Checkbox::without_text(&mut selected))
                        .on_hover_text(l.text("Selecionar Faceamento"));
                    check.widget_info(|| {
                        egui::WidgetInfo::selected(
                            egui::Role::CheckBox,
                            enabled,
                            selected,
                            l.text("Selecionar Faceamento"),
                        )
                    });
                    self.track(&format!("select{id}"), &check);
                    if check.changed() {
                        if let Err(e) = self.client.select(id, selected) {
                            self.refuse(e, "model");
                        }
                    }
                    let title = l.face_reopen_title(i as u32 + 1);
                    let r = ui.add_enabled(enabled, Button::selectable(row.highlighted, title));
                    self.track(&format!("row{id}"), &r);
                    if r.clicked() {
                        self.edit(Some(id));
                    }
                    body = Some(r);
                    if self.tablet {
                        let r = ui
                            .add_enabled(enabled, Button::new("⋯"))
                            .on_hover_text(l.text("Mais opções"));
                        self.track(&format!("more{id}"), &r);
                        more = r.clicked();
                    }
                });
                self.nav.row(body.as_ref().unwrap(), id, enabled, more);
                let status = match row.state {
                    "ready" => "Calculada",
                    "calculating" => "Calculando…",
                    "dirty" => "Alterada",
                    _ => "Falta calcular",
                };
                ui.label(format!(
                    "T1  ·  Ø{} mm  ·  {}",
                    row.diameter,
                    l.text(status)
                ));
                ui.horizontal_wrapped(|ui| {
                    for (key, label, step, allowed) in
                        [("up", "↑", -1, i > 0), ("down", "↓", 1, i + 1 < count)]
                    {
                        if self.button(ui, &format!("{key}{id}"), label, allowed && enabled) {
                            if let Err(e) = self.client.reorder(id, step) {
                                self.refuse(e, "model");
                            }
                        }
                    }
                    if self.button(ui, &format!("edit{id}"), "Editar", enabled) {
                        self.edit(Some(id));
                    }
                    if self.button(ui, &format!("remove{id}"), "Remover", enabled) {
                        if let Err(e) = self.client.remove(id) {
                            self.refuse(e, "model");
                        }
                        self.message.clear();
                    }
                });
            });
            ui.separator();
        }
        if count > 0 {
            if self.button(ui, "recalc", "Recalcular operações", enabled) {
                self.begin(true, None);
            }
            if let Some(t) = self.client.estimate() {
                ui.label(l.face_reopen_timing(Some(t.seconds)));
            }
        }
        if self.tablet && self.button(ui, "fold", "Recolher painel", !self.locked()) {
            self.nav.panel(Request::FoldProject, self.client.active());
            self.restore = "project".into();
        }
    }

    pub(super) fn inspector(&mut self, ui: &mut Ui) {
        let l = self.language;
        let idle = !self.locked();
        ui.heading(l.text("Faceamento"));
        if self.tablet && self.button(ui, "collapse", "Recolher painel", idle) {
            self.nav.panel(Request::FoldInspector, true);
            self.restore = "restore".into();
        }
        ui.separator();
        ui.horizontal_wrapped(|ui| {
            if self.button(ui, "geometry", "Geometria", idle) {
                self.tab = Tab::Area;
            }
            if self.button(ui, "tool", "Ferramenta", idle) {
                self.tab = Tab::Tool;
            }
        });
        ui.add_space(14.);
        if self.tab == Tab::Tool {
            ui.label(format!(
                "T1  ·  {}  ·  Ø{} mm",
                l.text("Plana"),
                self.editor.diameter().presentation_pt_br()
            ));
            ui.add_space(10.);
            let (_, grid) = ui.allocate_space(vec2(
                ui.available_width(),
                if self.tablet { 68. } else { 60. },
            ));
            let response = ui
                .add_enabled_ui(idle, |ui| {
                    crate::tool_row(
                        &mut self.editor,
                        ui,
                        grid,
                        self.tablet,
                        [l.text("Diâmetro · mm"), l.text("Número de cortes")],
                    )
                })
                .inner;
            self.cutter(response, ui.clip_rect());
            ui.add_space(12.);
            let f = self.editor.values();
            ui.label(format!("{} rpm  ·  {} mm/min", f.rpm, f.feed));
        } else {
            ui.strong(l.text("Modelo"));
            if let Ok(m) = self.client.source().identification() {
                ui.label(m.model);
            }
            ui.label("XYZ  ·  G54  ·  mm");
        }
        ui.add_space(18.);
        if let Some(t) = self.client.estimate() {
            ui.label(l.face_reopen_detail(
                1,
                &self.client.diameter().to_string(),
                Some(t.passes as u32),
            ));
            ui.label(l.face_reopen_timing(Some(t.seconds)));
        }
        ui.separator();
        if self.button(ui, "calculate", "Calcular percurso →", idle) {
            self.begin(false, None);
        }
        let label = if self.client.editing().is_some() {
            "✓ Atualizar operação"
        } else {
            "+ Adicionar operação"
        };
        if self.button(ui, "commit", label, idle && self.client.can_commit()) {
            self.commit();
        }
        if self.button(ui, "discard", "Descartar edição", idle) {
            self.discard();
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
        let interactive = allow_view && !self.nav.open() && !self.menu.is_open();
        let result = self.scene.paint(
            ui,
            view,
            self.client.diameter(),
            self.client.preview(),
            self.language,
            interactive,
        );
        if let Err(error) = result {
            self.failure = Some(error);
        }
    }

    pub(super) fn workspace(&mut self, ui: &mut Ui) {
        if !self.tablet {
            return self.classic(ui);
        }
        if self.landscape {
            return self.tablet_landscape(ui);
        }
        let screen = ui.ctx().content_rect();
        let top = screen.top() + if self.tablet { 174. } else { 140. };
        // Keep the validation or progress message below the camera controls.
        let bottom = screen.bottom() - if self.tablet { 102. } else { 84. };
        let header = Rect::from_min_max(screen.min, pos2(screen.right(), top));
        if matches!(self.dialog, Some(Dialog::Preview | Dialog::Recalculate))
            && ui.input(|i| i.key_pressed(Key::Escape))
        {
            self.restore = "cancel".into();
        }
        let mut bar = panel(ui, "ribbon", header);
        self.ribbon(&mut bar);
        self.strip(&mut bar);
        if self.archive() || self.page == Page::Start {
            return;
        }
        let active = self.client.active();
        let (left, right) = if self.tablet {
            let columns = self
                .nav
                .drawer
                .columns(screen.width() as _, screen.height() as _);
            (
                columns.tree as f32,
                if active { columns.inspector as f32 } else { 0. },
            )
        } else {
            (260., if active { 360. } else { 0. })
        };
        let left_edge = screen.left() + left;
        let right_edge = screen.right() - right;
        let view = Rect::from_min_max(pos2(left_edge, top), pos2(right_edge, bottom));
        if left > 0. {
            let rect = Rect::from_min_max(pos2(screen.left(), top), pos2(left_edge, bottom));
            let mut tree = panel(ui, "tree", rect);
            ScrollArea::vertical().show(&mut tree, |ui| self.tree(ui));
        }
        if right > 0. {
            let rect = Rect::from_min_max(pos2(right_edge, top), pos2(screen.right(), bottom));
            let mut inspector = panel(ui, "inspector", rect);
            ScrollArea::vertical().show(&mut inspector, |ui| self.inspector(ui));
        }
        self.menus(ui);
        self.viewport(ui, view);
        self.progress(ui, view);
        let footer = Rect::from_min_max(pos2(screen.left(), bottom), screen.max);
        let mut status = panel(ui, "status", footer);
        status.horizontal_wrapped(|ui| {
            for (id, label, preset) in [
                ("iso", "Vista isométrica", Preset::Isometric),
                ("top", "Superior", Preset::Top),
                ("side", "Lateral", Preset::Side),
                ("fit", "Ajustar", Preset::Fit),
            ] {
                let allow_view = !self.chooser && self.saving.is_none();
                if self.button(ui, id, label, allow_view) {
                    self.scene.preset(preset);
                }
            }
            if let Some(receipt) = self.save.borrow().receipt() {
                ui.add(
                    egui::Label::new(egui::RichText::new(&receipt.filename).strong()).truncate(),
                )
                .on_hover_text(&receipt.filename);
            }
        });
        status.add(egui::Label::new(&self.message).wrap());
    }
}
