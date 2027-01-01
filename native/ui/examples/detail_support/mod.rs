//! Real region states from the portable app. No images, heights, colors,
//! polygon coordinates or safety decisions are supplied to the Rust renderer.
mod overlays;
mod pause;
mod readouts;
#[allow(dead_code)]
pub mod timeline;
use egui::{Color32, Context, LayerId, Rect};
use egui_wgpu::RenderState;
use oficina_parity::cam::{
    assembly_region::Region,
    detail_seek::{DetailSeek, Kind},
    region_grid::{detail_grid, Band, Stage},
    region_playback::{Cut, DetailPlayback, Profile},
    region_seed::{seed_detail, SeedParams},
};
use oficina_parity::render::guides::{Rotation, Stock};
use oficina_ui::render::detail::{DetailLayer, DetailView};
pub use overlays::fonts;

#[path = "../shared/rotation.rs"]
mod rotation;
use rotation::host_trig;

pub struct Scene {
    cursor: Option<DetailSeek>,
    pub report: readouts::Report,
    pub layer: DetailLayer,
    pub playback: DetailPlayback,
    contact: Option<[f64; 6]>,
    overlays: Option<overlays::Overlays>,
}

impl Scene {
    pub fn prepare(ctx: &Context, renderer: &RenderState, input: &[f64]) -> Self {
        let [route, w, d, z, mx, my, top, bottom_margin, upper, x0, x1, y0, y1, width, height, yaw, pitch, roll, pan_x, pan_y, zoom, diameter, parallel_step, ref spans @ ..] =
            *input
        else {
            panic!("incomplete region fixture")
        };
        let region = Region {
            id: "i1",
            bounds: [x0, x1, y0, y1],
        };
        let block = Stock {
            size: [w, d, z],
            margin: [mx, my],
            top,
            bottom: -z - bottom_margin,
        };
        let stage = Stage {
            section_width: diameter,
            parallel_step: (parallel_step > 0.).then_some(parallel_step),
            band: Band::None,
        };
        let grid = detail_grid(block.size, block.margin, &region, &[stage]).unwrap();
        let seed = seed_detail(
            &grid,
            block.size,
            SeedParams {
                top,
                stock_top: None,
                bottom_margin,
                allowance: 0.,
                envelope: None,
                rest: None,
            },
        )
        .unwrap();
        let top_bound = seed.max_initial_height;
        let mut playback = DetailPlayback::new(grid, seed).unwrap();
        let gpu = match route {
            0. => false,
            1. | 2. | 3. | 4. => true,
            _ => panic!("invalid renderer"),
        };
        let (duration, spans) = spans.split_at(usize::from(route >= 3.));
        let (mounting, spans) = spans.split_at(if route >= 2. { 17 } else { 0 });
        let mut contact = None;
        let mut cursor = None;
        if gpu {
            if route == 4. {
                let mut live = pause::decode(top_bound, diameter / 2., spans);
                live.seek(&mut playback, duration[0]).unwrap();
                contact = pause::paused(&live);
                assert!(contact.is_some());
                cursor = Some(live);
            } else if parallel_step > 0. {
                contact = Some(pause::until_hit(
                    &mut playback,
                    top_bound,
                    diameter / 2.,
                    spans,
                ));
            } else {
                assert!(spans.is_empty());
            }
        } else {
            assert_eq!(spans.len() % 6, 0);
            for s in spans.chunks_exact(6) {
                playback
                    .cut(Cut {
                        from: [s[0], s[1], s[2]],
                        to: [s[3], s[4], s[5]],
                        profile: if parallel_step > 0. {
                            Profile::Ball
                        } else {
                            Profile::Flat
                        },
                        radius: diameter / 2.,
                    })
                    .unwrap();
            }
        }
        let report = if route == 3. {
            readouts::Report::record(
                &mut playback,
                [duration[0], top_bound, diameter / 2.],
                mounting[9..12].try_into().unwrap(),
                spans,
                contact,
            )
        } else {
            readouts::Report::default()
        };
        let view = DetailView {
            machine_bounds: None,
            block,
            region: region.bounds,
            holder_extent: 0.,
            upper,
            viewport: [width, height],
            pan: [pan_x, pan_y],
            zoom,
            rotation: Rotation::from_angles(yaw, pitch, roll, host_trig),
        };
        let mut scene = Self::from_stock(
            ctx,
            gpu.then_some(renderer),
            view,
            playback,
            (route >= 2.).then_some((mounting, parallel_step > 0.)),
            contact,
        );
        scene.cursor = cursor;
        scene.report = report;
        scene
    }

