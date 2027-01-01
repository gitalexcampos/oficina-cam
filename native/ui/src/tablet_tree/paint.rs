//! The measured panel has space reserved for separate host commands.
//! Only disclosures are buttons in this slice. Model/draft are readouts.
use super::{Contents, Section};
use crate::{localization::Language, render::contact::FACE};
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Painter, Rect, Stroke, StrokeKind, Ui,
};
const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const INK: Color32 = Color32::from_rgb(225, 229, 234);

pub(super) fn text(
    p: &Painter,
    r: Rect,
    x: f32,
    y: f32,
    size: f32,
    bold: bool,
    ink: Color32,
    value: &str,
) {
    let font = if bold {
        FontId::new(size, FontFamily::Name(FACE.into()))
    } else {
        FontId::proportional(size)
    };
    p.text(r.min + vec2(x, y), Align2::LEFT_CENTER, value, font, ink);
}
pub(super) fn badge(p: &Painter, r: Rect, count: usize, active: bool) {
    let ink = if active { RGB(189, 210, 226) } else { INK };
    if active {
        p.rect_filled(r, 4., RGB(35, 51, 67));
    } else {
        p.rect_stroke(
            r,
            4.,
            Stroke::new(1., RGB(88, 107, 129)),
            StrokeKind::Inside,
        );
    }
    p.text(
        r.center(),
        Align2::CENTER_CENTER,
        count.to_string(),
        FontId::proportional(if active { 10. } else { 11. }),
        ink,
    );
}
pub(super) fn stripe(p: &Painter, r: Rect) {
    p.rect_filled(
        Rect::from_min_size(r.min + vec2(1., 1.), vec2(3., r.height() - 2.)),
        1.,
        RGB(138, 211, 255),
    );
}

pub(super) fn frame(ui: &Ui, frame: Rect, clip: Rect, data: &Contents<'_>, header_drawn: bool) {
    let p = ui.painter_at(frame);
    let line = RGB(73, 88, 101);
    let mut header = frame;
    header.max.y = clip.top();
    if !header_drawn {
        p.rect_filled(header, 0., RGB(39, 51, 65));
    }
    for y in [clip.top() - 0.5, clip.bottom() + 10.5] {
        p.hline(clip.x_range(), y, Stroke::new(1., line));
    }
    p.vline(frame.right() - 0.5, frame.y_range(), Stroke::new(1., line));
    let ink = RGB(158, 174, 190);
    let status = p.layout(
        data.file_status.to_owned(),
        FontId::proportional(11.),
        ink,
        clip.width() - 20.,
    );
    p.galley(pos2(frame.left() + 10., clip.bottom() + 21.), status, ink);
}

pub(super) fn section(
    p: &Painter,
    section: Section,
    r: Rect,
    data: &Contents<'_>,
    open: bool,
    hover: bool,
    ring: bool,
    l: Language,
    document: bool,
) {
    let size = |x, y, w, h| Rect::from_min_size(r.min + vec2(x, y), vec2(w, h));
    let active = RGB(64, 76, 92);
    let marker = if open { "▾" } else { "▸" };
    if hover && section != Section::Configuration {
        p.rect_filled(r, 3., active);
    }
    match section {
        Section::Project => {
            if !hover {
                p.rect_filled(r, 3., RGB(58, 69, 84));
            }
            text(p, r, 4., 15., 12., true, INK, marker);
            text(p, r, 16.7, 15., 12., true, INK, "▣");
            text(p, r, 37.609375, 15., 12., true, INK, data.project);
            if open {
                text(
                    p,
                    r,
                    10.,
                    74.,
                    12.,
                    false,
                    RGB(204, 218, 232),
                    l.text("Unidades do projeto"),
                );
                text(
                    p,
                    r,
                    r.width() - 57.,
                    74.,
                    12.,
                    false,
                    RGB(185, 228, 255),
                    data.unit,
                );
                text(
                    p,
                    r,
                    12.,
                    127.,
                    10.,
                    true,
                    RGB(196, 210, 224),
                    l.text("Configurações"),
                );
            }
        }
        Section::Configuration => {
            let row = size(-1., -1., r.width() + 46., 46.);
            p.rect(
                row,
                4.,
                RGB(52, 79, 103),
                Stroke::new(1., RGB(96, 151, 189)),
                StrokeKind::Inside,
            );
            stripe(p, row);
            if hover {
                p.rect_filled(r, 3., RGB(75, 107, 134));
            }
            text(p, r, 4., 22., 12., false, RGB(156, 196, 221), marker);
            text(
                p,
                r,
                18.,
                22.,
                11.,
                true,
                RGB(228, 244, 255),
                data.configuration,
            );
            text(
                p,
                r,
                r.width() - 43.078125,
                22.,
                10.,
                false,
                RGB(198, 230, 254),
                data.offset,
            );
            badge(
                p,
                size(r.width() - 21., 14.5, 18., 15.),
                data.operations,
                true,
            );
            if open {
                let post = RGB(188, 198, 210);
                text(p, r, 7., 61., 12., false, post, "▧");
                text(p, r, 26.875, 61., 12., false, post, data.post);
            }
        }
        Section::Models => {
            text(
                p,
                r,
                4.,
                22.,
                12.,
                false,
                INK,
                &format!("◈   {}", l.text("Modelos")),
            );
            if open {
                let model = size(0., 44., r.width() + if document { 0. } else { 6. }, 45.);
                p.rect_filled(model, 3., RGB(52, 86, 112));
                stripe(p, model);
                text(
                    p,
                    r,
                    4.,
                    66.5,
                    12.,
                    false,
                    Color32::WHITE,
                    &format!("◈  {}", data.model),
                );
            }
            if document {
                // Readouts for the fixed XYZ configuration, as in the
                // classic tree. The add/edit actions belong to the host.
                let top = if open { 147. } else { 47. };
                for (i, label) in [
                    l.text("Bloco e orientação").to_owned(),
                    format!("{} {}", l.text("Origem"), data.offset),
                    l.text("Fixadores").to_owned(),
                ]
                .iter()
                .enumerate()
                {
                    text(
                        p,
                        r,
                        18.,
                        top + 22.5 + 45. * i as f32,
                        12.,
                        false,
                        INK,
                        &format!("{}  {label}", ["▧", "⊙", "▣"][i]),
                    );
                }
            }
        }
        Section::Operations => {
            text(p, r, 4., 15., 12., false, INK, marker);
            text(
                p,
                r,
                16.7,
                15.,
                12.,
                false,
                INK,
                &format!("≋   {}", l.text("Operações")),
            );
            badge(
                p,
                size(r.width() - 21.9375, 7., 17.9375, 17.),
                data.operations,
                false,
            );
            if open {
                if let Some((name, tool)) = data.draft {
                    text(p, r, 15., 75.5, 13., false, INK, name);
                    text(p, r, 15., 91.5, 11., false, RGB(185, 195, 205), tool);
                }
                p.hline(
                    r.x_range(),
                    r.bottom() + 78.5,
                    Stroke::new(1., RGB(88, 107, 129)),
                );
            }
        }
    }
    if ring {
        let (width, ink) = if section == Section::Configuration {
            (2., RGB(167, 220, 255))
        } else {
            (1., RGB(16, 16, 16))
        };
        p.rect_stroke(r, 3., Stroke::new(width, ink), StrokeKind::Inside);
    }
}
