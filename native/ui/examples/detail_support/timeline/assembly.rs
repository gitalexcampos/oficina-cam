//! One fixed assembly. The controls replace the grid at the requested
//! program time. The timeline, orientation and clock belong to Player.
use super::super::{host_trig, pause, DetailView, Rotation, Scene, Stock};
use super::{Buttons, Player};
use egui::{pos2, vec2, Color32, Context, Pos2, Rect, Ui};
use egui_wgpu::RenderState;
use oficina_parity::{
    cam::{
        assembly_region::Region,
        detail_seek::{DetailSeek, SeekError, Span},
        region_grid::{Band, Stage},
        whole_grid::Quality,
    },
    editor::{
        assembly_region::{update, Display, Labels, RegionView, Simulation, View},
        region_inspector::RegionInspector,
    },
};
use oficina_ui::region_fields::{Choice, FieldsResponse, RegionFields};

#[derive(Clone)]
struct Source {
    size: [f64; 3],
    viewport: [f64; 2],
    upper: f64,
    resolution: f64,
    prefix: [f64; 40],
    // Motion input belongs to this one publication, never to its height field.
    feeds: Box<[Span]>,
}

#[derive(Clone, Copy)]
struct InspectorLayout {
    origin: Pos2,
    width: f32,
    warning: [f32; 3],
}

impl InspectorLayout {
    fn message(self) -> oficina_ui::safety_message::Message {
        let [clip_top, padding, initial_top] = self.warning;
        oficina_ui::safety_message::Message::new(clip_top, padding, initial_top)
    }
}

pub(super) struct ReopenSeed {
    source: Source,
    layout: InspectorLayout,
}

pub(super) struct Assembly {
    source: Source,
    pub(super) region: Option<Region<'static>>,
    pub(super) quality: Quality,
    whole: Option<View>,
    pub(super) display: Display,
    fields: RegionFields,
    layout: InspectorLayout,
    pub(super) last: FieldsResponse,
    pub(super) message: oficina_ui::safety_message::Message,
}

impl Assembly {
    pub(super) fn new(v: &[f64]) -> Self {
        assert_eq!(v.len(), 88);
        assert_eq!(&v[1..3], &[72., 72.]);
        assert_eq!(v[9..13], [0., v[1], 0., v[2]]);
        assert_eq!(v[21..23], [4., 1.]);
        assert_eq!(v[40], 14.);
        let source = Source {
            size: v[1..4].try_into().unwrap(),
            viewport: [v[13], v[14]],
            upper: v[8],
            resolution: v[81],
            prefix: v[41..81].try_into().unwrap(),
            feeds: Box::default(),
        };
        let layout = InspectorLayout {
            origin: pos2(v[82] as f32, v[83] as f32),
            width: v[84] as f32,
            warning: [v[85], v[86], v[87]].map(|n| n as f32),
        };
        Self::from_source(source, layout)
    }

    fn from_source(source: Source, layout: InspectorLayout) -> Self {
        Self {
            source,
            region: None,
            quality: Quality::Detail,
            whole: None,
            display: Display::Stock,
            fields: RegionFields::default(),
            layout,
            message: layout.message(),
            last: FieldsResponse::default(),
        }
    }

    pub(super) fn into_reopen_seed(self) -> ReopenSeed {
        ReopenSeed {
            source: self.source,
            layout: self.layout,
        }
    }

    pub(super) fn from_reopen_seed(seed: &ReopenSeed) -> Self {
        let mut assembly = Self::from_source(seed.source.clone(), seed.layout);
        assembly.message.use_inspector_anchor();
        assembly
    }

    /// Only the driver with the complete checked linear prefix calls this.
    /// Keep no old clock, acknowledgment, position or stock when refining.
    pub(super) fn bind_feeds(
        &mut self,
        cursor: DetailSeek,
        feeds: &[f64],
    ) -> Result<DetailSeek, SeekError> {
        if !self.source.feeds.is_empty() || self.region.is_some() {
            return Err(SeekError::InvalidPrefix);
        }
        let spans = pause::linear_feeds(feeds);
        let extended = cursor.with_linear_feeds(&spans)?;
        self.source.feeds = spans;
        Ok(extended)
    }

