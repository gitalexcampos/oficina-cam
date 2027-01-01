//! Display a complete XYZ result alongside the bounded contact exercise.
//! The original motion stream is separate from the seek prefix. The display
//! never supplies a point, feed, collision flag or time to the solver.
use super::{super::Scene, Player};
use egui::{Context, LayerId, Rect, Ui};
use oficina_parity::editor::assembly_region::Display;
use oficina_parity::render::path_preview::{sample, Category, Envelope, Motion};
use oficina_ui::render::simulation_model::SimulationModel;
use oficina_ui::{
    render::simulation_paths::SimulationPaths,
    simulation_inspector::{Change, Inspector, Visibility},
};

pub(super) struct Inspection {
    pub panel: Inspector,
    pub state: Visibility,
    pub paths: SimulationPaths,
    pub model: Option<SimulationModel>,
    pub editor_features: Option<[usize; 3]>,
    pub painted: Option<Display>,
    pub rendered: [bool; 3],
    pub edits: u32,
    pub finish_edits: u32,
    pub(super) scroll_at_stop: f32,
    pub(super) initial_scroll: Option<f32>,
    pub(super) upper: f64,
    pub(super) router: Option<super::machine::Router>,
    pub(super) drawn_machine: bool,
    pub(super) paused: bool,
}

fn decode(input: &[f64]) -> Result<(Envelope, Vec<Motion>), &'static str> {
    if input.len() < 13 || (input.len() - 6) % 7 != 0 || !input.iter().all(|x| x.is_finite()) {
        return Err("invalid XYZ motion stream");
    }
    let envelope = Envelope {
        low: input[..3].try_into().unwrap(),
        high: input[3..6].try_into().unwrap(),
    };
    if (0..3).any(|i| envelope.low[i] >= envelope.high[i]) {
        return Err("empty cutter envelope");
    }
    let mut moves = Vec::with_capacity((input.len() - 6) / 7);
    for item in input[6..].chunks_exact(7) {
        moves.push(Motion {
            start: item[..3].try_into().unwrap(),
            end: item[3..6].try_into().unwrap(),
            category: match item[6] {
                0. => Category::Travel,
                1. => Category::Cut,
                2. => Category::Entry,
                _ => return Err("unknown motion category"),
            },
        });
    }
    Ok((envelope, moves))
}

impl Player {
    /// Called once with the full active result, before navigation in the
    /// inspector. No reference projections, expected boxes or pixels.
    pub fn display_motion(&mut self, input: &[f64]) -> Result<(), &'static str> {
        if self.inspection.is_some() || !self.assembly.as_ref().is_some_and(|a| a.region.is_none())
        {
            return Err("expected one whole assembly publication");
        }
        let (envelope, moves) = decode(input)?;
        let preview = sample(envelope, moves.iter().copied(), 40000);
        let paths = SimulationPaths::new(&self.renderer, &preview)?;
        let assembly = self.assembly.as_ref().unwrap();
        let upper = self.scene.overlays.as_ref().unwrap().view.upper;
        self.inspection = Some(Inspection {
            panel: Inspector::new(self.tablet),
            state: Visibility::default(),
            paths,
            model: None,
            editor_features: None,
            painted: None,
            rendered: [false; 3],
            edits: 0,
            finish_edits: 0,
            upper,
            router: None,
            drawn_machine: false,
            initial_scroll: None,
            scroll_at_stop: if self.tablet {
                assembly.first_stop_scroll()
            } else {
                0.
            },
            paused: false,
        });
        Ok(())
    }
    /// Receive the actual oriented triangles, independent of the removal grid.
    pub fn display_model(&mut self, input: &[f64]) -> Result<Vec<u8>, &'static str> {
        let info = self
            .inspection
            .as_mut()
            .ok_or("model requires the active assembly")?;
        if info.model.is_some() {
            return Err("assembly model already bound");
        }
        let model = SimulationModel::new(&self.renderer, input)?;
        let packed = model.packed();
        // This isolated Parallel 3D assembly has one oriented mesh, no
        // STEP/DXF source and its top is at model Z=0. Audit the original f64s.
        info.editor_features =
            oficina_parity::editor::stock_origin::mesh_without_rim_edges(input, 0.);
        info.model = Some(model);
        Ok(packed)
    }

    pub fn packed_motion(&self) -> &[u8] {
        self.inspection.as_ref().unwrap().paths.packed()
    }

    pub(super) fn inspection_panel(&mut self, ui: &mut Ui, side: Option<Rect>) {
        let Some(info) = self.inspection.as_mut() else {
            return;
        };
        let paused = self.scene.cursor.as_ref().unwrap().paused();
        let mut reframe = false;
        if paused && !info.paused && !info.state.tool {
            // app.js:3046. A *new* safety pause brings back the tool.
            info.state.tool = true;
            reframe = true;
        }
        info.paused = paused;
        let unit = info.panel.unit;
        let measure = |v: f64| {
            if unit == oficina_parity::editor::detail_readout::display_unit::DisplayUnit::Mm {
                v.to_string()
            } else {
                unit.length(v, 0)
            }
        };
        let holder_label = format!(
            "Porta-ferramentas translúcido · Ø{} × {} {}",
            measure(self.mounting[8] * 2.),
            measure(self.mounting[7] - self.mounting[6]),
            unit.suffix()
        );
        if let Some(change) = info.panel.show(
            ui,
            side,
            info.initial_scroll.unwrap_or(info.scroll_at_stop),
            &self.readout,
            info.state,
            info.model
                .as_ref()
                .map(|_| self.assembly.as_ref().unwrap().display),
            &holder_label,
            self.contacts.browser.as_deref().unwrap_or_default(),
        ) {
            info.edits += 1;
            match change {
                Change::Machine => {
                    info.toggle_machine(
                        &mut self.scene.overlays.as_mut().unwrap().view,
                        &mut self.buttons,
                        &self.mounting,
                    );
                    reframe = true;
                }
                Change::Display(display) => {
                    self.assembly.as_mut().unwrap().display = display;
                }
                Change::Holder => info.state.transparent = !info.state.transparent,
                Change::Paths => info.state.paths = !info.state.paths,
                Change::Tool => {
                    info.state.tool = !info.state.tool;
                    reframe = true;
                }
            }
        }
        info.edits += info.panel.light_inputs + info.panel.material_inputs;
        if reframe {
            // app.js:2697..2703. The zero-margin example still includes
            // the safety plane when the holder disappears.
            let view = &mut self.scene.overlays.as_mut().unwrap().view;
            view.holder_extent = if info.state.tool {
                self.mounting[16]
            } else {
                0.
            };
            view.upper = if info.state.tool {
                info.upper
            } else if self.legend.visible_planes() {
                view.block.top.max(self.mounting[14])
            } else {
                view.block.top
            };
            self.buttons
                .reframe(ui, &mut self.scene, &self.renderer, &self.mounting);
        }
    }
}

