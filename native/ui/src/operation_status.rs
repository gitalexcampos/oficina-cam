//! Bottom bar measured for the pt-BR XYZ example, without machine services.
//! The host supplies messages and formatted totals. No layout-specific text.
use egui::{pos2, Align2, Color32, FontId, Rect, Role, Sense, Ui, WidgetInfo};

/// src/cam/time-estimate.js, formatMachiningHours, measured domain.
pub fn hours(seconds: f64) -> String {
    if !seconds.is_finite() || seconds < 0. {
        return "—".into();
    }
    let t = seconds.round() as u64;
    format!("{} h {:02} min {:02} s", t / 3600, (t % 3600) / 60, t % 60)
}

pub fn show(ui: &mut Ui, tablet: bool, message: &str, total: &str) {
    show_bounds(ui, tablet, message, total);
}

/// tablet.css lowers the bar of a short window.
pub fn height(ui: &Ui, tablet: bool) -> f32 {
    match tablet {
        true if ui.ctx().content_rect().height() < 530. => 24.,
        true => 30.,
        false => 29.,
    }
}

pub fn show_bounds(ui: &mut Ui, tablet: bool, message: &str, total: &str) -> Rect {
    let screen = ui.ctx().content_rect();
    let height = height(ui, tablet);
    let padding = if tablet { 10. } else { 14. };
    let bar = Rect::from_min_max(pos2(screen.left(), screen.bottom() - height), screen.max);
    let painter = ui.painter_at(bar);
    painter.rect_filled(bar, 0., Color32::from_rgb(48, 55, 68));
    painter.rect_filled(
        Rect::from_min_max(bar.min, pos2(bar.right(), bar.top() + 1.)),
        0.,
        Color32::from_rgb(86, 96, 112),
    );
    let y = bar.center().y + 0.5;
    let mut right = bar.right() - padding;
    if !total.is_empty() {
        let rect = painter.text(
            pos2(right, y),
            Align2::RIGHT_CENTER,
            total,
            FontId::proportional(11.),
            Color32::from_rgb(209, 233, 251),
        );
        ui.interact(
            rect,
            ui.make_persistent_id("machining-estimate"),
            Sense::hover(),
        )
        .widget_info(|| WidgetInfo::labeled(Role::Label, true, total));
        right = rect.left() - 12.;
    }
    let left = bar.left() + padding;
    let text = Rect::from_min_max(pos2(left, y - 9.), pos2(right.max(left), y + 9.));
    painter.with_clip_rect(text).text(
        pos2(left, y),
        Align2::LEFT_CENTER,
        message,
        FontId::proportional(12.),
        Color32::from_rgb(193, 209, 226),
    );
    ui.interact(text, ui.make_persistent_id("status"), Sense::hover())
        .widget_info(|| WidgetInfo::labeled(Role::Label, true, message));
    text
}

#[test]
fn format_original_machining_hours() {
    // tests/auto/core/time-estimate.test.mjs
    for (seconds, expected) in [
        (0., "0 h 00 min 00 s"),
        (3599.6, "1 h 00 min 00 s"),
        (3661., "1 h 01 min 01 s"),
        (360000., "100 h 00 min 00 s"),
        (f64::NAN, "—"),
    ] {
        assert_eq!(hours(seconds), expected);
    }
}
