//! Real wgpu textures sampled in the same egui frame as the controls.
//! The command supplies all segments. The fixture supplies only projection,
//! unmodified original triangles, selection and pass styles. No reference PNG.
#[path = "../scene_support/layers.rs"]
mod layers;
use super::framing::{Projected, Setup};
use egui::{pos2, vec2, Color32, Rect, TextureHandle, TextureId, Ui};
use egui_wgpu::RenderState;
use oficina_parity::render::path_preview::{pack, Preview};
use oficina_ui::render::paths::{draw_paths, PathDraw};
use oficina_ui::render::{
    annotations::{Annotations, Labels},
    background::gradient,
    guides::Guides,
};
use wgpu::*;

pub struct Canvas {
    state: RenderState,
    size: [u32; 2],
    rect: Rect,
    background: TextureHandle,
    model: TextureId,
    paths: Option<TextureId>,
    draws: Vec<PathDraw>,
    projection: Option<Projected>,
}

fn surface(state: &RenderState, [width, height]: [u32; 2]) -> TextureView {
    state
        .device
        .create_texture(&TextureDescriptor {
            label: Some("inspector preview layer"),
            size: Extent3d {
                width,
                height,
                depth_or_array_layers: 1,
            },
            format: TextureFormat::Rgba8Unorm,
            dimension: TextureDimension::D2,
            mip_level_count: 1,
            sample_count: 1,
            usage: TextureUsages::RENDER_ATTACHMENT | TextureUsages::TEXTURE_BINDING,
            view_formats: &[],
        })
        .create_view(&Default::default())
}

fn register(state: &RenderState, layer: &TextureView) -> TextureId {
    state
        .renderer
        .write()
        .register_native_texture(&state.device, layer, FilterMode::Nearest)
}

impl Canvas {
    pub fn new(ctx: &egui::Context, state: RenderState, mut data: &[u8]) -> Result<Self, String> {
        if data.len() < 20 {
            return Err("missing viewport".into());
        }
        let [x, y, w, h, len] = layers::floats::<5>(&mut data);
        if !(1.0..=4096.).contains(&w) || !(1.0..=4096.).contains(&h) || len as usize > data.len() {
            return Err("invalid viewport dimensions".into());
        }
        let size = [w as u32, h as u32];
        let (model_input, mut header) = data.split_at(len as usize);
        let mut draws = layers::path_headers(&mut header)?;
        let projection = if header.is_empty() {
            None
        } else {
            let annotate = header.len() == 22 * 8;
            if annotate {
                let (args, origin) = header.split_at(19 * 8);
                if origin.iter().any(|&b| b != 0) {
                    return Err("only the XYZ origin is supported".into());
                }
                header = args;
            }
            let setup = Setup::read(header)?;
            if setup.viewport.map(|v| v.round() as u32) != size || model_input.len() < 76 {
                return Err("inconsistent guide frame".into());
            }
            let frame = setup.frame(4.)?;
            let lines = Guides::xyz(&setup.stock, &frame);
            let mut p = Projected {
                setup,
                lines,
                frame,
                annotate,
                annotations: None,
                model: model_input.to_vec(),
            };
            p.update(4., &mut draws)?;
            Some(p)
        };
        let model_input = projection
            .as_ref()
            .map_or(model_input, |p| p.model.as_slice());
        let view = surface(&state, size);
        let mut encoder = state.device.create_command_encoder(&Default::default());
        layers::model(&state.device, &mut encoder, &view, size, model_input)?;
        state.queue.submit([encoder.finish()]);
        let model = register(&state, &view);
        let background =
            ctx.load_texture("viewport", gradient(size), egui::TextureOptions::NEAREST);
        Ok(Self {
            state,
            size,
            rect: Rect::from_min_size(pos2(x, y), vec2(w, h)),
            background,
            model,
            paths: None,
            draws,
            projection,
        })
    }

    /// Transfer only the original vertices, stock and camera to the live client.
    /// The captured path passes, texture and projection rows are not inputs.
    #[cfg(feature = "client")]
    pub fn into_scene(mut self) -> Result<(RenderState, Setup, Vec<f64>), String> {
        let data = self.projection.take().ok_or("missing XYZ projection")?;
        let raw = &data.model[76..];
        if raw.len() != 1152 * 84 {
            return Err("unexpected XYZ mesh".into());
        }
        let vertices = raw[..1152 * 72]
            .chunks_exact(8)
            .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
            .collect();
        Ok((self.state.clone(), data.setup, vertices))
    }

