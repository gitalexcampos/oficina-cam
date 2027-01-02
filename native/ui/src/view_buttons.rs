//! Four viewport commands. Use measured widths when changing language.
//! No hit area in the gaps, no placeholder for zero picking.
use crate::{localization::Language, timeline::BODY};
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};
use oficina_parity::editor::view_preset::Preset;
pub struct Buttons {
    pub rects: [Rect; 4],
    pub action: Option<Preset>,
    pub focused: usize,
    pub ring: usize,
}
const KEYS: [(&str, &str, &str, Preset); 4] = [
    ("iso", "3D", "Vista isométrica", Preset::Isometric),
    ("topview", "Topo", "Vista superior", Preset::Top),
    (
        "sideview",
        "Lateral",
        "Vista lateral dos limites de altura",
        Preset::Side,
    ),
    ("fit", "Ajustar", "Ajustar modelo", Preset::Fit),
];

pub(crate) fn layout(view: Rect, tablet: bool) -> [Rect; 4] {
    // Segoe UI text advances in CSS pixels at 10/11 px measured in the
    // portable reference (detail-camera). The first two tablet boxes are
    // constrained by min-width. Padding and border added separately.
    let (margin, gap, px, advances, min, height) = if tablet {
        (10., 2., 6., [0., 0., 32.34375, 33.8125], 44_f32, 44.)
    } else {
        (
            12.,
            4.,
            9.,
            [12.40625, 21.875, 29.40625, 30.734375],
            0_f32,
            30.,
        )
    };
    row(view, advances, margin, gap, px, min, height)
}

fn row(
    view: Rect,
    advances: [f32; 4],
    margin: f32,
    gap: f32,
    px: f32,
    min: f32,
    height: f32,
) -> [Rect; 4] {
    let widths = advances.map(|text| min.max(text + 2. * (px + 1.)));
    let mut x = view.right() - margin - widths.iter().sum::<f32>() - 3. * gap;
    widths.map(|w| {
        let rect = Rect::from_min_size(pos2(x, view.top() + margin), vec2(w, height));
        x += w + gap;
        rect
    })
}
pub(crate) fn keyboard_input(ui: &Ui) -> bool {
    // A pointer move alone must not clear the keyboard outline. Remember
    // modality for this group across frames, including a held Tab stop.
    let key = ui.make_persistent_id("view-tools-keyboard");
    let last = ui.input(|input| {
        input.events.iter().rev().find_map(|event| match event {
            egui::Event::Key { pressed: true, .. } => Some(true),
            egui::Event::PointerButton { pressed: true, .. }
            | egui::Event::Touch {
                phase: egui::TouchPhase::Start,
                ..
            } => Some(false),
            _ => None,
        })
    });
    ui.data_mut(|data| {
        if let Some(value) = last {
            data.insert_temp(key, value);
        }
        data.get_temp::<bool>(key).unwrap_or(false)
    })
}

pub fn show(ui: &mut Ui, view: Rect, tablet: bool) -> Buttons {
    let rects = layout(view, tablet);
    let font = FontId::new(
        if tablet { 11. } else { 10. },
        FontFamily::Name(BODY.into()),
    );
    draw(ui, rects, font, Language::Pt)
}

pub fn labels(lang: Language) -> [[&'static str; 2]; 4] {
    KEYS.map(|(_, name, title, _)| [lang.text(name), lang.text(title)])
}

/// Boxes of the classic layout in the chosen language.
pub fn localized_layout(ui: &Ui, view: Rect, lang: Language) -> [Rect; 4] {
    measured(ui, view, false, lang)
}

fn measured(ui: &Ui, view: Rect, tablet: bool, lang: Language) -> [Rect; 4] {
    let font = FontId::proportional(if tablet { 11. } else { 10. });
    let widths = labels(lang).map(|[name, _]| {
        ui.painter()
            .layout_no_wrap(name.into(), font.clone(), Color32::WHITE)
            .size()
            .x
    });
    if tablet {
        row(view, widths, 10., 2., 6., 44., 44.)
    } else {
        row(view, widths, 12., 4., 9., 0., 30.)
    }
}

pub fn show_localized(ui: &mut Ui, view: Rect, tablet: bool, lang: Language) -> Buttons {
    let font = FontId::proportional(if tablet { 11. } else { 10. });
    let rects = measured(ui, view, tablet, lang);
    draw(ui, rects, font, lang)
}

fn draw(ui: &mut Ui, rects: [Rect; 4], font: FontId, lang: Language) -> Buttons {
    let mut result = Buttons {
        rects,
        action: None,
        focused: 0,
        ring: 0,
    };
    let keyboard = keyboard_input(ui);
    for (i, (id, name, title, preset)) in KEYS.into_iter().enumerate() {
        let [name, title] = [lang.text(name), lang.text(title)];
        let rect = rects[i];
        let r = ui.interact(rect, ui.make_persistent_id(id), Sense::click());
        r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
        if r.clicked() {
            result.action = Some(preset);
            r.request_focus();
        }
        let p = ui.painter();
        p.rect(
            rect,
            3.,
            Color32::from_rgba_unmultiplied(52, 60, 71, 232),
            Stroke::new(1., Color32::from_rgb(89, 99, 112)),
            StrokeKind::Inside,
        );
        p.text(
            rect.center(),
            Align2::CENTER_CENTER,
            name,
            font.clone(),
            Color32::from_rgb(225, 229, 234),
        );
        if r.has_focus() {
            result.focused = i + 1;
            if keyboard {
                // workspace.css :focus-visible, 2px outline and 1px offset.
                p.rect_stroke(
                    rect.expand(3.),
                    6.,
                    Stroke::new(2., Color32::from_rgb(155, 211, 255)),
                    StrokeKind::Inside,
                );
                result.ring = i + 1;
            }
        }
        r.on_hover_cursor(egui::CursorIcon::PointingHand)
            .on_hover_text(title);
    }
    result
}
