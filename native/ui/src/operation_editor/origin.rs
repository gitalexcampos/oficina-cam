//! P17. Ordinary XYZ controls from src/index.html and app.js::setupChanged.
//! The program owns the shared setup and invalidates stale work on each edit.
use super::*;
use oficina_project_probe::machining::Value;

const XY: [(&str, &str); 3] = [
    ("model", "Limites do modelo STL"),
    ("stock", "Limites do bloco"),
    ("custom", "Posição personalizada"),
];
const Z: [(&str, &str); 5] = [
    ("model-top", "Topo do modelo STL"),
    ("stock-top", "Topo do bloco"),
    ("bottom", "Base do modelo STL"),
    ("stock-bottom", "Base do bloco"),
    ("custom", "Altura personalizada"),
];
const AXIS: [(&str, &str); 4] = [
    ("x+", "X+ da peça · padrão"),
    ("y+", "Y+ da peça · girar 90°"),
    ("x-", "X− da peça · girar 180°"),
    ("y-", "Y− da peça · girar 270°"),
];
const POINTS: [&str; 9] = [
    "X mínimo, Y mínimo",
    "X centro, Y mínimo",
    "X máximo, Y mínimo",
    "X mínimo, Y centro",
    "X centro, Y centro",
    "X máximo, Y centro",
    "X mínimo, Y máximo",
    "X centro, Y máximo",
    "X máximo, Y máximo",
];
const IDS: [&str; 9] = ["0", "1", "2", "3", "4", "5", "6", "7", "8"];

impl OperationPanel {
    pub(super) fn origin_text(&self, key: &str) -> Option<&str> {
        if !self.editor.plain_origin_available() {
            return None;
        }
        let default = match key {
            "originRef" => "model",
            "originZ" => "model-top",
            "originAxis" => "x+",
            "originPoint" => {
                let n = self.editor.field(key).unwrap_or(0.);
                let index = (0..9).find(|i| f64::from(*i) == n)?;
                return Some(IDS[index as usize]);
            }
            _ => return None,
        };
        Some(self.editor.setting(key).unwrap_or(default))
    }

    pub(super) fn origin_controls(&mut self, ui: &mut Ui, lang: Language) {
        let mut selected = None;
        ui.horizontal_wrapped(|ui| {
            for (key, title, options) in [
                ("originRef", "Referência XY", &XY[..]),
                ("originZ", "Referência Z", &Z[..]),
                ("originAxis", "Direção de X positivo", &AXIS[..]),
            ] {
                let current = self.origin_text(key).unwrap_or_default().to_owned();
                let text = options
                    .iter()
                    .find(|(v, _)| *v == current)
                    .map_or("", |(_, label)| *label);
                let title = ui.label(lang.text(title));
                let menu = egui::ComboBox::from_id_salt(key)
                    .selected_text(lang.text(text))
                    .show_ui(ui, |ui| {
                        for &(id, label) in options {
                            let option = ui.selectable_label(id == current, lang.text(label));
                            self.targets
                                .insert(format!("{key}:{id}"), option.rect.center());
                            if option.clicked() && id != current {
                                selected = Some((key, Value::from(id)));
                            }
                        }
                    })
                    .response
                    .labelled_by(title.id);
                self.targets.insert(key.into(), menu.rect.center());
            }
            if self.button(ui, "flip-origin-axes", "Inverter X e Y · 180°", true) {
                let flip = match self.origin_text("originAxis") {
                    Some("x+") => "x-",
                    Some("y+") => "y-",
                    Some("x-") => "x+",
                    Some("y-") => "y+",
                    _ => return,
                };
                selected = Some(("originAxis", Value::from(flip)));
            }
        });
        if self.origin_text("originRef") != Some("custom") {
            egui::Grid::new("origin-picker")
                .num_columns(3)
                .spacing([4., 2.])
                .show(ui, |ui| {
                    for i in [6, 7, 8, 3, 4, 5, 0, 1, 2] {
                        let current = self.origin_text("originPoint") == Some(IDS[i]);
                        let point = ui
                            .selectable_label(current, "●")
                            .on_hover_text(lang.text(POINTS[i]));
                        self.targets
                            .insert(format!("originPoint:{i}"), point.rect.center());
                        if point.clicked() {
                            selected = Some(("originPoint", Value::from(i)));
                        }
                        if i % 3 == 2 {
                            ui.end_row();
                        }
                    }
                });
        }
        if let Some((key, value)) = selected {
            let mut patch = Value::Null;
            patch[key] = value;
            self.failure = self.editor.update_setup(&patch).err();
            if self.failure.is_none() {
                let fields = std::mem::take(&mut self.fields);
                self.reload();
                // A choice cannot restore validity to another unfinished input.
                for old in fields.into_iter().filter(|f| !f.valid) {
                    if let Some(field) = self.fields.iter_mut().find(|f| f.key == old.key) {
                        *field = old;
                    }
                }
            }
        }
    }
}
