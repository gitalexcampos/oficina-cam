//! src/app/app.js updateLimitsPreview, for a single XYZ stock face only.
use super::*;
use oficina_project_probe::machining::Value;

impl OperationPanel {
    pub(super) fn stock_limits(&mut self, ui: &mut Ui, lang: Language) {
        for (key, offset, label, base) in [
            (
                "limitTopRef",
                "limitTopOffset",
                "Referência do limite superior",
                "Base do modelo STL",
            ),
            (
                "limitBottomRef",
                "limitBottomOffset",
                "Referência do limite inferior",
                "Base do modelo",
            ),
        ] {
            let Some(index) = self.fields.iter().position(|f| f.key == offset) else {
                continue;
            };
            let Some(current) = self.editor.setting(key) else {
                continue;
            };
            let options = [
                ("stock-top", "Topo do bloco"),
                ("model-top", "Topo do modelo STL"),
                ("model-bottom", base),
                ("custom", "Z personalizado (G54)"),
            ];
            let mut selected = None;
            let mut changed = false;
            ui.horizontal_wrapped(|ui| {
                let title = ui.label(lang.text(label));
                let name = options.iter().find(|(v, _)| *v == current);
                let menu = egui::ComboBox::from_id_salt(key)
                    .selected_text(name.map_or("", |(_, text)| lang.text(text)))
                    .show_ui(ui, |ui| {
                        for (id, name) in options {
                            let item = ui.selectable_label(id == current, lang.text(name));
                            self.targets
                                .insert(format!("{key}:{id}"), item.rect.center());
                            if item.clicked() && id != current {
                                selected = Some(id);
                            }
                        }
                    })
                    .response
                    .labelled_by(title.id);
                self.targets.insert(key.into(), menu.rect.center());
                let caption = if current == "custom" {
                    "Altura Z em G54 · mm"
                } else {
                    "Deslocamento · mm"
                };
                let title = ui.label(lang.text(caption));
                let input = ui
                    .add(
                        egui::TextEdit::singleline(&mut self.fields[index].text)
                            .id_salt(offset)
                            .desired_width(110.),
                    )
                    .labelled_by(title.id);
                self.targets.insert(offset.into(), input.rect.center());
                changed = input.changed();
            });
            if let Some(value) = selected {
                self.failure = self
                    .editor
                    .change_face_setting(key, Value::from(value))
                    .err();
            }
            if changed {
                self.update(index);
            }
        }
    }
}
