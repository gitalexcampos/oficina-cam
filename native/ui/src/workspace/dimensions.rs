//! Readout for the single STL example. Both hosts render this after the
//! scene. Only tablet mode has a disclosure button. No CAM mutation.
use super::{label, medium, TEXT};
use egui::{
    vec2, Align2, Color32, FontId, Key, Rect, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};
use oficina_project_probe::dimensions::Dimensions;

const ARIA: &str = "Dimensões em milímetros, na ordem X, Y e Z";
const RING: Color32 = Color32::from_rgb(155, 211, 255);

#[derive(Default)]
pub struct Readout {
    expanded: Option<bool>,
    by_keyboard: bool,
    description: String,
    lang: crate::localization::Language,
    unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
}

#[derive(Default, Clone, Copy)]
pub struct Display {
    pub button: Option<Rect>,
    pub group: Option<Rect>,
    pub expanded: Option<bool>,
    pub button_focus: bool,
    pub group_focus: bool,
    pub keyboard_ring: bool,
}

fn millimetres([x, y, z]: [f64; 3]) -> String {
    // Only the measured example and resolved test cases are admitted.
    format!("{x:.2} × {y:.2} × {z:.2}")
}

impl Readout {
    pub fn set_unit(
        &mut self,
        unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
    ) {
        self.unit = unit;
    }
    pub fn set_language(&mut self, lang: crate::localization::Language) {
        self.lang = lang;
    }
    /// Host focus returns through the last tab stop in the tablet picker.
    pub fn restore_button_focus(&mut self, ui: &Ui) {
        self.by_keyboard = true;
        let id = ui.make_persistent_id("touch-size");
        ui.memory_mut(|m| m.request_focus(id));
    }
    /// Same text as the live accessibility description. Hidden panels report none.
    pub fn description(&self) -> &str {
        &self.description
    }
    pub fn show(&mut self, ui: &Ui, view: Rect, tablet: bool, dims: Dimensions) -> Display {
        self.description.clear();
        let inch =
            self.unit == oficina_parity::editor::detail_readout::display_unit::DisplayUnit::In;
        let mut state = Display::default();
        // The tablet CSS container query has a different layout below this point.
        if tablet && view.width() <= 400. {
            return state;
        }
        let painter = ui.painter_at(view);
        let focused = ui.memory(|m| m.has_focus(ui.make_persistent_id("touch-size")));
        if let Some(mode) = ui.input(|i| {
            i.events.iter().rev().find_map(|event| match event {
                egui::Event::Key {
                    key: Key::Space | Key::Enter | Key::Tab,
                    pressed: true,
                    ..
                } => Some(true),
                // Re-pressing a keyboard-focused disclosure keeps the browser's
                // focus-visible ring. A press on another control changes modality.
                egui::Event::PointerButton {
                    pressed: true, pos, ..
                } => {
                    let button = Rect::from_min_size(view.min + vec2(9., 10.), vec2(44., 44.));
                    Some(self.by_keyboard && tablet && button.contains(*pos) && focused)
                }
                _ => None,
            })
        }) {
            self.by_keyboard = mode;
        }
        if tablet {
            // `.touch-size` grows with its label, never below a finger.
            let label = self.lang.text("Bloco").to_owned();
            let font = FontId::proportional(12.);
            let text = painter.layout_no_wrap(label, font, TEXT).size().x;
            let width = (text + 14.).max(44.);
            let rect = Rect::from_min_size(view.min + vec2(9., 10.), vec2(width, 44.));
            let id = ui.make_persistent_id("touch-size");
            let r = ui.interact(rect, id, Sense::click());
            if r.clicked() {
                r.request_focus();
                self.expanded = Some(!self.expanded.unwrap_or(false));
            }
            r.widget_info(|| WidgetInfo::labeled(Role::Button, true, self.lang.text("Bloco")));
            if let Some(open) = self.expanded {
                ui.ctx()
                    .accesskit_node_builder(id, |n| n.set_expanded(open));
            }
            let last = crate::spinner::touch_hover(ui, id, rect);
            let border = if r.hovered() || last {
                Color32::from_rgb(114, 189, 240)
            } else {
                Color32::from_rgb(53, 67, 71)
            };
            painter.rect(
                rect,
                6.,
                Color32::from_rgba_unmultiplied(42, 53, 67, 232),
                Stroke::new(1., border),
                StrokeKind::Inside,
            );
            painter.text(
                rect.center(),
                Align2::CENTER_CENTER,
                self.lang.text("Bloco"),
                FontId::proportional(12.),
                TEXT,
            );
            state.button = Some(rect);
            state.expanded = self.expanded;
            state.button_focus = r.has_focus();
            if state.button_focus && self.by_keyboard {
                state.keyboard_ring = true;
                painter.rect_stroke(
                    // CSS outline 2 px, offset 1 px. egui strokes on the centerline.
                    rect.expand(2.),
                    8.,
                    Stroke::new(2., RING),
                    StrokeKind::Middle,
                );
            }
            if self.expanded != Some(true) {
                return state;
            }
        }
        let rect = if tablet {
            Rect::from_min_size(view.min + vec2(9., 60.), vec2(394.703125, 32.5))
        } else {
            // The texture starts on a physical pixel. Match the CSS scene origin.
            Rect::from_min_size(
                view.min + vec2(15., 12.296875),
                vec2(if inch { 225.703125 } else { 175.359375 }, 68.5),
            )
        };
        let id = ui.make_persistent_id("viewport-dimensions");
        let group = ui.interact(rect, id, Sense::click());
        if group.clicked() {
            group.request_focus()
        }
        group.widget_info(|| {
            WidgetInfo::labeled(
                Role::Group,
                true,
                self.lang.text(if inch {
                    "Dimensões em polegadas, na ordem X, Y e Z"
                } else {
                    ARIA
                }),
            )
        });
        state.group = Some(rect);
        state.group_focus = group.has_focus();
        if state.group_focus && self.by_keyboard {
            state.keyboard_ring = true;
            painter.rect_stroke(
                rect.expand(2.),
                5.,
                Stroke::new(2., RING),
                StrokeKind::Middle,
            );
        }
        painter.rect(
            rect,
            3.,
            Color32::from_rgba_unmultiplied(40, 46, 54, 232),
            Stroke::new(1., Color32::from_rgb(67, 75, 86)),
            StrokeKind::Inside,
        );
        let p = rect.min + vec2(11., 8.);
        let title = p + vec2(0., 6.75);
        label(
            ui,
            title,
            "X × Y × Z",
            FontId::proportional(9.),
            Color32::from_rgb(178, 194, 209),
            0.,
        );
        label(
            ui,
            title + vec2(40.0625, 0.),
            if inch { "· in" } else { "· mm" },
            FontId::proportional(9.),
            Color32::from_rgb(142, 162, 183),
            0.,
        );
        let text = &mut self.description;
        for (row, (name, dimensions)) in
            [("STL", dims.model), (self.lang.text("Bloco"), dims.stock)]
                .into_iter()
                .enumerate()
        {
            let at = if tablet {
                p + vec2(62.984375 + row as f32 * 156.359375, 8.25)
            } else {
                p + vec2(0., 24.75 + row as f32 * 19.5)
            };
            label(
                ui,
                at,
                name,
                medium(11.),
                Color32::from_rgb(155, 182, 205),
                0.,
            );
            let value = if inch {
                dimensions.map(|v| self.unit.length(v, 2)).join(" × ")
            } else {
                millimetres(dimensions)
            };
            label(
                ui,
                at + vec2(42., 0.),
                &value,
                medium(11.),
                Color32::from_rgb(220, 229, 239),
                0.15,
            );
            text.push_str(&format!("{name} {value} "));
        }
        text.pop();
        ui.ctx()
            .accesskit_node_builder(id, |n| n.set_description(text.as_str()));
        state
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn setup_session_measurements() {
        assert_eq!(millimetres([12., 10., 4.]), "12.00 × 10.00 × 4.00");
        assert_eq!(millimetres([18., 18., 7.]), "18.00 × 18.00 × 7.00");
        assert_eq!(millimetres([10., 12., 4.]), "10.00 × 12.00 × 4.00");
        assert_eq!(millimetres([12., 16., 4.]), "12.00 × 16.00 × 4.00");
    }
}
