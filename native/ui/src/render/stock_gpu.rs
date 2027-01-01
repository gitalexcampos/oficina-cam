//! Offscreen XYZ stock. A new geometry or framing requires a fresh pass.
//! Lights and appearance reuse the buffers of the current publication.
mod maps;
mod material;
mod view;

use super::{
    machine::{MachinePass, MachineScene},
    model::clip_depth,
};
use oficina_parity::render::{
    guides::Frame,
    stock_mesh::{chunks, Indices, Tile},
    stock_surface::Surface,
};
pub use view::layer_size;
use wgpu::{util::DeviceExt, *};

const COLOR: TextureFormat = TextureFormat::Rgba8Unorm;
const DEPTH: TextureFormat = TextureFormat::Depth24Plus;
const SAMPLES: u32 = 4;
const BYTE_LIMIT: usize = 112 * 1024 * 1024;

/// Compare with getStats() after a fresh draw. gpu_bytes counts only the
/// vertex and index payloads, excluding driver padding and render targets.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct StockStats {
    pub tiles: usize,
    pub vertices: usize,
    pub triangles: usize,
    pub gpu_bytes: usize,
}

struct Buffers {
    vertices: Buffer,
    indices: Buffer,
    format: IndexFormat,
    count: u32,
}

fn upload(device: &Device, tile: Tile, stats: &mut StockStats) -> Result<Buffers, &'static str> {
    let (count, stride, format) = match &tile.indices {
        Indices::U16(data) => (data.len(), 2, IndexFormat::Uint16),
        Indices::U32(data) => (data.len(), 4, IndexFormat::Uint32),
    };
    let bytes = tile.vertices.len() * 4 + count * stride;
    if stats.gpu_bytes + bytes > BYTE_LIMIT {
        return Err("stock mesh exceeds the renderer memory limit");
    }
    if !tile.vertices.iter().all(|v| v.is_finite()) {
        return Err("invalid stock vertex");
    }
    stats.tiles += 1;
    stats.vertices += tile.vertices.len() / 6;
    stats.triangles += count / 3;
    stats.gpu_bytes += bytes;
    let vertices = device.create_buffer_init(&util::BufferInitDescriptor {
        label: Some("stock XYZ and normals"),
        contents: &tile
            .vertices
            .into_iter()
            .flat_map(f32::to_le_bytes)
            .collect::<Vec<_>>(),
        usage: BufferUsages::VERTEX,
    });
    let encoded: Vec<u8> = match tile.indices {
        Indices::U16(data) => data.into_iter().flat_map(u16::to_le_bytes).collect(),
        Indices::U32(data) => data.into_iter().flat_map(u32::to_le_bytes).collect(),
    };
    let indices = device.create_buffer_init(&util::BufferInitDescriptor {
        label: Some("stock indices"),
        contents: &encoded,
        usage: BufferUsages::INDEX,
    });
    Ok(Buffers {
        vertices,
        indices,
        format,
        count: count as u32,
    })
}

