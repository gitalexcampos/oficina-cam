//! Transparent XYZ simulation path layer shared by native and WASM hosts.
//! The caller supplies the current viewport and the sampled simulation motions.

use super::paths::{draw_paths, PathDraw};
use egui::{pos2, Color32, Painter, Rect, TextureId};
use egui_wgpu::RenderState;
use oficina_parity::render::{
    guides::Frame,
    path_preview::{pack, Preview},
};
use wgpu::{
    Extent3d, FilterMode, TextureDescriptor, TextureDimension, TextureFormat,
    TextureFormatFeatureFlags, TextureUsages,
};

const COLOR: TextureFormat = TextureFormat::Rgba8Unorm;
const STENCIL: TextureFormat = TextureFormat::Stencil8;
const OUTPUT_USAGE: TextureUsages =
    TextureUsages::RENDER_ATTACHMENT.union(TextureUsages::TEXTURE_BINDING);

// src/ui/path-display.js, PATH_COLORS; src/ui/path-renderer.js, ordered passes.
// RGB, opacity and width in CSS pixels for travel, cut and entry.
const STYLES: [([u8; 3], f64, f32); 3] = [
    ([245, 214, 75], 0.8, 0.85),
    ([53, 214, 111], 0.94, 0.85),
    ([255, 86, 86], 0.94, 1.25),
];

struct Layer {
    id: TextureId,
    size: [u32; 2],
    rows: [[f64; 4]; 2],
}

pub struct SimulationPaths {
    state: RenderState,
    packed: Vec<u8>,
    counts: [usize; 3],
    max_coordinate: f64,
    layer: Option<Layer>,
}

impl SimulationPaths {
    pub fn new(state: &RenderState, preview: &Preview) -> Result<Self, &'static str> {
        let packed = pack(preview)?;
        let color = state.adapter.get_texture_format_features(COLOR);
        let stencil = state.adapter.get_texture_format_features(STENCIL);
        if !color.allowed_usages.contains(OUTPUT_USAGE)
            || !color.flags.contains(
                TextureFormatFeatureFlags::MULTISAMPLE_X4
                    | TextureFormatFeatureFlags::MULTISAMPLE_RESOLVE
                    | TextureFormatFeatureFlags::BLENDABLE,
            )
            || !stencil
                .allowed_usages
                .contains(TextureUsages::RENDER_ATTACHMENT)
            || !stencil
                .flags
                .contains(TextureFormatFeatureFlags::MULTISAMPLE_X4)
        {
            return Err("XYZ paths require a blendable RGBA8 resolve target and 4x stencil");
        }
        let mut counts = [0; 3];
        let mut max_coordinate = 0.0_f64;
        for (_, motion) in &preview.segments {
            counts[motion.category as usize] += 1;
            for value in motion.start.into_iter().chain(motion.end) {
                max_coordinate = max_coordinate.max(value.abs());
            }
        }
        Ok(Self {
            state: state.clone(),
            packed,
            counts,
            max_coordinate,
            layer: None,
        })
    }

    pub fn packed(&self) -> &[u8] {
        &self.packed
    }

    /// Segment counts in the order of the draw passes: travel, cut and entry.
    pub fn counts(&self) -> [usize; 3] {
        self.counts
    }

    pub fn paint(&mut self, p: &Painter, rect: Rect, frame: &Frame) -> Result<(), &'static str> {
        let dims = [rect.width(), rect.height()];
        if p.pixels_per_point() != 1.0
            || ![rect.min.x, rect.min.y, dims[0], dims[1]]
                .into_iter()
                .all(f32::is_finite)
            || dims.into_iter().any(|n| n <= 0.0)
        {
            return Err("XYZ paths require a finite viewport at DPR 1");
        }
        let size = dims.map(|n| n.round() as u32);
        let limit = self.state.device.limits().max_texture_dimension_2d;
        if size.into_iter().any(|n| n == 0 || n > limit)
            || u64::from(size[0]) * u64::from(size[1]) > 6_000_000
        {
            return Err("XYZ paths viewport exceeds the supported framebuffer bounds");
        }
        let rows = projection_rows(frame, self.max_coordinate)?;
        if !self
            .layer
            .as_ref()
            .is_some_and(|layer| layer.size == size && layer.rows == rows)
        {
            let new = self.render(size, rows)?;
            if let Some(old) = self.layer.replace(new) {
                self.state.renderer.write().free_texture(&old.id);
            }
        }
        let layer = self.layer.as_ref().expect("path texture rendered");
        // paths.wgsl matches WebGL's framebuffer origin.
        let uv = Rect::from_min_max(pos2(0., 1.), pos2(1., 0.));
        p.image(layer.id, rect, uv, Color32::WHITE);
        Ok(())
    }

    fn render(&self, size: [u32; 2], rows: [[f64; 4]; 2]) -> Result<Layer, &'static str> {
        let device = &self.state.device;
        let [width, height] = size;
        let target = device.create_texture(&TextureDescriptor {
            label: Some("XYZ simulation path resolve target"),
            size: Extent3d {
                width,
                height,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: TextureDimension::D2,
            format: COLOR,
            usage: OUTPUT_USAGE,
            view_formats: &[],
        });
        let view = target.create_view(&Default::default());
        let [x, y] = rows.map(|row| row.map(|v| v as f32));
        let clip_scale = [2. / width as f32, -2. / height as f32];
        let mut draws = Vec::with_capacity(STYLES.len());
        let mut offset = 32;
        for (i, ((rgb, alpha, width), count)) in STYLES.into_iter().zip(self.counts).enumerate() {
            if count == 0 {
                continue;
            }
            let [r, g, b] = rgb.map(|v| (f64::from(v) * alpha / 255.) as f32);
            draws.push(PathDraw {
                row_x: x,
                row_y: y,
                clip_scale,
                width,
                color: [r, g, b, alpha as f32],
                offset,
                instances: count as u32,
                stencil_ref: i as u32 + 1,
            });
            offset += count as u64 * 24;
        }
        let mut encoder = device.create_command_encoder(&Default::default());
        draw_paths(device, &mut encoder, &view, size, &self.packed, &draws)?;
        self.state.queue.submit([encoder.finish()]);
        let id =
            self.state
                .renderer
                .write()
                .register_native_texture(device, &view, FilterMode::Nearest);
        Ok(Layer { id, size, rows })
    }
}

impl Drop for SimulationPaths {
    fn drop(&mut self) {
        if let Some(layer) = self.layer.take() {
            self.state.renderer.write().free_texture(&layer.id);
        }
    }
}

/// The ordinary affine XYZ viewport test from src/ui/path-renderer.js.
fn projection_rows(frame: &Frame, max_coordinate: f64) -> Result<[[f64; 4]; 2], &'static str> {
    let rows = frame.rows();
    let [a, b] = rows;
    let length = |r: [f64; 4]| r[0].hypot(r[1]).hypot(r[2]);
    let s = length(a);
    let t = length(b);
    let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let check = frame.project([2., -3., 5.]);
    if !rows.into_iter().flatten().all(f64::is_finite)
        || s <= 0.0
        || (s - t).abs() > s * 1e-6
        || dot.abs() > s * s * 1e-6
        || !rows
            .iter()
            .zip(check)
            .all(|(r, p)| (2. * r[0] - 3. * r[1] + 5. * r[2] + r[3] - p).abs() < 1e-5)
        || max_coordinate * s + a[3].abs().max(b[3].abs()) > 200_000.
    {
        return Err("unsupported XYZ path projection");
    }
    Ok(rows)
}
