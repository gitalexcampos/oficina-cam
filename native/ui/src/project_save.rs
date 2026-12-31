//! Save controls for the three measured XYZ frames. The command host
//! supplies localized labels, tracks the document and owns platform effects.
use crate::generate::BUTTON_FACE;
use egui::{
    pos2, vec2, Align2, Color32, CornerRadius, FontFamily, FontId, Painter, Rect, Response, Role,
    Sense, Shape, Stroke, StrokeKind, Ui, WidgetInfo,
};

pub const SAVE_FACE: &str = "Segoe UI Semibold";
const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;

fn action(ui: &mut Ui, rect: Rect, id: &str, label: &str) -> Response {
    let r = ui.interact(rect, ui.make_persistent_id(id), Sense::click());
    r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    if r.clicked() {
        r.request_focus();
    }
    r
}

// src/ui/workspace.js, icons.save. SVG viewBox 0 0 32 34 with xMidYMid meet.
// The fill belongs to the path, not to the square containing the icon.
fn icon(p: &Painter, r: Rect, ink: Color32) {
    let scale = (r.width() / 32.).min(r.height() / 34.);
    let point = |(x, y): (f32, f32)| r.center() + vec2(x - 16., y - 17.) * scale;
    let line = Stroke::new(1.65 * scale, ink);
    let outline = [
        (5., 3.),
        (25., 3.),
        (29., 7.),
        (29., 31.),
        (3., 31.),
        (3., 3.),
    ]
    .map(point);
    p.add(Shape::convex_polygon(
        outline.to_vec(),
        Color32::from_rgba_unmultiplied(107, 185, 242, 43),
        line,
    ));
    for path in [
        [(9., 3.), (9., 12.), (23., 12.), (23., 3.)],
        [(8., 31.), (8., 19.), (24., 19.), (24., 31.)],
    ] {
        p.add(Shape::line(path.map(point).to_vec(), line));
    }
    p.line_segment([(19., 5.), (19., 10.)].map(point), line);
}

pub fn project_tab(ui: &mut Ui, label: &str) -> Response {
    let y = if ui.ctx().content_rect().width() == 1024. {
        387.09375
    } else {
        502.296875
    };
    let r = Rect::from_min_size(pos2(0., y), vec2(44., 59.390625));
    let response = action(ui, r, "touch-project", label);
    let p = ui.painter_at(r.expand(3.));
    p.rect(
        r,
        CornerRadius {
            nw: 0,
            sw: 0,
            ne: 8,
            se: 8,
        },
        RGB(53, 71, 91),
        Stroke::new(1., RGB(113, 138, 170)),
        StrokeKind::Inside,
    );
    let ink = RGB(225, 229, 234);
    let galley = p.layout_no_wrap(label.to_owned(), FontId::proportional(13.), ink);
    let text = egui::epaint::TextShape::new(r.center() - galley.size() * 0.5, galley, ink);
    p.add(text.with_angle_and_anchor(-std::f32::consts::FRAC_PI_2, Align2::CENTER_CENTER));
    response
}

pub fn panel_width(screen: f32) -> f32 {
    328_f32.min(0.46 * screen)
}

pub fn project_panel(ui: &mut Ui, label: &str) {
    let panel = Rect::from_min_max(
        pos2(0., 100.),
        pos2(
            panel_width(ui.ctx().content_rect().width()),
            ui.ctx().content_rect().bottom() - 30.,
        ),
    );
    let p = ui.painter_at(panel);
    p.rect_filled(panel, 0., RGB(48, 54, 64));
    p.rect_filled(
        Rect::from_min_size(panel.min, vec2(327., 120.)),
        0.,
        RGB(39, 51, 65),
    );
    p.rect_filled(
        Rect::from_min_size(pos2(0., 220.), vec2(327., 1.)),
        0.,
        RGB(73, 88, 101),
    );
    p.text(
        pos2(14., 122.),
        Align2::LEFT_CENTER,
        label,
        FontId::new(14., FontFamily::Name(BUTTON_FACE.into())),
        RGB(222, 235, 250),
    );
}

