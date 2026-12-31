//! Replay the recorded XYZ toolpath layer from src/ui/path-renderer.js.
//! No geometry reconstruction, resampling, or color conversion here.

use wgpu::util::DeviceExt;

const CORNER_BYTES: u64 = 32;
const SEGMENT_BYTES: u64 = 24;
const SAMPLES: u32 = 4;
const COLOR: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;
const STENCIL: wgpu::TextureFormat = wgpu::TextureFormat::Stencil8;

/// One recorded drawArraysInstanced call. Offsets are bytes from the beginning
/// of the packed buffer, including its four vec2 corners. Color is premultiplied.
#[derive(Clone, Copy, Debug)]
pub struct PathDraw {
    pub row_x: [f32; 4],
    pub row_y: [f32; 4],
    pub clip_scale: [f32; 2],
    pub width: f32,
    pub color: [f32; 4],
    pub offset: u64,
    pub instances: u32,
    pub stencil_ref: u32,
}

impl PathDraw {
    fn uniforms(&self) -> [u8; 64] {
        let mut bytes = [0; 64];
        let values = self
            .row_x
            .into_iter()
            .chain(self.row_y)
            .chain(self.clip_scale)
            .chain([self.width, 0.0])
            .chain(self.color);
        for (dst, value) in bytes.chunks_exact_mut(4).zip(values) {
            dst.copy_from_slice(&value.to_le_bytes());
        }
        bytes
    }
}

fn validate_segments(segments: &[u8], draws: &[PathDraw]) -> Result<(), &'static str> {
    if draws.is_empty() || segments.len() < CORNER_BYTES as usize {
        return Err("Missing XYZ path data");
    }
    let corners = [0.0_f32, -1.0, 0.0, 1.0, 1.0, -1.0, 1.0, 1.0];
    for (chunk, expected) in segments.chunks_exact(4).zip(corners) {
        if chunk != expected.to_le_bytes() {
            return Err("Unexpected XYZ strip corner data");
        }
    }
    let mut next = CORNER_BYTES;
    let mut previous = 0;
    for draw in draws {
        // The JS packer groups travel, cut and entry in that order. Empty
        // groups have no draw call, but keep their original stencil index.
        if draw.offset != next || draw.instances == 0 {
            return Err("Gap, overlap or empty XYZ path range");
        }
        if draw.stencil_ref <= previous || draw.stencil_ref > 3 {
            return Err("Out-of-order XYZ path stencil reference");
        }
        next += u64::from(draw.instances) * SEGMENT_BYTES;
        previous = draw.stencil_ref;
    }
    if next != segments.len() as u64 {
        return Err("XYZ path ranges do not cover the packed buffer");
    }
    Ok(())
}

fn multisampled_view(
    device: &wgpu::Device,
    size: wgpu::Extent3d,
    format: wgpu::TextureFormat,
) -> wgpu::TextureView {
    device
        .create_texture(&wgpu::TextureDescriptor {
            label: Some("XYZ path attachment"),
            size,
            mip_level_count: 1,
            sample_count: SAMPLES,
            dimension: wgpu::TextureDimension::D2,
            format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        })
        .create_view(&wgpu::TextureViewDescriptor::default())
}

