//! Shared live scene. Model, grids and current path use one camera.
use crate::framing::Setup;
use crate::{
    localization::Language,
    render::{
        annotations::{Annotations, Labels},
        background::gradient,
        guides::Guides,
        simulation_model::SimulationModel,
        simulation_paths::SimulationPaths,
    },
};
use egui::{pos2, Color32, Event, Rect, Sense, TextureHandle, TouchPhase, Ui};
use egui_wgpu::RenderState;
use oficina_parity::{
    editor::{
        gestures,
        touch_navigation::{Input, Navigation, Phase, Target},
        view_preset::{Camera, Preset},
    },
    render::{guides::Rotation, path_preview::Preview},
};

pub struct Scene {
    state: RenderState,
    setup: Setup,
    pub camera: Camera,
    model: SimulationModel,
    paths: Option<SimulationPaths>,
    background: Option<([u32; 2], TextureHandle)>,
    touch: Navigation,
    /// Legend checkboxes. They hide drawings and change no result.
    pub show_paths: bool,
    pub show_limits: bool,
    pub changes: u64,
    pub painted: usize,
}

impl Scene {
    pub fn new((state, setup, positions): (RenderState, Setup, Vec<f64>)) -> Result<Self, String> {
        let model = SimulationModel::new(&state, &positions)?;
        let camera = setup.camera();
        Ok(Self {
            state,
            setup,
            camera,
            model,
            paths: None,
            background: None,
            touch: Navigation::default(),
            show_paths: true,
            show_limits: true,
            changes: 0,
            painted: 0,
        })
    }

    pub(super) fn gpu_details(&self) -> String {
        let adapter = &self.state.adapter;
        format!(
            "adapter={:?}\navailable={:?}\nrequested={:?}",
            adapter.get_info(),
            adapter.limits(),
            self.state.device.limits()
        )
    }

    pub fn reset(&mut self, camera: Camera) {
        self.camera = camera;
        self.touch.reset();
        self.changes = 0;
    }

    pub fn preset(&mut self, action: Preset) {
        self.camera = self.camera.apply(action, 0.);
        self.changes += 1;
    }

    /// Lower and upper planes of the operation, in G54.
    pub fn limits(&self) -> [f64; 2] {
        self.setup.limits
    }

    pub fn rotation(&self) -> Rotation {
        self.setup.rotation()
    }

    /// A face of the cube or its home button.
    pub fn turn(&mut self, [yaw, pitch]: [f64; 2]) {
        self.camera.angles = [yaw, pitch, 0.];
        self.changes += 1;
    }

    fn navigate(&mut self, ui: &mut Ui, rect: Rect) {
        let r = ui.interact(rect, ui.make_persistent_id("view"), Sense::click_and_drag());
        let previous = self.camera;
        let touches: Vec<_> = ui.input(|i| {
            i.events
                .iter()
                .filter_map(|e| {
                    let Event::Touch { id, phase, pos, .. } = e else {
                        return None;
                    };
                    Some(Input {
                        id: id.0,
                        point: [pos.x as f64, pos.y as f64],
                        phase: match phase {
                            TouchPhase::Start => Phase::Start,
                            TouchPhase::Move => Phase::Move,
                            TouchPhase::End => Phase::End,
                            TouchPhase::Cancel => Phase::Cancel,
                        },
                        target: if rect.contains(*pos) {
                            Target::Scene
                        } else {
                            Target::Covered
                        },
                    })
                })
                .collect()
        });
        let bounds = gestures::Rect {
            left: rect.left() as _,
            top: rect.top() as _,
            width: rect.width() as _,
            height: rect.height() as _,
        };
        if !ui.input(|i| i.focused) {
            self.touch.reset();
        }
        let touch = self.touch.frame(&touches, &mut self.camera, bounds, 0.);
        if r.clicked() || touch.focus {
            r.request_focus();
        }
        if touches.is_empty() && r.dragged() {
            let delta = r.drag_delta();
            if r.dragged_by(egui::PointerButton::Primary) && !ui.input(|i| i.modifiers.shift) {
                let [yaw, pitch, _] = &mut self.camera.angles;
                *yaw += f64::from(delta.x) * 0.006;
                let limit = std::f64::consts::FRAC_PI_2;
                *pitch = (*pitch + f64::from(delta.y) * 0.006).clamp(-limit, limit);
            } else {
                self.camera.projection.pan_x += f64::from(delta.x);
                self.camera.projection.pan_y += f64::from(delta.y);
            }
        }
        if r.hovered() {
            let wheel = ui.input(|i| {
                i.events
                    .iter()
                    .filter_map(|e| match e {
                        Event::MouseWheel { delta, .. } => Some(f64::from(delta.y)),
                        _ => None,
                    })
                    .sum::<f64>()
            });
            let zoom = &mut self.camera.projection.zoom;
            *zoom = (*zoom * (wheel * 0.001).exp()).clamp(0.25, 20.);
        }
        if previous != self.camera {
            self.changes += 1;
        }
    }

