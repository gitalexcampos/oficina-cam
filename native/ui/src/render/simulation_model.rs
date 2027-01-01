//! Paused XYZ simulation, ordinary STL view without face selection.
//! The caller supplies the same frame as the path layer. Stock appearance,
//! playback state and the original CAM triangles remain outside this layer.

use super::{
    machine::{MachinePass, MachineScene},
    model::{clip_depth, draw_model_with_machine, ModelView},
};
use egui::{pos2, Color32, Painter, Rect, TextureId};
use egui_wgpu::RenderState;
use oficina_parity::render::{
    display_mesh::{model_reach_flags, model_renderer_mesh, DisplayMesh},
    guides::Frame,
};
use wgpu::{
    Extent3d, FilterMode, TextureDescriptor, TextureDimension, TextureFormat,
    TextureFormatFeatureFlags, TextureUsages,
};

const COLOR: TextureFormat = TextureFormat::Rgba8Unorm;
const OUTPUT_USAGE: TextureUsages =
    TextureUsages::RENDER_ATTACHMENT.union(TextureUsages::TEXTURE_BINDING);

struct Layer {
    id: TextureId,
    size: [u32; 2],
    camera: ModelView,
    machine_rows: Option<[[f32; 4]; 3]>,
    machine_draws: Vec<f64>,
}

pub struct SimulationModel {
    state: RenderState,
    mesh: DisplayMesh,
    flags: Vec<f32>,
    layer: Option<Layer>,
    selection_changed: bool,
}

