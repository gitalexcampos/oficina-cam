//! assembly-targets.js, list and canvas controls for operations with hole centers.
//! The selected tree item belongs to placement. The operation owns a separate
//! list of instance IDs in layout order, even when "all" was checked.
use super::*;
use egui::{Button, Checkbox, ScrollArea, Ui};

impl Assembly {
    fn target_title(&self, ids: &[Value]) -> String {
        format!(
            "{} · {} / {}",
            self.label("targets"),
            ids.len(),
            self.items().len()
        )
    }

    fn target_hint(&self, ids: &[Value]) -> String {
        let mut hints = vec![];
        if self.drawing.parts() {
            hints.push(self.label("pickPartHint"));
        } else if ids.is_empty() {
            hints.push(self.label("pickParts"));
        }
        if self.has_step_target(ids) {
            hints.push(self.label("meshParts"));
        }
        hints.join(" ")
    }

    fn target_name(&self, part: &Value) -> String {
        let source = self.source(part);
        let name = self.name(part, source);
        if source["source"]["step"].is_object() {
            format!("STEP · {name}")
        } else {
            name
        }
    }

    pub(super) fn target_text(&self, key: &str) -> Option<String> {
        if key == "asm-pick-parts" {
            let key = if self.drawing.parts() {
                "doneParts"
            } else {
                "pickPartView"
            };
            return Some(self.label(key).into());
        }
        if !key.starts_with("asm-target-") || self.layout().is_null() {
            return None;
        }
        let ids = self.center_targets()?;
        match key {
            "asm-target-title" => Some(self.target_title(&ids)),
            "asm-target-hint" => Some(self.target_hint(&ids)),
            "asm-target-all" => Some(self.label("allParts").into()),
            "asm-target-copies" => Some(self.label("allCopies").into()),
            "asm-target-copy-hint" => Some(self.label("copyHint").into()),
            _ => {
                let id = key.strip_prefix("asm-target-name-")?;
                self.items()
                    .iter()
                    .find(|p| p["id"] == id)
                    .map(|p| self.target_name(p))
            }
        }
    }

    pub(super) fn toggle_target(&mut self, id: Value) -> Result<(), String> {
        let mut ids = self.center_targets().ok_or(INVALID)?;
        if ids.contains(&id) {
            ids.retain(|v| *v != id);
        } else {
            ids.push(id);
        }
        self.replace_targets(&ids)
    }

    fn replace_targets(&mut self, chosen: &[Value]) -> Result<(), String> {
        let layout = self.layout();
        let mut draft = self.state["draft"].clone();
        let p = &mut draft["parameters"];
        let ordered = self
            .items()
            .iter()
            .filter(|part| chosen.contains(&part["id"]))
            .map(|part| part["id"].clone())
            .collect::<Vec<_>>();
        let empty = ordered.is_empty();
        p["assemblyIds"] = Value::Array(ordered);
        // app.js onChange clears area selections as a group. It does not
        // synthesize the individual center-edit event or authorize a tool.
        let fields = p.as_object_mut().ok_or(INVALID)?;
        for key in [
            "cadPocket",
            "cadPockets",
            "cadFaces",
            "cadParallelFaces",
            "cadProfiles",
            "cadProfile",
            "areaCavity",
            "areaCavities",
            "zRegion",
            "dxfProfileIds",
        ] {
            fields.remove(key);
        }
        for key in ["areaFaces", "profileTabPoints", "drillHoles"] {
            if fields.contains_key(key) {
                fields.insert(key.into(), json!([]));
            }
        }
        if !matches!(p["areaMode"].as_str(), Some("stock" | "silhouette")) {
            p["areaMode"] = json!("stock");
        }
        draft["needsAreaReview"] = json!(empty);
        if let Some(result) = draft.get_mut("result") {
            *result = Value::Null;
        }
        // Recompute target triangles and local height references with the
        // placement service. Do not modify the scene or the saved operations.
        let request = json!({"probe":"instances","layout":layout,"draft":draft,"operations":self.state["operations"],
            "action":{"kind":"select","id":layout["selectedId"]}});
        let mut next = compare(request, || false)?;
        next["changed"] = self.state["changed"].clone();
        self.update_mask(&next["geometry"])?;
        self.holes.invalidate();
        self.state = next;
        self.reason.clear();
        Ok(())
    }