fn pipeline(device: &wgpu::Device) -> wgpu::RenderPipeline {
    let shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("XYZ paths"),
        source: wgpu::ShaderSource::Wgsl(include_str!("paths.wgsl").into()),
    });
    // Per-sample NOTEQUAL + REPLACE prevents repeated fragments of the
    // same pass from darkening intersections. Later colors remain distinct.
    let face = wgpu::StencilFaceState {
        compare: wgpu::CompareFunction::NotEqual,
        pass_op: wgpu::StencilOperation::Replace,
        fail_op: wgpu::StencilOperation::Keep,
        depth_fail_op: wgpu::StencilOperation::Keep,
    };
    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("XYZ path strips"),
        layout: None,
        vertex: wgpu::VertexState {
            module: &shader,
            entry_point: Some("vs_path"),
            compilation_options: Default::default(),
            buffers: &[
                Some(wgpu::VertexBufferLayout {
                    array_stride: 8,
                    step_mode: wgpu::VertexStepMode::Vertex,
                    attributes: &wgpu::vertex_attr_array![0 => Float32x2],
                }),
                Some(wgpu::VertexBufferLayout {
                    array_stride: SEGMENT_BYTES,
                    step_mode: wgpu::VertexStepMode::Instance,
                    attributes: &wgpu::vertex_attr_array![1 => Float32x3, 2 => Float32x3],
                }),
            ],
        },
        primitive: wgpu::PrimitiveState {
            topology: wgpu::PrimitiveTopology::TriangleStrip,
            cull_mode: None,
            ..Default::default()
        },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: STENCIL,
            depth_write_enabled: None,
            depth_compare: None,
            stencil: wgpu::StencilState {
                front: face,
                back: face,
                read_mask: 0xff,
                write_mask: 0xff,
            },
            bias: Default::default(),
        }),
        multisample: wgpu::MultisampleState {
            count: SAMPLES,
            ..Default::default()
        },
        fragment: Some(wgpu::FragmentState {
            module: &shader,
            entry_point: Some("fs_path"),
            compilation_options: Default::default(),
            targets: &[Some(wgpu::ColorTargetState {
                format: COLOR,
                blend: Some(wgpu::BlendState::PREMULTIPLIED_ALPHA_BLENDING),
                write_mask: wgpu::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}

/// Resolve a transparent XYZ layer into a dedicated, single-sample Rgba8Unorm
/// target. The caller owns submission and composition over the model.
pub fn draw_paths(
    device: &wgpu::Device,
    encoder: &mut wgpu::CommandEncoder,
    output: &wgpu::TextureView,
    size: [u32; 2],
    segments: &[u8],
    draws: &[PathDraw],
) -> Result<(), &'static str> {
    let extent = wgpu::Extent3d {
        width: size[0],
        height: size[1],
        depth_or_array_layers: 1,
    };
    let target = output.texture();
    if size.contains(&0)
        || target.size() != extent
        || target.sample_count() != 1
        || target.format() != COLOR
        || !target
            .usage()
            .contains(wgpu::TextureUsages::RENDER_ATTACHMENT)
    {
        return Err("XYZ paths require a matching single-sample Rgba8Unorm render target");
    }
    validate_segments(segments, draws)?;

    let color = multisampled_view(device, extent, COLOR);
    let stencil = multisampled_view(device, extent, STENCIL);
    let pipeline = pipeline(device);
    let layout = pipeline.get_bind_group_layout(0);
    let packed = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
        label: Some("XYZ corners and segments"),
        contents: segments,
        usage: wgpu::BufferUsages::VERTEX,
    });
    let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
        label: Some("XYZ paths"),
        color_attachments: &[Some(wgpu::RenderPassColorAttachment {
            view: &color,
            depth_slice: None,
            resolve_target: Some(output),
            ops: wgpu::Operations {
                load: wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
                store: wgpu::StoreOp::Discard,
            },
        })],
        depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
            view: &stencil,
            depth_ops: None,
            stencil_ops: Some(wgpu::Operations {
                load: wgpu::LoadOp::Clear(0),
                store: wgpu::StoreOp::Discard,
            }),
        }),
        ..Default::default()
    });
    pass.set_pipeline(&pipeline);
    pass.set_vertex_buffer(0, packed.slice(..CORNER_BYTES));
    for draw in draws {
        let params = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("XYZ path uniforms"),
            contents: &draw.uniforms(),
            usage: wgpu::BufferUsages::UNIFORM,
        });
        let group = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("XYZ path draw"),
            layout: &layout,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: params.as_entire_binding(),
            }],
        });
        pass.set_bind_group(0, &group, &[]);
        pass.set_stencil_reference(draw.stencil_ref);
        // Offset the binding rather than first_instance, which is zero in WebGL2.
        let end = draw.offset + u64::from(draw.instances) * SEGMENT_BYTES;
        pass.set_vertex_buffer(1, packed.slice(draw.offset..end));
        pass.draw(0..4, 0..draw.instances);
    }
    Ok(())
}
