//! Live XYZ canvas for the single-part STEP editor. The GPU mesh, overlays
//! and the pick all use the same Frame on the same egui pass.
use super::*;
use crate::{
    navigation::{Navigation, Viewport},
    render::{guides::Guides, simulation_model::SimulationModel},
};
use egui::{vec2, Align2, Color32, FontId, Rect, Sense, Shape, Stroke};
use egui_wgpu::RenderState;
use oficina_parity::editor::{
    gestures::Projection,
    view_preset::{Camera, Preset},
};
use oficina_project_probe::machining::editor::StepRims;

pub(super) struct Canvas {
    model: SimulationModel,
    nav: Navigation,
    trig: fn(f64) -> (f64, f64),
    exp: fn(f64) -> f64,
    active: bool,
    rims: Option<StepRims>,
    outlines: Vec<Vec<[f64; 3]>>,
    pressed: Option<(Rect, Camera, u64)>,
}

impl OperationPanel {
    /// Bind only the loaded editor's own mesh. Replacing the panel drops
    /// both the GPU layer and every outstanding pointer interaction.
    pub fn bind_step_canvas(
        &mut self,
        state: &RenderState,
        trig: fn(f64) -> (f64, f64),
        exp: fn(f64) -> f64,
    ) -> Result<(), String> {
        if !self.editor.step_available() {
            return Ok(());
        }
        let model = SimulationModel::new(state, &self.editor.step_vertices()?)?;
        let angle = self.editor.step_view()?.axis_angle;
        let camera = Camera {
            angles: [0.; 3],
            projection: Projection {
                zoom: 1.,
                pan_x: 0.,
                pan_y: 0.,
            },
        };
        self.canvas = Some(Canvas {
            model,
            nav: Navigation::new(camera.apply(Preset::Isometric, angle)),
            trig,
            exp,
            active: false,
            rims: None,
            outlines: Vec::new(),
            pressed: None,
        });
        Ok(())
    }

    pub(super) fn circle_button(&mut self, ui: &mut Ui) {
        let Some(canvas) = &self.canvas else { return };
        let label = if canvas.active {
            "Concluir seleção de furos"
        } else {
            "Selecionar centros de círculos"
        };
        if self.button(ui, "pick-drill-holes", label, !self.editor.busy()) {
            let canvas = self.canvas.as_mut().unwrap();
            canvas.pressed = None;
            canvas.active = !canvas.active;
            canvas.rims = None;
            canvas.outlines.clear();
            self.failure = None;
            if canvas.active {
                match self.editor.step_view() {
                    Ok(view) => {
                        canvas.nav.view = canvas.nav.view.apply(Preset::Top, view.axis_angle)
                    }
                    Err(e) => {
                        self.failure = Some(e);
                        canvas.active = false;
                    }
                }
            }
        }
    }

    pub(super) fn canvas_ui(&mut self, ui: &mut Ui, lang: Language) -> Result<(), String> {
        let result = self.draw_step_canvas(ui, lang);
        if result.is_err() {
            self.canvas.as_mut().unwrap().pressed = None;
        }
        result
    }

