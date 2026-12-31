//! egui view of the existing untextured Canvas stock path for an XYZ detail.
//! The caller selects this path only for a single-valued field with no voids.
use super::{background::gradient, guides::Guides};
use egui::{pos2, Color32, Context, Painter, Rect, TextureHandle};
use oficina_parity::cam::region_playback::DetailPlayback;
use oficina_parity::render::guides::{Frame, Rotation, Stock};
use oficina_parity::render::stock_surface::{project_default, Polygon, Surface};

pub struct DetailView {
    pub block: Stock,
    pub region: [f64; 4],
    /// max of mounted tool, stock top and active safety plane.
    pub upper: f64,
    pub viewport: [f64; 2],
    pub rotation: Rotation,
    pub pan: [f64; 2],
    pub zoom: f64,
}

impl DetailView {
    pub fn camera(&self) -> Result<Frame, &'static str> {
        let [x0, x1, y0, y1] = self.region;
        let [bottom, upper] = [self.block.bottom, self.upper];
        let bounds = [x0, x1].into_iter().flat_map(|x| {
            [y0, y1]
                .into_iter()
                .flat_map(move |y| [[x, y, bottom], [x, y, upper]])
        });
        Frame::fit(
            self.block.size,
            self.viewport,
            self.rotation,
            self.pan,
            self.zoom,
            bounds,
        )
    }
}

/// One prepared frame, like the projected Canvas path list. Does not own or
/// advance the simulation. Construct from the current material when drawing.
pub struct DetailLayer {
    backdrop: TextureHandle,
    guides: Guides,
    fills: Vec<Polygon>,
}

impl DetailLayer {
    pub fn prepare(
        ctx: &Context,
        view: &DetailView,
        detail: &DetailPlayback,
    ) -> Result<Self, &'static str> {
        let frame = view.camera()?;
        let grid = detail.grid();
        let surface = Surface {
            origin_xy: grid.origin_xy,
            cells: grid.cells,
            pitch: grid.pitch,
            bottom: detail.bottom(),
            heights: detail.material().heights(),
        };
        let fills = project_default(&surface, &frame)?;
        let guides = Guides::region(&view.block, &frame, Some(view.region));
        let size = view.viewport.map(|v| v.round() as u32);
        if !size.into_iter().all(|v| (1..=4096).contains(&v)) {
            return Err("unsupported detail view dimensions");
        }
        let backdrop = ctx.load_texture("viewport", gradient(size), egui::TextureOptions::NEAREST);
        Ok(Self {
            backdrop,
            guides,
            fills,
        })
    }

    pub fn fills(&self) -> &[Polygon] {
        &self.fills
    }

    pub fn paint(&self, painter: &Painter, rect: Rect) {
        let paint = painter.with_clip_rect(rect);
        let uv = Rect::from_min_max(pos2(0., 0.), pos2(1., 1.));
        paint.image(self.backdrop.id(), rect, uv, Color32::WHITE);
        for line in &self.guides.grid {
            line.paint(&paint, rect.min);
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
        for line in &self.guides.edges {
            line.paint(&paint, rect.min);
        }
    }
}
