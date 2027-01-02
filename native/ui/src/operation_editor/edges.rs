//! Chanfro 2D, STEP edge / chain modes. This never authorizes a toolpath.
use super::*;
use oficina_project_probe::machining::{editor::StepEdges, json, Value};

pub(super) struct Edges {
    set: StepEdges,
    revision: Option<u64>,
    chain: Option<bool>,
    count: usize,
}

impl Edges {
    pub(super) fn new(set: StepEdges) -> Self {
        Self {
            set,
            revision: None,
            chain: None,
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

    fn edge_side_controls(&mut self, ui: &mut Ui, lang: Language, enabled: bool) {
        let Some(p) = self.editor.parameters() else {
            return;
        };
        if p["profileLines"].as_array().is_none_or(|v| v.len() != 1) {
            return;
        }
        let current = match p["chamferSides"][0]["side"].as_str() {
            Some("right") => Some("right"),
            Some("left") => Some("left"),
            _ => None,
        };
        let frame = self.editor.step_revision();
        let mut choice = None;
        ui.horizontal_wrapped(|ui| {
            ui.label(lang.text("Lado de corte"));
            for (key, text, side) in [
                ("chamfer-left", "Esquerda", "left"),
                ("chamfer-right", "Direita", "right"),
            ] {
                let r = ui.add_enabled(
                    enabled,
                    Button::new(lang.text(text)).selected(current == Some(side)),
                );
                if r.enabled() {
                    self.targets.insert(key.into(), r.rect.center());
                }
                if r.clicked() {
                    choice = Some(Some(side))
                }
            }
            if self.button(
                ui,
                "chamfer-flip",
                "Inverter lado",
                enabled && current.is_some(),
            ) {
                choice = Some(Some(if current == Some("left") {
                    "right"
                } else {
                    "left"
                }));
            }
            if self.button(
                ui,
                "chamfer-reset-sides",
                "Repor lados",
                enabled && current.is_some(),
            ) {
                choice = Some(None);
            }
        });
        if let Some(which) = choice {
            let scene = self.edges.as_ref().unwrap();
            self.failure = scene.set.side(&mut self.editor, frame, which).err();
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
