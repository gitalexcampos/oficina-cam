//! Headless layer probe. Reference pixels are never read here.
mod face;
use oficina_parity::render::display_mesh::model_renderer_mesh;
use oficina_ui::render::model::{draw_model, ModelView};
use std::sync::{Arc, Mutex};
use wgpu::*;

pub struct Probe {
    device: Device,
    queue: Queue,
    pub backend: String,
    #[cfg(target_arch = "wasm32")]
    _surface: Surface<'static>,
}

fn floats<const N: usize>(raw: &mut &[u8]) -> [f32; N] {
    std::array::from_fn(|_| {
        let (a, b) = raw.split_at(4);
        *raw = b;
        f32::from_le_bytes(a.try_into().unwrap())
    })
}

fn model(
    device: &Device,
    encoder: &mut CommandEncoder,
    target: &TextureView,
    size: [u32; 2],
    mut raw: &[u8],
) -> Result<(), String> {
    if raw.len() < 76 {
        return Err("incomplete camera".into());
    }
    let view = ModelView {
        rows: [floats(&mut raw), floats(&mut raw), floats(&mut raw)],
        light: floats(&mut raw),
        view: floats(&mut raw),
        highlight_all: floats::<1>(&mut raw)[0] != 0.,
    };
    if raw.len() % 84 != 0 {
        return Err("incomplete geometry".into());
    }
    let (xyz, selected) = raw.split_at(raw.len() / 84 * 72);
    let triangles: Vec<[f64; 9]> = xyz
        .chunks_exact(72)
        .map(|t| {
            std::array::from_fn(|i| f64::from_le_bytes(t[i * 8..i * 8 + 8].try_into().unwrap()))
        })
        .collect();
    let flags: Vec<f32> = selected
        .chunks_exact(4)
        .map(|b| f32::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let mesh = model_renderer_mesh(&triangles, 45.)?;
    draw_model(device, encoder, target, size, &mesh, &flags, &view)?;
    Ok(())
}

fn paths(
    from_command: bool,
    device: &Device,
    encoder: &mut CommandEncoder,
    target: &TextureView,
    size: [u32; 2],
    mut raw: &[u8],
) -> Result<(), String> {
    use oficina_ui::render::paths::{draw_paths, PathDraw};
    if raw.len() < 4 {
        return Err("missing path header".into());
    }
    let count = floats::<1>(&mut raw)[0] as usize;
    if !(1..=3).contains(&count) || raw.len() < count * 18 * 4 {
        return Err("invalid path headers".into());
    }
    let mut batches = Vec::new();
    for _ in 0..count {
        batches.push(PathDraw {
            row_x: floats(&mut raw),
            row_y: floats(&mut raw),
            clip_scale: floats(&mut raw),
            width: floats::<1>(&mut raw)[0],
            color: floats(&mut raw),
            offset: floats::<1>(&mut raw)[0] as u64,
            instances: floats::<1>(&mut raw)[0] as u32,
            stencil_ref: floats::<1>(&mut raw)[0] as u32,
        });
    }
    let packed;
    if from_command {
        let preview = face::generate(raw)?;
        for batch in &batches {
            let count = preview
                .segments
                .iter()
                .filter(|(_, part)| part.category as u32 + 1 == batch.stencil_ref)
                .count();
            if count != batch.instances as usize {
                return Err("changed pass count".into());
            }
        }
        packed = oficina_parity::render::path_preview::pack(&preview)?;
        draw_paths(device, encoder, target, size, &packed, &batches)?;
    } else {
        draw_paths(device, encoder, target, size, raw, &batches)?;
    }
    Ok(())
}

impl Probe {
    pub async fn new(
        #[cfg(target_arch = "wasm32")] canvas: web_sys::HtmlCanvasElement,
        gl_only: bool,
    ) -> Result<Self, String> {
        let backends = if gl_only {
            Backends::GL
        } else {
            Backends::PRIMARY | Backends::GL
        };
        let instance = util::new_instance_with_webgpu_detection(InstanceDescriptor {
            backends,
            flags: InstanceFlags::from_build_config(),
            backend_options: Default::default(),
            memory_budget_thresholds: Default::default(),
            display: None,
        })
        .await;
        #[cfg(target_arch = "wasm32")]
        let surface = instance
            .create_surface(SurfaceTarget::Canvas(canvas))
            .map_err(|e| e.to_string())?;
        let adapter = instance
            .request_adapter(&RequestAdapterOptions {
                #[cfg(target_arch = "wasm32")]
                compatible_surface: Some(&surface),
                power_preference: PowerPreference::HighPerformance,
                ..Default::default()
            })
            .await
            .map_err(|e| e.to_string())?;
        let api = adapter.get_info().backend;
        let base = if api == Backend::Gl {
            Limits::downlevel_webgl2_defaults()
        } else {
            Limits::default()
        };
        let (device, queue) = adapter
            .request_device(&DeviceDescriptor {
                required_limits: Limits {
                    max_texture_dimension_2d: 8192,
                    ..base
                },
                ..Default::default()
            })
            .await
            .map_err(|e| e.to_string())?;
        let limits = device.limits();
        let backend = format!(
            "{api:?}/compute-x={}/storage={}",
            limits.max_compute_workgroup_size_x, limits.max_storage_buffers_per_shader_stage
        );
        Ok(Self {
            device,
            queue,
            backend,
            #[cfg(target_arch = "wasm32")]
            _surface: surface,
        })
    }

    #[cfg(target_arch = "wasm32")]
    pub fn poll(&self) -> Result<(), String> {
        self.device
            .poll(PollType::Poll)
            .map(|_| ())
            .map_err(|e| e.to_string())
    }

    pub async fn render(&self, mut data: &[u8]) -> Result<Vec<u8>, String> {
        if data.len() < 12 {
            return Err("missing layer".into());
        }
        let [layer, w, h] = floats::<3>(&mut data);
        let (width, height) = (w as u32, h as u32);
        if width == 0 || height == 0 || width > 4096 || height > 4096 {
            return Err("invalid fixture dimensions".into());
        }
        if layer == 2.0 {
            return face::inspect(data);
        }
        let scope = self.device.push_error_scope(ErrorFilter::Validation);
        let size = Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        };
        let output = self.device.create_texture(&TextureDescriptor {
            label: Some("layer output"),
            size,
            format: TextureFormat::Rgba8Unorm,
            dimension: TextureDimension::D2,
            mip_level_count: 1,
            sample_count: 1,
            usage: TextureUsages::RENDER_ATTACHMENT | TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let view = output.create_view(&Default::default());
        let mut encoder = self.device.create_command_encoder(&Default::default());
        match layer as u32 {
            0 => model(&self.device, &mut encoder, &view, [width, height], data)?,
            1 | 3 => paths(
                layer == 3.0,
                &self.device,
                &mut encoder,
                &view,
                [width, height],
                data,
            )?,
            _ => return Err("unsupported layer".into()),
        }
        let stride = (width * 4).next_multiple_of(COPY_BYTES_PER_ROW_ALIGNMENT);
        let buffer = self.device.create_buffer(&BufferDescriptor {
            label: Some("test readback"),
            size: u64::from(stride) * u64::from(height),
            usage: BufferUsages::COPY_DST | BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        encoder.copy_texture_to_buffer(
            output.as_image_copy(),
            TexelCopyBufferInfo {
                buffer: &buffer,
                layout: TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(stride),
                    rows_per_image: None,
                },
            },
            size,
        );
        self.queue.submit([encoder.finish()]);
        let errors = scope.pop();
        if let Some(e) = errors.await {
            return Err(e.to_string());
        }
        readback(&self.device, buffer, stride as usize, width as usize * 4).await
    }
}

/// Browser mapping resolves asynchronously. Native targets also need a device poll.
async fn readback(
    _device: &Device,
    buffer: Buffer,
    stride: usize,
    row: usize,
) -> Result<Vec<u8>, String> {
    let state = Arc::new(Mutex::new((None, None::<std::task::Waker>)));
    let signal = state.clone();
    buffer.slice(..).map_async(MapMode::Read, move |result| {
        let mut inner = signal.lock().unwrap();
        inner.0 = Some(result);
        let task = inner.1.take();
        drop(inner);
        if let Some(w) = task {
            w.wake()
        }
    });
    #[cfg(not(target_arch = "wasm32"))]
    _device
        .poll(PollType::Wait {
            submission_index: None,
            timeout: Some(std::time::Duration::from_secs(20)),
        })
        .map_err(|e| e.to_string())?;
    std::future::poll_fn(|ctx| {
        let mut inner = state.lock().unwrap();
        if let Some(r) = inner.0.take() {
            std::task::Poll::Ready(r)
        } else {
            inner.1 = Some(ctx.waker().clone());
            std::task::Poll::Pending
        }
    })
    .await
    .map_err(|e| e.to_string())?;
    let mapped = buffer
        .slice(..)
        .get_mapped_range()
        .map_err(|e| e.to_string())?;
    // The reference layers have a lower-left origin. Deliver rows to PNG in top-down order.
    Ok(mapped
        .chunks_exact(stride)
        .rev()
        .flat_map(|v| v[..row].iter().copied())
        .collect())
}
