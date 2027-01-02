//! Whole-block face controls and live G54 level summary from updateFacePreview.
use super::*;
use centers::fixed;
use oficina_project_probe::machining::Value;

pub(super) fn number(key: &str) -> bool {
    matches!(
        key,
        "faceMarginX"
            | "faceMarginY"
            | "faceExtension"
            | "faceExtraPasses"
            | "safe"
            | "limitTopOffset"
            | "limitBottomOffset"
    )
}

#[derive(Default)]
pub(super) struct Face {
    last: Option<Value>,
    note: Option<String>,
    limits: Option<String>,
}

impl OperationPanel {
    pub(super) fn face_text(&self, key: &str) -> Option<&str> {
        if !self.editor.stock_face() {
            return None;
        }
        match key {
            "direction" | "facePattern" | "limitTopRef" | "limitBottomRef" => {
                self.editor.setting(key)
            }
            "limits-summary" => self.face.limits.as_deref(),
            "faceMultiPass" => Some(if self.face_multi() { "true" } else { "false" }),
            "face-summary" => self.face.note.as_deref(),
            _ => None,
        }
    }

    pub(super) fn face_multi(&self) -> bool {
        self.editor
            .parameters()
            .is_some_and(|p| p["faceMultiPass"] == true)
    }

    pub(super) fn face_choices(&mut self, ui: &mut Ui, lang: Language) {
        let mut selected = None;
        ui.horizontal_wrapped(|ui| {
            for (key, title, items) in [
                ("direction", "Direção", [("x", "Eixo X"), ("y", "Eixo Y")]),
                (
                    "facePattern",
                    "Padrão de faceamento",
                    [
                        ("zigzag", "Zigue-zague contínuo"),
                        ("oneway", "Sentido único com retração"),
                    ],
                ),
            ] {
                let current = self.editor.setting(key);
                let style = items.iter().find(|(v, _)| Some(*v) == current);
                let label = ui.label(lang.text(title));
                let menu = egui::ComboBox::from_id_salt(key)
                    .selected_text(style.map_or("", |(_, name)| lang.text(name)))
                    .show_ui(ui, |ui| {
                        for (id, name) in items {
                            let button = ui.selectable_label(Some(id) == current, lang.text(name));
                            self.targets
                                .insert(format!("{key}:{id}"), button.rect.center());
                            if button.clicked() && Some(id) != current {
                                selected = Some((key, Value::from(id)));
                            }
                        }
                    })
                    .response
                    .labelled_by(label.id);
                self.targets.insert(key.into(), menu.rect.center());
            }
            let mut multi = self.face_multi();
            let enabled = self
                .fields
                .iter()
                .all(|f| f.valid || !matches!(f.key, "depth" | "faceExtraPasses"));
            let toggle = ui.add_enabled(
                enabled,
                egui::Checkbox::new(&mut multi, lang.text("Múltiplas passagens")),
            );
            if toggle.enabled() {
                self.targets
                    .insert("faceMultiPass".into(), toggle.rect.center());
            }
            if toggle.changed() {
                selected = Some(("faceMultiPass", Value::from(multi)));
            }
        });
        if let Some((key, value)) = selected {
            self.failure = self.editor.change_face_setting(key, value).err();
            if self.failure.is_none() && key == "faceMultiPass" {
                if let Some(field) = self.fields.iter_mut().find(|f| f.key == "faceExtraPasses") {
                    field.text = self
                        .editor
                        .field(field.key)
                        .map(|n| n.to_string())
                        .unwrap_or_default();
                }
            }
        }
    }

    pub(super) fn face_summary(&mut self, ui: &mut Ui, lang: Language) {
        if self.fields.iter().any(|f| !f.valid) {
            self.face = Face::default();
            return;
        }
        let p = self.editor.parameters();
        if self.face.last.as_ref() != p {
            self.face.last = p.cloned();
            self.face.limits = self.editor.stock_face_limits().map(|result| match result {
                Ok([upper, lower]) => format!(
                    "{}{} mm\n{}{} mm",
                    lang.text("Superior: G54 Z"),
                    fixed(upper),
                    lang.text("Inferior: G54 Z"),
                    fixed(lower)
                ),
                Err(error) => lang.translated(&error).to_owned(),
            });
            self.face.note = self.editor.face_note().map(|result| match result {
                Err(reason) => lang.translated(reason).to_owned(),
                Ok(f) if f.extra > 0 => format!(
                    "{} {} {} {} {} {} {} {}{} mm.",
                    f.extra + 1,
                    lang.text("passagens: topo +"),
                    f.extra,
                    lang.text("extras. Descida:"),
                    fixed(f.step),
                    lang.text("mm por camada. Remoção total:"),
                    fixed(f.removed),
                    lang.text("mm. Plano final: G54 Z"),
                    fixed(f.relative_z)
                ),
                Ok(f) => {
                    let mut text = format!(
                        "{}: G54 Z{} {}",
                        lang.text("Passagem no topo do bloco"),
                        fixed(f.relative_z),
                        lang.text("mm. Sem descida, remoção de espessura ou sobremetal.")
                    );
                    if f.lift {
                        text.push(' ');
                        text.push_str(
                            lang.text("Ajuste para cima menor que 0,001 mm na precisão do G-code."),
                        );
                    }
                    text
                }
            });
        }
        if let Some(limits) = self.face.limits.as_deref() {
            ui.label(limits);
        }
        if let Some(note) = self
            .face
            .note
            .as_deref()
            .filter(|n| Some(*n) != self.face.limits.as_deref())
        {
            ui.label(note);
        }
    }
}