    pub fn trace(&self) -> Vec<u8> {
        self.projection
            .as_ref()
            .map(Projected::trace)
            .unwrap_or_default()
    }

    pub fn reframe(&mut self, diameter: f64) -> Result<(), String> {
        let Some(p) = &mut self.projection else {
            return Ok(());
        };
        p.update(diameter, &mut self.draws)?;
        let view = surface(&self.state, self.size);
        let mut encoder = self
            .state
            .device
            .create_command_encoder(&Default::default());
        layers::model(&self.state.device, &mut encoder, &view, self.size, &p.model)?;
        self.state.queue.submit([encoder.finish()]);
        self.state.renderer.write().free_texture(&self.model);
        self.model = register(&self.state, &view);
        Ok(())
    }

    #[cfg(feature = "inspector-project")]
    pub fn expand(
        &mut self,
        ctx: &egui::Context,
        screen_width: f32,
        d: f64,
        preview: Option<&Preview>,
    ) -> Result<(), String> {
        let width = screen_width - self.rect.left();
        if !(1.0..=4096.).contains(&width) {
            return Err("unexpected viewport width".into());
        }
        let projection = self.projection.as_mut().ok_or("missing projection")?;
        projection.setup.viewport[0] = width as f64;
        self.rect.max.x = screen_width;
        self.size[0] = width as u32;
        for pass in &mut self.draws {
            pass.clip_scale[0] = 2. / width;
        }
        self.background = ctx.load_texture(
            "committed viewport",
            gradient(self.size),
            egui::TextureOptions::NEAREST,
        );
        self.reframe(d)?;
        if let Some(preview) = preview {
            self.set(preview)?
        } else {
            self.clear()
        }
        Ok(())
    }

    #[cfg(feature = "inspector-project")]
    pub fn bounds(&self) -> [f32; 4] {
        [
            self.rect.left(),
            self.rect.top(),
            self.rect.width(),
            self.rect.height(),
        ]
    }

    /// tablet.css uses a grid column for the tree. The editor, tree and
    /// closed layouts have different extents even with the same camera.
    #[cfg(feature = "inspector-save")]
    pub fn project_panel(
        &mut self,
        ctx: &egui::Context,
        left: f32,
        d: f64,
        preview: &Preview,
    ) -> Result<(), String> {
        if self.rect.left() == left {
            return Ok(());
        }
        let right = self.rect.right();
        self.rect.min.x = left;
        self.expand(ctx, right, d, Some(preview))
    }

    #[cfg(feature = "inspector-reopen")]
    pub fn reopened_view(
        &mut self,
        ctx: &egui::Context,
        left: f32,
        diameter: f64,
        preview: Option<&Preview>,
    ) -> Result<(), String> {
        self.rect.min.x = left;
        // The classic toolbar's line box is fractional. The underlying
        // render buffer still uses the integer size supplied by the host.
        if left == 260. {
            self.rect.min.y = 188.296875;
        }
        self.expand(ctx, ctx.content_rect().right(), diameter, preview)
    }

    pub fn clear(&mut self) {
        if let Some(id) = self.paths.take() {
            self.state.renderer.write().free_texture(&id);
        }
    }

    pub fn set(&mut self, preview: &Preview) -> Result<(), String> {
        self.clear();
        let packed = pack(preview)?;
        for draw in &self.draws {
            let len = preview
                .segments
                .iter()
                .filter(|(_, s)| s.category as u32 + 1 == draw.stencil_ref)
                .count();
            if len != draw.instances as usize {
                return Err("outside captured pass layout".into());
            }
        }
        let state = &self.state;
        let view = surface(state, self.size);
        let mut encoder = state.device.create_command_encoder(&Default::default());
        draw_paths(
            &state.device,
            &mut encoder,
            &view,
            self.size,
            &packed,
            &self.draws,
        )?;
        state.queue.submit([encoder.finish()]);
        self.paths = Some(register(state, &view));
        Ok(())
    }

