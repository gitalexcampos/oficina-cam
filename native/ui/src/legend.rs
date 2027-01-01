//! Paused i1 simulation legend, pt-BR. The tablet player hides the entire panel.
use crate::timeline::BODY;
use egui::{
    vec2, Align2, Color32, Event, FontFamily, FontId, Key, Painter, Rect, Role, Sense, Shape,
    Stroke, StrokeKind, Ui, WidgetInfo,
};

const ROWS: [(&str, Color32); 4] = [
    ("Modelo STL", Color32::from_rgb(120, 155, 156)),
    ("Entrada · hélice / rampa", Color32::from_rgb(255, 86, 86)),
    ("Corte programado", Color32::from_rgb(53, 214, 111)),
    (
        "Deslocamento / fora do bloco",
        Color32::from_rgb(245, 214, 75),
    ),
];
const LIMITS: &str = "Mostrar limites";

pub struct Legend {
    checked: bool,
    keyboard: bool,
}

impl Default for Legend {
    fn default() -> Self {
        Self {
            checked: true,
            keyboard: false,
        }
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Display {
    pub panel: Option<Rect>,
    pub label: Option<Rect>,
    pub checkbox: Option<Rect>,
    pub focused: bool,
    pub ring: bool,
}

impl Legend {
    pub fn set_visible_planes(&mut self, visible: bool) {
        self.checked = visible;
    }

    pub fn visible_planes(&self) -> bool {
        self.checked
    }

    pub fn show(&mut self, ui: &Ui, view: Rect, tablet: bool) -> Display {
        let id = ui.make_persistent_id("showlimits");
        if tablet {
            ui.memory_mut(|m| m.surrender_focus(id));
            return Display::default();
        }

        // The widest span fixes the content width at this Segoe UI size.
        let width = 147.765625;
        let panel = Rect::from_min_size(
            view.left_bottom() + vec2(15., -164.),
            vec2(width + 22., 121.),
        );
        let label = Rect::from_min_size(panel.min + vec2(11., 91.), vec2(width, 19.));
        let checkbox = Rect::from_min_size(label.min + vec2(4., 3.), vec2(13., 13.));
        let p = ui.painter_at(view);
        let font = FontId::new(10., FontFamily::Name(BODY.into()));
        p.rect(
            panel,
            3.,
            Color32::from_rgba_unmultiplied(40, 46, 54, 217),
            Stroke::new(1., Color32::from_rgb(67, 75, 86)),
            StrokeKind::Inside,
        );
        for (i, (name, color)) in ROWS.into_iter().enumerate() {
            let row = Rect::from_min_size(
                panel.min + vec2(11., 11. + i as f32 * 20.),
                vec2(width, 14.),
            );
            ui.interact(row, ui.make_persistent_id(("legend", i)), Sense::hover())
                .widget_info(|| WidgetInfo::labeled(Role::Label, ui.is_enabled(), name));
            let icon = Rect::from_min_size(row.min + vec2(0., 4.), vec2(7., 7.));
            p.rect_filled(icon, 2., color);
            p.text(
                row.left_center() + vec2(13., 0.),
                Align2::LEFT_CENTER,
                format!(" {name}"),
                font.clone(),
                Color32::from_rgb(170, 186, 188),
            );
        }
        p.text(
            label.left_center() + vec2(24., 0.),
            Align2::LEFT_CENTER,
            LIMITS,
            font,
            Color32::from_rgb(164, 177, 180),
        );

        let focused_before = ui.memory(|m| m.has_focus(id));
        ui.input_mut(|input| {
            if let Some(keyboard) = input.events.iter().rev().find_map(|event| match event {
                Event::Key { pressed: true, .. } => Some(true),
                Event::PointerButton { .. } | Event::Touch { .. } => Some(false),
                _ => None,
            }) {
                self.keyboard = keyboard;
            }
            // Unlike egui buttons, HTML checkboxes activate with Space only.
            // Suppress Enter before interact synthesizes a click for this widget.
            if focused_before {
                input.events.retain(|event| {
                    !matches!(
                        event,
                        Event::Key {
                            key: Key::Enter,
                            pressed: true,
                            ..
                        }
                    )
                });
            }
        });
        let mut response = ui.interact(label, id, Sense::click());
        if response.clicked() {
            self.checked = !self.checked;
            response.request_focus();
            response.mark_changed();
            ui.ctx().request_repaint();
        }
        response.widget_info(|| {
            WidgetInfo::selected(Role::CheckBox, ui.is_enabled(), self.checked, LIMITS)
        });
        let focused = response.has_focus();
        let ring = focused && self.keyboard;
        paint_checkbox(&p, checkbox, self.checked, response.hovered(), ring);
        Display {
            panel: Some(panel),
            label: Some(label),
            checkbox: Some(checkbox),
            focused,
            ring,
        }
    }
}

pub(crate) fn paint_checkbox(p: &Painter, rect: Rect, checked: bool, hover: bool, ring: bool) {
    if ring {
        p.rect_stroke(
            rect.expand(6.),
            3.,
            Stroke::new(3., Color32::from_gray(16)),
            StrokeKind::Inside,
        );
    }
    let dark = Color32::from_gray(59);
    if checked {
        let accent = if hover {
            Color32::from_rgb(209, 230, 255)
        } else {
            Color32::from_rgb(153, 200, 255)
        };
        p.rect_filled(rect, 2., accent);
        p.add(Shape::line(
            vec![
                rect.min + vec2(2.5, 6.),
                rect.min + vec2(5.5, 9.5),
                rect.min + vec2(10.5, 2.5),
            ],
            Stroke::new(2.2, dark),
        ));
    } else {
        let border = Color32::from_gray(if hover { 172 } else { 133 });
        p.rect(rect, 2., dark, Stroke::new(1., border), StrokeKind::Inside);
    }
}
