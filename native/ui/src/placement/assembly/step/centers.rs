//! app.js add-drill-point and drill-hole-list in the fixed stock frame.
use super::*;
use crate::operation_editor::center_label;
use oficina_project_probe::machining::editor::{center_rows, manual_center};

impl Assembly {
    pub(super) fn manual_controls(&mut self, ui: &mut Ui) {
        let generation = *self.holes.generation.get_or_insert_with(next_generation);
        ui.horizontal_wrapped(|ui| {
            for (i, key, caption) in [
                (0, "drill-x", "X em G54 · mm"),
                (1, "drill-y", "Y em G54 · mm"),
            ] {
                let label = ui.label(self.lang.text(caption));
                let input = egui::TextEdit::singleline(&mut self.holes.xy[i])
                    .id_salt(key)
                    .desired_width(80.);
                let r = ui.add(input).labelled_by(label.id);
                self.targets.insert(key.into(), r.rect.center());
            }
            let add = ui
                .push_id(("add-drill-point", generation), |ui| {
                    ui.button(self.lang.text("Adicionar centro XY"))
                })
                .inner;
            self.targets
                .insert("add-drill-point".into(), add.rect.center());
            if add.clicked() {
                let p = &self.state["draft"]["parameters"];
                let fields = [&*self.holes.xy[0], &*self.holes.xy[1]];
                match manual_center(self.layout(), p, fields) {
                    Ok(candidate) => {
                        let mut params = p.clone();
                        if let Some(holes) = params["drillHoles"].as_array_mut() {
                            holes.push(candidate);
                            self.replace_centers(params);
                        }
                    }
                    Err(error) => self.holes.error = Some(error),
                }
            }
        });
        self.holes.centers.clear();
        let Some(rows) = center_rows(self.layout(), &self.state["draft"]["parameters"]) else {
            return;
        };
        if rows.is_empty() {
            return;
        }
        let current = *self.holes.generation.get_or_insert_with(next_generation);
        let mut remove = None;
        ScrollArea::vertical()
            .id_salt("centers")
            .max_height(100.)
            .show(ui, |ui| {
                for (i, (point, diameter)) in rows.into_iter().enumerate() {
                    let text = center_label(i, point, diameter);
                    ui.push_id(("center", current, i), |ui| {
                        ui.horizontal(|ui| {
                            ui.label(&text);
                            let r = ui
                                .button("×")
                                .on_hover_text(self.lang.text("Remover centro XY"));
                            if ui.is_rect_visible(r.rect) {
                                self.targets.insert(format!("remove-{i}"), r.rect.center());
                            }
                            if r.clicked() {
                                remove = Some(i);
                            }
                        });
                    });
                    self.holes.centers.push(text);
                }
            });
        if let Some(index) = remove {
            let mut params = self.state["draft"]["parameters"].clone();
            if let Some(holes) = params["drillHoles"]
                .as_array_mut()
                .filter(|v| index < v.len())
            {
                holes.remove(index);
                self.replace_centers(params);
            }
        }
    }
}
