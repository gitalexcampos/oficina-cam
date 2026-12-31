//! The second action in the operation footer, labeled by the host.
use egui::{
    Align2, Color32, FontId, Rect, Response, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};

pub fn add_button(ui: &mut Ui, rect: Rect, label: &str) -> Response {
    let response = ui.interact(
        rect,
        ui.make_persistent_id("save-operation"),
        Sense::click(),
    );
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    let paint = ui.painter_at(rect.expand(3.));
    paint.rect_filled(rect.expand(3.), 0., Color32::from_rgb(44, 52, 64));
    paint.rect(
        rect,
        3.,
        Color32::from_rgb(61, 89, 112),
        Stroke::new(1., Color32::from_rgb(117, 178, 220)),
        StrokeKind::Inside,
    );
    paint.text(
        rect.center(),
        Align2::CENTER_CENTER,
        label,
        FontId::proportional(12.),
        Color32::from_rgb(212, 238, 255),
    );
    response
}
