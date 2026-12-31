//! The operation footer supplies the measured content rectangle and its state.
//! The button signals an intent. It has no authority to execute machine output.
use egui::{Align2, Color32, FontFamily, FontId, Rect, Response, Role, Sense, Ui, WidgetInfo};

pub const BUTTON_FACE: &str = "Segoe UI Bold";

pub fn generate_button(ui: &mut Ui, rect: Rect, label: &str) -> Response {
    let id = ui.make_persistent_id("generate");
    let response = ui.interact(rect, id, Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    let paint = ui.painter_at(rect.expand(3.));
    if response.has_focus() && !response.is_pointer_button_down_on() && !response.clicked() {
        paint.rect_stroke(
            rect.expand(2.),
            5.,
            egui::Stroke::new(2., Color32::from_rgb(155, 211, 255)),
            egui::StrokeKind::Middle,
        );
    }
    paint.rect_filled(rect, 3., Color32::from_rgb(128, 197, 244));
    let font = FontId::new(12., FontFamily::Name(BUTTON_FACE.into()));
    let ink = Color32::from_rgb(20, 45, 64);
    // The translated DOM is a single text node, including the space and arrow.
    paint.text(rect.center(), Align2::CENTER_CENTER, label, font, ink);
    response
}