    pub(super) fn target_button(&mut self, ui: &mut Ui) {
        let Some(ids) = self.center_targets().filter(|_| self.layout().is_object()) else {
            self.showing_targets = false;
            return;
        };
        let r = ui.selectable_label(self.showing_targets, self.target_title(&ids));
        self.targets
            .insert("asm-target-title".into(), r.rect.center());
        if r.clicked() {
            self.showing_targets = !self.showing_targets;
            if !self.showing_targets && self.drawing.parts() {
                self.drawing.close();
            }
        }
    }

    pub(super) fn target_controls(&mut self, ui: &mut Ui) {
        let Some(ids) = self.center_targets() else {
            return;
        };
        let mut next = None;
        let mut all = ids.len() == self.items().len();
        let partial = !all && !ids.is_empty();
        let r = ui
            .horizontal_wrapped(|ui| {
                let r =
                    ui.add(Checkbox::new(&mut all, self.label("allParts")).indeterminate(partial));
                self.part_button(ui);
                r
            })
            .inner;
        self.targets
            .insert("asm-target-all".into(), r.rect.center());
        if r.changed() {
            next = Some(if all {
                self.items().iter().map(|p| p["id"].clone()).collect()
            } else {
                vec![]
            });
        }
        let mut groups = BTreeMap::<String, Vec<Value>>::new();
        let mut entries = Vec::new();
        for part in self.items() {
            let Some(id) = part["id"].as_str() else {
                continue;
            };
            let Some(source) = part["sourceId"].as_str() else {
                continue;
            };
            groups
                .entry(source.into())
                .or_default()
                .push(part["id"].clone());
            entries.push((
                id.to_owned(),
                source.to_owned(),
                self.target_name(part),
                self.name(part, self.source(part)),
            ));
        }
        ScrollArea::vertical()
            .max_height(105.)
            .id_salt("asm-target-list")
            .show(ui, |ui| {
                for (id, source, name, plain) in entries {
                    ui.push_id(("owner", &id), |ui| {
                        ui.horizontal_wrapped(|ui| {
                            let value = json!(id);
                            let mut checked = ids.contains(&value);
                            let r = ui.checkbox(&mut checked, &name);
                            if ui.is_rect_visible(r.rect) {
                                self.targets
                                    .insert(format!("asm-target-{id}"), r.rect.center());
                            }
                            if r.changed() {
                                let mut selection = ids.clone();
                                if checked {
                                    selection.push(value);
                                } else {
                                    selection.retain(|v| *v != value);
                                }
                                next = Some(selection);
                            }
                            let group = &groups[&source];
                            if group.len() > 1 && group[0] == id {
                                let enabled = group.iter().any(|v| !ids.contains(v));
                                let r = ui
                                    .add_enabled(enabled, Button::new(self.label("allCopies")))
                                    .on_hover_text(format!("{} · {plain}", self.label("copyHint")));
                                if enabled && ui.is_rect_visible(r.rect) {
                                    self.targets.insert(
                                        format!("asm-target-copies-{source}"),
                                        r.rect.center(),
                                    );
                                }
                                if r.clicked() {
                                    let mut selection = ids.clone();
                                    selection.extend_from_slice(group);
                                    next = Some(selection);
                                }
                            }
                        })
                    });
                }
            });
        let hint = self.target_hint(&ids);
        if !hint.is_empty() {
            ui.label(hint);
        }
        if let Some(ids) = next {
            if let Err(error) = self.replace_targets(&ids) {
                self.reason = error;
            }
            ui.ctx().request_repaint();
        }
    }
}