    fn draw_step_canvas(&mut self, ui: &mut Ui, lang: Language) -> Result<(), String> {
        let (rect, response) = ui.allocate_exact_size(ui.available_size(), Sense::click_and_drag());
        let canvas = self.canvas.as_mut().unwrap();
        let view = self.editor.step_view()?;
        let enabled = !self.step.reviewing() && !self.editor.busy();
        if !enabled || !ui.input(|i| i.focused) {
            canvas.pressed = None;
        }
        if enabled && response.dragged() {
            let d = response.drag_delta();
            let camera = &mut canvas.nav.view;
            if response.dragged_by(egui::PointerButton::Primary) && !ui.input(|i| i.modifiers.shift)
            {
                let limit = std::f64::consts::FRAC_PI_2;
                camera.angles[0] += f64::from(d.x) * 0.006;
                camera.angles[1] = (camera.angles[1] + f64::from(d.y) * 0.006).clamp(-limit, limit);
            } else {
                camera.projection.pan_x += f64::from(d.x);
                camera.projection.pan_y += f64::from(d.y);
            }
            canvas.pressed = None;
        }
        if enabled && response.hovered() {
            let wheel = ui.input(|i| {
                i.events
                    .iter()
                    .filter_map(|e| match e {
                        egui::Event::MouseWheel { delta, .. } => Some(f64::from(delta.y)),
                        _ => None,
                    })
                    .sum::<f64>()
            });
            if wheel != 0. {
                let zoom = &mut canvas.nav.view.projection.zoom;
                *zoom = (*zoom * (canvas.exp)(wheel * 0.001)).clamp(0.25, 20.);
                canvas.pressed = None;
            }
        }
        let viewport = Viewport {
            size: view.stock.size,
            bounds: &view.bounds,
            pixels: [rect.width().into(), rect.height().into()],
            trig: canvas.trig,
        };
        let scene = canvas.nav.scene(viewport)?;
        let frame = &scene.frame;
        let paint = ui.painter_at(rect);
        paint.rect_filled(rect, 0., Color32::from_rgb(21, 32, 39));
        let guides = Guides::xyz(&view.stock, frame);
        for line in guides.grid {
            line.paint(&paint, rect.min);
        }
        canvas.model.paint(&paint, rect, frame)?;
        for line in guides.edges {
            line.paint(&paint, rect.min);
        }
        let screen = |point| {
            let [x, y, _] = frame.project(point);
            rect.min + vec2(x as f32, y as f32)
        };
        if canvas.active {
            if !canvas
                .rims
                .as_ref()
                .is_some_and(|r| r.current(&self.editor))
            {
                canvas.pressed = None;
                let rims = self.editor.step_rims()?;
                canvas.outlines = rims.circles()?;
                canvas.rims = Some(rims);
            }
            let stroke = Stroke::new(1., Color32::from_rgb(121, 185, 230));
            for outline in &canvas.outlines {
                paint.add(Shape::closed_line(
                    outline.iter().copied().map(screen).collect(),
                    stroke,
                ));
            }
        }
        let mark = Color32::from_rgb(255, 182, 242);
        for (i, xyz) in view.markers.into_iter().enumerate() {
            let p = screen(xyz);
            for d in [vec2(5., 0.), vec2(0., 5.)] {
                paint.line_segment([p - d, p + d], Stroke::new(2., mark));
            }
            paint.text(
                p + vec2(6., -5.),
                Align2::LEFT_BOTTOM,
                (i + 1).to_string(),
                FontId::proportional(11.),
                mark,
            );
        }
        if !enabled {
            return Ok(());
        }
        let buttons = canvas.nav.buttons(ui, rect, false, lang, view.axis_angle);
        for (id, r) in ["iso", "topview", "sideview", "fit"]
            .into_iter()
            .zip(buttons.rects)
        {
            self.targets.insert(id.into(), r.center());
        }
        self.targets.insert("step-canvas-min".into(), rect.min);
        self.targets.insert("step-canvas-max".into(), rect.max);
        if !canvas.active || buttons.action.is_some() || !ui.input(|i| i.focused) {
            canvas.pressed = None;
            return Ok(());
        }
        let stamp = (rect, scene.view, self.editor.step_revision());
        let position = response
            .interact_pointer_pos()
            .filter(|p| rect.contains(*p) && !buttons.rects.iter().any(|b| b.contains(*p)));
        if ui.input(|i| i.pointer.primary_pressed()) {
            canvas.pressed = position.map(|_| stamp);
        }
        if ui.input(|i| i.pointer.primary_released()) {
            let valid = canvas.pressed.take() == Some(stamp);
            if let Some(p) =
                position.filter(|_| valid && response.clicked_by(egui::PointerButton::Primary))
            {
                let delta = p - rect.min;
                let rims = canvas.rims.as_ref().unwrap();
                self.failure = self
                    .editor
                    .pick_step_at(
                        rims,
                        Some(frame),
                        scene.view.angles[1],
                        [delta.x.into(), delta.y.into()],
                    )
                    .err();
                ui.ctx().request_repaint();
            }
        }
        Ok(())
    }
}
