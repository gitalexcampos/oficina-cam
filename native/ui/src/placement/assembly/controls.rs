//! Stock panel, instance tree and placement fields. Selection in this panel
//! is independent of the operation's saved list of machining targets.
use super::*;
use egui::{Button, Response, ScrollArea, TextEdit, Ui};

impl Assembly {
    fn track(&mut self, id: &str, response: &Response) {
        if response.enabled() {
            self.targets.insert(id.into(), response.rect.center());
        }
    }
    fn button(&mut self, ui: &mut Ui, id: &str, caption: &str) -> bool {
        let r = ui.button(caption);
        self.track(id, &r);
        r.clicked()
    }
    fn input(&mut self, ui: &mut Ui, key: &str, caption: &str) {
        let label = ui.label(caption);
        let width = ui.available_width().min(400.);
        let field = self.fields.get_mut(key).expect("assembly field");
        let edit = TextEdit::singleline(field)
            .id_salt(key)
            .desired_width(width);
        let edit = if key == "asm-name" {
            edit.char_limit(255)
        } else {
            edit
        };
        let response = ui.add(edit).labelled_by(label.id);
        self.track(key, &response);
        if self.focus_columns && key == "asm-columns" {
            response.request_focus();
            self.focus_columns = false;
        }
        if PATTERN.iter().any(|&(id, _)| id == key) {
            return;
        }
        if response.changed() {
            self.dirty.insert(key.into());
        }
        if response.lost_focus() && self.dirty.remove(key) {
            if ui.input(|i| i.key_pressed(egui::Key::Escape)) {
                self.sync();
            } else {
                self.commit_field(key);
            }
        }
    }
    fn show_pattern(&mut self) {
        self.pattern = true;
        self.focus_columns = true;
    }
    fn pattern_controls(&mut self, ui: &mut Ui) {
        ui.group(|ui| {
            for pair in PATTERN.chunks_exact(2) {
                ui.columns(2, |cols| {
                    for (col, &(key, label)) in cols.iter_mut().zip(pair) {
                        self.input(col, key, self.label(label));
                    }
                });
            }
            let caption = self.label("centerPattern");
            let r = ui.checkbox(&mut self.center, caption);
            self.track("asm-center-pattern", &r);
            ui.label(self.text("asm-pattern-count"));
            ui.horizontal_wrapped(|ui| {
                let enabled = self.count().is_some_and(|n| n >= 2.);
                let r = ui.add_enabled(enabled, Button::new(self.label("apply")));
                self.track("asm-apply", &r);
                if r.clicked() {
                    self.apply_pattern();
                }
                if self.button(ui, "asm-cancel", self.label("cancel")) {
                    self.pattern = false;
                }
            });
        });
    }

