//! Display-only GPU layer for the illustrative XYZ router.
use oficina_parity::render::{guides::Frame, machine_pose::Pose, machine_shape::Mesh};
use wgpu::{util::DeviceExt, *};

pub struct MachineScene<'a> {
    pub frame: &'a Mesh,
    pub tool: Option<&'a Mesh>,
    pub pose: Pose,
    pub component: Option<&'static str>,
    pub collision: bool,
    pub near: bool,
    pub transparent: bool,
}

pub struct MachinePass {
    rows: [[f32; 4]; 3],
    opaque: RenderPipeline,
    faded: RenderPipeline,
    meshes: Vec<DrawMesh>,
}

struct DrawMesh {
    vertices: Buffer,
    parts: Vec<DrawPart>,
}

struct DrawPart {
    vertices: std::ops::Range<u32>,
    binding: BindGroup,
    uniforms: [[f32; 4]; 5],
    faded: bool,
}

impl MachinePass {
    pub fn new(
        device: &Device,
        frame: &Frame,
        viewport: [f64; 2],
        middle: f64,
        span: f64,
        scene: &MachineScene<'_>,
    ) -> Result<Self, &'static str> {
        let rows = projection_rows(frame, viewport, middle, span, &scene.pose)?;
        let uniforms = device.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("machine part uniforms"),
            entries: &[BindGroupLayoutEntry {
                binding: 0,
                visibility: ShaderStages::VERTEX_FRAGMENT,
                ty: BindingType::Buffer {
                    ty: BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            }],
        });
        let layout = device.create_pipeline_layout(&PipelineLayoutDescriptor {
            label: Some("machine pass layout"),
            bind_group_layouts: &[Some(&uniforms)],
            immediate_size: 0,
        });
        let shader = device.create_shader_module(ShaderModuleDescriptor {
            label: Some("illustrative router"),
            source: ShaderSource::Wgsl(include_str!("machine.wgsl").into()),
        });
        let opaque = pipeline(device, &layout, &shader, false);
        let faded = pipeline(device, &layout, &shader, true);
        let meshes = std::iter::once(scene.frame)
            .chain(scene.tool)
            .map(|mesh| DrawMesh::new(device, &uniforms, rows, mesh, scene))
            .collect::<Result<_, _>>()?;
        Ok(Self {
            rows,
            opaque,
            faded,
            meshes,
        })
    }

    pub fn draw(&self, pass: &mut RenderPass<'_>) {
        for mesh in &self.meshes {
            pass.set_vertex_buffer(0, mesh.vertices.slice(..));
            for part in &mesh.parts {
                pass.set_pipeline(if part.faded {
                    &self.faded
                } else {
                    &self.opaque
                });
                pass.set_bind_group(0, &part.binding, &[]);
                pass.draw(part.vertices.clone(), 0..1);
            }
        }
    }

    /// Per draw: first/count, column-major part matrix, tint, opacity and clip rows.
    /// The part matrix represents the translation uploaded for the shader.
    pub(super) fn draws(&self) -> Vec<f64> {
        let mut values = Vec::new();
        for part in self.meshes.iter().flat_map(|mesh| &mesh.parts) {
            let [row_x, row_y, row_z, [x, y, z, _], tint_opacity] = part.uniforms;
            let matrix = [
                [1., 0., 0., 0.],
                [0., 1., 0., 0.],
                [0., 0., 1., 0.],
                [x, y, z, 1.],
            ];
            values.push(f64::from(part.vertices.start));
            values.push(f64::from(part.vertices.end - part.vertices.start));
            values.extend(
                matrix
                    .into_iter()
                    .flatten()
                    .chain(tint_opacity)
                    .chain(row_x)
                    .chain(row_y)
                    .chain(row_z)
                    .map(f64::from),
            );
        }
        values
    }

    pub fn rows(&self) -> [[f32; 4]; 3] {
        self.rows
    }
}

fn projection_rows(
    frame: &Frame,
    [width, height]: [f64; 2],
    middle: f64,
    span: f64,
    pose: &Pose,
) -> Result<[[f32; 4]; 3], &'static str> {
    if ![width, height, span]
        .into_iter()
        .all(|n| n.is_finite() && n > 0.)
        || !middle.is_finite()
    {
        return Err("invalid machine projection");
    }
    // machine-scene.js works in machine coordinates and derives the clip rows
    // by projecting the world origin and axes relative to the installed piece.
    let project = |p| frame.project(pose.relative(p));
    let origin = project([0.; 3]);
    let axes = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(project);
    let row = |i: usize, scale: f64, bias: f64| {
        [
            (axes[0][i] - origin[i]) * scale,
            (axes[1][i] - origin[i]) * scale,
            (axes[2][i] - origin[i]) * scale,
            origin[i] * scale + bias,
        ]
        .map(|n| n as f32)
    };
    let rows = [
        row(0, 2. / width, -1.),
        row(1, -2. / height, 1.),
        row(2, -1. / span, middle / span),
    ];
    if !rows.iter().flatten().all(|n| n.is_finite()) {
        return Err("invalid machine projection");
    }
    Ok(rows)
}

