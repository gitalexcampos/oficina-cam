//! Styles from workspace.css 100–101,136–140,165–168. Only the wired controls.
use crate::{localization::Language, render::contact::FACE};
use egui::{
    vec2, Align2, Color32 as C, FontFamily, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};
use oficina_parity::editor::detail_readout::DetailReadout;
pub const BODY: &str = "Segoe UI";
pub const MONO: &str = "Consolas";
pub const MONO_BOLD: &str = "Consolas Bold";
fn face(px: f32, name: &'static str) -> FontId {
    FontId::new(px, FontFamily::Name(name.into()))
}
// Measured in the Edge reference at 1 CSS px per point. Offset only
// the text, never the hit rectangle, focus ring or progress layout.
fn stopped_label_offset(label: &str) -> egui::Vec2 {
    if label == "▶ Continuar simulação" {
        vec2(0., -1.)
    } else {
        egui::Vec2::ZERO
    }
}
pub(super) fn panel(
    ui: &Ui,
    boxes: &[Rect; 9],
    text: &DetailReadout,
    tablet: bool,
    language: Language,
    restart_enabled: bool,
) {
    let [panel, h, home, reset, time, position, volume, _, percent] = *boxes;
    let p = ui.painter();
    let shadow = egui::epaint::Shadow {
        offset: [0, 4],
        blur: 20,
        spread: 0,
        color: C::from_black_alpha(85),
    };
    p.add(shadow.as_shape(panel, 7));
    p.rect(
        panel,
        7.,
        C::from_rgba_unmultiplied(38, 52, 66, 242),
        Stroke::new(1., C::from_rgb(99, 119, 139)),
        StrokeKind::Inside,
    );
    let ink = C::from_rgb(195, 220, 240);
    p.text(
        home.center(),
        Align2::CENTER_CENTER,
        "↧",
        face(17., FACE),
        ink,
    );
    let mut restart = p.clone();
    if !restart_enabled {
        restart.multiply_opacity(0.45);
    }
    restart.rect(
        reset,
        3.,
        C::from_rgb(52, 69, 84),
        Stroke::new(1., C::from_rgb(96, 121, 141)),
        StrokeKind::Inside,
    );
    restart.text(
        reset.center() + stopped_label_offset(text.play),
        Align2::CENTER_CENTER,
        language.text("↺ Reiniciar"),
        face(10., FACE),
        C::from_rgb(216, 234, 250),
    );
    let hp = ui.painter_at(h);
    let lines = super::layout::title_lines(h.width(), tablet);
    let y = if lines.is_empty() {
        h.center().y
    } else {
        h.top() + 13.5
    };
    hp.text(
        egui::pos2(h.left() + 4., y),
        Align2::LEFT_CENTER,
        "⠿",
        face(16., FACE),
        ink,
    );
    let title = language.text("Simulação");
    if lines.is_empty() {
        hp.text(
            h.left_center() + vec2(23., 0.),
            Align2::LEFT_CENTER,
            title,
            face(11., FACE),
            ink,
        );
    } else if title != "Simulação" {
        let text = hp.layout(
            title.to_owned(),
            face(11., FACE),
            ink,
            (h.width() - 8.).max(1.),
        );
        hp.galley(h.min + vec2(4., 21.), text, ink);
    } else {
        for (i, line) in lines.iter().enumerate() {
            hp.text(
                h.min + vec2(4., 31.5 + 15. * i as f32),
                Align2::LEFT_CENTER,
                line,
                face(11., FACE),
                ink,
            );
        }
    }
    let progress = C::from_rgb(175, 196, 214);
    p.text(
        egui::pos2(time.left(), percent.center().y),
        Align2::LEFT_CENTER,
        language.text("Progresso"),
        face(10., BODY),
        progress,
    );
    p.text(
        percent.right_center(),
        Align2::RIGHT_CENTER,
        &text.percent,
        face(10., BODY),
        progress,
    );
    for (name, rect, word, font) in [
        ("sim-time", time, &text.time, MONO_BOLD),
        ("sim-position", position, &text.position, MONO),
        ("sim-volume", volume, &text.volume, MONO),
    ] {
        ui.interact(rect, ui.make_persistent_id(name), Sense::hover())
            .widget_info(|| WidgetInfo::labeled(Role::Label, true, word));
        let visible = word.split_ascii_whitespace().collect::<Vec<_>>().join(" ");
        p.text(
            rect.left_center(),
            Align2::LEFT_CENTER,
            visible,
            face(10., font),
            C::from_rgb(209, 226, 239),
        );
    }
}

pub(super) fn play(ui: &Ui, rect: Rect, label: &str, enabled: bool) {
    let mut painter = ui.painter().clone();
    if !enabled {
        painter.multiply_opacity(0.45);
    }
    painter.rect_filled(rect, 3., C::from_rgb(148, 207, 250));
    painter.text(
        rect.center() + stopped_label_offset(label),
        Align2::CENTER_CENTER,
        label,
        face(10., FACE),
        C::from_rgb(20, 45, 64),
    );
}
