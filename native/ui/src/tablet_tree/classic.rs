//! src/ui/workspace.css, active configuration of the single-instance fixture.
//! Leave space for the host's file and context commands. Only connected
//! actions receive an interactive area.
use super::{
    paint::{badge, stripe, text},
    Contents, Layout, Scroll, Section,
};
use crate::localization::Language;
use egui::{vec2, Align2, Color32, FontId, Painter, Rect, Stroke, StrokeKind, Ui};

const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const INK: Color32 = Color32::from_rgb(225, 229, 234);

pub(super) fn arrange(
    ui: &Ui,
    frame: Rect,
    [root, config, models, ops]: [bool; 4],
    scroll: &mut Scroll,
    extent: super::Extent,
) -> Layout {
    let crop = Rect::from_min_max(
        frame.min + vec2(0., 37.),
        frame.max - vec2(1., extent.footer),
    );
    let row = |left, top, right, h| {
        Rect::from_min_size(
            crop.min + vec2(left, top),
            vec2(crop.width() - left - right, h),
        )
    };
    let project = row(7., 13., 7., 31.);
    let mut buttons = [Some(project), None, None, None];
    let mut y = 13. + project.height();
    if root {
        // Units, heading, configuration row inside a 1px border.
        y += 6. + 32. + 7. + 26. + 4.;
        buttons[1] = Some(row(20., y + 1., 36., 30.1875));
        y += 32.1875;
        if config {
            y += 3. + 27. + 3.;
            buttons[2] = Some(row(31., y, 7., 31.));
            y += 31.;
            if models {
                y += 33. + 4. + 32. + 6.;
            }
            y += 3. + 3. * 33. + 3.;
            buttons[3] = Some(row(31., y, 7., 31.));
            y += 31.;
            if ops {
                y += 8. + 4. + extent.entries + 23.;
            }
        }
    }
    scroll.layout(crop.height().round(), (y + 13.).round());
    scroll.input(ui, Some(crop));
    // CSS clamps the fractional overflow before reporting integer scrollTop.
    if extent.document {
        scroll.top = scroll.top.min((y + 13. - crop.height()).round().max(0.));
    }
    for b in buttons.iter_mut().flatten() {
        *b = b.translate(vec2(0., -scroll.top));
    }
    Layout { crop, buttons }
}

pub(super) fn heading(ui: &Ui, frame: Rect, unit: &str, language: Language) {
    let p = ui.painter_at(frame);
    let r = Rect::from_min_size(frame.min, vec2(frame.width() - 1., 37.));
    p.rect_filled(r, 0., RGB(60, 72, 89));
    text(&p, r, 12., 18., 12., true, INK, language.text("NAVEGADOR"));
    p.text(
        r.right_center() - vec2(12., 0.),
        Align2::RIGHT_CENTER,
        unit,
        FontId::proportional(11.),
        RGB(185, 228, 255),
    );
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
) {
    let at = |x, y, w, h| Rect::from_min_size(r.min + vec2(x, y), vec2(w, h));
    let marker = if open { "▾" } else { "▸" };
    let muted = RGB(196, 210, 224);
    if hover {
        p.rect_filled(r, 3., RGB(64, 76, 92));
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
                    53.,
                    12.,
                    false,
                    RGB(204, 218, 232),
                    l.text("Unidades do projeto"),
                );
                text(p, r, 12., 89., 11., true, muted, l.text("Configurações"));
            }
        }
        Section::Configuration => {
            let row = at(-1., -1., r.width() + 30., r.height() + 2.);
            p.rect(
                row,
                4.,
                if hover {
                    RGB(75, 107, 134)
                } else {
                    RGB(52, 79, 103)
                },
                Stroke::new(1., RGB(96, 151, 189)),
                StrokeKind::Inside,
            );
            stripe(p, row);
            text(p, r, 7., 15., 11., false, RGB(156, 196, 221), marker);
            text(p, r, 23., 15., 12., true, INK, data.configuration);
            text(p, r, r.width() - 45., 15., 10., true, muted, data.offset);
            badge(
                p,
                at(r.width() - 21., 7.59375, 18., 15.),
                data.operations,
                true,
            );
            if open {
                text(p, r, 15., 47.6875, 12., false, muted, "▧");
                text(p, r, 34.875, 47.6875, 12., false, muted, data.post);
            }
        }
        Section::Models => {
            text(p, r, 4., 15., 12., false, INK, marker);
            text(p, r, 17., 15., 12., false, INK, "◈");
            text(p, r, 37., 15., 12., false, INK, l.text("Modelos"));
            if open {
                let model = at(0., 31., r.width(), 33.);
                p.rect_filled(model, 3., RGB(52, 86, 112));
                stripe(p, model);
                text(
                    p,
                    r,
                    18.,
                    47.5,
                    12.,
                    false,
                    Color32::WHITE,
                    &format!("◈  {}", data.model),
                );
            }
            let row = if open { 109. } else { 34. };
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
                    row + 16.5 + i as f32 * 33.,
                    12.,
                    false,
                    INK,
                    &format!("{}  {label}", ["▧", "⊙", "▣"][i]),
                );
            }
        }
        Section::Operations => {
            text(p, r, 4., 15., 12., false, INK, marker);
            text(p, r, 17., 15., 12., false, INK, "≋");
            text(p, r, 37., 15., 12., false, INK, l.text("Operações"));
            badge(
                p,
                at(r.width() - 21.9375, 7., 17.9375, 17.),
                data.operations,
                false,
            );
            if open {
                if let Some((name, tool)) = data.draft {
                    text(p, r, 15., 63., 13., false, INK, name);
                    text(p, r, 15., 79., 11., false, muted, tool);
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
        p.rect_stroke(
            r,
            3.,
            Stroke::new(1.5, RGB(155, 211, 255)),
            StrokeKind::Inside,
        );
    }
}