    fn choose(&mut self, id: &str) {
        if self.layout()["selectedId"] != id {
            self.submit(json!({"kind":"select","id":id}));
        }
    }
    fn tree(&mut self, ui: &mut Ui) {
        let selected = self.selected();
        let entries = self
            .items()
            .iter()
            .map(|part| {
                let name = self.name(part, self.source(part));
                let id = part["id"].as_str().unwrap_or_default().to_owned();
                (id, name, self.protected(part))
            })
            .collect::<Vec<_>>();
        ScrollArea::vertical()
            .id_salt("asm-tree")
            .max_height(165.)
            .show(ui, |ui| {
                for (i, (id, name, protected)) in entries.iter().enumerate() {
                    let r = ui
                        .push_id(id, |ui| ui.selectable_label(i == selected, name.as_str()))
                        .inner;
                    self.track(&format!("asm-select-{id}"), &r);
                    if r.clicked() {
                        self.choose(id);
                    }
                    r.context_menu(|ui| {
                        if ui.button(self.label("position")).clicked() {
                            self.choose(id);
                            ui.close();
                        }
                        if ui.button(self.label("duplicate")).clicked() {
                            self.choose(id);
                            self.submit(json!({"kind":"duplicate","id":id}));
                            ui.close();
                        }
                        if ui.button(self.label("pattern")).clicked() {
                            self.choose(id);
                            self.show_pattern();
                            ui.close();
                        }
                        if ui
                            .add_enabled(protected.is_none(), Button::new(self.label("remove")))
                            .clicked()
                        {
                            self.submit(json!({"kind":"remove","id":id}));
                            ui.close();
                        }
                    });
                }
            });
    }
    fn models(&mut self, ui: &mut Ui) {
        ui.strong(self.label("size"));
        ui.columns(3, |cols| {
            for (i, col) in cols.iter_mut().enumerate() {
                self.input(col, &format!("asm-size-{i}"), AXES[i]);
            }
        });
        if !self.imports.is_empty() {
            let r = ui
                .button(self.label("local"))
                .on_hover_text(self.label("add"));
            self.track("asm-local", &r);
            if r.clicked() {
                self.add_files();
            }
        }
        ui.separator();
        ui.horizontal_wrapped(|ui| {
            ui.strong(self.label("position"));
            ui.label(self.text("asm-total"));
        });
        self.tree(ui);
        self.input(ui, "asm-name", self.label("name"));
        ui.weak(self.source_line());
        ui.horizontal_wrapped(|ui| {
            if self.button(ui, "asm-duplicate", self.label("duplicate")) {
                self.submit(json!({"kind":"duplicate"}));
            }
            if self.button(ui, "asm-pattern", self.label("pattern")) {
                self.show_pattern();
            }
            let protected = self.protected(&self.items()[self.selected()]);
            let r = ui.add_enabled(protected.is_none(), Button::new(self.label("remove")));
            self.track("asm-remove", &r);
            if let Some(reason) = protected {
                r.on_disabled_hover_text(self.label(reason));
            } else if r.clicked() {
                self.submit(json!({"kind":"remove"}));
            }
        });
        if self.pattern {
            self.pattern_controls(ui);
        }
    }
    fn position(&mut self, ui: &mut Ui) {
        ui.strong(self.label("distances"));
        for (i, axis) in AXES.into_iter().enumerate() {
            ui.columns(3, |cols| {
                self.input(&mut cols[0], &format!("asm-min-{i}"), self.label(NEAR[i]));
                let key = ["centerX", "centerY", "centerZ"][i];
                let r = cols[1]
                    .button(format!("↔ {axis}"))
                    .on_hover_text(self.label(key));
                self.track(&format!("asm-center-{i}"), &r);
                if r.clicked() {
                    self.submit(json!({"kind":"center","axis":i}));
                }
                self.input(&mut cols[2], &format!("asm-max-{i}"), self.label(FAR[i]));
            });
        }
        ui.horizontal_wrapped(|ui| {
            for (kind, key) in [("base", "alignBase"), ("top", "alignTop")] {
                if self.button(ui, &format!("asm-{kind}"), self.label(key)) {
                    self.submit(json!({"kind":kind}));
                }
            }
        });
        ui.separator();
        ui.horizontal_wrapped(|ui| {
            ui.strong(self.label("rotation"));
            if self.button(ui, "asm-reset", self.label("reset")) {
                self.submit(json!({"kind":"reset"}));
            }
        });
        ui.columns(3, |cols| {
            for (i, col) in cols.iter_mut().enumerate() {
                self.input(col, &format!("asm-rot-{i}"), AXES[i]);
                col.horizontal_wrapped(|ui| {
                    for (step, caption) in [(-90, "−90°"), (90, "+90°")] {
                        if self.button(ui, &format!("asm-turn-{i}-{step}"), caption) {
                            self.submit(json!({"kind":"turn","axis":i,"value":step}));
                        }
                    }
                });
            }
        });
        ui.separator();
        ui.weak(self.text("asm-return"));
        ui.label(self.label("stage"));
    }

    pub fn ui(&mut self, ui: &mut Ui) {
        self.targets.clear();
        ui.horizontal_wrapped(|ui| {
            ui.strong(self.label("mode"));
            for mode in ["margins", "fixed"] {
                let active = (mode == "margins") == self.layout().is_null();
                let r = ui.selectable_label(active, self.label(mode));
                self.track(&format!("asm-{mode}"), &r);
                if r.clicked() && !active {
                    self.submit(json!({"kind":mode}));
                }
            }
            self.drawing_button(ui);
            self.target_button(ui);
        });
        if self.showing_targets {
            self.target_controls(ui);
        }
        if !self.reason.is_empty() {
            ui.colored_label(ui.visuals().error_fg_color, self.text("asm-feedback"));
        }
        if self.drawing.open() {
            ui.columns(2, |cols| {
                ScrollArea::vertical()
                    .id_salt("assembly-picker")
                    .show(&mut cols[0], |ui| {
                        let picking_parts = self.drawing.parts();
                        if !picking_parts {
                            self.step_controls(ui);
                            ui.separator();
                        }
                        self.models(ui);
                        self.position(ui);
                        if picking_parts {
                            self.step_controls(ui);
                        }
                    });
                self.draw_picker(&mut cols[1]);
            });
        } else {
            self.assembly_fields(ui);
        }
        self.height_dialog(ui);
    }

    fn assembly_fields(&mut self, ui: &mut Ui) {
        ScrollArea::vertical()
            .id_salt("assembly-fields")
            .show(ui, |ui| {
                if self.layout().is_null() {
                    for row in MARGINS.chunks_exact(2) {
                        ui.columns(2, |cols| {
                            for (col, &(key, label)) in cols.iter_mut().zip(row) {
                                self.input(col, &format!("asm-{key}"), self.lang.text(label));
                            }
                        });
                    }
                    return;
                }
                if ui.available_width() >= 760. {
                    ui.columns(2, |cols| {
                        self.models(&mut cols[0]);
                        self.position(&mut cols[1]);
                    });
                } else {
                    self.models(ui);
                    ui.separator();
                    self.position(ui);
                }
                self.step_controls(ui);
            });
    }
}