impl SimulationModel {
    /// Nine f64 coordinates per triangle, already oriented by the active assembly.
    /// Preserve model.triangles order and winding (app.js:2723–2730).
    pub fn new(state: &RenderState, positions: &[f64]) -> Result<Self, &'static str> {
        let (triangles, tail) = positions.as_chunks::<9>();
        if triangles.is_empty() || !tail.is_empty() {
            return Err("expected complete XYZ model triangles");
        }
        let count = positions.len() / 3;
        if count > u32::MAX as usize || count as u64 * 24 > state.device.limits().max_buffer_size {
            return Err("XYZ model exceeds the device vertex buffer limit");
        }
        let color = state.adapter.get_texture_format_features(COLOR);
        let depth = state
            .adapter
            .get_texture_format_features(TextureFormat::Depth24Plus);
        let msaa = TextureFormatFeatureFlags::MULTISAMPLE_X4;
        if !color.allowed_usages.contains(OUTPUT_USAGE)
            || !color
                .flags
                .contains(msaa | TextureFormatFeatureFlags::MULTISAMPLE_RESOLVE)
            || !depth
                .allowed_usages
                .contains(TextureUsages::RENDER_ATTACHMENT)
            || !depth.flags.contains(msaa)
        {
            return Err("XYZ model requires a 4x RGBA8 resolve target and depth buffer");
        }
        let mesh = model_renderer_mesh(triangles, 45.)?;
        if !mesh.vertices.iter().flatten().all(|v| v.is_finite()) {
            return Err("non-finite XYZ model vertex or normal");
        }
        Ok(Self {
            state: state.clone(),
            mesh,
            flags: model_reach_flags(triangles.len(), &[], &[], None),
            layer: None,
            selection_changed: false,
        })
    }

    /// The geometry service returns face IDs in the original mesh order.
    /// Changing the mask invalidates the cached texture even at a fixed camera.
    pub(crate) fn select_faces(&mut self, faces: &[usize]) {
        self.flags = model_reach_flags(self.mesh.vertices.len() / 3, faces, &[], None);
        self.selection_changed = true;
    }

    /// The modelRendererMesh vertex buffer alone, XYZ and normal as f32 LE.
    pub fn packed(&self) -> Vec<u8> {
        self.mesh
            .vertices
            .iter()
            .flatten()
            .flat_map(|v| v.to_le_bytes())
            .collect()
    }

    /// Match getStats().triangles, vertices and gpuBytes, including the flag buffer.
    pub fn counts(&self) -> [usize; 3] {
        let vertices = self.mesh.vertices.len();
        [vertices / 3, vertices, vertices * (24 + 4)]
    }

    /// Last submitted WebGL-equivalent uniforms: X, Y, Z, light, view, highlightAll.
    pub fn projection(&self) -> Option<[f32; 19]> {
        let camera = &self.layer.as_ref()?.camera;
        let mut values = [0.; 19];
        values[..12].copy_from_slice(camera.rows.as_flattened());
        values[12..15].copy_from_slice(&camera.light);
        values[15..18].copy_from_slice(&camera.view);
        values[18] = if camera.highlight_all { 1. } else { 0. };
        Some(values)
    }

    pub fn machine_rows(&self) -> Option<[[f32; 4]; 3]> {
        self.layer.as_ref()?.machine_rows
    }

    pub fn machine_draws(&self) -> Vec<f64> {
        self.layer
            .as_ref()
            .map_or_else(Vec::new, |layer| layer.machine_draws.clone())
    }

    pub fn paint(&mut self, p: &Painter, rect: Rect, frame: &Frame) -> Result<(), &'static str> {
        self.paint_with_machine(p, rect, frame, None)
    }

    pub fn paint_with_machine(
        &mut self,
        p: &Painter,
        rect: Rect,
        frame: &Frame,
        scene: Option<&MachineScene<'_>>,
    ) -> Result<(), &'static str> {
        let viewport = [f64::from(rect.width()), f64::from(rect.height())];
        if p.pixels_per_point() != 1.0 || !rect.is_finite() || !rect.is_positive() {
            return Err("XYZ model requires a finite viewport at DPR 1");
        }
        let [w, h] = viewport;
        // model-renderer.js infers the ratio from the rounded main canvas.
        let ratio = (w.round() / w).max(h.round() / h).clamp(0.5, 2.);
        let scale = ratio.min((6_000_000. / (w * h)).sqrt());
        let size = viewport.map(|v| (v * scale).round().max(1.) as u32);
        let limit = self.state.device.limits().max_texture_dimension_2d;
        if size.into_iter().any(|n| n > limit) {
            return Err("XYZ model exceeds the device texture dimensions");
        }
        let bounds = scene.map_or(&[][..], |scene| scene.frame.bounds.as_slice());
        let depth = clip_depth(frame, self.mesh.min, self.mesh.max, bounds)?;
        let camera = model_view(frame, viewport, depth)?;
        // An unchanged projection does not imply an unchanged moving machine, tool or alert.
        if self.selection_changed
            || scene.is_some()
            || !self.layer.as_ref().is_some_and(|layer| {
                layer.machine_rows.is_none()
                    && layer.size == size
                    && layer.camera.rows == camera.rows
                    && layer.camera.light == camera.light
                    && layer.camera.view == camera.view
            })
        {
            let [middle, span] = depth;
            let machine = scene
                .map(|scene| {
                    MachinePass::new(&self.state.device, frame, viewport, middle, span, scene)
                })
                .transpose()?;
            let next = self.render(size, camera, machine.as_ref())?;
            self.selection_changed = false;
            if let Some(old) = self.layer.replace(next) {
                self.state.renderer.write().free_texture(&old.id);
            }
        }
        let layer = self.layer.as_ref().expect("model texture rendered");
        // model.wgsl uses WebGL's bottom-up framebuffer convention.
        let uv = Rect::from_min_max(pos2(0., 1.), pos2(1., 0.));
        p.image(layer.id, rect, uv, Color32::WHITE);
        Ok(())
    }

    fn render(
        &self,
        size: [u32; 2],
        camera: ModelView,
        machine: Option<&MachinePass>,
    ) -> Result<Layer, &'static str> {
        let device = &self.state.device;
        let target = device.create_texture(&TextureDescriptor {
            label: Some("XYZ simulation model resolve target"),
            size: Extent3d {
                width: size[0],
                height: size[1],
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
        let mut encoder = device.create_command_encoder(&Default::default());
        draw_model_with_machine(
            device,
            &mut encoder,
            &view,
            size,
            &self.mesh,
            &self.flags,
            (&camera, machine),
        )?;
        self.state.queue.submit([encoder.finish()]);
        let id =
            self.state
                .renderer
                .write()
                .register_native_texture(device, &view, FilterMode::Nearest);
        Ok(Layer {
            id,
            size,
            camera,
            machine_rows: machine.map(MachinePass::rows),
            machine_draws: machine.map_or_else(Vec::new, MachinePass::draws),
        })
    }
}

impl Drop for SimulationModel {
    fn drop(&mut self) {
        if let Some(layer) = self.layer.take() {
            self.state.renderer.write().free_texture(&layer.id);
        }
    }
}

/// src/ui/model-renderer.js, draw(). Clip and machine share the same depth interval.
fn model_view(
    frame: &Frame,
    [w, h]: [f64; 2],
    [middle, span]: [f64; 2],
) -> Result<ModelView, &'static str> {
    let [[xx, xy, xz, ox], [yx, yy, yz, oy]] = frame.rows();
    let oz = frame.project([0.; 3])[2];
    let view = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|axis| frame.project(axis)[2] - oz);
    let rows = [
        [2. * xx / w, 2. * xy / w, 2. * xz / w, 2. * ox / w - 1.],
        [-2. * yx / h, -2. * yy / h, -2. * yz / h, 1. - 2. * oy / h],
        [
            -view[0] / span,
            -view[1] / span,
            -view[2] / span,
            (middle - oz) / span,
        ],
    ]
    .map(|r| r.map(|v| v as f32));

    // Camera-relative studio light, independent of the stock inspector.
    let right = [xx, xy, xz];
    let up = [-yx, -yy, -yz];
    let length = |[x, y, z]: [f64; 3]| x.hypot(y).hypot(z);
    let view_length = length(view);
    let up_length = length(up);
    let right_length = length(right);
    let light: [f64; 3] = std::array::from_fn(|i| {
        0.65 * view[i] / view_length + 0.7 * up[i] / up_length - 0.45 * right[i] / right_length
    });
    let light_length = length(light);
    let light = light.map(|v| (v / light_length) as f32);
    let view = view.map(|v| (v / view_length) as f32);
    if !rows
        .into_iter()
        .flatten()
        .chain(light)
        .chain(view)
        .all(f32::is_finite)
    {
        return Err("invalid XYZ model projection");
    }
    Ok(ModelView {
        rows,
        light,
        view,
        highlight_all: false,
    })
}
