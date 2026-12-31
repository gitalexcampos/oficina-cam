//! Paint each projected component once. Split the convex outline at the
//! gradient stops so that interpolation never smooths across a metal highlight.
use super::{Coat, Gradient, Point, FACE};
use egui::{vec2, Color32, FontFamily, FontId, Mesh, Painter, Pos2, Shape};

pub(super) fn color(rgb: u32) -> Color32 {
    let [_, r, g, b] = rgb.to_be_bytes();
    Color32::from_rgb(r, g, b)
}

impl Gradient {
    fn parameter(&self, [x, y]: Point) -> f64 {
        let [x0, y0, x1, y1] = self.ends;
        let dx = x1 - x0;
        let dy = y1 - y0;
        ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)
    }

    fn clip(&self, polygon: &[Point], stop: f64, lower: bool) -> Vec<Point> {
        let Some(&last) = polygon.last() else {
            return Vec::new();
        };
        let side = |point| {
            let value = self.parameter(point) - stop;
            if lower {
                value
            } else {
                -value
            }
        };
        let mut out = Vec::new();
        let mut a = last;
        let mut u = side(a);
        for &b in polygon {
            let v = side(b);
            if u * v < 0. {
                let t = u / (u - v);
                out.push(std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t));
            }
            if v >= 0. {
                out.push(b);
            }
            a = b;
            u = v;
        }
        out
    }

    fn mesh(&self, points: &[Point], at: impl Fn(Point) -> Pos2) -> Mesh {
        let mut mesh = Mesh::default();
        for stops in self.stops.windows(2) {
            let (low, dark) = stops[0];
            let (high, bright) = stops[1];
            let strip = self.clip(&self.clip(points, low, true), high, false);
            if strip.len() < 3 {
                continue;
            }
            let start = mesh.vertices.len() as u32;
            let a = dark.to_be_bytes();
            let b = bright.to_be_bytes();
            for point in strip {
                let t = ((self.parameter(point) - low) / (high - low)).clamp(0., 1.);
                let channel = |index: usize| {
                    let l = a[index] as f64;
                    (l + (b[index] as f64 - l) * t).round() as u8
                };
                let ink = Color32::from_rgb(channel(1), channel(2), channel(3));
                mesh.colored_vertex(at(point), ink);
            }
            for i in start + 2..mesh.vertices.len() as u32 {
                mesh.add_triangle(start, i - 1, i);
            }
        }
        mesh
    }
}

impl Coat {
    pub(super) fn paint(&self, p: &Painter, tip: Pos2, angle: f64, translucent: bool) {
        let (sin, cos) = angle.sin_cos();
        let at = |[x, y]: Point| tip + vec2((x * cos - y * sin) as f32, (x * sin + y * cos) as f32);
        let mut points = Vec::new();
        for command in &self.outline {
            command.append(&mut points);
        }
        // simulation-tool-view.js:157–170. The cap still has a rim, but
        // has no fill when the body below it is translucent.
        if !(translucent && self.cap) {
            let mut mesh = self.gradient.mesh(&points, at);
            if translucent {
                for vertex in &mut mesh.vertices {
                    vertex.color = vertex.color.gamma_multiply(0.30);
                }
            }
            p.add(Shape::mesh(mesh));
        }
        // Remove coincident arc endpoints before egui computes the stroke joins.
        let mut border: Vec<_> = points.into_iter().map(at).collect();
        border.dedup();
        if border.len() > 1 && border.first() == border.last() {
            border.pop();
        }
        if border.len() >= 3 {
            let stroke = if translucent && !self.cap {
                egui::Stroke::new(1., color(super::HOLDER[1]))
            } else {
                self.stroke
            };
            p.add(Shape::closed_line(border, stroke));
        }
    }
}

/// Canvas draws an outlined dot before its white fill and then the caption
/// on the unrotated baseline. egui approximates strokeText with offset glyphs.
pub(super) fn label(p: &Painter, tip: Pos2, text: &str, ink: Color32) {
    let edge = Color32::from_rgb(0x17, 0x23, 0x2c);
    p.circle_filled(tip, 4., edge);
    p.circle_filled(tip, 3., Color32::WHITE);
    let font = FontId::new(11., FontFamily::Name(FACE.into()));
    let mut job = egui::text::LayoutJob::simple_singleline(text.into(), font, Color32::PLACEHOLDER);
    job.round_output_to_gui = false;
    let glyphs = p.layout_job(job);
    let Some(row) = glyphs.rows.first() else {
        return;
    };
    let Some(first) = row.glyphs.first() else {
        return;
    };
    let top = tip + vec2(10., -8. - row.pos.y - first.pos.y);
    for i in 0..8 {
        let angle = i as f32 * std::f32::consts::FRAC_PI_4;
        let offset = vec2(angle.cos(), angle.sin()) * 1.5;
        p.galley(top + offset, glyphs.clone(), edge);
    }
    p.galley(top, glyphs, ink);
}
