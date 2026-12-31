//! Real region states from the portable app. No images, heights, colors,
//! polygon coordinates or safety decisions are supplied to the Rust renderer.
use egui::{Color32, Context, LayerId, Rect};
use oficina_parity::cam::{
    assembly_region::Region,
    region_grid::{detail_grid, Band, Stage},
    region_playback::{Cut, DetailPlayback, Profile},
    region_seed::{seed_detail, SeedParams},
};
use oficina_parity::render::guides::{Rotation, Stock};
use oficina_ui::render::detail::{DetailLayer, DetailView};

#[path = "../shared/rotation.rs"]
mod rotation;
use rotation::host_trig;

pub struct Scene {
    pub layer: DetailLayer,
    pub playback: DetailPlayback,
}

impl Scene {
    pub fn prepare(ctx: &Context, input: &[f64]) -> Self {
        let [w, d, z, mx, my, top, bottom_margin, upper, x0, x1, y0, y1, width, height, yaw, pitch, roll, pan_x, pan_y, zoom, diameter, parallel_step, ref spans @ ..] =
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
        let mut playback = DetailPlayback::new(grid, seed).unwrap();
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
        let view = DetailView {
            block,
            region: region.bounds,
            upper,
            viewport: [width, height],
            pan: [pan_x, pan_y],
            zoom,
            rotation: Rotation::from_angles(yaw, pitch, roll, host_trig),
        };
        let layer = DetailLayer::prepare(ctx, &view, &playback).unwrap();
        Self { layer, playback }
    }

    pub fn paint(&self, ctx: &Context) {
        let rect = Rect::from_min_size(egui::Pos2::ZERO, ctx.content_rect().size());
        let paint = ctx.layer_painter(LayerId::background());
        paint.rect_filled(rect, 0., Color32::BLACK);
        self.layer.paint(&paint, rect);
    }

    pub fn trace(&self) -> Vec<f64> {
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

    pub fn metrics(&self) -> [f64; 3] {
        let s = self.playback.material();
        [
            s.removed(),
            s.revision() as f64,
            self.layer.fills().len() as f64,
        ]
    }
}
