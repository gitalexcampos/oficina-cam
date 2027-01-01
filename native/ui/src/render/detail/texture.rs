//! Holds a registered stock texture and its reusable pass for egui. The texture ID is
//! owned by this layer, not by the simulation or the viewport's background.
use super::super::{
    machine::MachineScene,
    stock_gpu::{layer_size, StockPass, StockStats},
};
use egui::{pos2, Color32, Painter, Rect, TextureId};
use egui_wgpu::RenderState;
use oficina_parity::render::{guides::Frame, stock_surface::Surface};
use wgpu::*;

pub(super) struct StockTexture {
    state: RenderState,
    id: TextureId,
    view: TextureView,
    pass: StockPass,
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
        let pass = StockPass::prepare(device, &view, size, viewport, surface, frame)?;
        Self::render(state, &pass, &view);
        let id = state
            .renderer
            .write()
            .register_native_texture(device, &view, FilterMode::Nearest);
        Ok(Self {
            state: state.clone(),
            id,
            view,
            pass,
        })
    }

    fn render(state: &RenderState, pass: &StockPass, view: &TextureView) {
        let mut encoder = state.device.create_command_encoder(&Default::default());
        pass.draw(&mut encoder, view);
        state.queue.submit([encoder.finish()]);
    }

    pub fn stats(&self) -> StockStats {
        self.pass.stats
    }

    pub fn material_id(&self) -> u8 {
        self.pass.material_id()
    }

    pub fn set_material(
        &mut self,
        surface: &Surface<'_>,
        initial: f64,
        id: u8,
        preview: bool,
    ) -> Result<(), &'static str> {
        if self.pass.set_material(
            &self.state.device,
            &self.state.queue,
            surface,
            initial,
            id,
            preview,
        )? {
            Self::render(&self.state, &self.pass, &self.view);
        }
        Ok(())
    }

    pub fn set_machine(
        &mut self,
        scene: Option<&MachineScene<'_>>,
        frame: &Frame,
        viewport: [f64; 2],
    ) -> Result<(), &'static str> {
        if self.pass.set_machine(
            &self.state.device,
            &self.state.queue,
            scene,
            frame,
            viewport,
        )? {
            Self::render(&self.state, &self.pass, &self.view);
        }
        Ok(())
    }

    pub fn machine_rows(&self) -> Option<[[f32; 4]; 3]> {
        self.pass.machine_rows()
    }

    pub fn machine_draws(&self) -> Vec<f64> {
        self.pass.machine_draws()
    }

    pub fn lighting(&self) -> [f32; 5] {
        self.pass.lighting()
    }

    pub fn set_lighting(
        &mut self,
        grazing: bool,
        angle: u16,
        contrast: u8,
    ) -> Result<(), &'static str> {
        if self
            .pass
            .set_lighting(&self.state.queue, grazing, angle, contrast)?
        {
            Self::render(&self.state, &self.pass, &self.view);
        }
        Ok(())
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
