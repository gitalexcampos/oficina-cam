//! Shared egui picking surface and translated controls for P49.
use super::geometry::{normal, Corner, Facet, Region, Surface};
use egui::{
    vec2, Align, Align2, Color32 as C, FontId, Frame as InputFrame, Layout, Mesh, Pos2, Rect,
    Response, Role, Sense, Stroke, StrokeKind, TextEdit, Ui, UiBuilder, WidgetInfo,
};
use oficina_parity::render::guides::{Frame, Point};

pub(super) const PANEL: C = C::from_rgb(48, 56, 68);
const TEXT: C = C::from_rgb(225, 234, 242);
const ACCENT: C = C::from_rgb(155, 211, 255);
const PINK: C = C::from_rgb(255, 182, 242);

pub(super) fn text(ui: &Ui, rect: Rect, label: &str, active: bool) {
    let painter = ui.painter_at(rect);
    let ink = if active { ACCENT } else { TEXT };
    let galley = painter.layout(
        label.to_owned(),
        FontId::proportional(13.),
        ink,
        rect.width() - 6.,
    );
    painter.galley(rect.center() - galley.size() / 2., galley, ink);
}

pub(super) fn button(ui: &Ui, rect: Rect, id: &str, label: &str, active: bool) -> Response {
    let response = ui.interact(rect, ui.make_persistent_id(id), Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    if response.clicked() {
        response.request_focus();
    }
    let edge = if response.has_focus() || response.hovered() {
        ACCENT
    } else {
        C::from_gray(104)
    };
    let fill = if active {
        C::from_rgb(41, 68, 93)
    } else {
        C::from_rgb(53, 63, 77)
    };
    ui.painter()
        .rect(rect, 4., fill, Stroke::new(1.5, edge), StrokeKind::Inside);
    text(ui, rect, label, active);
    response
}

pub(super) fn slope(ui: &mut Ui, rect: Rect, id: &str, label: &str, value: &mut String) -> bool {
    let title = Rect::from_min_max(rect.min - vec2(0., 22.), rect.right_top());
    text(ui, title, label, false);
    let name = ui.interact(title, ui.make_persistent_id((id, "label")), Sense::hover());
    name.widget_info(|| WidgetInfo::labeled(Role::Label, ui.is_enabled(), label));
    let key = ui.make_persistent_id(id);
    let focus = ui.memory(|m| m.has_focus(key));
    let edge = if focus { ACCENT } else { C::from_gray(104) };
    ui.painter().rect(
        rect,
        4.,
        C::from_rgb(36, 43, 53),
        Stroke::new(1.5, edge),
        StrokeKind::Inside,
    );
    let mut child = ui.new_child(
        UiBuilder::new()
            .max_rect(rect)
            .layout(Layout::top_down(Align::Min)),
    );
    let mut edit = TextEdit::singleline(value)
        .font(FontId::proportional(16.))
        .id(key)
        .frame(InputFrame::NONE.inner_margin(egui::Margin::symmetric(9, 0)))
        .min_size(rect.size())
        .desired_width(rect.width() - 18.)
        .text_color(TEXT)
        .align(Align2::LEFT_CENTER)
        .show(&mut child);
    if edit.response.gained_focus() {
        edit.state
            .cursor
            .set_char_range(Some(egui::text::CCursorRange::select_all_str(value)));
        edit.state.store(ui.ctx(), key);
    }
    egui::Response::clone(&edit.response)
        .labelled_by(name.id)
        .changed()
}

fn project(frame: &Frame, origin: Pos2, p: Point) -> Pos2 {
    let [x, y, _] = frame.project(p);
    origin + vec2(x as f32, y as f32)
}

pub(super) fn witness(frame: &Frame, view: Rect, point: Corner) -> Pos2 {
    let [x, y, _] = frame.project([point[0], point[1], 0.]);
    // Test input only. The browser rounds the local projection to pixels
    // then transmits global pointer positions at hundredth-pixel precision.
    // This is separate from the runtime inverse projection.
    let absolute = |origin: f32, local: f64| {
        (((f64::from(origin) + local.round()) * 100.).trunc() / 100.) as f32
    };
    egui::pos2(absolute(view.left(), x), absolute(view.top(), y))
}

pub(super) fn surface(
    ui: &Ui,
    rect: Rect,
    frame: &Frame,
    model: &Surface,
    facets: &[Facet],
    top: bool,
) {
    let paint = ui.painter_at(rect);
    paint.rect_filled(rect, 0., C::from_rgb(30, 39, 52));
    let mut mesh = Mesh::default();
    let mut triangle = |points: [Point; 3], color| {
        let i = mesh.vertices.len() as u32;
        for p in points {
            mesh.colored_vertex(project(frame, rect.min, p), color);
        }
        mesh.add_triangle(i, i + 1, i + 2);
    };
    // The trusted height-field triangles never occlude each other in top view.
    for &vertices in &model.triangles {
        let [x, y, z] = normal(vertices);
        let light = (0.55 * x - 0.3 * y + 0.75 * z) / x.hypot(y).hypot(z);
        let shade = (light.clamp(0., 1.) * 104.) as u8;
        triangle(vertices, C::from_rgb(47 + shade, 72 + shade, 102 + shade));
    }
    if top {
        for facet in facets {
            let poly = &facet.vertices;
            for i in 1..poly.len() - 1 {
                triangle([poly[0], poly[i], poly[i + 1]], C::from_rgb(205, 119, 185));
            }
        }
    }
    paint.add(mesh);
}

pub(super) fn overlay(
    ui: &Ui,
    rect: Rect,
    frame: &Frame,
    region: Option<Region>,
    first: Option<Corner>,
) {
    let paint = ui.painter_at(rect);
    let at = |[x, y]: Corner| project(frame, rect.min, [x, y, 0.]);
    if let Some([p, q]) = region {
        let outline = Rect::from_two_pos(at(p), at(q));
        paint.rect_stroke(outline, 0., Stroke::new(2., PINK), StrokeKind::Middle);
    }
    if let Some(p) = first {
        paint.circle_filled(at(p), 4., PINK);
    }
}

pub(super) fn paths(ui: &Ui, rect: Rect, frame: &Frame, paths: &[Vec<Point>]) {
    let painter = ui.painter_at(rect);
    for path in paths {
        let vertices = path
            .iter()
            .map(|&point| project(frame, rect.min, point))
            .collect();
        painter.add(egui::Shape::line(
            vertices,
            Stroke::new(1.5, C::from_rgb(100, 247, 202)),
        ));
    }
}
