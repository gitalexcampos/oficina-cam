//! pt-BR orientation cube from src/ui/view-cube.js and workspace.css.
//! Static fills only: the CSS 120 ms transition is not reproduced here.
use egui::{vec2, Color32, FontFamily, FontId, Painter, Pos2, Rect, Shape, Stroke, StrokeKind, Ui};
use oficina_parity::render::view_cube::{Cube, P};
use std::sync::Arc;

const FACES: [(&str, Color32); 5] = [
    ("SUPERIOR", Color32::from_rgb(189, 193, 197)),
    ("FRONTAL", Color32::from_rgb(157, 163, 170)),
    ("DIREITA", Color32::from_rgb(173, 178, 184)),
    ("TRASEIRA", Color32::from_rgb(157, 163, 170)),
    ("ESQUERDA", Color32::from_rgb(173, 178, 184)),
];
const AXES: [(&str, Color32); 3] = [
    ("X", Color32::from_rgb(240, 82, 82)),
    ("Y", Color32::from_rgb(101, 199, 104)),
    ("Z", Color32::from_rgb(96, 148, 255)),
];

pub(super) fn paint(
    ui: &Ui,
    rect: Rect,
    home: Rect,
    cube: &Cube,
    highlight: Option<usize>,
    tablet: bool,
) {
    // The SVG allows overflow. Only the enclosing viewport clips it.
    let p = ui.painter();
    let scale = rect.width() / 176.;
    let at = |[x, y]: P| rect.min + vec2(x as f32, y as f32) * scale;
    shadow(p, cube, scale, at);
    for (i, face) in cube.faces.iter().enumerate() {
        let Some(face) = face else { continue };
        let (name, base) = FACES[i];
        let hot = highlight == Some(i);
        // aria-pressed wins for fill; hover/focus still changes the stroke.
        let fill = if face.pressed {
            Color32::from_rgb(188, 214, 231)
        } else if hot {
            Color32::from_rgb(174, 211, 237)
        } else {
            base
        };
        let stroke = if hot {
            Stroke::new(2. * scale, Color32::from_rgb(209, 233, 255))
        } else {
            Stroke::new(1.1 * scale, Color32::from_rgb(94, 101, 110))
        };
        p.add(Shape::convex_polygon(
            face.vertices.map(at).to_vec(),
            fill,
            stroke,
        ));
        let grid = Color32::from_rgba_unmultiplied(115, 124, 134, 102);
        for line in face.grid {
            p.line_segment(line.map(at), Stroke::new(0.55 * scale, grid));
        }
        let [a, b, c, d, x, y] = face.matrix;
        let mut job = egui::text::LayoutJob::simple_singleline(
            name.to_owned(),
            FontId::new(9., FontFamily::Name("Segoe UI Semibold".into())),
            Color32::from_rgb(57, 67, 79),
        );
        job.sections[0].format.extra_letter_spacing = 0.15;
        let mut text = p.layout_job(job);
        // Transform the tessellated row, not just its anchor. Leave atlas UVs
        // in texels for egui to normalize once all glyphs have been allocated.
        let galley = Arc::make_mut(&mut text);
        let center = galley.rect.center();
        let row = &mut galley.rows[0];
        let visuals = &mut Arc::make_mut(&mut row.row).visuals;
        for vertex in &mut visuals.mesh.vertices {
            let delta = vertex.pos + row.pos.to_vec2() - center;
            let (u, v) = (f64::from(delta.x), f64::from(delta.y));
            vertex.pos = at([x + a * u + c * v, y + b * u + d * v]);
        }
        row.pos = Pos2::ZERO;
        visuals.mesh_bounds = visuals.mesh.calc_bounds();
        galley.mesh_bounds = visuals.mesh_bounds;
        p.galley(Pos2::ZERO, text, Color32::from_rgb(57, 67, 79));
    }

    for (axis, (name, color)) in cube.axes.iter().zip(AXES) {
        p.line_segment(axis.line.map(at), Stroke::new(2. * scale, color));
        // Only the letter disappears when the projected line is too short.
        if axis.visible {
            axis_label(p, name, color, at(axis.label), scale);
        }
    }
    paint_home(p, home, highlight == Some(5), tablet);
}

fn axis_label(p: &Painter, name: &str, color: Color32, at: Pos2, scale: f32) {
    let font = FontId::new(14. * scale, FontFamily::Name("Segoe UI Bold".into()));
    let text = p.layout_no_wrap(name.to_owned(), font, color);
    let origin = at - text.size() * 0.5;
    // Approximate SVG paint-order:stroke with a one-unit halo behind the fill.
    for i in 0..8 {
        let angle = i as f32 * std::f32::consts::FRAC_PI_4;
        let offset = vec2(angle.cos(), angle.sin()) * scale;
        p.galley_with_override_text_color(
            origin + offset,
            text.clone(),
            Color32::from_rgb(37, 41, 47),
        );
    }
    p.galley(origin, text, color);
}

// Vector approximation of drop-shadow(0 3px 3px #0004). CSS lengths are
// independent of viewBox scale. The blur samples omit the glyph silhouettes.
fn shadow(p: &Painter, cube: &Cube, scale: f32, at: impl Fn(P) -> Pos2) {
    let weights = [1., 4., 6., 4., 1.];
    for (i, x) in weights.into_iter().enumerate() {
        for (j, y) in weights.into_iter().enumerate() {
            // Composite black samples at optical depth -255 * ln(1 - 4/15).
            let alpha = (79_f32 * x * y / 256.).round() as u8;
            if alpha == 0 {
                continue;
            }
            let color = Color32::from_black_alpha(alpha);
            let offset = vec2(i as f32 - 2., j as f32 - 1.) * 3.;
            let cast = |point| at(point) + offset;
            for face in cube.faces.iter().flatten() {
                let points = face.vertices.map(cast);
                p.add(Shape::convex_polygon(points.to_vec(), color, Stroke::NONE));
            }
            for axis in &cube.axes {
                p.line_segment(axis.line.map(cast), Stroke::new(2. * scale, color));
            }
        }
    }
}

fn paint_home(p: &Painter, home: Rect, hot: bool, tablet: bool) {
    let opacity = if tablet || hot { 1. } else { 0.7 };
    let (bg, border) = if hot {
        (
            Color32::from_rgb(70, 89, 109),
            Stroke::new(1., Color32::from_rgb(153, 182, 208)),
        )
    } else {
        (
            Color32::from_rgba_unmultiplied(48, 57, 69, 136).gamma_multiply(opacity),
            Stroke::NONE,
        )
    };
    p.rect(home, 3., bg, border, StrokeKind::Inside);

    // The home SVG has its own square viewBox inside 1px border + 3px padding.
    let scale = (home.width().min(home.height()) - 8.) / 20.;
    let at = |x: f32, y: f32| home.center() + vec2(x - 10., y - 10.) * scale;
    let color = Color32::from_rgb(183, 199, 216).gamma_multiply(opacity);
    let stroke = Stroke::new(1.5 * scale, color);
    for path in [
        vec![at(2., 9.), at(10., 2.), at(18., 9.)],
        vec![at(5., 8.), at(5., 17.), at(15., 17.), at(15., 8.)],
        vec![at(8., 17.), at(8., 11.), at(12., 11.), at(12., 17.)],
    ] {
        p.circle_filled(path[0], stroke.width * 0.5, color);
        p.circle_filled(path[path.len() - 1], stroke.width * 0.5, color);
        p.add(Shape::line(path, stroke));
    }
}
