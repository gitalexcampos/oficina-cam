//! XYZ viewport annotations. Translation and work offset belong to the
//! caller. Drawing an elevation never sets a machine limit or selects a tool.
use super::planes::{place, LabelBox};
use egui::{pos2, vec2, Color32, FontFamily, FontId, Galley, Painter, Pos2, Rect, Shape, Stroke};
use oficina_parity::render::guides::{Frame, Stock};
use std::sync::Arc;

pub type Point = [f64; 2];
type Rgb = [u8; 3];
pub const FACE: &str = "Viewport bold";

pub struct Labels<'a> {
    pub heights: [&'a str; 3],
    pub origin: &'a str,
}

pub struct Plane {
    pub vertices: [Point; 4],
    pub leader: [Point; 2],
    pub label: [f64; 4],
    pub name: String,
    pub advance: f64,
    pub color: Rgb,
}

pub struct Axis {
    pub tip: Point,
    pub arrow: Option<[Point; 2]>,
    pub name: &'static str,
    pub color: Rgb,
}

pub struct Annotations {
    pub planes: Vec<Plane>,
    pub axes: [Axis; 3],
    pub origin: Point,
    pub name: String,
}

fn glyphs(p: &Painter, name: &str, px: f32, ink: Color32) -> Arc<Galley> {
    let font = FontId::new(px, FontFamily::Name(FACE.into()));
    let mut job = egui::text::LayoutJob::simple_singleline(name.into(), font, ink);
    job.round_output_to_gui = false;
    p.layout_job(job)
}

fn caption(p: &Painter, at: Pos2, name: &str, px: f32, ink: Color32) {
    let text = glyphs(p, name, px, ink);
    if let Some(row) = text.rows.first() {
        if let Some(first) = row.glyphs.first() {
            let top = at - vec2(0., row.pos.y + first.pos.y);
            p.galley(top, text, ink);
        }
    }
}

fn rgb([r, g, b]: Rgb) -> Color32 {
    Color32::from_rgb(r, g, b)
}
fn rgba([r, g, b]: Rgb, a: u8) -> Color32 {
    Color32::from_rgba_unmultiplied(r, g, b, a)
}

impl Annotations {
    /// XYZ, X+ with reference origin at [0,0,0]. Heights are in world Z.
    pub fn xyz(
        p: &Painter,
        frame: &Frame,
        stock: &Stock,
        viewport: Point,
        heights: [f64; 3],
        labels: Labels<'_>,
    ) -> Self {
        let project = |q| {
            let [x, y, _] = frame.project(q);
            [x, y]
        };
        let mut boxes: Vec<LabelBox> = Vec::new();
        let mut planes = Vec::new();
        let palette = [[0x7c, 0xd7, 0xef], [0xf1, 0xb3, 0x6c], [0x7d, 0xea, 0xc1]];
        for (i, z) in heights.into_iter().enumerate() {
            let vertices = stock.corners(None).map(|[x, y]| project([x, y, z]));
            let above = i == 2;
            let anchor = vertices.into_iter().skip(1).fold(vertices[0], |a, b| {
                let better = if above { b[1] < a[1] } else { b[0] > a[0] };
                if better {
                    b
                } else {
                    a
                }
            });
            let name = labels.heights[i];
            let advance = glyphs(p, name, 10., rgb(palette[i])).intrinsic_size().x as f64;
            let rect = place(
                viewport,
                &boxes,
                anchor,
                advance.ceil() + 12.,
                above,
                i == 1,
            );
            boxes.push(rect);
            planes.push(Plane {
                vertices,
                leader: [anchor, rect.closest(anchor)],
                label: rect.0,
                name: name.to_owned(),
                advance,
                color: palette[i],
            });
        }
        let origin = project([0.; 3]);
        let length = stock.size[0].max(stock.size[1]) * 0.12;
        let axes = std::array::from_fn(|i| {
            let mut end = [0.; 3];
            end[i] = length;
            let tip = project(end);
            let [x, y] = [tip[0] - origin[0], tip[1] - origin[1]];
            let arrow = if x.hypot(y) < 5. {
                None
            } else {
                let angle = y.atan2(x);
                Some(
                    [angle - 0.4, angle + 0.4]
                        .map(|a| [tip[0] - 8. * a.cos(), tip[1] - 8. * a.sin()]),
                )
            };
            Axis {
                tip,
                arrow,
                name: ["X+", "Y+", "Z+"][i],
                color: [[0xef, 0x69, 0x69], [0x7d, 0xd3, 0x7b], [0x83, 0xb4, 0xff]][i],
            }
        });
        Self {
            planes,
            axes,
            origin,
            name: labels.origin.to_owned(),
        }
    }

    pub fn paint(&self, p: &Painter, base: Pos2) {
        let at = |[x, y]: Point| pos2(base.x + x as f32, base.y + y as f32);
        for plane in &self.planes {
            let mut points = plane.vertices.map(at).to_vec();
            p.add(Shape::convex_polygon(
                points.clone(),
                rgba(plane.color, 10),
                Stroke::NONE,
            ));
            points.push(points[0]);
            p.extend(Shape::dashed_line(
                &points,
                Stroke::new(1.65, rgb(plane.color)),
                7.,
                4.,
            ));
        }
        for plane in &self.planes {
            p.line_segment(
                plane.leader.map(at),
                Stroke::new(1., rgba(plane.color, 0xb0)),
            );
        }
        for plane in &self.planes {
            let [x, y, w, h] = plane.label;
            let start = at([x, y]);
            p.rect_filled(
                Rect::from_min_size(start, vec2(w as f32, h as f32)),
                0.,
                rgba([16, 32, 37], 0xed),
            );
            caption(p, start + vec2(6., 13.), &plane.name, 10., rgb(plane.color));
        }
        for axis in &self.axes {
            let tip = at(axis.tip);
            let color = rgb(axis.color);
            p.line_segment([at(self.origin), tip], Stroke::new(2.5, color));
            if let Some([a, b]) = axis.arrow {
                p.add(Shape::convex_polygon(
                    vec![tip, at(a), at(b)],
                    color,
                    Stroke::NONE,
                ));
                caption(p, tip + vec2(5., -5.), axis.name, 12., color);
            }
        }
        let gold = rgb([0xf5, 0xdb, 0x89]);
        p.circle(
            at(self.origin),
            5.,
            rgb([16, 26, 28]),
            Stroke::new(2., gold),
        );
        caption(p, at(self.origin) + vec2(9., 14.), &self.name, 11., gold);
    }
}
