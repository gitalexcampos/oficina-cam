//! Holds a registered, single-frame stock layer for egui. The texture ID is
//! owned by this layer, not by the simulation or the viewport's background.
use super::super::stock_gpu::{draw_stock, layer_size, StockStats};
use egui::{pos2, Color32, Painter, Rect, TextureId};
use egui_wgpu::RenderState;
use oficina_parity::render::{guides::Frame, stock_surface::Surface};
use wgpu::*;

pub(super) struct StockTexture {
    state: RenderState,
    id: TextureId,
    pub stats: StockStats,
}

impl StockTexture {
    pub fn draw(
        state: &RenderState,
        viewport: [f64; 2],
        surface: &Surface<'_>,
        frame: &Frame,
    ) -> Result<Self, &'static str> {
        let size = layer_size(viewport)?;
        let device = &state.device;
        let view = device
            .create_texture(&TextureDescriptor {
                label: Some("XYZ stock"),
                size: Extent3d {
                    width: size[0],
                    height: size[1],
                    depth_or_array_layers: 1,
                },
                format: TextureFormat::Rgba8Unorm,
                dimension: TextureDimension::D2,
                mip_level_count: 1,
                sample_count: 1,
                usage: TextureUsages::RENDER_ATTACHMENT | TextureUsages::TEXTURE_BINDING,
                view_formats: &[],
            })
            .create_view(&Default::default());
        let mut encoder = device.create_command_encoder(&Default::default());
        let stats = draw_stock(device, &mut encoder, &view, size, viewport, surface, frame)?;
        state.queue.submit([encoder.finish()]);
        let id = state
            .renderer
            .write()
            .register_native_texture(device, &view, FilterMode::Nearest);
        Ok(Self {
            state: state.clone(),
            id,
            stats,
        })
    }

    pub fn paint(&self, painter: &Painter, rect: Rect) {
        let uv = Rect::from_min_max(pos2(0., 1.), pos2(1., 0.));
        painter.image(self.id, rect, uv, Color32::WHITE);
    }
}

impl Drop for StockTexture {
    fn drop(&mut self) {
        self.state.renderer.write().free_texture(&self.id);
    }
}
