//! Chanfro 2D, STEP edge / chain modes. This never authorizes a toolpath.
use super::*;
use oficina_project_probe::machining::{editor::StepEdges, json, Value};

pub(super) struct Edges {
    set: StepEdges,
    revision: Option<u64>,
    chain: Option<bool>,
    focus: Option<String>,
    count: usize,
}

impl Edges {
    pub(super) fn new(set: StepEdges) -> Self {
        Self {
            set,
            revision: None,
            chain: None,
            focus: None,
            count: 0,
        }
    }
}

impl OperationPanel {
    /// Source and draft observations for the host. No input or authorizations.
    pub fn edge_selection(&self) -> Option<Value> {
        let set = &self.edges.as_ref()?.set;
        let p = self.editor.parameters()?;
        Some(
            json!({"lines":set.lines(),"selected":set.selected(&self.editor).ok()?,
           "topRef":p["limitTopRef"],"offset":p["limitTopOffset"],"confirmed":p["blankConfirmed"],"sides":p["chamferSides"]}),
        )
    }

    pub(super) fn edge_controls(&mut self, ui: &mut Ui, lang: Language) {
        let Some(scene) = &self.edges else { return };
        let mut next = scene.chain;
        let enabled = !self.editor.busy();
        ui.label(format!(
            "{} · {}",
            lang.text("Arestas selecionadas"),
            scene.count
        ));
        ui.horizontal_wrapped(|ui| {
            if self.button(ui, "chamfer-edge-mode", "Aresta", enabled) {
                next = Some(false)
            }
            if self.button(ui, "chamfer-chain-mode", "Cadeia", enabled) {
                next = Some(true)
            }
            if next.is_some()
                && (self.button(ui, "chamfer-stop", "Concluir", enabled)
                    || ui.input(|i| i.key_pressed(egui::Key::Escape)))
            {
                next = None;
            }
        });
        self.edge_side_controls(ui, lang, enabled);
        let scene = self.edges.as_mut().unwrap();
        if next != scene.chain {
            scene.chain = next;
            self.canvas.as_mut().unwrap().capture_faces(next.is_some());
            self.failure = None;
        }
    }

    pub(super) fn chamfer_text(&self, key: &str) -> Option<&str> {
        let _ = self.edges.as_ref()?;
        let p = self.editor.parameters()?;
        let auto = p["chamferAutoSide"] == true;
        match key {
            "chamferAutoSide" => Some(if auto { "true" } else { "false" }),
            "chamferLineSide" if !auto => Some(if p["profileLineSide"] == "right" { "right" } else { "left" }),
            _ => None,
        }
    }

    fn side_mode(&mut self, ui: &mut Ui, lang: Language, enabled: bool) {
        let mut auto = self.chamfer_text("chamferAutoSide") == Some("true");
        let frame = self.editor.step_revision();
        let mut edit = None;
        ui.horizontal_wrapped(|ui| {
            let toggle = ui.add_enabled(enabled, egui::Checkbox::new(&mut auto, lang.text("Detectar lado automaticamente")));
            if toggle.enabled() {
                self.targets.insert("chamferAutoSide".into(), toggle.rect.center());
            }
            if toggle.changed() {
                edit = Some((auto, None));
            } else if !auto && enabled {
                let right = self.chamfer_text("chamferLineSide") == Some("right");
                let label = ui.label(lang.text("Lado das linhas abertas"));
                let response = egui::ComboBox::from_id_salt("chamferLineSide")
                    .selected_text(lang.text(if right { "Direita da seta" } else { "Esquerda da seta" }))
                    .show_ui(ui, |ui| {
                        for (side, title) in [("left", "Esquerda da seta"), ("right", "Direita da seta")] {
                            let current = right == (side == "right");
                            let r = ui.selectable_label(current, lang.text(title));
                            self.targets.insert(format!("chamferLineSide:{side}"), r.rect.center());
                            if r.clicked() && !current {
                                edit = Some((false, Some(side)));
                            }
                        }
                    }).response.labelled_by(label.id);
                self.targets.insert("chamferLineSide".into(), response.rect.center());
            }
        });
        if let Some((automatic, fallback)) = edit {
            let set = &self.edges.as_ref().unwrap().set;
            self.failure = set.side_mode(&mut self.editor, frame, automatic, fallback).err();
        }
    }