impl DrawMesh {
    fn new(
        device: &Device,
        uniforms: &BindGroupLayout,
        rows: [[f32; 4]; 3],
        mesh: &Mesh,
        scene: &MachineScene<'_>,
    ) -> Result<Self, &'static str> {
        let vertex_count = mesh.vertices.len() / 9;
        if vertex_count == 0
            || mesh.vertices.len() % 9 != 0
            || vertex_count > u32::MAX as usize
            || !mesh.vertices.iter().all(|n| n.is_finite())
        {
            return Err("invalid machine mesh");
        }
        let vertices = buffer(
            device,
            "machine mesh",
            BufferUsages::VERTEX,
            mesh.vertices.iter().copied(),
        );
        let mut parts = Vec::with_capacity(mesh.ranges.len());
        for part in &mesh.ranges {
            let end = part
                .first
                .checked_add(part.count)
                .filter(|&end| end <= vertex_count && part.count % 3 == 0)
                .ok_or("invalid machine mesh range")?;
            let translation = scene
                .pose
                .translation(part.id)
                .ok_or("unknown machine part")?
                .map(|n| n as f32);
            if !translation.into_iter().all(f32::is_finite) {
                return Err("invalid machine part translation");
            }
            let hit = !part.part.is_empty()
                && scene
                    .component
                    .is_none_or(|label| label.is_empty() || label == part.part);
            let tint = if hit && scene.collision {
                [1., 0.21, 0.25]
            } else if hit && scene.near {
                [1., 0.67, 0.16]
            } else {
                [-1.; 3]
            };
            let faded = scene.transparent && part.part == "holder";
            let opacity = if faded { 0.38 } else { 1. };
            let [row_x, row_y, row_z] = rows;
            let [x, y, z] = translation;
            let [r, g, b] = tint;
            let values = [row_x, row_y, row_z, [x, y, z, 0.], [r, g, b, opacity]];
            let part_uniform = buffer(
                device,
                "machine part",
                BufferUsages::UNIFORM,
                values.into_iter().flatten(),
            );
            let binding = device.create_bind_group(&BindGroupDescriptor {
                label: Some("machine part"),
                layout: uniforms,
                entries: &[BindGroupEntry {
                    binding: 0,
                    resource: part_uniform.as_entire_binding(),
                }],
            });
            parts.push(DrawPart {
                vertices: part.first as u32..end as u32,
                binding,
                uniforms: values,
                faded,
            });
        }
        Ok(Self { vertices, parts })
    }
}

fn buffer(
    device: &Device,
    label: &str,
    usage: BufferUsages,
    values: impl Iterator<Item = f32>,
) -> Buffer {
    let contents: Vec<u8> = values.flat_map(f32::to_le_bytes).collect();
    device.create_buffer_init(&util::BufferInitDescriptor {
        label: Some(label),
        usage,
        contents: &contents,
    })
}

fn pipeline(
    device: &Device,
    layout: &PipelineLayout,
    shader: &ShaderModule,
    faded: bool,
) -> RenderPipeline {
    device.create_render_pipeline(&RenderPipelineDescriptor {
        label: Some(if faded {
            "translucent machine holder"
        } else {
            "machine surface"
        }),
        layout: Some(layout),
        vertex: VertexState {
            module: shader,
            entry_point: Some("vs_main"),
            compilation_options: Default::default(),
            buffers: &[Some(VertexBufferLayout {
                array_stride: 36,
                step_mode: VertexStepMode::Vertex,
                attributes: &vertex_attr_array![0 => Float32x3, 1 => Float32x3, 2 => Float32x3],
            })],
        },
        primitive: PrimitiveState::default(),
        depth_stencil: Some(DepthStencilState {
            format: TextureFormat::Depth24Plus,
            depth_write_enabled: Some(!faded),
            depth_compare: Some(CompareFunction::LessEqual),
            stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: MultisampleState {
            count: 4,
            ..Default::default()
        },
        fragment: Some(FragmentState {
            module: shader,
            entry_point: Some("fs_main"),
            compilation_options: Default::default(),
            targets: &[Some(ColorTargetState {
                format: TextureFormat::Rgba8Unorm,
                blend: faded.then_some(BlendState::PREMULTIPLIED_ALPHA_BLENDING),
                write_mask: ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}
