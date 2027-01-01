//! sim-view. Selection is stored on the active assembly, never in the drawer.
use crate::{
    localization::Language,
    region_fields::{focus_ring, Picker},
};
use egui::{Rect, Ui};
use oficina_parity::editor::assembly_region::Display;

#[derive(Default)]
pub struct ViewPicker {
    picker: Picker,
    pub rect: Option<Rect>,
    pub focused: bool,
}

impl ViewPicker {
    pub fn label(language: Language, display: Display) -> &'static str {
        language.text(match display {
            Display::Stock => "Material simulado",
            Display::Model => "Modelo STL",
        })
    }
    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        field: Option<(Rect, Rect, Display)>,
        language: Language,
    ) -> Option<Display> {
        const ID: &str = "sim-view";
        self.focused = false;
        self.rect = field.map(|(_, r, _)| r);
        let Some((crop, rect, display)) = field else {
            self.picker = Picker::default();
            let id = ui.make_persistent_id(ID);
            ui.memory_mut(|m| m.surrender_focus(id));
            return None;
        };
        let previous = ui.clip_rect();
        ui.set_clip_rect(previous.intersect(crop));
        let options = [Display::Stock, Display::Model];
        let labels = options.map(|item| Self::label(language, item));
        let choice = self.picker.show(
            ui,
            ID,
            rect,
            language.text("Visualização"),
            &labels,
            Some(usize::from(display == Display::Model)),
        );
        self.focused = choice.response.has_focus();
        if self.focused {
            focus_ring(ui, rect);
        }
        ui.set_clip_rect(previous);
        choice.choice.map(|index| options[index])
    }
}
