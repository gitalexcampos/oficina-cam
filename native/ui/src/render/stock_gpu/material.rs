//! Textures for a single immutable XYZ layer. Mesh and camera stay shared
//! with the default pipeline. The next stock publication owns its own maps.
use super::{maps::Maps, pipeline, StockPass, Surface, BYTE_LIMIT, COLOR};
use wgpu::{util::DeviceExt, *};

pub(super) struct MaterialPass {
    pipeline: RenderPipeline,
    camera: BindGroup,
    maps: BindGroup,
    settings: Buffer,
    id: u8,
    preview: bool,
}

fn image(
    device: &Device,
    queue: &Queue,
    size: [u32; 2],
    data: &[u8],
    wrap: AddressMode,
) -> (TextureView, Sampler) {
    let extent = Extent3d {
        width: size[0],
        height: size[1],
        depth_or_array_layers: 1,
    };
    let texture = device.create_texture(&TextureDescriptor {
        label: Some("XYZ material map"),
        size: extent,
        mip_level_count: 1,
        sample_count: 1,
        dimension: TextureDimension::D2,
        format: COLOR,
        usage: TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST,
        view_formats: &[],
    });
    queue.write_texture(
        texture.as_image_copy(),
        data,
        TexelCopyBufferLayout {
            offset: 0,
            bytes_per_row: Some(4 * size[0]),
            rows_per_image: Some(size[1]),
        },
        extent,
    );
    let sampler = device.create_sampler(&SamplerDescriptor {
        label: Some("XYZ material filter"),
        address_mode_u: wrap,
        address_mode_v: wrap,
        mag_filter: FilterMode::Linear,
        min_filter: FilterMode::Linear,
        ..Default::default()
    });
    (texture.create_view(&Default::default()), sampler)
}

impl MaterialPass {
    fn new(device: &Device, queue: &Queue, camera: &Buffer, maps: Maps) -> Self {
        let pipeline = pipeline(device, true);
        // Wgpu's inferred layouts are private to their own pipeline.
        let camera = device.create_bind_group(&BindGroupDescriptor {
            label: Some("material projection"),
            layout: &pipeline.get_bind_group_layout(0),
            entries: &[BindGroupEntry {
                binding: 0,
                resource: camera.as_entire_binding(),
            }],
        });
        let bytes: Vec<u8> = maps
            .board
            .into_iter()
            .chain(maps.grid)
            .chain([0.; 4])
            .flat_map(f32::to_le_bytes)
            .collect();
        let settings = device.create_buffer_init(&util::BufferInitDescriptor {
            label: Some("XYZ board, grid and material"),
            contents: &bytes,
            usage: BufferUsages::UNIFORM | BufferUsages::COPY_DST,
        });
        let (grain, repeat) = image(device, queue, [256, 256], &maps.grain, AddressMode::Repeat);
        let (stock, clamp) = image(
            device,
            queue,
            maps.size,
            &maps.surface,
            AddressMode::ClampToEdge,
        );
        let maps = device.create_bind_group(&BindGroupDescriptor {
            label: Some("XYZ material maps"),
            layout: &pipeline.get_bind_group_layout(1),
            entries: &[
                BindGroupEntry {
                    binding: 0,
                    resource: settings.as_entire_binding(),
                },
                BindGroupEntry {
                    binding: 1,
                    resource: BindingResource::TextureView(&grain),
                },
                BindGroupEntry {
                    binding: 2,
                    resource: BindingResource::Sampler(&repeat),
                },
                BindGroupEntry {
                    binding: 3,
                    resource: BindingResource::TextureView(&stock),
                },
                BindGroupEntry {
                    binding: 4,
                    resource: BindingResource::Sampler(&clamp),
                },
            ],
        });
        Self {
            pipeline,
            camera,
            maps,
            settings,
            id: 0,
            preview: false,
        }
    }

    pub(super) fn bind(&self, pass: &mut RenderPass<'_>) {
        pass.set_pipeline(&self.pipeline);
        pass.set_bind_group(0, &self.camera, &[]);
        pass.set_bind_group(1, &self.maps, &[]);
    }
}

impl StockPass {
    pub(in crate::render) fn material_id(&self) -> u8 {
        self.appearance.as_ref().map_or(0, |state| state.id)
    }
    pub(in crate::render) fn set_material(
        &mut self,
        device: &Device,
        queue: &Queue,
        surface: &Surface<'_>,
        initial: f64,
        id: u8,
        preview: bool,
    ) -> Result<bool, &'static str> {
        if id > 10 {
            return Err("unknown XYZ material");
        }
        if self.appearance.is_none() {
            if id == 0 {
                return Ok(false);
            }
            if self.stats.gpu_bytes + 4 * (256 * 256 + surface.heights.len()) > BYTE_LIMIT {
                return Err("stock maps exceed the renderer memory limit");
            }
            let maps = Maps::new(surface, initial)?;
            if maps
                .size
                .into_iter()
                .any(|n| n > device.limits().max_texture_dimension_2d)
            {
                return Err("unsupported stock map dimensions");
            }
            self.appearance = Some(MaterialPass::new(device, queue, &self.camera, maps));
        }
        let pass = self.appearance.as_mut().unwrap();
        if id == pass.id && (id == 0 || preview == pass.preview) {
            return Ok(false);
        }
        if id != 0 {
            let mut update = [0u8; 8];
            update[..4].copy_from_slice(&f32::from(id).to_le_bytes());
            update[4..].copy_from_slice(&f32::from(u8::from(preview)).to_le_bytes());
            queue.write_buffer(&pass.settings, 32, &update);
        }
        pass.id = id;
        pass.preview = preview;
        Ok(true)
    }
}
