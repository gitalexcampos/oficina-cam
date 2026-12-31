//! Visible proximity or collision signal inside the simulation viewport. Decision and text
//! belong to the playback state. This overlay never handles input or resumes it.
use egui::{vec2, Color32, FontFamily, FontId, Painter, Rect, Stroke, StrokeKind};

pub const FACE: &str = "Segoe UI Semibold";

/// src/ui/workspace.css:477-478. Return the actual box for layout verification.
pub fn paint(p: &Painter, view: Rect, message: &str) -> Rect {
    banner(
        p,
        view,
        message,
        Color32::from_rgb(255, 220, 224),
        Color32::from_rgba_unmultiplied(57, 29, 35, 245),
        Color32::from_rgb(250, 116, 128),
    )
}

/// Default #sim-contact style for a proximity event without collision.
pub fn paint_near(p: &Painter, view: Rect, message: &str) -> Rect {
    banner(
        p,
        view,
        message,
        Color32::from_rgb(255, 211, 151),
        Color32::from_rgba_unmultiplied(40, 30, 18, 242),
        Color32::from_rgb(197, 139, 72),
    )
}

fn banner(
    p: &Painter,
    view: Rect,
    message: &str,
    color: Color32,
    background: Color32,
    border: Color32,
) -> Rect {
    let mut job = egui::text::LayoutJob::simple_singleline(
        message.to_owned(),
        FontId::new(12., FontFamily::Name(FACE.into())),
        color,
    );
    job.round_output_to_gui = false;
    job.wrap.max_width = (view.width() - 28. - 26.).max(1.);
    job.wrap.break_anywhere = false;
    job.halign = egui::Align::Center;
    for section in &mut job.sections {
        section.format.line_height = Some(12. * 1.45);
    }
    let text = p.layout_job(job);
    // Blink expresses used sizes in 1/64 CSS px. For a max-content box
    // round the inline advance up, and truncate the used line height.
    let available = (view.width() - 54.).max(1.);
    let advance = (text.intrinsic_size().x * 64.).ceil() / 64.;
    let line_height = (12.0_f32 * 1.45 * 64.).floor() / 64.;
    let size = vec2(
        advance.min(available) + 26.,
        text.rows.len() as f32 * line_height + 14.,
    );
    let rect = Rect::from_min_size(view.center_top() + vec2(-size.x / 2., 55.), size);
    let shadow = egui::epaint::Shadow {
        offset: [0, 2],
        blur: 8,
        spread: 0,
        color: Color32::from_rgba_unmultiplied(16, 24, 32, 68),
    };
    p.add(shadow.as_shape(rect, 5));
    p.rect(
        rect,
        5,
        background,
        Stroke::new(1., border),
        StrokeKind::Inside,
    );
    p.galley(rect.center_top() + vec2(0., 7.), text, color);
    rect
}
