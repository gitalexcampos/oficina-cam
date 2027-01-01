//! The placement panel owns its current assembly and the temporary picker.
//! A geometry change drops the entire canvas, including any pending press.
use super::*;
use crate::operation_editor::Canvas;
use crate::render::simulation_model::SimulationModel;
use egui_wgpu::RenderState;
use oficina_project_probe::machining::editor::{StepRims, StepView};

struct Host {
    state: RenderState,
    trig: fn(f64) -> (f64, f64),
    exp: fn(f64) -> f64,
}

#[derive(Default)]
pub(in crate::placement::assembly) struct Drawing {
    host: Option<Host>,
    canvas: Option<Canvas>,
}

impl Drawing {
    pub(in crate::placement::assembly) fn open(&self) -> bool {
        self.canvas.is_some()
    }
    pub(in crate::placement::assembly) fn close(&mut self) {
        self.canvas = None;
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
            canvas: None,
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

    fn start_drawing(&self, ids: &[Value]) -> Result<Canvas, String> {
        let host = self.drawing.host.as_ref().ok_or(MISSING)?;
        let view = StepView::from_model(self.layout(), &self.state["draft"]["parameters"])?;
        let rims = StepRims::for_assembly(self.layout(), ids)?;
        let positions = StepView::vertices(&self.state["geometry"])?;
        let model = SimulationModel::new(&host.state, &positions)?;
        let mut canvas = Canvas::new(model, view.axis_angle, host.trig, host.exp);
        canvas.set_rims(rims)?;
        canvas.select(view.axis_angle);
        Ok(canvas)
    }

    pub(in crate::placement::assembly) fn drawing_button(&mut self, ui: &mut Ui) {
        if self.drawing.host.is_none() || self.layout().is_null() {
            return;
        }
        let Some(ids) = self
            .center_targets()
            .filter(|ids| self.has_step_target(ids))
        else {
            self.drawing.close();
            return;
        };
        let label = if self.drawing.open() {
            "Concluir seleção de furos"
        } else {
            "Selecionar centros de círculos"
        };
        let r = ui.button(self.lang.text(label));
        self.targets
            .insert("pick-drill-holes".into(), r.rect.center());
        if r.clicked() {
            self.holes.error = None;
            if self.drawing.open() {
                self.drawing.close();
            } else {
                match self.start_drawing(&ids) {
                    Ok(canvas) => self.drawing.canvas = Some(canvas),
                    Err(e) => self.holes.error = Some(e),
                }
            }
        }
    }

    pub(in crate::placement::assembly) fn draw_rims(&mut self, ui: &mut Ui) {
        if let Err(error) = self.try_pick(ui) {
            self.drawing.close();
            self.holes.error = Some(error);
            ui.ctx().request_repaint();
        }
    }

    fn try_pick(&mut self, ui: &mut Ui) -> Result<(), String> {
        let Some(canvas) = self.drawing.canvas.as_mut() else {
            return Ok(());
        };
        let view = StepView::from_model(&self.state["layout"], &self.state["draft"]["parameters"])?;
        let enabled = !self.holes.height.reviewing();
        let stamp = *self.holes.generation.get_or_insert_with(next_generation) as u64;
        if let Some((frame, pitch, point)) =
            canvas.draw(ui, self.lang, view, enabled, stamp, &mut self.targets)?
        {
            let rims = canvas.rims.as_ref().ok_or(MISSING)?;
            match rims.hit(&frame, pitch, point) {
                Ok(hole) => self.toggle_hole(hole),
                Err(e) => self.holes.error = Some(e),
            }
        }
        Ok(())
    }
}