    /// In the integrated classic workspace the right column is persistent.
    /// Anchor to the real viewport, independent of the standalone field probe.
    fn classic_inspector(&mut self, frame: super::dock::Frame) {
        let side = frame.inspector.expect("classic inspector");
        let scroll_top = side.top() + 43. + 35.390625;
        self.layout = InspectorLayout {
            warning: [scroll_top, 0., scroll_top + 222.],
            width: side.width() - 1. - 2. * (15. + 13.),
            // Message adds one contact row (line height and gap) at presentation.
            origin: pos2(
                side.left() + 1. + 15. + 13.,
                scroll_top + 484.171875 - 19.796875,
            ),
        };
        self.message = self.layout.message();
    }

    pub(super) fn first_stop_scroll(&self) -> f32 {
        // With no scroll the warning starts at y=347 in this fixture.
        (347. - self.message.first_stop_top()).max(0.)
    }
    pub(super) fn region_box(&self) -> Option<Rect> {
        self.last.boxes[2]
    }

    fn simulation(&self) -> Simulation<'_> {
        self.region
            .as_ref()
            .map_or(Simulation::Whole, Simulation::Detail)
    }

    // Resolve the new stock and projector before replacing the live scene.
    pub(super) fn build(
        &mut self,
        ctx: &Context,
        renderer: &RenderState,
        buttons: &mut Buttons,
        mounting: &[f64; 17],
        at: f64,
        choice: Choice,
    ) -> Result<Scene, SeekError> {
        let (id, quality) = match &choice {
            Choice::Region(id) => (id.as_str(), self.quality),
            Choice::Quality(q) => {
                assert!(self.region.is_none());
                ("", *q)
            }
        };
        let source = &self.source;
        let stage = Stage {
            section_width: 4.,
            parallel_step: Some(1.),
            band: Band::None,
        };
        let (region, mut stock) =
            RegionInspector::new_stock(source.size, stage, source.resolution, id, quality)
                .expect("fixed parallel assembly");
        let mut cursor = pause::decode(0., stage.section_width / 2., &source.prefix);
        // Region i1 can have the very same dimensions as the whole finish
        // grid. It does not inherit qualification from the whole-block run.
        if region.is_none()
            && matches!(quality, Quality::Detail | Quality::Finish)
            && !source.feeds.is_empty()
        {
            cursor = cursor.with_linear_feeds(&source.feeds)?;
        }
        cursor.seek(&mut stock, at)?;

        let mut camera = buttons.camera();
        let restored = RegionView {
            active: View {
                projection: camera.projection,
                display: self.display,
            },
            whole: self.whole,
        }
        .after_switch(self.simulation(), region.as_ref());
        let p = restored.active.projection;
        let [yaw, pitch, roll] = camera.angles;
        let [width, depth, _] = source.size;
        let view = DetailView {
            machine_bounds: None,
            block: Stock {
                size: source.size,
                margin: [0.; 2],
                top: 0.,
                bottom: stock.bottom(),
            },
            region: region.map_or([0., width, 0., depth], |part| part.bounds),
            holder_extent: if region.is_some() { 0. } else { mounting[16] },
            upper: source.upper,
            viewport: source.viewport,
            rotation: Rotation::from_angles(yaw, pitch, roll, host_trig),
            pan: [p.pan_x, p.pan_y],
            zoom: p.zoom,
        };
        let scene = Scene::new_live(ctx, renderer, view, stock, cursor, mounting);
        camera.projection = p;
        buttons.set_camera(camera);
        self.display = restored.active.display;
        self.whole = restored.whole;
        self.region = region;
        self.quality = quality;
        Ok(scene)
    }

    fn show(
        &mut self,
        ui: &mut Ui,
        tablet: bool,
        text: &super::DetailReadout,
        paused: bool,
        shift: f32,
    ) -> Option<Choice> {
        let labels = Labels {
            title: "Detalhe por região",
            entire: "Bloco inteiro",
            hint: "Recorte da peça em qualidade de acabamento. O volume é local e o tempo é do programa inteiro.",
        };
        let parts = [("i1", "Superfície de exemplo")];
        let sim = self
            .region
            .as_ref()
            .map_or(Simulation::Whole, Simulation::Detail);
        let selector = update(true, sim, &parts, labels).unwrap().selector.unwrap();
        let dy = self.message.show_scrolled(
            ui,
            self.layout.origin.x - 13.,
            self.layout.width + 26.,
            text,
            paused,
            shift,
        );
        self.last = self.fields.show(
            ui,
            self.layout.origin + vec2(0., dy),
            self.layout.width,
            tablet,
            &selector,
            self.quality,
        );
        self.last.action.take()
    }
}

