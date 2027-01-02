//! Live XYZ canvas for STEP parts and fixed assemblies. The GPU mesh, overlays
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
use oficina_parity::render::guides::Frame;
use oficina_project_probe::machining::editor::{StepRims, StepView};

pub(crate) struct Canvas {
    model: SimulationModel,
    nav: Navigation,
    trig: fn(f64) -> (f64, f64),
    exp: fn(f64) -> f64,
    active: bool,
    pub(crate) rims: Option<StepRims>,
    outlines: Vec<Vec<[f64; 3]>>,
    pub(super) edge_strokes: Vec<(Vec<[f64; 3]>, bool)>,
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
        if self.editor.edge_area() {
            match self.editor.step_edges() {
                Ok(set) => {
                    let model = SimulationModel::new(state, set.vertices())?;
                    let angle = set.view(&self.editor)?.axis_angle;
                    self.canvas = Some(Canvas::new(model, angle, trig, exp));
                    self.edges = Some(edges::Edges::new(set));
                }
                Err(error) => self.failure = Some(error),
            }
            return Ok(());
        }
        if let Some(map) = self.editor.mapped_faces() {
            let model = SimulationModel::new(state, map.vertices())?;
            let angle = map.view(&self.editor)?.axis_angle;
            self.canvas = Some(Canvas::new(model, angle, trig, exp));
            self.mapped = Some(mapped::Mapped::new(map));
            return Ok(());
        }
        if !self.editor.step_available() {
            return Ok(());
        }
        let model = SimulationModel::new(state, &self.editor.step_vertices()?)?;
        let angle = self.editor.step_view()?.axis_angle;
        self.canvas = Some(Canvas::new(model, angle, trig, exp));
        Ok(())
    }
}

impl Canvas {
    pub(crate) fn new(
        model: SimulationModel,
        angle: f64,
        trig: fn(f64) -> (f64, f64),
        exp: fn(f64) -> f64,
    ) -> Self {
        let camera = Camera {
            angles: [0.; 3],
            projection: Projection {
                zoom: 1.,
                pan_x: 0.,
                pan_y: 0.,
            },
        };
        Self {
            model,
            nav: Navigation::new(camera.apply(Preset::Isometric, angle)),
            trig,
            exp,
            active: false,
            rims: None,
            outlines: Vec::new(),
            edge_strokes: Vec::new(),
            pressed: None,
        }
    }

    pub(super) fn capture_faces(&mut self, active: bool) {
        self.pressed = None;
        self.active = active;
    }

    pub(super) fn highlight_faces(&mut self, faces: &[usize]) {
        self.pressed = None;
        self.model.select_faces(faces);
    }

    pub(crate) fn camera(&self) -> Camera {
        self.nav.view
    }

    pub(crate) fn select_parts(&mut self, camera: Option<Camera>, faces: &[usize]) {
        if let Some(view) = camera {
            self.nav.view = view;
        }
        self.active = true;
        self.pressed = None;
        self.model.select_faces(faces);
    }

    pub(crate) fn select(&mut self, angle: f64) {
        self.active = true;
        self.nav.view = self.nav.view.apply(Preset::Top, angle);
        self.pressed = None;
    }

    pub(crate) fn set_rims(&mut self, rims: StepRims) -> Result<(), String> {
        self.pressed = None;
        self.outlines = rims.circles()?;
        self.rims = Some(rims);
        Ok(())
    }
}

impl OperationPanel {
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
                    Ok(view) => canvas.select(view.axis_angle),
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
        let canvas = self.canvas.as_mut().unwrap();
        let view = self.editor.step_view()?;
        let enabled = !self.step.reviewing() && !self.editor.busy();
        if canvas.active
            && !canvas
                .rims
                .as_ref()
                .is_some_and(|r| r.current(&self.editor))
        {
            canvas.set_rims(self.editor.step_rims()?)?;
        }
        let revision = self.editor.step_revision();
        if let Some((frame, pitch, point)) =
            canvas.draw(ui, lang, view, enabled, revision, &mut self.targets)?
        {
            let rims = canvas.rims.as_ref().unwrap();
            self.failure = self
                .editor
                .pick_step_at(rims, Some(&frame), pitch, point)
                .err();
        }
        Ok(())
    }
}

impl Canvas {
    pub(crate) fn draw(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        view: StepView,
        enabled: bool,
        revision: u64,
        targets: &mut BTreeMap<String, Pos2>,
    ) -> Result<Option<(Frame, f64, [f64; 2])>, String> {
        let (rect, response) = ui.allocate_exact_size(ui.available_size(), Sense::click_and_drag());
        let canvas = self;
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
            let stroke = Stroke::new(1., Color32::from_rgb(121, 185, 230));
            for outline in &canvas.outlines {
                paint.add(Shape::closed_line(
                    outline.iter().copied().map(screen).collect(),
                    stroke,
                ));
            }
        }
        let mark = Color32::from_rgb(255, 182, 242);
        for (path, selected) in &canvas.edge_strokes {
            if canvas.active || *selected {
                let style = if *selected { Stroke::new(3., mark) } else {
                    Stroke::new(1., Color32::from_rgb(121, 185, 230))
                };
                paint.add(Shape::line(path.iter().copied().map(screen).collect(), style));
            }
        }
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
            return Ok(None);
        }
        let buttons = canvas.nav.buttons(ui, rect, false, lang, view.axis_angle);
        for (id, r) in ["iso", "topview", "sideview", "fit"]
            .into_iter()
            .zip(buttons.rects)
        {
            targets.insert(id.into(), r.center());
        }
        targets.insert("step-canvas-min".into(), rect.min);
        targets.insert("step-canvas-max".into(), rect.max);
        if !canvas.active || buttons.action.is_some() || !ui.input(|i| i.focused) {
            canvas.pressed = None;
            return Ok(None);
        }
        let stamp = (rect, scene.view, revision);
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
                ui.ctx().request_repaint();
                return Ok(Some((
                    scene.frame,
                    scene.view.angles[1],
                    [delta.x.into(), delta.y.into()],
                )));
            }
        }
        Ok(None)
    }
}