    /// Adopt a matching XYZ ball D4 stock and cursor at their current time.
    /// No seek, reset or collision acknowledgement. The player owns readouts.
    pub fn new_live(
        ctx: &Context,
        renderer: &RenderState,
        view: DetailView,
        playback: DetailPlayback,
        cursor: DetailSeek,
        mounting: &[f64; 17],
    ) -> Self {
        let tip = cursor.position();
        let mut pose = *mounting;
        pose[9..12].copy_from_slice(&tip);
        let label = match cursor.kind() {
            Kind::Ready => "Ponta da fresa",
            Kind::Plunge if tip[2] >= view.block.top => "Deslocamento",
            Kind::Plunge => "G1 · entrada",
            Kind::Dwell | Kind::Cut => "G1 · corte",
        };
        let mut scene = Self::from_stock(
            ctx,
            Some(renderer),
            view,
            playback,
            Some((&pose, true)),
            pause::paused(&cursor),
        );
        let overlay = scene.overlays.as_mut().unwrap();
        overlay.label = label;
        overlay.set_near(cursor.contact().is_some_and(|hit| !hit.collision));
        scene.cursor = Some(cursor);
        scene
    }

    fn from_stock(
        ctx: &Context,
        renderer: Option<&RenderState>,
        view: DetailView,
        playback: DetailPlayback,
        tool: Option<(&[f64], bool)>,
        contact: Option<[f64; 6]>,
    ) -> Self {
        let layer = DetailLayer::prepare(ctx, &view, &playback, renderer).unwrap();
        let overlays =
            tool.map(|(mounting, ball)| overlays::Overlays::new(view, mounting, contact, ball));
        Self {
            cursor: None,
            report: readouts::Report::default(),
            overlays,
            layer,
            playback,
            contact,
        }
    }

    pub fn paint(&self, ctx: &Context) {
        self.paint_geometry(ctx, true);
        self.paint_contact(
            &ctx.layer_painter(LayerId::background()),
            ctx.content_rect(),
        );
    }
    fn paint_geometry(&self, ctx: &Context, show_planes: bool) {
        let rect = Rect::from_min_size(egui::Pos2::ZERO, ctx.content_rect().size());
        self.paint_geometry_in(ctx, rect, show_planes);
    }
    fn paint_geometry_in(&self, ctx: &Context, rect: Rect, show_planes: bool) {
        let paint = ctx
            .layer_painter(LayerId::background())
            .with_clip_rect(rect);
        self.paint_stock(&paint, rect);
        if let Some(layer) = &self.overlays {
            layer.paint(&paint, rect.min, show_planes);
        }
    }
    fn paint_stock(&self, paint: &egui::Painter, rect: Rect) {
        paint.rect_filled(rect, 0., Color32::BLACK);
        self.layer.paint(paint, rect);
    }
    fn paint_contact(&self, paint: &egui::Painter, rect: Rect) {
        if let Some(text) = &self.report.message {
            use oficina_ui::render::contact::{paint as collision, paint_near};
            let banner = if self
                .cursor
                .as_ref()
                .is_some_and(|c| c.contact().is_some_and(|e| !e.collision))
            {
                paint_near
            } else {
                collision
            };
            let bounds = banner(&paint.with_clip_rect(rect), rect, text);
            self.report.rect.set(Some(bounds));
        }
    }
    pub fn overlays(&self) -> Vec<f64> {
        self.overlays
            .as_ref()
            .map_or_else(Vec::new, overlays::Overlays::trace)
    }

    pub fn trace(&self) -> Vec<f64> {
        if let Some(contact) = self.contact {
            return contact.to_vec();
        }
        let mut words = Vec::new();
        for fill in self.layer.fills() {
            for p in fill.points() {
                words.extend_from_slice(&p[..2]);
            }
            let [r, g, b] = fill.color;
            words.push(u32::from_be_bytes([0, r, g, b]) as f64);
        }
        words
    }

    pub fn metrics(&self) -> Vec<f64> {
        let s = self.playback.material();
        let mut metrics = vec![
            s.removed(),
            s.revision() as f64,
            self.layer.fills().len() as f64,
        ];
        if let Some(a) = self.layer.stats() {
            metrics.extend([a.tiles, a.vertices, a.triangles, a.gpu_bytes].map(|n| n as f64));
        }
        metrics
    }
}
