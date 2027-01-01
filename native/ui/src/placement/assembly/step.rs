//! app.js hasAssemblySTEP, updateSTEPDrillingUI and addDrillHole (toggle).
//! Commands stay in the placement draft. No editor job or saved operation.
use super::*;
use crate::operation_editor::step_label;
use egui::{Button, ScrollArea, Ui};
use oficina_project_probe::machining::{
    holes::{assembly_matching_centers, assembly_step_drill_list},
    indexed_hypot,
};
use std::sync::atomic::{AtomicUsize, Ordering};
mod centers;
pub(super) mod drawing;
mod heights;
mod parts;

const LIMIT: &str = "Selecione de 1 a 1000 centros para furar.";
const MISSING: &str = "assembly.cadUnavailable";

struct Row {
    text: String,
    hole: Value,
    selected: bool,
}
struct List {
    generation: usize,
    rows: Vec<Row>,
    truncated: bool,
}

fn next_generation() -> usize {
    static NEXT: AtomicUsize = AtomicUsize::new(1);
    NEXT.fetch_add(1, Ordering::Relaxed)
}

#[derive(Default)]
pub(super) struct Detection {
    height: heights::Heights,
    xy: [String; 2],
    centers: Vec<String>,
    open: bool,
    list: Option<Result<List, String>>,
    error: Option<String>,
    generation: Option<usize>,
}

impl Detection {
    pub(super) fn invalidate(&mut self) {
        self.height = heights::Heights::default();
        self.list = None;
        self.centers.clear();
        self.error = None;
        self.generation = None;
    }
    pub(super) fn text(&self, key: &str) -> Option<&str> {
        if key == "step-drill-tip" {
            return Some(self.height.tip());
        }
        if key == "step-selection-error" {
            return Some(self.error.as_deref().unwrap_or_default());
        }
        if let Some(i) = key.strip_prefix("center-") {
            return self
                .centers
                .get(i.parse::<usize>().ok()?)
                .map(String::as_str);
        }
        let index = key.strip_prefix("step-hole-")?.parse::<usize>().ok()?;
        let list = self.list.as_ref()?.as_ref().ok()?;
        Some(&list.rows.get(index)?.text)
    }
}

fn xy(h: &Value) -> Option<[f64; 2]> {
    let [a, b] = h["xy"].as_array()?.as_slice() else {
        return None;
    };
    Some([a.as_f64()?, b.as_f64()?])
}

impl Assembly {
    pub(super) fn center_targets(&self) -> Option<Vec<Value>> {
        let p = &self.state["draft"]["parameters"];
        if !matches!(
            p["operation"].as_str(),
            Some("drill" | "bore" | "tap" | "thread" | "screwSeat")
        ) || !p["drillHoles"].is_array()
            || !p["originGeometry"].is_null()
            || !p["rotaryAngle"].is_null()
        {
            return None;
        }
        let ids = p["assemblyIds"].as_array()?;
        // assemblyTargets.read() restores the set in layout order. The active
        // placement and the order of a saved array do not determine the list.
        Some(
            self.items()
                .iter()
                .filter(|item| ids.contains(&item["id"]))
                .map(|item| item["id"].clone())
                .collect(),
        )
    }

    fn detect(&self, ids: &[Value]) -> Result<List, String> {
        let p = &self.state["draft"]["parameters"];
        let selected = p["drillHoles"].as_array().ok_or(MISSING)?;
        let (profiles, entries) =
            assembly_step_drill_list(self.layout(), ids, p, selected, &|| false)?;
        let truncated = entries.len() < profiles.len();
        let mut rows = Vec::with_capacity(entries.len());
        for (profile, mut entry) in profiles.into_iter().zip(entries) {
            let [x, y, z] = entry["work"].as_array().ok_or(MISSING)?.as_slice() else {
                return Err(MISSING.into());
            };
            let work = [
                x.as_f64().ok_or(MISSING)?,
                y.as_f64().ok_or(MISSING)?,
                z.as_f64().ok_or(MISSING)?,
            ];
            let diameter = 2. * entry["hole"]["radius"].as_f64().ok_or(MISSING)?;
            let d = &profile["drilling"];
            let kind = match d["type"].as_str() {
                Some("blind") => "Furo cego",
                Some("through") => "Furo passante",
                _ => "Profundidade não identificada",
            };
            let depth = d["entryZ"]
                .as_f64()
                .zip(d["bottomZ"].as_f64())
                .map(|(a, b)| a - b);
            rows.push(Row {
                text: step_label(self.lang, kind, diameter, work, depth),
                selected: entry["selected"] == true,
                hole: entry["hole"].take(),
            });
        }
        // Never reuse the button identity across a scene edit or panel reopen,
        // even if the same owner and row number still exist on mouse release.
        Ok(List {
            generation: next_generation(),
            rows,
            truncated,
        })
    }

    fn toggle(&mut self, generation: usize, index: usize) {
        let Some(Ok(list)) = self.holes.list.as_ref() else {
            return;
        };
        if list.generation != generation {
            return;
        }
        let Some(row) = list.rows.get(index) else {
            return;
        };
        self.toggle_hole(row.hole.clone());
    }