    pub fn paint(
        &mut self,
        ui: &mut Ui,
        rect: Rect,
        d: f64,
        result: Option<&Preview>,
        language: Language,
        interactive: bool,
    ) -> Result<(), String> {
        self.painted = 0;
        if rect.width() <= 80. || rect.height() <= 65. {
            return Ok(());
        }
        if interactive {
            self.navigate(ui, rect);
        }
        let size = [rect.width().round() as u32, rect.height().round() as u32];
        if size.into_iter().any(|x| x > 4096) {
            return Err("unsupported XYZ viewport".into());
        }
        self.setup.viewport = [rect.width() as f64, rect.height() as f64];
        self.setup.navigate(self.camera);
        let frame = self.setup.frame(d)?;
        let paint = ui.painter_at(rect);
        if self.background.as_ref().is_none_or(|(s, _)| *s != size) {
            self.background = Some((
                size,
                ui.ctx()
                    .load_texture("xyz", gradient(size), egui::TextureOptions::NEAREST),
            ));
        }
        let uv = Rect::from_min_max(pos2(0., 0.), pos2(1., 1.));
        paint.image(
            self.background.as_ref().unwrap().1.id(),
            rect,
            uv,
            Color32::WHITE,
        );
        let guides = Guides::xyz(&self.setup.stock, &frame);
        for line in guides.grid {
            line.paint(&paint, rect.min);
        }
        self.model.paint(&paint, rect, &frame)?;
        for edge in guides.edges {
            edge.paint(&paint, rect.min);
        }
        if let Some(preview) = result.filter(|_| self.show_paths) {
            let packed = oficina_parity::render::path_preview::pack(preview)?;
            if self
                .paths
                .as_ref()
                .is_none_or(|paths| paths.packed() != packed)
            {
                self.paths = Some(SimulationPaths::new(&self.state, preview)?);
            }
            let paths = self.paths.as_mut().unwrap();
            paths.paint(&paint, rect, &frame)?;
            self.painted = paths.counts().into_iter().sum();
        } else {
            self.paths = None;
        }
        let [lower, upper] = self.setup.limits;
        let heights = [upper, lower, self.setup.safe];
        let names = std::array::from_fn::<_, 3, _>(|i| {
            format!(
                "{} · G54 Z{:.3}",
                language.text(["Superior", "Inferior", "Segurança"][i]),
                heights[i]
            )
        });
        let labels = Labels {
            heights: names.each_ref().map(String::as_str),
            origin: language.text("G54 · ZERO"),
        };
        let scene = Annotations::xyz(
            &paint,
            &frame,
            &self.setup.stock,
            self.setup.viewport,
            heights,
            labels,
        );
        if self.show_limits {
            scene.paint(&paint, rect.min);
        } else {
            scene.paint_axes(&paint, rect.min);
        }
        Ok(())
    }
}
