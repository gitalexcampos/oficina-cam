//! XYZ viewport legend for the editor and paused simulation.
use crate::{localization::Language, timeline::BODY};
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
    expanded: Option<bool>,
}

impl Default for Legend {
    fn default() -> Self {
        Self {
            checked: true,
            keyboard: false,
            expanded: None,
        }
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Display {
    pub panel: Option<Rect>,
    pub rows: [Option<Rect>; 4],
    pub markers: [Option<Rect>; 4],
    pub trigger: Option<Rect>,
    pub trigger_focused: bool,
    pub trigger_ring: bool,
    pub expanded: bool,
    pub aria_expanded: Option<bool>,
    pub paths_label: Option<Rect>,
    pub paths_checkbox: Option<Rect>,
    pub paths_focused: bool,
    pub paths_ring: bool,
    // The original fields describe #showlimits in both editor and playback.
    pub label: Option<Rect>,
    pub checkbox: Option<Rect>,
    pub focused: bool,
    pub ring: bool,
}

// workspace.css and tablet.css: the four spans occupy a column in classic
// mode and one flex row on tablets. Widths are pt-BR Segoe UI advances at
// DPR 1. The labels stay at 10 px even below the 950 px span breakpoint.
struct Layout {
    panel: Rect,
    rows: [Rect; 4],
    font: f32,
    paths: Option<Rect>,
    limits: Rect,
}

impl Layout {
    fn classic(view: Rect, editor: bool) -> Self {
        let width = 147.765625;
        let height = if editor { 146. } else { 121. };
        let panel = Rect::from_min_size(
            view.left_bottom() + vec2(15., -43. - height),
            vec2(width + 22., height),
        );
        let row = |y, h| Rect::from_min_size(panel.min + vec2(11., y), vec2(width, h));
        Self {
            panel,
            rows: std::array::from_fn(|i| row(11. + i as f32 * 20., 14.)),
            font: 10.,
            paths: editor.then(|| row(91., 19.)),
            limits: row(height - 30., 19.),
        }
    }

    fn tablet(view: Rect, editor: bool, narrow: bool) -> Self {
        let widths = if narrow {
            [62.484375, 109.421875, 89.28125, 134.28125]
        } else {
            [67.984375, 120.140625, 97.75, 147.765625]
        };
        let start = view.left_bottom() + vec2(9., -88. - 60.);
        let mut x = 11.;
        let mut cell = |width| {
            let r = Rect::from_min_size(start + vec2(x, 11.), vec2(width, 38.));
            x += width + 6.;
            r
        };
        let rows = widths.map(&mut cell);
        let paths = editor.then(|| cell(106.703125));
        let limits = cell(97.);
        Self {
            panel: Rect::from_min_size(start, vec2(limits.right() - start.x + 11., 60.)),
            rows,
            font: if narrow { 9. } else { 10. },
            paths,
            limits,
        }
    }

    fn paint(&self, ui: &Ui, p: &Painter, language: Language, display: &mut Display) {
        display.panel = Some(self.panel);
        p.rect(
            self.panel,
            3.,
            Color32::from_rgba_unmultiplied(40, 46, 54, 217),
            Stroke::new(1., Color32::from_rgb(67, 75, 86)),
            StrokeKind::Inside,
        );
        for (i, (name, color)) in ROWS.into_iter().enumerate() {
            let name = language.text(name);
            let row = self.rows[i];
            ui.interact(row, ui.make_persistent_id(("legend", i)), Sense::hover())
                .widget_info(|| WidgetInfo::labeled(Role::Label, ui.is_enabled(), name));
            let top = if self.font == 9. { 3. } else { 4. };
            let icon = Rect::from_min_size(row.min + vec2(0., top), vec2(7., 7.));
            display.rows[i] = Some(row);
            display.markers[i] = Some(icon);
            p.rect_filled(icon, 2., color);
            p.text(
                row.min + vec2(13., top + 3.),
                Align2::LEFT_CENTER,
                format!(" {name}"),
                FontId::new(self.font, FontFamily::Name(BODY.into())),
                Color32::from_rgb(170, 186, 188),
            );
        }
    }
}

impl Legend {
    pub fn set_visible_planes(&mut self, visible: bool) {
        self.checked = visible;
    }

    pub fn visible_planes(&self) -> bool {
        self.checked
    }

    pub fn show(&mut self, ui: &Ui, view: Rect, tablet: bool) -> Display {
        self.show_controls(ui, view, tablet, None, Language::Pt, false)
    }

    pub fn show_editor(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        paths: &mut bool,
        language: Language,
    ) -> Display {
        self.show_editor_picking(ui, view, tablet, paths, language, false)
    }

    /// Pass the outer viewport even when picking shrinks the canvas.
    /// Draw the zero confirmation before this call on tablets and after it
    /// in classic mode. The panel and trigger both occlude canvas gestures.
    pub fn show_editor_picking(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        paths: &mut bool,
        language: Language,
        picking: bool,
    ) -> Display {
        self.show_controls(ui, view, tablet, Some(paths), language, picking)
    }

    fn show_controls(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        paths: Option<&mut bool>,
        language: Language,
        picking: bool,
    ) -> Display {
        let limits_id = ui.make_persistent_id("showlimits");
        let paths_id = ui.make_persistent_id("showpath");
        let trigger_id = ui.make_persistent_id("touch-legend");
        let editor = paths.is_some();
        let mut display = Display::default();
        let p = ui.painter_at(view);
        if !tablet {
            self.expanded = None;
        }
        let focused_before = ui.memory(|m| m.has_focus(limits_id) || m.has_focus(paths_id));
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
        if tablet && editor && !picking {
            self.trigger(ui, view, language, &mut display);
        } else {
            ui.memory_mut(|m| m.surrender_focus(trigger_id));
        }
        display.expanded = self.expanded == Some(true);
        display.aria_expanded = self.expanded;
        // CSS hides .touch-legend during a pick but an already expanded
        // tablet legend remains visible. Escape and outside taps do not fold it.
        if (tablet && !display.expanded) || (!tablet && picking) {
            ui.memory_mut(|m| {
                m.surrender_focus(paths_id);
                m.surrender_focus(limits_id);
            });
            return display;
        }
        let layout = if tablet {
            Layout::tablet(view, editor, ui.ctx().content_rect().width() <= 950.)
        } else {
            Layout::classic(view, editor)
        };
        layout.paint(ui, &p, language, &mut display);
        let keyboard = self.keyboard;
        let check = |label: Rect, id, name, checked: &mut bool| {
            let side = if tablet { 20. } else { 13. };
            let checkbox = Rect::from_min_size(
                label.left_center() + vec2(4., -side * 0.5),
                vec2(side, side),
            );
            p.text(
                label.left_center() + vec2(11. + side, 0.),
                Align2::LEFT_CENTER,
                name,
                FontId::new(10., FontFamily::Name(BODY.into())),
                Color32::from_rgb(164, 177, 180),
            );
            let mut response = ui.interact(label, id, Sense::click());
            if response.clicked() {
                *checked = !*checked;
                response.request_focus();
                response.mark_changed();
                ui.ctx().request_repaint();
            }
            response.widget_info(|| {
                WidgetInfo::selected(Role::CheckBox, ui.is_enabled(), *checked, name)
            });
            let focused = response.has_focus();
            let ring = focused && keyboard;
            let last = tablet && crate::spinner::touch_hover(ui, id, checkbox);
            checkbox_mark(
                &p,
                checkbox,
                *checked,
                response.hovered() || last,
                ring,
                side / 13.,
            );
            (Some(label), Some(checkbox), focused, ring)
        };
        if let (Some(paths), Some(label)) = (paths, layout.paths) {
            (
                display.paths_label,
                display.paths_checkbox,
                display.paths_focused,
                display.paths_ring,
            ) = check(label, paths_id, language.text("Mostrar percurso"), paths);
        } else {
            ui.memory_mut(|m| m.surrender_focus(paths_id));
        }
        (
            display.label,
            display.checkbox,
            display.focused,
            display.ring,
        ) = check(
            layout.limits,
            limits_id,
            language.text(LIMITS),
            &mut self.checked,
        );
        display
    }

    fn trigger(&mut self, ui: &Ui, view: Rect, language: Language, display: &mut Display) {
        let name = language.text("Legenda");
        let p = ui.painter_at(view);
        let font = FontId::new(12., FontFamily::Name(BODY.into()));
        let ink = Color32::from_rgb(225, 229, 234);
        let width = if language == Language::Pt {
            59.234375
        } else {
            (p.layout_no_wrap(name.to_owned(), font.clone(), ink)
                .intrinsic_size()
                .x
                + 14.)
                .max(44.)
        };
        // `@container (max-width:400px)` lifts the trigger over the hint.
        let high = view.width() <= 400. && ui.ctx().content_rect().height() >= 530.;
        let lift = if high { 82. } else { 0. };
        let at = view.left_bottom() + vec2(9., -82. - lift);
        let rect = Rect::from_min_size(at, vec2(width, 44.));
        let id = ui.make_persistent_id("touch-legend");
        let r = ui.interact(rect, id, Sense::click());
        if r.clicked() {
            r.request_focus();
            self.expanded = Some(!self.expanded.unwrap_or_default());
            ui.ctx().request_repaint();
        }
        r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
        if let Some(open) = self.expanded {
            ui.ctx()
                .accesskit_node_builder(id, |node| node.set_expanded(open));
        }
        let last = crate::spinner::touch_hover(ui, id, rect);
        let border = if r.hovered() || last {
            Color32::from_rgb(114, 189, 240)
        } else {
            Color32::from_rgb(53, 67, 71)
        };
        p.rect(
            rect,
            6.,
            Color32::from_rgba_unmultiplied(42, 53, 67, 232),
            Stroke::new(1., border),
            StrokeKind::Inside,
        );
        p.text(rect.center(), Align2::CENTER_CENTER, name, font, ink);
        display.trigger = Some(rect);
        display.trigger_focused = r.has_focus();
        display.trigger_ring = display.trigger_focused && self.keyboard;
        if display.trigger_ring {
            p.rect_stroke(
                rect.expand(2.),
                8.,
                Stroke::new(2., Color32::from_rgb(155, 211, 255)),
                StrokeKind::Middle,
            );
        }
        r.on_hover_cursor(egui::CursorIcon::PointingHand);
    }
}

pub(crate) fn paint_checkbox(p: &Painter, rect: Rect, checked: bool, hover: bool, ring: bool) {
    checkbox_mark(p, rect, checked, hover, ring, 1.);
}

pub(crate) fn checkbox_mark(
    p: &Painter,
    rect: Rect,
    checked: bool,
    hover: bool,
    ring: bool,
    scale: f32,
) {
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
                rect.min + vec2(2.5, 6.) * scale,
                rect.min + vec2(5.5, 9.5) * scale,
                rect.min + vec2(10.5, 2.5) * scale,
            ],
            Stroke::new(2.2 * scale, dark),
        ));
    } else {
        let border = Color32::from_gray(if hover { 172 } else { 133 });
        p.rect(rect, 2., dark, Stroke::new(1., border), StrokeKind::Inside);
    }
}

#[cfg(all(test, not(target_arch = "wasm32")))]
mod tests;