    fn toggle_hole(&mut self, hole: Value) {
        let Some([x, y]) = xy(&hole) else { return };
        let mut params = self.state["draft"]["parameters"].clone();
        let Some(holes) = params["drillHoles"].as_array_mut() else {
            return;
        };
        if let Some(pos) = holes
            .iter()
            .position(|h| xy(h).is_some_and(|[a, b]| indexed_hypot(a - x, b - y) < 0.0005))
        {
            holes.remove(pos);
        } else {
            if holes.len() >= 1000 {
                self.holes.error = Some(LIMIT.into());
                return;
            }
            holes.push(hole);
        }
        self.replace_centers(params);
    }

    fn replace_centers(&mut self, mut params: Value) {
        let flag = match params["operation"].as_str() {
            Some("drill") => "drillPrepared",
            Some("tap") => "tapConfirmed",
            Some("bore" | "thread" | "screwSeat") => "blankConfirmed",
            _ => return,
        };
        params[flag] = json!(false);
        // The local target view has its own height references. Leave them intact.
        let local = &mut self.state["geometry"]["parameters"];
        local["drillHoles"] = params["drillHoles"].clone();
        local[flag] = json!(false);
        self.state["draft"]["parameters"] = params;
        if let Some(result) = self.state["draft"].get_mut("result") {
            *result = Value::Null;
        }
        self.holes.invalidate();
    }

    fn same_diameter(&mut self, ui: &mut Ui, ids: &[Value]) {
        let p = &self.state["draft"]["parameters"];
        if p["operation"] == "drill" {
            return;
        }
        let Some(selected) = p["drillHoles"].as_array() else {
            return;
        };
        let enabled = selected
            .last()
            .is_some_and(|h| h["kind"] == "step" && h["radius"].as_f64().is_some_and(|r| r > 0.));
        let generation = *self.holes.generation.get_or_insert_with(next_generation);
        let action = ui
            .push_id(("pick-same-holes", generation), |ui| {
                ui.add_enabled(
                    enabled,
                    Button::new(self.lang.text("Selecionar mesmo diâmetro")),
                )
            })
            .inner;
        if action.enabled() {
            self.targets
                .insert("pick-same-holes".into(), action.rect.center());
        }
        if action.clicked() {
            match assembly_matching_centers(self.layout(), ids, selected, &|| false) {
                Ok(holes) => {
                    let mut params = p.clone();
                    params["drillHoles"] = holes;
                    self.replace_centers(params);
                }
                Err(error) => self.holes.error = Some(error),
            }
        }
    }

    pub(super) fn step_controls(&mut self, ui: &mut Ui) {
        let Some(ids) = self.center_targets().filter(|v| !v.is_empty()) else {
            // An empty target list hides the hole controls but still allows
            // picking the next part. Keep the press identity across frames.
            // Scene edits and target changes already invalidate the generation.
            self.holes = Detection {
                generation: self.holes.generation,
                ..Default::default()
            };
            return;
        };
        if self.has_step_target(&ids) {
            self.same_diameter(ui, &ids);
            self.detection_list(ui, &ids);
            self.height_controls(ui, &ids);
        }
        self.manual_controls(ui);
        if let Some(error) = self.holes.error.as_deref() {
            ui.colored_label(ui.visuals().error_fg_color, self.lang.translated(error));
        }
    }

    fn detection_list(&mut self, ui: &mut Ui, ids: &[Value]) {
        let r = ui.selectable_label(self.holes.open, self.lang.text("Detectar furos no STEP"));
        self.targets
            .insert("step-drill-detection".into(), r.rect.center());
        if r.clicked() {
            self.holes.open = !self.holes.open;
            self.holes.invalidate();
        }
        if !self.holes.open {
            return;
        }
        if self.holes.list.is_none() {
            self.holes.list = Some(self.detect(ids));
        }
        let list = match &self.holes.list {
            Some(Ok(list)) => list,
            Some(Err(e)) => {
                ui.colored_label(ui.visuals().error_fg_color, self.lang.translated(e));
                return;
            }
            None => return,
        };
        if list.rows.is_empty() {
            ui.label(self.lang.text("Nenhum furo cilíndrico identificado neste STEP. Você pode selecionar círculos ou inserir centros XY."));
            return;
        }
        if list.truncated {
            ui.label(
                self.lang
                    .text("A lista mostra apenas os primeiros 1000 furos."),
            );
        }
        let mut toggle = None;
        ScrollArea::vertical()
            .id_salt("step-drill-list")
            .max_height(124.)
            .show(ui, |ui| {
                for (i, row) in list.rows.iter().enumerate() {
                    ui.push_id((list.generation, i), |ui| {
                        ui.horizontal_wrapped(|ui| {
                            ui.label(&row.text);
                            let label = if row.selected {
                                "Remover"
                            } else {
                                "Selecionar"
                            };
                            let r =
                                ui.add(Button::new(self.lang.text(label)).selected(row.selected));
                            if ui.is_rect_visible(r.rect) {
                                self.targets
                                    .insert(format!("step-hole-{i}"), r.rect.center());
                            }
                            if r.clicked() {
                                toggle = Some((list.generation, i));
                            }
                        });
                    });
                }
            });
        if let Some((generation, index)) = toggle {
            self.toggle(generation, index);
        }
    }
}