impl Inspection {
    // app.js:3066. Only a fresh safety presentation can re-enable the tool.
    pub fn inspect_finish(&mut self) {
        self.state.tool = false;
        self.state.paths = false;
        self.panel.lighting.grazing = true;
        self.paused = false;
        self.finish_edits += 1;
    }

    pub fn shift(&self) -> f32 {
        self.scroll_at_stop - self.panel.scroll()[0] + self.panel.machine.offset()
    }
    pub fn paint(
        &mut self,
        scene: &mut Scene,
        ctx: &Context,
        view: Rect,
        planes: bool,
        display: Display,
    ) -> Result<(), &'static str> {
        let p = ctx
            .layer_painter(LayerId::background())
            .with_clip_rect(view);
        let overlay = scene.overlays.as_ref().unwrap();
        self.painted = None;
        self.drawn_machine = false;
        let camera = overlay.view.camera()?;
        let machine = self
            .router
            .as_ref()
            .map(|router| router.current(scene, self.state))
            .transpose()?;
        match display {
            Display::Stock => {
                scene
                    .layer
                    .set_machine(machine.as_ref(), &camera, overlay.view.viewport)?;
                self.drawn_machine = scene.layer.machine_rows().is_some();
                scene.paint_stock(&p, view);
            }
            Display::Model => {
                let model = self
                    .model
                    .as_mut()
                    .ok_or("missing XYZ assembly triangles")?;
                p.rect_filled(view, 0., egui::Color32::BLACK);
                scene.layer.paint_grid(&p, view);
                model.paint_with_machine(&p, view, &camera, machine.as_ref())?;
                self.drawn_machine = model.machine_rows().is_some();
                scene.layer.paint_edges(&p, view);
            }
        }
        if machine.is_some() != self.drawn_machine {
            return Err("graphics");
        }
        self.painted = Some(display);
        self.rendered = [false; 3];
        if self.state.paths {
            self.paths
                .paint(&p, view, &overlay.view.camera().unwrap())
                .expect("supported XYZ path layer");
            self.rendered[0] = true;
        }
        let [tool, holder] = overlay.paint_visible(
            &p,
            view.min,
            planes,
            self.state.tool,
            self.state.transparent,
        );
        self.rendered[1] = tool;
        self.rendered[2] = holder;
        Ok(())
    }
}