    pub fn show(&mut self, ui: &Ui) {
        let paint = ui.painter_at(self.rect);
        let normal = Rect::from_min_max(pos2(0., 0.), pos2(1., 1.));
        let inverted = Rect::from_min_max(pos2(0., 1.), pos2(1., 0.));
        paint.image(self.background.id(), self.rect, normal, Color32::WHITE);
        if let Some(p) = &self.projection {
            for line in &p.lines.grid {
                line.paint(&paint, self.rect.min)
            }
        }
        paint.image(self.model, self.rect, inverted, Color32::WHITE);
        if let Some(p) = &self.projection {
            for line in &p.lines.edges {
                line.paint(&paint, self.rect.min)
            }
        }
        if let Some(id) = self.paths {
            paint.image(id, self.rect, inverted, Color32::WHITE);
        }
        if let Some(p) = self.projection.as_mut().filter(|v| v.annotate) {
            // Measured pt-BR, mm, G54 only. Host translation remains pending.
            let [lower, upper] = p.setup.limits;
            let heights = [upper, lower, p.setup.safe];
            let names = std::array::from_fn::<_, 3, _>(|i| {
                let z = if heights[i].abs() < 0.0005 {
                    0.
                } else {
                    heights[i]
                };
                format!("{} · G54 Z{z:.3}", ["Superior", "Inferior", "Segurança"][i])
            });
            let labels = Labels {
                heights: names.each_ref().map(String::as_str),
                origin: "G54 · ZERO",
            };
            let layer = Annotations::xyz(
                &paint,
                &p.frame,
                &p.setup.stock,
                p.setup.viewport,
                heights,
                labels,
            );
            layer.paint(&paint, self.rect.min);
            p.annotations = Some(layer);
        }
    }
}

impl Drop for Canvas {
    fn drop(&mut self) {
        self.clear();
        self.state.renderer.write().free_texture(&self.model);
    }
}

// The camera is derived from the viewport and cutter, not read from the
// expected projection. Compare every XY coefficient after converting to f32.
#[cfg(all(test, target_os = "windows"))]
#[test]
fn initial_projection_matches_both_path_passes_and_model() {
    use std::{fs, path::Path};
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
    for mode in ["classic", "landscape", "portrait"] {
        let file = format!("{mode}.view");
        let actual = fs::read(root.join("default-check").join(&file)).unwrap();
        let expected = fs::read(root.join("default-projection/reference").join(file)).unwrap();
        let mut data = actual.as_slice();
        let [_, _, _, _, len] = layers::floats::<5>(&mut data);
        assert_eq!(actual[..20], expected[..20]);
        let (model, mut headers) = data.split_at(len as usize);
        let mut draws = layers::path_headers(&mut headers).unwrap();
        assert_eq!(headers.len(), 22 * 8);
        assert!(model[..32].iter().all(|b| *b == 0));
        assert_eq!(draws.len(), 2);
        assert!(draws
            .iter()
            .all(|d| d.row_x == [0.; 4] && d.row_y == [0.; 4]));
        let setup = Setup::read(&headers[..19 * 8]).unwrap();
        let frame = setup.frame(4.).unwrap();
        let lines = Guides::xyz(&setup.stock, &frame);
        let mut projection = Projected {
            setup,
            lines,
            frame,
            annotate: true,
            annotations: None,
            model: model.to_vec(),
        };
        projection.update(4., &mut draws).unwrap();
        let (expected_model, mut raw) = expected[20..].split_at(len as usize);
        let passes = layers::path_headers(&mut raw).unwrap();
        assert!(raw.is_empty());
        assert_eq!(
            &projection.model[..32],
            &expected_model[..32],
            "{mode} model xy"
        );
        assert!(projection.model == expected_model, "{mode} model");
        assert_eq!(draws.len(), passes.len());
        for (got, want) in draws.iter().zip(passes) {
            assert_eq!(
                got.row_x.map(f32::to_bits),
                want.row_x.map(f32::to_bits),
                "{mode} x"
            );
            assert_eq!(
                got.row_y.map(f32::to_bits),
                want.row_y.map(f32::to_bits),
                "{mode} y"
            );
            assert_eq!(
                (got.instances, got.offset, got.stencil_ref),
                (want.instances, want.offset, want.stencil_ref)
            );
            assert_eq!(
                (got.clip_scale, got.width, got.color),
                (want.clip_scale, want.width, want.color)
            );
        }
    }
}
