//! End-of-program call and scope text on the current isolated draft.
//! The exercise has no saved, selected operations. Only sim-end is actionable with a result.
use crate::localization::Language;
use egui::{
    vec2, Align2, Color32, Event, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};

#[derive(Default)]
pub struct End {
    pub focused: bool,
    pub ring: bool,
    pub rect: Option<Rect>,
    pub selected: Option<Rect>,
    pub note_rect: Option<Rect>,
    pub note: String,
    keyboard: bool,
}

impl End {
    pub(super) fn hide(&mut self, ui: &Ui) {
        let id = ui.make_persistent_id("sim-end");
        ui.memory_mut(|m| m.surrender_focus(id));
        self.focused = false;
        self.ring = false;
        self.rect = None;
        self.selected = None;
        self.note_rect = None;
    }

    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        crop: Rect,
        scroll: f32,
        open: bool,
        language: Language,
        top: Option<f64>,
        layout: super::Layout,
    ) -> bool {
        let pad = layout.padding();
        let card_end = layout.card_bottom(open);
        let row = Rect::from_min_size(
            crop.min + vec2(pad, card_end + 16. - scroll),
            vec2(crop.width() - 2. * pad, layout.control()),
        );
        self.selected = Some(row);
        let selected = language.text("▶ Simular selecionadas");
        let disabled = ui.interact(
            row,
            ui.make_persistent_id("simulate-program"),
            Sense::hover(),
        );
        disabled.widget_info(|| WidgetInfo::labeled(Role::Button, false, selected));
        let rgb = Color32::from_rgb;
        let p = ui.painter();
        p.rect(
            row,
            5.,
            rgb(43, 55, 56),
            Stroke::new(1., rgb(75, 96, 76)),
            StrokeKind::Inside,
        );
        p.text(
            row.center(),
            Align2::CENTER_CENTER,
            selected,
            FontId::proportional(11.),
            rgb(119, 136, 126),
        );

        let rect = row.translate(vec2(0., row.height() + 9.));
        self.rect = Some(rect);
        let label = language.text("Ver resultado final ⇥");
        let clicked = if let Some(top) = top {
            let response = ui.interact(rect, ui.make_persistent_id("sim-end"), Sense::click());
            response.widget_info(|| WidgetInfo::labeled(Role::Button, true, label));
            ui.input(|i| {
                for event in &i.events {
                    match event {
                        Event::Key { pressed: true, .. } => self.keyboard = true,
                        Event::PointerButton { .. } | Event::Touch { .. } => self.keyboard = false,
                        _ => {}
                    }
                }
            });
            if response.clicked() {
                response.request_focus();
            }
            self.focused = response.has_focus();
            self.ring = self.focused && self.keyboard;
            let fill = if response.is_pointer_button_down_on() {
                rgb(26, 37, 41)
            } else if response.hovered() {
                rgb(47, 65, 72)
            } else {
                rgb(34, 46, 50)
            };
            p.rect(
                rect,
                5.,
                fill,
                Stroke::new(1., rgb(52, 67, 73)),
                StrokeKind::Inside,
            );
            p.text(
                rect.center(),
                Align2::CENTER_CENTER,
                label,
                FontId::proportional(11.),
                rgb(226, 235, 246),
            );
            if self.ring {
                crate::region_fields::focus_ring(ui, rect);
            }
            self.note = language.simulation_note(top);
            if layout.unit == oficina_parity::editor::detail_readout::display_unit::DisplayUnit::In
            {
                self.note = self.note.replacen(
                    &format!("{top:.3} mm"),
                    &format!("{} in", layout.unit.length(top, 3)),
                    1,
                );
            }

            response.clicked()
        } else {
            // clearSimulation leaves the preceding note intact.
            self.focused = false;
            self.ring = false;
            super::empty::disabled_button(ui, rect, "sim-end", label, false);
            false
        };
        let ink = rgb(178, 189, 203);
        let mut job = egui::text::LayoutJob::simple(
            self.note.clone(),
            FontId::proportional(9.),
            ink,
            rect.width(),
        );
        job.sections[0].format.line_height = Some(13.5);
        let text = p.layout_job(job);
        let pos = rect.left_bottom() + vec2(0., 10.);
        self.note_rect = Some(Rect::from_min_size(
            pos,
            vec2(rect.width(), text.rows.len() as f32 * 13.5),
        ));
        p.galley(pos, text, ink);
        clicked
    }
}
