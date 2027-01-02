//! app.js pickMappedCADFace, for the mapped XYZ parallel draft only.
use super::*;
use oficina_project_probe::machining::{editor::MappedFaces, Value};

pub(super) struct Mapped {
    map: MappedFaces,
    revision: Option<u64>,
    summary: String,
    active: bool,
}

impl Mapped {
    pub(super) fn new(map: MappedFaces) -> Self {
        Self {
            map,
            revision: None,
            summary: String::new(),
            active: false,
        }
    }
}

impl OperationPanel {
    /// Read the indices of the whole faces. No XY region or motion.
    pub fn mapped_selection(&self) -> Option<Value> {
        self.mapped.as_ref()?.map.selected(&self.editor).ok()
    }

    pub(super) fn mapped_label(&self) -> Option<&str> {
        Some(&self.mapped.as_ref()?.summary)
    }

    pub(super) fn mapped_controls(&mut self, ui: &mut Ui) {
        let Some(scene) = &self.mapped else { return };
        let active = scene.active;
        let label = if active {
            "✓ Concluir faces"
        } else {
            "◒ Limitar por faces"
        };
        ui.label(&scene.summary);
        let close = active && ui.input(|i| i.key_pressed(egui::Key::Escape));
        if self.button(ui, "pick-curved-boundary", label, !self.editor.busy()) || close {
            let scene = self.mapped.as_mut().unwrap();
            scene.active = !active;
            self.canvas.as_mut().unwrap().capture_faces(scene.active);
            self.failure = None;
        }
    }

    pub(super) fn mapped_canvas(&mut self, ui: &mut Ui, lang: Language) -> Result<(), String> {
        let scene = self.mapped.as_mut().unwrap();
        let canvas = self.canvas.as_mut().unwrap();
        let revision = self.editor.step_revision();
        if scene.revision != Some(revision) {
            let data = scene.map.selected(&self.editor)?;
            let faces: Vec<usize> = data["indices"]
                .as_array()
                .ok_or("INVALID_ARGUMENT")?
                .iter()
                .map(|i| {
                    i.as_u64()
                        .and_then(|id| id.try_into().ok())
                        .ok_or("INVALID_ARGUMENT")
                })
                .collect::<Result<_, _>>()?;
            canvas.highlight_faces(&faces);
            let count = data["cadFaces"].as_array().ok_or("INVALID_ARGUMENT")?.len();
            let empty = data["zeroAreaIds"]
                .as_array()
                .ok_or("INVALID_ARGUMENT")?
                .len();
            scene.summary = if count == 0 {
                lang.text("Clique nas faces CAD para definir o limite XY.")
                    .to_owned()
            } else if count == empty {
                lang.text("As faces CAD selecionadas não formam uma área no plano XY da montagem.")
                    .to_owned()
            } else {
                format!("{} · {}", lang.text("Faces CAD selecionadas"), count)
            };
            scene.revision = Some(revision);
            ui.ctx().request_repaint();
        }
        let view = scene.map.view(&self.editor)?;
        if let Some((frame, _, point)) = canvas.draw(
            ui,
            lang,
            view,
            !self.editor.busy(),
            revision,
            &mut self.targets,
        )? {
            let hit = visible::visible(scene.map.vertices(), |p| frame.project(p), point);
            self.failure = scene.map.toggle(&mut self.editor, revision, hit).err();
        }
        Ok(())
    }
}
