//! Surface inspection is a command, separate from the quality selector.
//! Its caption describes the published grid, not a pending request.
use crate::localization::Language;
use egui::{
    vec2, Align2, Color32, Event, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};
use oficina_parity::cam::{region_grid::DetailGrid, whole_grid::Quality};

#[derive(Default)]
pub struct Finish {
    pub rect: Option<Rect>,
    pub focused: bool,
    pub ring: bool,
    pub description: String,
    keyboard: bool,
}

impl Finish {
    pub(super) fn hide(&mut self, ui: &Ui) {
        let id = ui.make_persistent_id("sim-inspect");
        ui.memory_mut(|m| m.surrender_focus(id));
        self.rect = None;
        self.focused = false;
        self.ring = false;
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        after: Rect,
        language: Language,
        quality: Quality,
        grid: &DetailGrid,
        unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
    ) -> bool {
        let rect = Rect::from_min_size(after.left_bottom() + vec2(0., 10.), after.size());
        self.rect = Some(rect);
        let label = language.text("Inspecionar acabamento");
        let response = ui.interact(rect, ui.make_persistent_id("sim-inspect"), Sense::click());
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
        let ink = Color32::from_rgb(216, 234, 250);
        let fill = if response.is_pointer_button_down_on() {
            Color32::from_rgb(39, 63, 81)
        } else if response.hovered() {
            Color32::from_rgb(60, 92, 118)
        } else {
            Color32::from_rgb(51, 80, 103)
        };
        ui.painter().rect(
            rect,
            5.,
            fill,
            Stroke::new(1., Color32::from_rgb(145, 208, 250)),
            StrokeKind::Inside,
        );
        if self.ring {
            crate::region_fields::focus_ring(ui, rect);
        }
        ui.painter().text(
            rect.center(),
            Align2::CENTER_CENTER,
            label,
            FontId::proportional(12.),
            ink,
        );
        self.description =
            language.detail_description(quality, grid.cells, grid.pitch, grid.sampling_limited);
        if unit == oficina_parity::editor::detail_readout::display_unit::DisplayUnit::In {
            // The portable caption first publishes a three-place pitch in mm.
            let step = grid.pitch[0].max(grid.pitch[1]);
            let metric = oficina_parity::editor::detail_readout::display_unit::DisplayUnit::Mm
                .length(step, 3);
            if let Ok(value) = metric.parse() {
                self.description = self.description.replacen(
                    &format!("{metric} mm"),
                    &format!("{} in", unit.length(value, 3)),
                    1,
                );
            }
        }
        super::paint::paragraph(
            ui.painter(),
            rect.left_bottom() + vec2(0., 9.),
            rect.width(),
            &self.description,
            10.,
            super::paint::MUTED,
        );
        response.clicked()
    }
}