    fn edge_side_controls(&mut self, ui: &mut Ui, lang: Language, enabled: bool) {
        self.side_mode(ui, lang, enabled);
        let Some(p) = self.editor.parameters() else { return };
        let Some(lines) = p["profileLines"].as_array().filter(|v| !v.is_empty()) else {
            self.edges.as_mut().unwrap().focus = None;
            return;
        };
        let frame = self.editor.step_revision();
        let scene = self.edges.as_mut().unwrap();
        let mut selected = lines.iter().position(|line| line["id"].as_str() == scene.focus.as_deref()).unwrap_or(0);
        let many = lines.len() > 1;
        if many && enabled {
            let caption = |i: usize| {
                let what = if lines[i]["arc"].is_object() { "Arco" } else { "Aresta" };
                format!("#{} · {}", i + 1, lang.text(what))
            };
            ui.horizontal_wrapped(|ui| {
                let label = ui.label(lang.text("Seleção"));
                let response = egui::ComboBox::from_id_salt("chamfer-edge")
                    .selected_text(caption(selected))
                    .show_ui(ui, |ui| {
                        for i in 0..lines.len() {
                            let r = ui.selectable_label(i == selected, caption(i));
                            if ui.is_rect_visible(r.rect) {
                                self.targets.insert(format!("chamfer-edge:{i}"), r.rect.center());
                            }
                            if r.clicked() {
                                selected = i;
                            }
                        }
                    }).response.labelled_by(label.id);
                self.targets.insert("chamfer-edge".into(), response.rect.center());
            });
        }
        let Some(id) = lines[selected]["id"].as_str().map(str::to_owned) else { return };
        scene.focus = Some(id.clone());
        let choices = p["chamferSides"].as_array();
        let any = choices.is_some_and(|v| !v.is_empty());
        let current = choices.and_then(|v| v.iter().find(|e| e["id"] == id)).and_then(|e| match e["side"].as_str() {
            Some("right") => Some("right"),
            Some("left") => Some("left"),
            _ => None,
        });
        if p["chamferAutoSide"] == true && choices.map_or(0, Vec::len) < lines.len() {
            // The setting is restored, but uncovered IDs have no verified side.
            let warning = ui.colored_label(
                ui.visuals().warn_fg_color,
                lang.text("Confira o lado de corte de cada aresta selecionada."),
            );
            if ui.is_rect_visible(warning.rect) {
                self.targets.insert("chamfer-side-review".into(), warning.rect.center());
            }
        }
        let reset_one = if p["chamferAutoSide"] == true { "Automático" } else { "Padrão da operação" };
        let mut choice = None;
        let mut clear_all = false;
        ui.horizontal_wrapped(|ui| {
            ui.label(lang.text("Lado de corte"));
            for (key, text, side) in [
                ("chamfer-default", reset_one, None),
                ("chamfer-left", "Esquerda", Some("left")),
                ("chamfer-right", "Direita", Some("right")),
            ] {
                let r = ui.add_enabled(enabled, Button::new(lang.text(text)).selected(current == side));
                if r.enabled() {
                    self.targets.insert(key.into(), r.rect.center());
                }
                if r.clicked() && current != side {
                    choice = Some(side);
                }
            }
            if self.button(ui, "chamfer-flip", "Inverter lado", enabled && !many && current.is_some()) {
                choice = Some(Some(if current == Some("left") { "right" } else { "left" }));
            }
            if self.button(ui, "chamfer-reset-sides", "Repor lados", enabled && any) {
                clear_all = true;
            }
        });
        let set = &self.edges.as_ref().unwrap().set;
        if clear_all {
            self.failure = set.clear_sides(&mut self.editor, frame).err();
        } else if let Some(side) = choice {
            self.failure = set.assign_side(&mut self.editor, frame, &id, side).err();
        }
    }

    pub(super) fn edge_canvas(&mut self, ui: &mut Ui, lang: Language) -> Result<(), String> {
        let scene = self.edges.as_mut().unwrap();
        let canvas = self.canvas.as_mut().unwrap();
        let revision = self.editor.step_revision();
        if scene.revision != Some(revision) {
            let selected = scene.set.selected(&self.editor)?;
            scene.count = selected.len();
            canvas.edge_strokes.clear();
            for edge in scene.set.lines() {
                let points = if let Some(points) = edge["points"].as_array() {
                    points.clone()
                } else {
                    vec![edge["a"].clone(), edge["b"].clone()]
                };
                let path = points
                    .into_iter()
                    .map(|v| Some([v[0].as_f64()?, v[1].as_f64()?, v[2].as_f64()?]))
                    .collect::<Option<Vec<_>>>()
                    .ok_or("INVALID_ARGUMENT")?;
                let marked = selected.iter().any(|v| v["id"] == edge["id"]);
                canvas.edge_strokes.push((path, marked));
            }
            scene.revision = Some(revision);
            ui.ctx().request_repaint();
        }
        let view = scene.set.view(&self.editor)?;
        if let Some((frame, _, point)) = canvas.draw(
            ui,
            lang,
            view,
            !self.editor.busy(),
            revision,
            &mut self.targets,
        )? {
            if let Some(chain) = scene.chain {
                self.failure = scene
                    .set
                    .toggle(&mut self.editor, revision, &frame, point, chain)
                    .err();
            }
        }
        Ok(())
    }
}
