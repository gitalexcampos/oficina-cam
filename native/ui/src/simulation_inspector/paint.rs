//! Passive text and surfaces for the paused XYZ inspector.

use crate::generate::BUTTON_FACE;
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Painter, Rect, Stroke, StrokeKind, Ui,
};
use oficina_parity::editor::detail_readout::DetailReadout;

const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const INK: Color32 = Color32::from_rgb(225, 229, 234);
pub(super) const MUTED: Color32 = Color32::from_rgb(189, 208, 221);

/// Measurements are relative to the paused whole-block simulation content,
/// after the scroll padding. The parent owns all interactive rows.
pub(super) fn background(
    ui: &Ui,
    l: super::Layout,
    frame: Rect,
    tab: Rect,
    crop: Rect,
    offset: f32,
    text: &DetailReadout,
    open: bool,
    language: crate::localization::Language,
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
        language.text("Simulação"),
        FontId::proportional(11.),
        RGB(164, 217, 255),
    );

    let painter = ui.painter_at(crop.intersect(frame));
    let origin = crop.min - vec2(0., offset) + vec2(l.padding(), 0.);
    let width = crop.width() - 2. * l.padding();
    let card_width = width - 26.;
    if card_width <= 0. {
        return;
    }

    // index.html, current operation and its live playback state.
    painter.text(
        origin + vec2(0., l.size(53., 66.)),
        Align2::LEFT_TOP,
        language.text("Operação atual · prévia isolada"),
        bold(12.),
        RGB(214, 233, 246),
    );
    paragraph(
        &painter,
        origin + vec2(0., l.size(76., 89.)),
        width,
        &text.state,
        11.,
        RGB(182, 216, 238),
    );
    painter.text(
        origin + vec2(0., l.size(110., 123.)),
        Align2::LEFT_TOP,
        language.text("Visualização"),
        FontId::proportional(12.),
        INK,
    );

    // The actual collision message is drawn by the playback inspector.
    paragraph(
        &painter,
        origin + vec2(0., l.extra+l.size(304.390625,361.59375)),
        width,
        &match l.unit {oficina_parity::editor::detail_readout::display_unit::DisplayUnit::Mm=>language.text("Alerta a 1 mm do limite. O material é verificado na resolução e na área simuladas. Apenas componentes cadastrados.").to_owned(),unit=>language.text("Alerta a 1 mm do limite. O material é verificado na resolução e na área simuladas. Apenas componentes cadastrados.").replace("1 mm",&format!("{} in",unit.length(1.,0)))},
        11.,
        RGB(191, 206, 222),
    );

    let card_bottom = l.card_bottom(open);
    let card = Rect::from_min_max(
        origin + vec2(0., l.extra + l.size(349.171875, 421.765625)),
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
        inset + vec2(0., l.extra + l.size(362.171875, 434.765625)),
        Align2::LEFT_TOP,
        language.text("Inspeção da superfície"),
        bold(11.),
        RGB(216, 234, 250),
    );
    painter.text(
        inset + vec2(card_width, l.extra + l.size(365.171875, 437.765625)),
        Align2::RIGHT_TOP,
        language.text("PREVISUALIZAÇÃO"),
        FontId::proportional(8.),
        RGB(155, 180, 200),
    );
    paragraph(
        &painter,
        inset + vec2(0., l.extra + l.size(459.171875, 538.765625)),
        card_width,
        language.text("Altera somente a aparência do material simulado."),
        10.,
        MUTED,
    );
    let lighting_line = inset + vec2(0., l.lighting() - 11.);
    painter.line_segment(
        [lighting_line, lighting_line + vec2(card_width, 0.)],
        Stroke::new(1., RGB(69, 83, 98)),
    );
    if open {
        paragraph(
            &painter,
            inset + vec2(0., l.extra+l.size(965.171875,1150.765625)),
            card_width,
            language.text("Gire e aproxime a peça com o mouse. A luz rasante ajuda a enxergar degraus e marcas entre passadas."),
            11.,
            MUTED,
        );
    }
}

fn bold(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(BUTTON_FACE.into()))
}

pub(super) fn paragraph(
    p: &Painter,
    pos: egui::Pos2,
    width: f32,
    text: &str,
    size: f32,
    ink: Color32,
) {
    let galley = p.layout(text.to_owned(), FontId::proportional(size), ink, width);
    p.galley(pos, galley, ink);
}