impl Player {
    pub(super) fn viewport(
        &mut self,
        ui: &mut Ui,
        panels: Option<super::dock::Frame>,
    ) -> Option<Rect> {
        let rect = ui.ctx().content_rect();
        if let Some(frame) = panels {
            // Replace the detached positioning only when drawing the full column.
            // A reader between binding the motion and this frame still sees
            // the last complete presentation of the warning.
            if !self.tablet
                && self
                    .inspection
                    .as_ref()
                    .is_some_and(|i| i.panel.scroll()[2] == 0.)
            {
                self.assembly.as_mut().unwrap().classic_inspector(frame);
            }
            self.inspection_panel(ui, frame.inspector);
        }
        let Some(assembly) = &mut self.assembly else {
            return Some(rect);
        };
        let [w, h] = assembly.source.viewport;
        let view = if let Some(frame) = panels {
            let view = frame.view;
            let size = [f64::from(view.width()), f64::from(view.height())];
            if size != assembly.source.viewport {
                // Refit the current publication. Do not seek or replace the
                // material, pause, contact checkpoint or saved view.
                assembly.source.viewport = size;
                self.scene.overlays.as_mut().unwrap().view.viewport = size;
                self.buttons
                    .reframe(ui, &mut self.scene, &self.renderer, &self.mounting);
            }
            if frame.inspector.is_none() {
                return Some(view);
            }
            view
        } else {
            Rect::from_min_size(Pos2::ZERO, vec2(w.round() as f32, h.round() as f32))
        };
        let side = Rect::from_min_max(view.right_top(), rect.right_bottom());
        let previous_clip = ui.clip_rect();
        let mut shift = 0.;
        if let Some(info) = self.inspection.as_ref().filter(|_| panels.is_some()) {
            let crop = info.panel.boxes[0]?;
            ui.set_clip_rect(crop.intersect(previous_clip));
            // Tablet field positions originate in the detached viewport.
            // The classic column is anchored to the actual inspector already.
            shift = info.shift() + if self.tablet { view.top() } else { 0. };
        } else {
            ui.painter()
                .rect_filled(side, 0., Color32::from_rgb(39, 50, 62));
        }
        let choice = assembly.show(
            ui,
            self.tablet,
            &self.readout,
            self.scene.cursor.as_ref().unwrap().paused(),
            shift,
        );
        let finish = self
            .inspection
            .as_mut()
            .filter(|_| panels.is_some())
            .is_some_and(|info| {
                let field = assembly.last.boxes[5]
                    .or(assembly.last.boxes[3])
                    .expect("quality or region hint");
                let quality = if assembly.region.is_some() {
                    Quality::Finish
                } else {
                    assembly.quality
                };
                info.panel.finish.show(
                    ui,
                    field,
                    info.panel.lighting.language,
                    quality,
                    self.scene.playback.grid(),
                    info.panel.unit,
                )
            });
        let end = self
            .inspection
            .as_mut()
            .filter(|_| panels.is_some())
            .is_some_and(|info| {
                let panel = &mut info.panel;
                let crop = panel.boxes[0].unwrap();

                let top = self.scene.overlays.as_ref().unwrap().view.block.top;
                panel.show_end(ui, crop, top)
            });
        ui.set_clip_rect(previous_clip);
        if end {
            // app.js:3060. A request for the last instant is not a
            // continuation and does not itself emit a slider input.
            let warning = assembly.message.rect;
            self.update(ui.ctx(), Some(1000));
            if self.transport.refusal.is_none() && self.scene.cursor.as_ref().unwrap().paused() {
                let info = self.inspection.as_mut().unwrap();
                info.panel.reveal_warning(warning);
                info.paused = false;
            }
            return None;
        }
        if finish || choice.is_some() {
            if self.transport.refusal.is_some() {
                return Some(view);
            }
            // app.js:2999-3017,3066. Only Inspect requests the end. It
            // never acknowledges the contact or disarms its automatic stop.
            let time = if finish {
                self.duration
            } else if self.transport.clock.playing() || self.transport.clock.updating_material() {
                self.transport.clock.target().min(self.duration)
            } else {
                self.scene.cursor.as_ref().unwrap().time()
            };
            if finish && (assembly.region.is_some() || assembly.quality == Quality::Finish) {
                let cursor = self.scene.cursor.as_mut().unwrap();
                if let Err(error) = cursor.seek(&mut self.scene.playback, time) {
                    self.refuse(super::transport::Refusal::Seek(error));
                    return None;
                }
                assembly.quality = Quality::Finish;
            } else {
                let request = if finish {
                    Choice::Quality(Quality::Finish)
                } else {
                    choice.unwrap()
                };
                match assembly.build(
                    ui.ctx(),
                    &self.renderer,
                    &mut self.buttons,
                    &self.mounting,
                    time,
                    request,
                ) {
                    Ok(mut scene) => {
                        if let Some(router) =
                            self.inspection.as_ref().and_then(|i| i.router.as_ref())
                        {
                            router.bind_camera(
                                &mut scene.overlays.as_mut().unwrap().view,
                                &mut self.buttons,
                            );
                            self.buttons
                                .reframe(ui, &mut scene, &self.renderer, &self.mounting);
                        }
                        self.scene = scene;
                    }
                    Err(error) => {
                        self.refuse(super::transport::Refusal::Seek(error));
                        return None;
                    }
                }
            }
            if let Some(info) = &mut self.inspection {
                info.edits += 1;
                if finish {
                    assembly.display = Display::Stock;
                    self.legend.set_visible_planes(false);
                    info.inspect_finish();
                    if self.scene.cursor.as_ref().unwrap().paused() {
                        info.panel.reveal_warning(assembly.message.rect);
                    }
                }
            }
            self.transport.drain = false;
            self.transport.clock = Default::default();
            self.transport
                .clock
                .pause(self.scene.cursor.as_ref().unwrap());
            self.requested = None;
            self.describe();
            ui.ctx().request_repaint();
            return None;
        }
        Some(view)
    }

