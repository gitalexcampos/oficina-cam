//! The display order in index.html differs from stockMaterialId in
//! stock-materials.js. These names never select a cutting preset.
use crate::{
    localization::Language,
    region_fields::{focus_ring, Picker},
};
use egui::{Rect, Ui};

const OPTIONS: [(&str, &str, u8); 11] = [
    ("default", "Padrão", 0),
    ("walnut", "Madeira · Nogueira", 1),
    ("oak", "Madeira · Carvalho", 4),
    ("pine", "Madeira · Pinus", 5),
    ("ipe", "Madeira · Ipê", 6),
    ("peroba", "Madeira · Peroba", 7),
    ("mdf", "MDF", 8),
    ("plywood", "Compensado", 9),
    ("aluminum", "Alumínio", 3),
    ("graphite", "Grafite", 2),
    ("steel", "Aço", 10),
];

#[derive(Default)]
pub struct Material {
    picker: Picker,
    selected: usize,
    pub rect: Option<Rect>,
    pub focused: bool,
    pub ring: bool,
}

impl Material {
    pub fn index(&self) -> usize {
        self.selected
    }
    /// Apply a previously selected material to a fresh inspector.
    pub fn restore_index(&mut self, index: usize) -> Result<(), &'static str> {
        OPTIONS.get(index).ok_or("invalid stock material index")?;
        self.selected = index;
        Ok(())
    }

    pub fn key(&self) -> &'static str {
        OPTIONS[self.selected].0
    }
    pub fn shader_id(&self) -> u8 {
        OPTIONS[self.selected].2
    }

    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        field: Option<(Rect, Rect)>,
        language: Language,
    ) -> u32 {
        const ID: &str = "sim-material";
        self.focused = false;
        self.ring = false;
        self.rect = field.map(|(_, r)| r);
        let Some((crop, rect)) = field else {
            self.picker = Picker::default();
            let id = ui.make_persistent_id(ID);
            ui.memory_mut(|m| m.surrender_focus(id));
            return 0;
        };
        let previous = ui.clip_rect();
        ui.set_clip_rect(previous.intersect(crop));
        let labels = OPTIONS.map(|(_, text, _)| language.text(text));
        let picked = self.picker.show(
            ui,
            ID,
            rect,
            language.text("Material do bloco"),
            &labels,
            Some(self.selected),
        );
        self.focused = picked.response.has_focus();
        self.ring = self.focused;
        if self.ring {
            focus_ring(ui, rect)
        }
        ui.set_clip_rect(previous);
        if let Some(index) = picked.choice {
            self.selected = index;
            ui.ctx().request_repaint();
            // A committed selection fires input and change in the reference.
            2
        } else {
            0
        }
    }
}
