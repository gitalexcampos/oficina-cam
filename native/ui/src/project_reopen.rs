//! Controls for opening a copy and recalculating a stored operation.
//! The host supplies validated document state, never drawing commands from the file.
pub mod dialog;
mod tree;
use crate::{generate::BUTTON_FACE, localization::Language};
use egui::{
    pos2, vec2, Align2, Color32 as C, FontId, Rect, Response, Role, Sense, Shape, Stroke,
    StrokeKind, Ui, WidgetInfo,
};
pub use tree::{Browse, Navigator};

const RGB: fn(u8, u8, u8) -> C = C::from_rgb;

pub struct Entry {
    pub title: String,
    pub detail: String,
    pub badge: &'static str,
    pub timing: String,
    pub pending: bool,
    pub selected: bool,
    pub highlighted: bool,
}

/// The sole tab in the clean-session exercise is a readout. It does
/// not present unconnected controls for deleting or switching projects.
pub fn current_tab(ui: &Ui, tablet: bool, project: &str, dirty: bool) {
    let start = if tablet {
        pos2(83.359375, 2.)
    } else {
        pos2(9., 41.)
    };
    let text = if dirty {
        format!("{project}  ●")
    } else {
        project.to_owned()
    };
    let label = ui.painter().layout_no_wrap(
        text.clone(),
        FontId::new(12., egui::FontFamily::Name(BUTTON_FACE.into())),
        RGB(225, 232, 241),
    );
    let r = Rect::from_min_size(
        start,
        vec2(
            (label.size().x + 26.).min(ui.ctx().content_rect().right() - start.x),
            if tablet { 42. } else { 29. },
        ),
    );
    let p = ui.painter_at(r);
    p.rect(
        r,
        4.,
        RGB(57, 70, 85),
        Stroke::new(1., RGB(102, 144, 176)),
        StrokeKind::Inside,
    );
    p.galley(r.center() - label.size() / 2., label, C::WHITE);
    ui.interact(r, ui.make_persistent_id("project-document"), Sense::hover())
        .widget_info(|| WidgetInfo::labeled(Role::Label, true, &text));
}

/// src/ui/workspace.js icons.open, same viewBox as the save control.
pub(super) fn open_button(ui: &mut Ui, tablet: bool, l: Language, available: bool) -> Response {
    let r = if tablet {
        Rect::from_min_size(pos2(10., 148.), vec2(98.328125, 64.))
    } else {
        Rect::from_min_size(pos2(175.59375, 75.), vec2(53.5, 59.296875))
    };
    let label = l.text("Abrir projeto");
    let response = ui.interact(
        r,
        ui.make_persistent_id("ribbon-project-open"),
        if available {
            Sense::click()
        } else {
            Sense::hover()
        },
    );
    response.widget_info(|| WidgetInfo::labeled(Role::Button, available && ui.is_enabled(), label));
    if response.clicked() {
        response.request_focus();
    }
    let mut p = ui.painter_at(r.expand(3.));
    if !available {
        p.set_opacity(0.60);
    }
    if tablet || response.hovered() || response.has_focus() {
        p.rect(
            r,
            4.,
            RGB(60, 81, 100),
            Stroke::new(1., RGB(107, 157, 193)),
            StrokeKind::Inside,
        );
    }
    let scale = if tablet { 22. / 34. } else { 24. / 32. };
    let anchor = pos2(r.center().x, r.top() + if tablet { 6. } else { 3. });
    let pt = |x: f32, y: f32| anchor + vec2(x - 16., y) * scale;
    let stroke = Stroke::new(1.35, RGB(164, 217, 255));
    p.add(Shape::closed_line(
        vec![
            pt(3., 10.),
            pt(13., 10.),
            pt(16., 14.),
            pt(29., 14.),
            pt(25., 29.),
            pt(3., 29.),
        ],
        stroke,
    ));
    p.add(Shape::line(
        vec![
            pt(3., 22.),
            pt(3., 6.),
            pt(14., 6.),
            pt(18., 10.),
            pt(27., 10.),
            pt(27., 14.),
        ],
        stroke,
    ));
    let font = FontId::proportional(11.);
    if tablet {
        p.text(
            pos2(r.center().x, 191.9375),
            Align2::CENTER_CENTER,
            label,
            font,
            C::WHITE,
        );
    } else {
        for (i, line) in label.splitn(2, ' ').enumerate() {
            p.text(
                pos2(r.center().x, 111.5 + i as f32 * 13.),
                Align2::CENTER_CENTER,
                line,
                font.clone(),
                C::WHITE,
            );
        }
    }
    if available {
        response.on_hover_cursor(egui::CursorIcon::PointingHand)
    } else {
        response
    }
}
