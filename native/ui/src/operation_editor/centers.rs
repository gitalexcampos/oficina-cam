use super::*;

// JS Number.toFixed(3) for model coordinates, including exact half steps.
pub(super) fn fixed(x: f64) -> String {
    let a = x.abs();
    let lower = (a * 1000.).floor();
    let units = if a.mul_add(1000., -(lower + 0.5)) >= 0. {
        lower + 1.
    } else {
        lower
    };
    let sign = if x < 0. { "-" } else { "" };
    format!("{sign}{:.3}", units / 1000.)
}

pub(crate) fn center_label(i: usize, [x, y]: [f64; 2], diameter: Option<f64>) -> String {
    let mut text = format!("{} · X {} · Y {}", i + 1, fixed(x), fixed(y));
    if let Some(d) = diameter {
        text.push_str(&format!(" · Ø{}", fixed(d)));
    }
    text
}

impl OperationPanel {
    pub(super) fn centers_ui(&mut self, ui: &mut Ui, lang: Language) {
        let label = |s: &'static str| lang.text(s);
        ui.horizontal_wrapped(|ui| {
            ui.label(label("Centros de furação"));
            if self.editor.step_available() {
                self.circle_button(ui);
            }
            if let Some(enabled) = self.editor.same_diameter_available() {
                if self.button(ui, "pick-same-holes", "Selecionar mesmo diâmetro", enabled) {
                    self.failure = self.editor.select_same_diameter().err();
                }
            }
        });
        ui.horizontal_wrapped(|ui| {
            for (i, key, caption) in [
                (0, "drill-x", "X em G54 · mm"),
                (1, "drill-y", "Y em G54 · mm"),
            ] {
                let caption = ui.label(label(caption));
                let input = egui::TextEdit::singleline(&mut self.xy[i])
                    .id_salt(key)
                    .desired_width(80.);
                let r = ui.add(input).labelled_by(caption.id);
                self.targets.insert(key.into(), r.rect.center());
            }
            if self.button(ui, "add-drill-point", "Adicionar centro XY", true) {
                self.failure = self.editor.add_center([&self.xy[0], &self.xy[1]]).err();
            }
        });
        if let Some(rows) = self.editor.center_list() {
            let mut remove = None;
            egui::ScrollArea::vertical()
                .id_salt("centers")
                .max_height(100.)
                .show(ui, |ui| {
                    for (i, ([x, y], diameter)) in rows.into_iter().enumerate() {
                        let text = center_label(i, [x, y], diameter);
                        ui.push_id(i, |ui| {
                            ui.horizontal(|ui| {
                                ui.label(&text);
                                let r = ui.button("×").on_hover_text(label("Remover centro XY"));
                                if ui.is_rect_visible(r.rect) {
                                    self.targets.insert(format!("remove-{i}"), r.rect.center());
                                }
                                if r.clicked() {
                                    remove = Some(i);
                                }
                            })
                        });
                        self.centers.push(text);
                    }
                });
            if let Some(index) = remove {
                self.failure = self.editor.remove_center(index).err();
            }
        }
        if self.editor.step_available() {
            self.step_controls(ui, lang);
        }
        if let Some((caption, mut checked)) = self.editor.pilot_confirmation() {
            let r = ui.checkbox(&mut checked, label(caption));
            self.targets.insert("pilot".into(), r.rect.center());
            if r.changed() {
                self.failure = self.editor.set_pilot_confirmation(checked).err();
            }
        }
    }
}
