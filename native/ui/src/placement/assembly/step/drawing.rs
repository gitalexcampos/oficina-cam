//! The placement panel owns its current assembly and the temporary picker.
//! A geometry change drops the entire canvas, including any pending press.
use super::*;
use crate::operation_editor::Canvas;
use crate::render::simulation_model::SimulationModel;
use egui_wgpu::RenderState;
use oficina_parity::editor::view_preset::Camera;
use oficina_project_probe::machining::editor::{StepRims, StepView};

struct Host {
    state: RenderState,
    trig: fn(f64) -> (f64, f64),
    exp: fn(f64) -> f64,
}

enum Picker {
    Rims(Canvas),
    Parts(Canvas, Vec<f64>),
}

impl Picker {
    fn canvas(&mut self) -> &mut Canvas {
        match self {
            Self::Rims(canvas) | Self::Parts(canvas, _) => canvas,
        }
    }
}

#[derive(Default)]
pub(in crate::placement::assembly) struct Drawing {
    host: Option<Host>,
    picker: Option<Picker>,
    camera: Option<Camera>,
}

impl Drawing {
    pub(in crate::placement::assembly) fn open(&self) -> bool {
        self.picker.is_some()
    }
    pub(in crate::placement::assembly) fn parts(&self) -> bool {
        matches!(self.picker, Some(Picker::Parts(..)))
    }
    pub(in crate::placement::assembly) fn close(&mut self) {
        if let Some(mut picker) = self.picker.take() {
            self.camera = Some(picker.canvas().camera());
        }
    }
}

impl Assembly {
    pub(in crate::placement) fn bind_canvas(
        &mut self,
        state: &RenderState,
        trig: fn(f64) -> (f64, f64),
        exp: fn(f64) -> f64,
    ) {
        self.drawing = Drawing {
            host: Some(Host {
                state: state.clone(),
                trig,
                exp,
            }),
            ..Default::default()
        };
    }

    pub(in crate::placement::assembly) fn has_step_target(&self, ids: &[Value]) -> bool {
        self.state["geometry"]["parts"]
            .as_array()
            .is_some_and(|parts| {
                parts
                    .iter()
                    .any(|part| part["step"] == true && ids.contains(&part["id"]))
            })
    }

    fn start_drawing(&self, rims: Option<StepRims>) -> Result<Picker, String> {
        let host = self.drawing.host.as_ref().ok_or(MISSING)?;
        let view = StepView::from_model(self.layout(), &self.state["draft"]["parameters"])?;
        let positions = StepView::vertices(&self.state["geometry"])?;
        let model = SimulationModel::new(&host.state, &positions)?;
        let mut canvas = Canvas::new(model, view.axis_angle, host.trig, host.exp);
        if let Some(rims) = rims {
            canvas.set_rims(rims)?;
            canvas.select(view.axis_angle);
            Ok(Picker::Rims(canvas))
        } else {
            let faces = parts::selected(&self.state["geometry"])?;
            canvas.select_parts(self.drawing.camera, &faces);
            Ok(Picker::Parts(canvas, positions))
        }
    }

    pub(in crate::placement::assembly) fn refresh_drawing(&mut self) {
        let picking = self.drawing.parts();
        self.drawing.close();
        if picking && self.layout().is_object() && self.center_targets().is_some() {
            self.open_parts();
        }
    }

    pub(in crate::placement::assembly) fn update_mask(
        &mut self,
        geometry: &Value,
    ) -> Result<(), String> {
        if let Some(Picker::Parts(canvas, _)) = &mut self.drawing.picker {
            canvas.select_parts(None, &parts::selected(geometry)?);
        } else {
            self.drawing.close();
        }
        Ok(())
    }

    fn open_parts(&mut self) {
        self.drawing.close();
        self.holes.error = None;
        match self.start_drawing(None) {
            Ok(picker) => self.drawing.picker = Some(picker),
            Err(_) => self.reason = INVALID.into(),
        }
    }

    pub(in crate::placement::assembly) fn part_button(&mut self, ui: &mut Ui) {
        if self.drawing.host.is_none() {
            return;
        }
        let active = self.drawing.parts();
        let r = ui.selectable_label(active, self.text("asm-pick-parts"));
        self.targets
            .insert("asm-pick-parts".into(), r.rect.center());
        if r.clicked() {
            if active {
                self.drawing.close();
            } else {
                self.open_parts();
            }
        }
    }

    pub(in crate::placement::assembly) fn drawing_button(&mut self, ui: &mut Ui) {
        if self.drawing.host.is_none() || self.layout().is_null() {
            return;
        }
        if self.drawing.parts()
            && !self.holes.height.reviewing()
            && ui.input(|i| i.key_pressed(egui::Key::Escape))
        {
            self.drawing.close();
        }
        let Some(ids) = self
            .center_targets()
            .filter(|ids| self.has_step_target(ids))
        else {
            if !self.drawing.parts() {
                self.drawing.close();
            }
            return;
        };
        let active = matches!(self.drawing.picker, Some(Picker::Rims(_)));
        let label = if active {
            "Concluir seleção de furos"
        } else {
            "Selecionar centros de círculos"
        };
        let r = ui.button(self.lang.text(label));
        self.targets
            .insert("pick-drill-holes".into(), r.rect.center());
        if r.clicked() {
            self.holes.error = None;
            self.drawing.close();
            if !active {
                match StepRims::for_assembly(self.layout(), &ids)
                    .and_then(|rims| self.start_drawing(Some(rims)))
                {
                    Ok(picker) => self.drawing.picker = Some(picker),
                    Err(e) => self.holes.error = Some(e),
                }
            }
        }
    }

    pub(in crate::placement::assembly) fn draw_picker(&mut self, ui: &mut Ui) {
        if let Err(error) = self.try_pick(ui) {
            self.drawing.close();
            self.holes.error = Some(error);
            ui.ctx().request_repaint();
        }
    }

    fn try_pick(&mut self, ui: &mut Ui) -> Result<(), String> {
        let Some(picker) = self.drawing.picker.as_mut() else {
            return Ok(());
        };
        let view = StepView::from_model(&self.state["layout"], &self.state["draft"]["parameters"])?;
        let enabled = !self.holes.height.reviewing();
        let stamp = *self.holes.generation.get_or_insert_with(next_generation) as u64;
        if let Some((frame, pitch, point)) =
            picker
                .canvas()
                .draw(ui, self.lang, view, enabled, stamp, &mut self.targets)?
        {
            match picker {
                Picker::Rims(canvas) => {
                    let rims = canvas.rims.as_ref().ok_or(MISSING)?;
                    match rims.hit(&frame, pitch, point) {
                        Ok(hole) => self.toggle_hole(hole),
                        Err(e) => self.holes.error = Some(e),
                    }
                }
                Picker::Parts(_, vertices) => {
                    if let Some(id) = parts::pick(&self.state["geometry"], vertices, &frame, point)
                    {
                        self.toggle_target(id)?;
                    }
                }
            }
        }
        Ok(())
    }
}