/// Return the measured hit area, including the transparent parts of the ribbon.
pub fn button(ui: &mut Ui, tablet: bool, label: &str) -> Response {
    let r = if tablet {
        Rect::from_min_size(pos2(114.328125, 148.), vec2(98.328125, 64.))
    } else {
        Rect::from_min_size(pos2(231.09375, 75.), vec2(53.5, 59.296875))
    };
    let response = action(ui, r, "ribbon-project-save", label);
    let p = ui.painter_at(r.expand(4.));
    if tablet {
        p.rect(
            r,
            5.,
            RGB(52, 77, 100),
            Stroke::new(1., RGB(95, 147, 188)),
            StrokeKind::Inside,
        );
        icon(
            &p,
            Rect::from_min_size(pos2(152.484375, 154.84375), vec2(22., 22.)),
            RGB(161, 215, 255),
        );
        p.text(
            pos2(r.center().x, 191.9375),
            Align2::CENTER_CENTER,
            label,
            FontId::new(11., FontFamily::Name(SAVE_FACE.into())),
            RGB(228, 239, 248),
        );
    } else {
        p.rect_filled(r.expand(3.), 0., RGB(57, 66, 80));
        if response.hovered() || response.is_pointer_button_down_on() {
            p.rect(
                r,
                3.,
                RGB(80, 96, 120),
                Stroke::new(1., RGB(137, 188, 226)),
                StrokeKind::Inside,
            );
        }
        icon(
            &p,
            Rect::from_min_size(pos2(245.84375, 78.), vec2(24., 26.)),
            RGB(164, 217, 255),
        );
        for (i, line) in label.splitn(2, ' ').enumerate() {
            p.text(
                pos2(r.center().x, 111.5 + i as f32 * 12.65),
                Align2::CENTER_CENTER,
                line,
                FontId::proportional(11.),
                RGB(225, 229, 234),
            );
        }
    }
    let keyboard = response.id.with("focus-visible");
    let via_keyboard = ui.input(|i| i.key_pressed(egui::Key::Tab));
    if response.gained_focus() || response.clicked() || via_keyboard {
        ui.data_mut(|data| data.insert_temp(keyboard, via_keyboard));
    }
    if response.has_focus() && ui.data(|data| data.get_temp::<bool>(keyboard).unwrap_or(false)) {
        p.rect_stroke(
            r.expand(3.),
            if tablet { 8. } else { 6. },
            Stroke::new(2., RGB(155, 211, 255)),
            StrokeKind::Inside,
        );
    }
    response
}

/// workspace.css, .tree-footer. Single-line save progress and two-line initial notice.
pub fn fileless_status(ui: &mut Ui, tablet: bool, message: &str) {
    let screen = ui.ctx().content_rect();
    let width = if tablet {
        panel_width(screen.width()) - 1.
    } else {
        259.
    };
    let bottom = screen.bottom() - if tablet { 30. } else { 29. };
    let font = FontId::proportional(11.);
    let color = RGB(158, 174, 190);
    let single = ui
        .painter()
        .layout_no_wrap(message.to_owned(), font.clone(), color)
        .size()
        .x
        <= width - 20.;
    let height = if single { 47. } else { 64. };
    let footer = Rect::from_min_size(pos2(0., bottom - height), vec2(width, height));
    let p = ui.painter_at(footer);
    p.rect_filled(footer, 0., RGB(44, 50, 59));
    p.rect_filled(
        Rect::from_min_size(footer.min, vec2(width, 1.)),
        0.,
        RGB(80, 89, 102),
    );
    let text = Rect::from_min_size(
        footer.min + vec2(10., 21.),
        vec2(width - 20., if single { 16.5 } else { 33. }),
    );
    let mut row = String::new();
    let mut center = text.top() + 8.25;
    let line = |s: &str, y| {
        p.with_clip_rect(text).text(
            pos2(text.left(), y),
            Align2::LEFT_CENTER,
            s,
            font.clone(),
            color,
        )
    };
    for word in message.split_whitespace() {
        let candidate = if row.is_empty() {
            word.to_owned()
        } else {
            format!("{row} {word}")
        };
        if !row.is_empty()
            && p.layout_no_wrap(candidate.clone(), font.clone(), color)
                .size()
                .x
                > text.width()
        {
            line(&row, center);
            center += 16.5;
            row = word.to_owned();
        } else {
            row = candidate;
        }
    }
    line(&row, center);
    ui.interact(
        text,
        ui.make_persistent_id("project-autosave-status"),
        Sense::hover(),
    )
    .widget_info(|| WidgetInfo::labeled(Role::Label, true, message));
}

/// Tablet tree heading, src/ui/tablet.js. The caption is the single
/// left-pointing angle quotation mark, not a substituted icon.
pub fn collapse(ui: &mut Ui, label: &str) -> Response {
    let right = panel_width(ui.ctx().content_rect().width()) - 5.;
    let area = Rect::from_min_size(pos2(right - 44., 100.), vec2(44., 44.));
    let response = action(ui, area, "touch-collapse", label);
    ui.painter_at(area).text(
        area.center(),
        Align2::CENTER_CENTER,
        "‹",
        FontId::proportional(23.),
        RGB(185, 222, 248),
    );
    response
}