fn pipeline(device: &Device, textured: bool) -> RenderPipeline {
    let shader = device.create_shader_module(ShaderModuleDescriptor {
        label: Some("XYZ stock shading"),
        source: ShaderSource::Wgsl(
            if textured {
                concat!(
                    include_str!("stock.wgsl"),
                    "\n",
                    include_str!("stock_material.wgsl")
                )
            } else {
                include_str!("stock.wgsl")
            }
            .into(),
        ),
    });
    device.create_render_pipeline(&RenderPipelineDescriptor {
        label: Some("XYZ stock shading"),
        layout: None,
        vertex: VertexState {
            module: &shader,
            entry_point: Some("vs_main"),
            compilation_options: Default::default(),
            buffers: &[Some(VertexBufferLayout {
                array_stride: 24,
                step_mode: VertexStepMode::Vertex,
                attributes: &vertex_attr_array![0 => Float32x3, 1 => Float32x3],
            })],
        },
        primitive: PrimitiveState::default(),
        depth_stencil: Some(DepthStencilState {
            format: DEPTH,
            depth_write_enabled: Some(true),
            depth_compare: Some(CompareFunction::LessEqual),
            stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: MultisampleState {
            count: SAMPLES,
            ..Default::default()
        },
        fragment: Some(FragmentState {
            module: &shader,
            entry_point: Some(if textured { "fs_material" } else { "fs_main" }),
            compilation_options: Default::default(),
            targets: &[Some(ColorTargetState {
                format: COLOR,
                blend: None,
                write_mask: ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}

/// Render an untextured, single-valued XYZ surface at the default studio
/// settings. The caller must reject voids, undercuts, other appearances and
/// external scenes before constructing Surface, which has no such metadata.
/// Use layer_size(viewport) at DPR 1 and present with inverted vertical UVs.
/// Discard the encoder on error. The caller owns submission and composition.
pub fn draw_stock(
    device: &Device,
    encoder: &mut CommandEncoder,
    output: &TextureView,
    size: [u32; 2],
    viewport: [f64; 2],
    surface: &Surface<'_>,
    frame: &Frame,
) -> Result<StockStats, &'static str> {
    let pass = StockPass::prepare(device, output, size, viewport, surface, frame)?;
    pass.draw(encoder, output);
    Ok(pass.stats)
}

/// One layer owns its tile buffers and attachments. No reference to the live
/// height field or copy of the CPU mesh is retained.
pub(super) struct StockPass {
    pub(super) stats: StockStats,
    buffers: Vec<Buffers>,
    pipeline: RenderPipeline,
    group: BindGroup,
    color: TextureView,
    depth: TextureView,
    camera: Buffer,
    uniforms: view::Uniforms,
    bounds: [[f64; 3]; 2],
    appearance: Option<material::MaterialPass>,
    machine: Option<MachinePass>,
}

impl StockPass {
    pub(super) fn prepare(
        device: &Device,
        output: &TextureView,
        size: [u32; 2],
        viewport: [f64; 2],
        surface: &Surface<'_>,
        frame: &Frame,
    ) -> Result<Self, &'static str> {
        let extent = Extent3d {
            width: size[0],
            height: size[1],
            depth_or_array_layers: 1,
        };
        let target = output.texture();
        if size != layer_size(viewport)?
            || target.size() != extent
            || target.sample_count() != 1
            || target.format() != COLOR
            || !target.usage().contains(TextureUsages::RENDER_ATTACHMENT)
        {
            return Err("stock requires a matching single-sample Rgba8Unorm target");
        }
        let tiles = chunks(surface, 128)?;
        if surface.heights.len() * 96 + tiles.edges * 256 > BYTE_LIMIT {
            return Err("stock mesh estimate exceeds the renderer memory limit");
        }
        let bounds = view::stock_bounds(surface, tiles.max_height);
        let uniforms = view::uniforms(frame, viewport, bounds)?;
        let camera = device.create_buffer_init(&util::BufferInitDescriptor {
            label: Some("stock projection"),
            contents: &uniforms.bytes(),
            usage: BufferUsages::UNIFORM | BufferUsages::COPY_DST,
        });
        let mut stats = StockStats::default();
        let mut buffers = Vec::new();
        for tile in tiles {
            buffers.push(upload(device, tile, &mut stats)?);
        }
        let pipeline = pipeline(device, false);
        let group = device.create_bind_group(&BindGroupDescriptor {
            label: Some("stock projection"),
            layout: &pipeline.get_bind_group_layout(0),
            entries: &[BindGroupEntry {
                binding: 0,
                resource: camera.as_entire_binding(),
            }],
        });
        let attachment = |format| {
            device
                .create_texture(&TextureDescriptor {
                    label: Some("stock attachment"),
                    size: extent,
                    mip_level_count: 1,
                    sample_count: SAMPLES,
                    dimension: TextureDimension::D2,
                    format,
                    usage: TextureUsages::RENDER_ATTACHMENT,
                    view_formats: &[],
                })
                .create_view(&Default::default())
        };
        let color = attachment(COLOR);
        let depth = attachment(DEPTH);
        Ok(Self {
            stats,
            buffers,
            pipeline,
            group,
            color,
            depth,
            camera,
            uniforms,
            bounds,
            appearance: None,
            machine: None,
        })
    }

    pub(super) fn set_machine(
        &mut self,
        device: &Device,
        queue: &Queue,
        scene: Option<&MachineScene<'_>>,
        frame: &Frame,
        viewport: [f64; 2],
    ) -> Result<bool, &'static str> {
        if scene.is_none() && self.machine.is_none() {
            return Ok(false);
        }
        let [min, max] = self.bounds;
        let bounds = scene.map_or(&[][..], |scene| scene.frame.bounds.as_slice());
        let depth = clip_depth(frame, min, max, bounds)?;
        let [middle, span] = depth;
        let machine = scene
            .map(|scene| MachinePass::new(device, frame, viewport, middle, span, scene))
            .transpose()?;
        self.uniforms.set_depth(frame, depth)?;
        queue.write_buffer(&self.camera, 0, &self.uniforms.bytes());
        self.machine = machine;
        Ok(true)
    }

    pub(super) fn machine_rows(&self) -> Option<[[f32; 4]; 3]> {
        self.machine.as_ref().map(MachinePass::rows)
    }

    pub(super) fn machine_draws(&self) -> Vec<f64> {
        self.machine
            .as_ref()
            .map_or_else(Vec::new, MachinePass::draws)
    }

    pub(super) fn lighting(&self) -> [f32; 5] {
        self.uniforms.lighting()
    }

    /// Returns true if the caller must redraw the existing resolve target.
    pub(super) fn set_lighting(
        &mut self,
        queue: &Queue,
        grazing: bool,
        angle: u16,
        contrast: u8,
    ) -> Result<bool, &'static str> {
        if !self.uniforms.set_lighting(grazing, angle, contrast)? {
            return Ok(false);
        }
        queue.write_buffer(&self.camera, 0, &self.uniforms.bytes());
        Ok(true)
    }

    pub(super) fn draw(&self, encoder: &mut CommandEncoder, output: &TextureView) {
        let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
            label: Some("stock tiles"),
            color_attachments: &[Some(RenderPassColorAttachment {
                view: &self.color,
                depth_slice: None,
                resolve_target: Some(output),
                ops: Operations {
                    load: LoadOp::Clear(Color::TRANSPARENT),
                    store: StoreOp::Discard,
                },
            })],
            depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                view: &self.depth,
                depth_ops: Some(Operations {
                    load: LoadOp::Clear(1.),
                    store: StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            ..Default::default()
        });
        if let Some(appearance) = self.appearance.as_ref().filter(|_| self.material_id() != 0) {
            appearance.bind(&mut pass);
        } else {
            pass.set_pipeline(&self.pipeline);
            pass.set_bind_group(0, &self.group, &[]);
        }
        for tile in &self.buffers {
            pass.set_vertex_buffer(0, tile.vertices.slice(..));
            pass.set_index_buffer(tile.indices.slice(..), tile.format);
            pass.draw_indexed(0..tile.count, 0, 0..1);
        }
        if let Some(machine) = &self.machine {
            machine.draw(&mut pass);
        }
    }
}
