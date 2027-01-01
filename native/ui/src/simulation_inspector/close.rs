//! Close the inspector. Folding the tablet drawer is a separate action.
use crate::localization::Language;
use egui::{vec2, Align2, Color32, FontId, Rect, Response, Role, Sense, Ui, WidgetInfo};

pub fn close_button(ui: &mut Ui, side: Rect, tablet: bool, language: Language) -> Response {
    let (size, offset) = if tablet {
        (vec2(44., 44.), vec2(-44., 0.))
    } else {
        (vec2(25.0625, 22.), vec2(-37.0625, 10.5))
    };
    let rect = Rect::from_min_size(side.right_top() + offset, size);
    let response = ui.interact(
        rect,
        ui.make_persistent_id("close-inspector"),
        Sense::click(),
    );
    response.widget_info(|| {
        WidgetInfo::labeled(
            Role::Button,
            ui.is_enabled(),
            language.text("Fechar painel de opções"),
        )
    });
    let p = ui.painter();
    if response.hovered() {
        p.rect_filled(rect, 3., Color32::from_rgb(78, 96, 116));
    }
    if response.has_focus() {
        p.rect_stroke(
            rect,
            3.,
            egui::Stroke::new(1., Color32::WHITE),
            egui::StrokeKind::Inside,
        );
    }
    p.text(
        rect.center(),
        Align2::CENTER_CENTER,
        "×",
        FontId::proportional(21.),
        Color32::from_rgb(225, 229, 234),
    );
    response
}
