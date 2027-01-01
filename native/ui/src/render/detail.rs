//! egui view of the existing untextured Canvas stock path for an XYZ detail.
//! The caller selects this path only for a single-valued field with no voids.
mod texture;
use super::{background::gradient, guides::Guides};
use super::{machine::MachineScene, stock_gpu::StockStats};
use egui::{pos2, Color32, Context, Painter, Rect, TextureHandle};
use egui_wgpu::RenderState;
use oficina_parity::cam::region_playback::DetailPlayback;
use oficina_parity::render::guides::{Frame, Framing, Rotation, Stock};
use oficina_parity::render::stock_surface::{project_default, Polygon, Surface};
use texture::StockTexture;

#[derive(Clone, Copy)]
pub struct DetailView {
    pub block: Stock,
    pub region: [f64; 4],
    /// Camera extent only. Zero for a detail, holder radius for the
    /// checked whole-block setup. Never expand guides or stock material.
    pub holder_extent: f64,
    /// Illustrative neutral machine envelope for framing, in part coordinates.
    pub machine_bounds: Option<[[f64; 3]; 8]>,
    /// max of mounted tool, stock top and active safety plane.
    pub upper: f64,
    pub viewport: [f64; 2],
    pub rotation: Rotation,
    pub pan: [f64; 2],
    pub zoom: f64,
}

impl DetailView {
    pub fn camera(&self) -> Result<Frame, &'static str> {
        if let Some(bounds) = self.machine_bounds {
            return Frame::fit_for(
                self.block.size,
                self.viewport,
                self.rotation,
                self.pan,
                self.zoom,
                bounds,
                Framing::Machine,
            );
        }
        self.camera_for(Framing::Standard)
    }

    pub(crate) fn camera_for(&self, framing: Framing) -> Result<Frame, &'static str> {
        let [x0, x1, y0, y1] = self.region;
        let e = self.holder_extent;
        if !e.is_finite() || e < 0. {
            return Err("invalid frame extent");
        }
        let (x0, x1, y0, y1) = (x0 - e, x1 + e, y0 - e, y1 + e);
        let [bottom, upper] = [self.block.bottom, self.upper];
        let bounds = [x0, x1].into_iter().flat_map(|x| {
            [y0, y1]
                .into_iter()
                .flat_map(move |y| [[x, y, bottom], [x, y, upper]])
        });
        Frame::fit_for(
            self.block.size,
            self.viewport,
            self.rotation,
            self.pan,
            self.zoom,
            bounds,
            framing,
        )
    }
}

/// One prepared frame, like the projected Canvas path list. Does not own or
/// advance the simulation. Construct from the current material when drawing.
pub struct DetailLayer {
    backdrop: TextureHandle,
    guides: Guides,
    show_guides: bool,
    fills: Vec<Polygon>,
    gpu: Option<StockTexture>,
}

fn stock_surface(detail: &DetailPlayback) -> Surface<'_> {
    let grid = detail.grid();
    Surface {
        origin_xy: grid.origin_xy,
        cells: grid.cells,
        pitch: grid.pitch,
        bottom: detail.bottom(),
        heights: detail.material().heights(),
    }
}