    /// Probe telemetry. Reuse the same six projected points as the camera tests.
    pub fn live_metrics(&self) -> Vec<f64> {
        let a = self.assembly.as_ref().unwrap();
        let mut out = self.range();
        if out.len() != 49 {
            return Vec::new();
        }
        let camera = self.camera();
        out.extend_from_slice(&camera[16..22]);
        let samples = camera[27..].chunks_exact(3);
        for point in samples.clone() {
            out.extend_from_slice(&point[..2]);
        }
        for b in self
            .buttons
            .display_boxes()
            .into_iter()
            .chain([a.last.boxes[2], a.last.boxes[5]].map(|r| r.unwrap_or(Rect::NOTHING)))
        {
            out.extend(if b.is_positive() {
                [b.left(), b.top(), b.width(), b.height()].map(f64::from)
            } else {
                [-1.; 4]
            });
        }
        let [nx, ny] = self.scene.playback.grid().cells;
        let q = match a.quality {
            Quality::Standard => 0.,
            Quality::Detail => 1.,
            Quality::Finish => 2.,
        };
        let cursor = self.scene.cursor.as_ref().unwrap();
        out.extend([
            a.last.focus as f64,
            q,
            f64::from(a.region.is_some()),
            nx as f64,
            ny as f64,
            f64::from(cursor.paused()),
            f64::from(self.playing()),
        ]);
        out.extend(samples.map(|p| p[2]));
        out.extend(cursor.contact().map_or([-1., -1.], |h| [h.fraction, h.gap]));
        let b = a.message.rect;
        out.extend([b.left(), b.top(), b.width(), b.height()].map(f64::from));
        out
    }
}
