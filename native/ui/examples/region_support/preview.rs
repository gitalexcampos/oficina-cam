//! Fixed 72 mm assembly, parallel ball D4, step 1, at 18/1000 of the program.
//! Only the stock, mounted tool and XYZ annotations share this preview.
use super::controls::Controls;
use super::{overlays::Overlays, rotation::host_trig, DetailView};
use egui::{vec2, Event, Pos2, Rect, Ui};
use egui_wgpu::RenderState;
use oficina_parity::{
    cam::{assembly_region::Region, whole_grid::Quality},
    editor::{
        assembly_region::{Display, RegionView, Simulation, View},
        gestures::Projection,
        region_inspector::RegionInspector,
    },
    render::guides::{Rotation, Stock},
};
use oficina_ui::render::detail::DetailLayer;

pub(super) struct Preview {
    renderer: RenderState,
    viewport: [f64; 2],
    size: [f64; 3],
    angles: [f64; 3],
    controls: Controls,
    next: Option<oficina_parity::editor::view_preset::Preset>,
    mounting: [f64; 17],
    upper: f64,
    camera: RegionView,
    prepared: Option<Prepared>,
}

// The fixture has one immutable seek target. The material stays in the inspector.
struct Prepared {
    region: Option<Region<'static>>,
    quality: Quality,
    layer: DetailLayer,
    overlays: Overlays,
}

impl Preview {
    pub fn new(
        renderer: RenderState,
        viewport: [f64; 2],
        size: [f64; 3],
        angles: [f64; 3],
        mounting: [f64; 17],
        upper: f64,
    ) -> Self {
        assert_eq!(mounting[16], 14., "expected the fixture holder radius");
        Self {
            renderer,
            viewport,
            size,
            angles,
            controls: Controls::default(),
            next: None,
            mounting,
            upper,
            camera: RegionView {
                active: View {
                    display: Display::Stock,
                    projection: Projection {
                        zoom: 1.,
                        pan_x: 0.,
                        pan_y: 0.,
                    },
                },
                whole: None,
            },
            prepared: None,
        }
    }

    pub fn controls(&self) -> &[f64] {
        &self.controls.snapshot
    }

    pub fn show(&mut self, ui: &mut Ui, model: &RegionInspector, tablet: bool) {
        let [w, h] = self.viewport;
        let rect = Rect::from_min_size(Pos2::ZERO, vec2(w.round() as f32, h.round() as f32));
        let previous = self.prepared.as_ref().and_then(|scene| scene.region);
        let region = model.region();
        let old = match &previous {
            Some(part) => Simulation::Detail(part),
            None => Simulation::Whole,
        };
        let mut camera = self.camera.after_switch(old, region);

        // touch-gestures.js:137-141. egui already negates browser deltaY.
        // Wheel zoom is centered; only pinch gestures use an anchored pan.
        if ui.rect_contains_pointer(rect) {
            ui.input(|input| {
                for event in &input.events {
                    if let Event::MouseWheel { delta, .. } = event {
                        let zoom = &mut camera.active.projection.zoom;
                        *zoom = (*zoom * host_exp(f64::from(delta.y) * 0.001)).clamp(0.25, 20.);
                    }
                }
            });
        }

        let mut rotated = false;
        if let Some(action) = self.next.take() {
            let selected = oficina_parity::editor::view_preset::Camera {
                angles: self.angles,
                projection: camera.active.projection,
            }
            .apply(action, 0.);
            rotated = selected.angles != self.angles;
            camera.active.projection = selected.projection;
            self.angles = selected.angles;
        }
        let quality = model.quality();
        if rotated
            || previous.as_ref() != region
            || camera != self.camera
            || self.prepared.as_ref().map(|s| s.quality) != Some(quality)
        {
            let [width, depth, _] = self.size;
            let projection = camera.active.projection;
            let view = DetailView {
                block: Stock {
                    size: self.size,
                    margin: [0.; 2],
                    top: 0.,
                    bottom: model.stock().bottom(),
                },
                // In viewportBounds only the whole-block fit includes the holder.
                // The physical edges and plane vertices never include that padding.
                region: region.map_or([0., width, 0., depth], |part| part.bounds),
                holder_extent: if region.is_some() {
                    0.
                } else {
                    self.mounting[16]
                },
                upper: self.upper,
                viewport: self.viewport,
                rotation: Rotation::from_angles(
                    self.angles[0],
                    self.angles[1],
                    self.angles[2],
                    host_trig,
                ),
                pan: [projection.pan_x, projection.pan_y],
                zoom: projection.zoom,
            };
            let layer = DetailLayer::prepare(ui.ctx(), &view, model.stock(), Some(&self.renderer))
                .expect("GPU stock for the fixed plunge");
            let tip = model
                .position()
                .expect("expected the first plunge before any alert");
            self.mounting[9..12].copy_from_slice(&tip);
            let mut overlays = Overlays::new(view, &self.mounting, None, true);
            overlays.label = "G1 · entrada";
            self.prepared = Some(Prepared {
                region: region.copied(),
                quality,
                layer,
                overlays,
            });
            self.camera = camera;
        }

        let scene = self.prepared.as_ref().unwrap();
        let painter = ui.painter().with_clip_rect(rect);
        scene.layer.paint(&painter, rect);
        let before = self.controls.show_planes();
        scene.overlays.paint(&painter, rect.min, before);
        let css = Rect::from_min_size(Pos2::ZERO, vec2(w as f32, h as f32));
        self.next = self.controls.show(ui, css, tablet, self.size);
        if self.next.is_some() || before != self.controls.show_planes() {
            ui.ctx().request_repaint();
        }
    }

    /// Current pan and zoom, then the six projected points in detail-camera.cjs order.
    pub fn metrics(&self) -> Vec<f64> {
        let scene = self.prepared.as_ref().expect("draw the preview first");
        let view = &scene.overlays.view;
        let frame = view.camera().expect("valid preview projection");
        let [w, d, _] = view.block.size;
        let mut values = vec![view.pan[0], view.pan[1], view.zoom];
        for point in [
            [self.mounting[9], self.mounting[10], self.mounting[11]],
            [0.; 3],
            [w, 0., 0.],
            [0., d, 0.],
            [w, d, 0.],
            [w / 2., d / 2., view.block.bottom],
        ] {
            values.extend(frame.project(point));
        }
        values
    }
}

#[cfg(target_arch = "wasm32")]
fn host_exp(value: f64) -> f64 {
    use wasm_bindgen::prelude::wasm_bindgen;
    #[wasm_bindgen]
    extern "C" {
        #[wasm_bindgen(js_namespace = Math)]
        fn exp(x: f64) -> f64;
    }
    exp(value)
}

#[cfg(not(target_arch = "wasm32"))]
fn host_exp(value: f64) -> f64 {
    value.exp()
}