impl DetailLayer {
    /// Retain the stock buffers and redraw with the same frame that prepared this layer.
    pub fn set_machine(
        &mut self,
        scene: Option<&MachineScene<'_>>,
        frame: &Frame,
        viewport: [f64; 2],
    ) -> Result<(), &'static str> {
        match (&mut self.gpu, scene) {
            (Some(gpu), scene) => gpu.set_machine(scene, frame, viewport)?,
            (None, Some(_)) => return Err("machine display requires a GPU stock layer"),
            (None, None) => (),
        }
        self.show_guides = scene.is_none();
        Ok(())
    }

    pub fn machine_rows(&self) -> Option<[[f32; 4]; 3]> {
        self.gpu.as_ref().and_then(StockTexture::machine_rows)
    }

    pub fn machine_draws(&self) -> Vec<f64> {
        self.gpu
            .as_ref()
            .map_or_else(Vec::new, StockTexture::machine_draws)
    }

    pub fn guides_visible(&self) -> bool {
        self.show_guides
    }

    pub fn material_id(&self) -> Option<u8> {
        self.gpu.as_ref().map(StockTexture::material_id)
    }

    /// Use the same playback as prepare_in_frame. A new stock or changed
    /// heights require a new layer before applying display preferences.
    pub fn set_material(
        &mut self,
        detail: &DetailPlayback,
        id: u8,
        preview: bool,
    ) -> Result<(), &'static str> {
        self.gpu
            .as_mut()
            .ok_or("stock materials require a GPU layer")?
            .set_material(
                &stock_surface(detail),
                detail.max_initial_height(),
                id,
                preview,
            )
    }

    /// Some selects the untextured studio path at DPR 1. None selects Canvas.
    /// Both require a plain height field with no fixtures. Bind a machine scene
    /// separately to a GPU layer using the same frame.
    pub fn prepare(
        ctx: &Context,
        view: &DetailView,
        detail: &DetailPlayback,
        renderer: Option<&RenderState>,
    ) -> Result<Self, &'static str> {
        Self::prepare_in_frame(ctx, view, detail, renderer, &view.camera()?)
    }

    /// Keep material, guides, axes and stock-origin controls on one projection.
    pub(crate) fn prepare_in_frame(
        ctx: &Context,
        view: &DetailView,
        detail: &DetailPlayback,
        renderer: Option<&RenderState>,
        frame: &Frame,
    ) -> Result<Self, &'static str> {
        let surface = stock_surface(detail);
        let guides = Guides::region(&view.block, frame, Some(view.region));
        let size = view.viewport.map(|v| v.round() as u32);
        if !size.into_iter().all(|v| (1..=4096).contains(&v)) {
            return Err("unsupported detail view dimensions");
        }
        let (fills, gpu) = match renderer {
            Some(state) => (
                vec![],
                Some(StockTexture::draw(state, view.viewport, &surface, frame)?),
            ),
            None => (project_default(&surface, frame)?, None),
        };
        let backdrop = ctx.load_texture("viewport", gradient(size), egui::TextureOptions::NEAREST);
        Ok(Self {
            backdrop,
            guides,
            show_guides: view.machine_bounds.is_none(),
            fills,
            gpu,
        })
    }

    pub fn stats(&self) -> Option<StockStats> {
        self.gpu.as_ref().map(StockTexture::stats)
    }

    /// Light XYZ, normalized contrast and raking flag, as submitted to WGSL.
    /// The CPU fallback does not use the GPU lighting model.
    pub fn lighting(&self) -> Option<[f32; 5]> {
        self.gpu.as_ref().map(StockTexture::lighting)
    }

    /// Relight this projection without rebuilding the mesh or touching playback.
    /// The inspector supplies degrees (0..=360) and percent (0..=100).
    pub fn set_lighting(
        &mut self,
        grazing: bool,
        angle: u16,
        contrast: u8,
    ) -> Result<(), &'static str> {
        self.gpu
            .as_mut()
            .ok_or("stock lighting requires a GPU layer")?
            .set_lighting(grazing, angle, contrast)
    }

    pub fn fills(&self) -> &[Polygon] {
        &self.fills
    }

    /// Grade and backdrop common to sim-view stock and model.
    pub fn paint_grid(&self, painter: &Painter, rect: Rect) {
        let paint = painter.with_clip_rect(rect);
        let uv = Rect::from_min_max(pos2(0., 0.), pos2(1., 1.));
        paint.image(self.backdrop.id(), rect, uv, Color32::WHITE);
        if self.show_guides {
            for line in &self.guides.grid {
                line.paint(&paint, rect.min);
            }
        }
    }

    pub fn paint(&self, painter: &Painter, rect: Rect) {
        self.paint_grid(painter, rect);
        let paint = painter.with_clip_rect(rect);
        if let Some(layer) = &self.gpu {
            layer.paint(&paint, rect);
        }
        for poly in &self.fills {
            let [r, g, b] = poly.color;
            let mut points: Vec<_> = poly
                .points()
                .iter()
                .map(|p| pos2(rect.left() + p[0] as f32, rect.top() + p[1] as f32))
                .collect();
            // Canvas accepts either winding. egui's AA fringe requires clockwise
            // vertices in screen coordinates. Very acute edges can produce long
            // miters, so draw those faces as triangles without an AA fringe.
            let ab = points[1] - points[0];
            let ac = points[2] - points[0];
            let area = ab.x * ac.y - ab.y * ac.x;
            if area < 0. {
                points.reverse();
            }
            let sharp = (0..points.len()).any(|i| {
                let n = points.len();
                let a = points[(i + n - 1) % n] - points[i];
                let b = points[(i + 1) % n] - points[i];
                a.dot(b) >= 0.98 * (a.length_sq() * b.length_sq()).sqrt()
            });
            if sharp {
                let mut mesh = egui::Mesh::default();
                for p in points {
                    mesh.colored_vertex(p, Color32::from_rgb(r, g, b));
                }
                mesh.add_triangle(0, 1, 2);
                if mesh.vertices.len() == 4 {
                    mesh.add_triangle(0, 2, 3);
                }
                paint.add(egui::Shape::mesh(mesh));
                continue;
            }
            paint.add(egui::Shape::convex_polygon(
                points,
                Color32::from_rgb(r, g, b),
                egui::Stroke::NONE,
            ));
        }
        self.paint_edges(painter, rect);
    }

    pub fn paint_edges(&self, painter: &Painter, rect: Rect) {
        let paint = painter.with_clip_rect(rect);
        if self.show_guides {
            for line in &self.guides.edges {
                line.paint(&paint, rect.min);
            }
        }
    }
}
