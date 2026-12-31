//! Passive text and surfaces for the paused XYZ tablet inspector.

use crate::generate::BUTTON_FACE;
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Painter, Rect, Stroke, StrokeKind, Ui,
};
use oficina_parity::editor::detail_readout::DetailReadout;

const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const INK: Color32 = Color32::from_rgb(225, 229, 234);
const MUTED: Color32 = Color32::from_rgb(189, 208, 221);

/// Measurements are relative to the paused whole-block simulation content,
/// after the 12 px scroll padding. The parent owns all interactive rows.
pub(super) fn background(
    ui: &Ui,
    frame: Rect,
    tab: Rect,
    crop: Rect,
    offset: f32,
    text: &DetailReadout,
    open: bool,
) {
    let panel = ui.painter_at(frame);
    panel.rect_filled(frame, 0., RGB(48, 56, 68));

    let tabs = Rect::from_min_max(pos2(tab.left(), frame.top()), tab.max);
    panel.rect_filled(tabs, 0., RGB(60, 72, 89));
    panel.rect_filled(
        Rect::from_min_max(pos2(tab.left(), tab.bottom() - 2.), tab.max),
        0.,
        RGB(136, 206, 255),
    );
    panel.rect_filled(
        Rect::from_min_size(frame.min, vec2(1., frame.height())),
        0.,
        RGB(100, 114, 134),
    );
    panel.text(
        tab.center(),
        Align2::CENTER_CENTER,
        "Simulação",
        FontId::proportional(11.),
        RGB(164, 217, 255),
    );

    let painter = ui.painter_at(crop.intersect(frame));
    let origin = crop.min + vec2(12., 12. - offset);
    let width = crop.width() - 24.;
    let card_width = width - 26.;
    if card_width <= 0. {
        return;
    }

    // index.html, current operation and its live playback state.
    painter.text(
        origin + vec2(0., 54.),
        Align2::LEFT_TOP,
        "Operação atual · prévia isolada",
        bold(12.),
        RGB(214, 233, 246),
    );
    paragraph(
        &painter,
        origin + vec2(0., 77.),
        width,
        &text.state,
        11.,
        RGB(182, 216, 238),
    );
    painter.text(
        origin + vec2(0., 111.),
        Align2::LEFT_TOP,
        "Visualização",
        FontId::proportional(12.),
        INK,
    );

    // The actual collision message is drawn by the playback inspector.
    paragraph(
        &painter,
        origin + vec2(0., 349.59375),
        width,
        "Alerta a 1 mm do limite. O material é verificado na resolução e na área simuladas. Apenas componentes cadastrados.",
        11.,
        RGB(191, 206, 222),
    );

    let card_bottom = if open { 1186.953125 } else { 884.765625 };
    let card = Rect::from_min_max(
        origin + vec2(0., 409.765625),
        origin + vec2(width, card_bottom),
    );
    painter.rect(
        card,
        5.,
        RGB(39, 50, 62),
        Stroke::new(1., RGB(83, 98, 115)),
        StrokeKind::Inside,
    );

    let inset = origin + vec2(13., 0.);
    painter.text(
        inset + vec2(0., 422.765625),
        Align2::LEFT_TOP,
        "Inspeção da superfície",
        bold(11.),
        RGB(216, 234, 250),
    );
    painter.text(
        inset + vec2(card_width, 425.765625),
        Align2::RIGHT_TOP,
        "PREVISUALIZAÇÃO",
        FontId::proportional(8.),
        RGB(155, 180, 200),
    );
    painter.text(
        inset + vec2(0., 450.765625),
        Align2::LEFT_TOP,
        "Material do bloco",
        FontId::proportional(12.),
        INK,
    );
    paragraph(
        &painter,
        inset + vec2(0., 526.765625),
        card_width,
        "Altera somente a aparência do material simulado.",
        10.,
        MUTED,
    );
    paragraph(
        &painter,
        inset + vec2(0., 759.765625),
        card_width,
        "Detalhada · amostras XY a cada 0.250 mm · 288 × 288. Detalhes próximos desse espaçamento ou menores podem não aparecer.",
        10.,
        MUTED,
    );

    let lighting_line = inset + vec2(0., 816.765625);
    painter.line_segment(
        [lighting_line, lighting_line + vec2(card_width, 0.)],
        Stroke::new(1., RGB(69, 83, 98)),
    );
    if open {
        lighting_notes(&painter, inset, card_width);
    }
}

fn bold(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(BUTTON_FACE.into()))
}

fn paragraph(p: &Painter, pos: egui::Pos2, width: f32, text: &str, size: f32, ink: Color32) {
    let galley = p.layout(text.to_owned(), FontId::proportional(size), ink, width);
    p.galley(pos, galley, ink);
}

fn lighting_notes(p: &Painter, inset: egui::Pos2, width: f32) {
    p.text(
        inset + vec2(0., 886.765625),
        Align2::LEFT_TOP,
        "Iluminação",
        FontId::proportional(12.),
        INK,
    );
    for (y, label, value) in [
        (980.765625, "Direção da luz", "315°"),
        (1034.765625, "Contraste", "60%"),
    ] {
        p.text(
            inset + vec2(0., y),
            Align2::LEFT_TOP,
            label,
            FontId::proportional(12.),
            INK,
        );
        p.text(
            inset + vec2(width, y),
            Align2::RIGHT_TOP,
            value,
            FontId::proportional(12.),
            RGB(216, 234, 250),
        );
    }
    paragraph(
        p,
        inset + vec2(0., 1138.765625),
        width,
        "Gire e aproxime a peça com o mouse. A luz rasante ajuda a enxergar degraus e marcas entre passadas.",
        11.,
        MUTED,
    );
}
