//! Standard 3D model layer. No selection overlay, path data or CAM authority.
use super::machine::MachinePass;
use oficina_parity::render::display_mesh::DisplayMesh;
#[cfg(feature = "detail-scene")]
use oficina_parity::render::guides::Frame;
use wgpu::{util::DeviceExt, *};

/// Maps model coordinates to the clip basis supplied by the existing viewport.
pub struct ModelView {
    pub rows: [[f32; 4]; 3],
    pub light: [f32; 3],
    pub view: [f32; 3],
    pub highlight_all: bool,
}

/// Combine the rendered layer's box and the neutral machine envelope before clipping.
#[cfg(feature = "detail-scene")]
pub(super) fn clip_depth(
    frame: &Frame,
    min: [f64; 3],
    max: [f64; 3],
    machine: &[[f64; 3]],
) -> Result<[f64; 2], &'static str> {
    let corners = [min[0], max[0]].into_iter().flat_map(|x| {
        [min[1], max[1]]
            .into_iter()
            .flat_map(move |y| [min[2], max[2]].into_iter().map(move |z| [x, y, z]))
    });
    let mut lo = f64::INFINITY;
    let mut hi = f64::NEG_INFINITY;
    for point in corners.chain(machine.iter().copied()) {
        let depth = frame.project(point)[2];
        if !depth.is_finite() {
            return Err("invalid XYZ clip depth");
        }
        lo = lo.min(depth);
        hi = hi.max(depth);
    }
    let middle = (lo + hi) / 2.;
    let span = ((hi - lo) / 2.).max(1.) * 1.1;
    if !middle.is_finite() || !span.is_finite() {
        return Err("invalid XYZ clip interval");
    }
    Ok([middle, span])
}

fn bytes(values: impl Iterator<Item = f32>) -> Vec<u8> {
    values.flat_map(f32::to_le_bytes).collect()
}

/// Target is a single-sample, transparent Rgba8Unorm layer. Retain every triangle.
pub fn draw_model(
    device: &Device,
    encoder: &mut CommandEncoder,
    output: &TextureView,
    size: [u32; 2],
    mesh: &DisplayMesh,
    flags: &[f32],
    view: &ModelView,
) -> Result<(), &'static str> {
    draw_model_with_machine(device, encoder, output, size, mesh, flags, (view, None))
}

pub(super) fn draw_model_with_machine(
    device: &Device,
    encoder: &mut CommandEncoder,
    output: &TextureView,
    size: [u32; 2],
    mesh: &DisplayMesh,
    flags: &[f32],
    (view, machine): (&ModelView, Option<&MachinePass>),
) -> Result<(), &'static str> {
    let [width, height] = size;
    if width == 0
        || height == 0
        || mesh.vertices.is_empty()
        || mesh.vertices.len() != flags.len()
        || mesh.vertices.len() % 3 != 0
        || flags.len() > u32::MAX as usize
    {
        return Err("invalid model layer");
    }
    let create_buffer = |name, usage, data: Vec<u8>| {
        device.create_buffer_init(&util::BufferInitDescriptor {
            label: Some(name),
            usage,
            contents: &data,
        })
    };
    let vertices = create_buffer(
        "STL",
        BufferUsages::VERTEX,
        bytes(mesh.vertices.iter().flatten().copied()),
    );
    let selected = create_buffer(
        "selection",
        BufferUsages::VERTEX,
        bytes(flags.iter().copied()),
    );
    let basis = view
        .rows
        .into_iter()
        .flatten()
        .chain(view.light)
        .chain([0.])
        .chain(view.view)
        .chain([if view.highlight_all { 1. } else { 0. }]);
    let camera = create_buffer("view", BufferUsages::UNIFORM, bytes(basis));
    let shader = device.create_shader_module(ShaderModuleDescriptor {
        label: Some("STL"),
        source: ShaderSource::Wgsl(include_str!("model.wgsl").into()),
    });
    let depth_format = TextureFormat::Depth24Plus;
    let color_format = TextureFormat::Rgba8Unorm;
    let samples = 4;
    let attachment = |format| {
        device
            .create_texture(&TextureDescriptor {
                label: Some("model layer"),
                size: Extent3d {
                    width,
                    height,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: samples,
                dimension: TextureDimension::D2,
                format,
                usage: TextureUsages::RENDER_ATTACHMENT,
                view_formats: &[],
            })
            .create_view(&Default::default())
    };
    let depth = attachment(depth_format);
    let color = attachment(color_format);
    let pipeline = device.create_render_pipeline(&RenderPipelineDescriptor {
        label: Some("model surface"),
        layout: None,
        vertex: VertexState {
            module: &shader,
            entry_point: Some("vs_main"),
            compilation_options: Default::default(),
            buffers: &[
                Some(VertexBufferLayout {
                    array_stride: 24,
                    step_mode: VertexStepMode::Vertex,
                    attributes: &vertex_attr_array![0=>Float32x3,1=>Float32x3],
                }),
                Some(VertexBufferLayout {
                    array_stride: 4,
                    step_mode: VertexStepMode::Vertex,
                    attributes: &vertex_attr_array![2=>Float32],
                }),
            ],
        },
        primitive: PrimitiveState::default(),
        depth_stencil: Some(DepthStencilState {
            format: depth_format,
            depth_write_enabled: Some(true),
            depth_compare: Some(CompareFunction::LessEqual),
            stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: MultisampleState {
            count: samples,
            ..Default::default()
        },
        fragment: Some(FragmentState {
            module: &shader,
            entry_point: Some("fs_main"),
            compilation_options: Default::default(),
            targets: &[Some(ColorTargetState {
                format: color_format,
                blend: None,
                write_mask: ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    });
    let uniform = device.create_bind_group(&BindGroupDescriptor {
        label: Some("model projection"),
        layout: &pipeline.get_bind_group_layout(0),
        entries: &[BindGroupEntry {
            binding: 0,
            resource: camera.as_entire_binding(),
        }],
    });
    let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
        label: Some("STL layer"),
        color_attachments: &[Some(RenderPassColorAttachment {
            view: &color,
            depth_slice: None,
            resolve_target: Some(output),
            ops: Operations {
                load: LoadOp::Clear(Color::TRANSPARENT),
                store: StoreOp::Discard,
            },
        })],
        depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
            view: &depth,
            depth_ops: Some(Operations {
                load: LoadOp::Clear(1.),
                store: StoreOp::Discard,
            }),
            stencil_ops: None,
        }),
        timestamp_writes: None,
        occlusion_query_set: None,
        multiview_mask: None,
    });
    pass.set_pipeline(&pipeline);
    pass.set_bind_group(0, &uniform, &[]);
    pass.set_vertex_buffer(0, vertices.slice(..));
    pass.set_vertex_buffer(1, selected.slice(..));
    pass.draw(0..flags.len() as u32, 0..1);
    if let Some(machine) = machine {
        machine.draw(&mut pass);
    }
    Ok(())
}
