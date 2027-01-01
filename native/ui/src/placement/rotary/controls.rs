use super::*;
use egui::{Button, Key, Response, TextEdit, Ui};

impl Rotary {
    pub(super) fn track(&mut self, key: &str, response: &Response) -> bool {
        if response.enabled() {
            self.targets.insert(key.to_owned(), response.rect.center());
        }
        response.clicked()
    }

    pub(super) fn numeric(&mut self, ui: &mut Ui, key: &'static str) -> bool {
        let caption = match key {
            "degreesPerMinute" => self.label("speed").into(),
            "angle" | "count" | "pitch" => self.label(key).into(),
            "extra-angle" => self.label("extraAngle").into(),
            "width" if self.cylinder => format!("{} · mm", self.label("diameter")),
            _ => format!("{} · mm", self.label(key)),
        };
        let label = ui.label(caption);
        let text = self.fields.get_mut(key).unwrap();
        let response = ui
            .add(TextEdit::singleline(text).id_salt(key).desired_width(110.))
            .labelled_by(label.id);
        self.track(key, &response);
        if response.changed() {
            match key {
                "count" | "pitch" => self.batch.edit_repeat(),
                "angle" | "extra-angle" => self.batch.invalidate(),
                _ => {
                    self.batch.invalidate();
                    self.edited = true;
                    self.refresh_notice();
                }
            }
            self.failure.clear();
        }
        response.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter))
    }

    fn mounting(&mut self, ui: &mut Ui) {
        ui.horizontal_wrapped(|ui| {
            ui.heading("3+1");
            for (id, axis, label) in [("axis-A", "A", "A ∥ X"), ("axis-B", "B", "B ∥ Y")] {
                let selected = self.axis() == axis;
                let available = self.request["machine"]["rotaryA"].is_object();
                let response = ui.add_enabled(available, Button::new(label).selected(selected));
                if self.track(id, &response) && !selected {
                    if let Err(reason) = self.mount(axis) {
                        self.failure = reason;
                    }
                }
            }
        });
        if self.axis() == "B" {
            ui.small(self.label("mountingB"));
        }
    }

    fn position(&mut self, ui: &mut Ui) {
        let current = self.applied["view"]["angle"].as_f64().unwrap();
        ui.strong(format!(
            "{} · {} {current}°",
            self.label("applied"),
            self.axis()
        ));
        if !self.batch.multiple {
            ui.horizontal_wrapped(|ui| {
                let enter = self.numeric(ui, "angle");
                let apply = ui.button(self.label("at"));
                if self.track("angle-apply", &apply) || enter {
                    if let Err(reason) = self.turn(number(&self.fields["angle"])) {
                        self.failure = reason;
                    }
                }
            });
        }
        self.multi_control(ui);
        ui.horizontal_wrapped(|ui| {
            let axis = &self.request["machine"]["rotaryA"];
            let min = axis["minAngle"].as_f64().unwrap_or(-360.);
            let max = axis["maxAngle"].as_f64().unwrap_or(360.);
            for (id, angle) in [
                ("angle-0", 0.),
                ("angle-90", 90.),
                ("angle-180", 180.),
                ("angle-270", 270.),
            ] {
                let button =
                    Button::new(format!("{angle}°")).selected(self.batch.selected(angle, current));
                let enabled = (min..=max).contains(&angle) && self.batch.can_toggle(angle, current);
                let response = ui.add_enabled(enabled, button);
                if self.track(id, &response) {
                    let result = if self.batch.multiple {
                        self.extra(Some(angle), true)
                    } else {
                        self.turn(Some(angle))
                    };
                    if let Err(reason) = result {
                        self.failure = reason;
                    }
                }
            }
        });
        self.plan_controls(ui);
        let z = self.applied["view"]["safeZ"].as_f64().unwrap();
        ui.label(format!("{} · Z{z:.3} mm", self.label("limit")));
    }

    fn stock(&mut self, ui: &mut Ui) {
        ui.strong(self.label("geometry"));
        ui.horizontal_wrapped(|ui| {
            ui.label(self.label("shape"));
            for (id, cylinder) in [("box", false), ("cylinder", true)] {
                let response = ui.selectable_label(self.cylinder == cylinder, self.label(id));
                if self.track(id, &response) {
                    self.select_shape(cylinder);
                }
            }
        });
        let mut enter = false;
        for (section, keys) in [("stock", &STOCK[..5]), ("protection", &STOCK[5..])] {
            if section == "protection" {
                ui.small(self.label("centre"));
                ui.strong(self.label("protection"));
            }
            egui::Grid::new(("indexed", section))
                .num_columns(2)
                .show(ui, |ui| {
                    for &key in keys {
                        if key == "height" && self.cylinder {
                            continue;
                        }
                        enter |= self.numeric(ui, key);
                        ui.end_row();
                    }
                });
        }
        let label = self.label("reverse");
        let reverse = ui.checkbox(&mut self.reverse, label);
        self.track("reverse", &reverse);
        if reverse.changed() {
            self.batch.invalidate();
            self.edited = true;
            self.failure.clear();
        }
        ui.horizontal_wrapped(|ui| {
            let cancel = ui.button(self.label("close"));
            if self.track("cancel", &cancel) {
                self.load_stock();
            }
            let apply = ui.button(self.label("activate"));
            if self.track("apply", &apply) || enter {
                if let Err(reason) = self.apply_stock() {
                    self.failure = reason;
                }
            }
        });
    }

    pub fn ui(&mut self, ui: &mut Ui) {
        self.targets.clear();
        self.mounting(ui);
        self.position(ui);
        ui.separator();
        ui.add_enabled_ui(self.locked.is_empty(), |ui| self.stock(ui));
        let message = self.message();
        if !message.is_empty() {
            ui.colored_label(ui.visuals().error_fg_color, message);
        }
        ui.small(&self.notice);
    }
}
