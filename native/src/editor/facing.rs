//! State of the metric flat-end facing editor. Does not validate or execute a CAM command.
use super::diameter::DiameterState;
use crate::cam::cutting::{sync_facing, CuttingEdit, CuttingFields};

#[derive(Clone, Debug)]
pub struct FacingEditor {
    diameter: DiameterState,
    fields: CuttingFields,
}

#[derive(Clone, Copy, Debug)]
pub enum DiameterEdit<'a> {
    Focus,
    Input(&'a str),
    Paste(&'a str),
    Up,
    Down,
    Blur,
}

impl FacingEditor {
    pub fn metric_face(mut fields: CuttingFields) -> Self {
        let diameter = DiameterState::new(&fields.diameter);
        sync_facing(&mut fields, CuttingEdit::Refresh, "flat");
        Self { diameter, fields }
    }

    pub fn values(&self) -> &CuttingFields {
        &self.fields
    }

    pub fn diameter(&self) -> &DiameterState {
        &self.diameter
    }

    pub fn edit_diameter(&mut self, action: DiameterEdit<'_>) {
        match action {
            DiameterEdit::Focus => return self.diameter.focus(),
            DiameterEdit::Blur => return self.diameter.blur(),
            DiameterEdit::Input(value) => self.diameter.input(value),
            DiameterEdit::Paste(value) => self.diameter.paste(value),
            DiameterEdit::Up => self.diameter.arrow_up(),
            DiameterEdit::Down => self.diameter.arrow_down(),
        }
        self.fields.diameter = self.diameter.canonical().into();
        sync_facing(&mut self.fields, CuttingEdit::Diameter, "flat");
    }

    pub fn edit_flutes(&mut self, value: String) {
        self.fields.flutes = value;
        sync_facing(&mut self.fields, CuttingEdit::Flutes, "flat");
    }

    pub fn step_flutes(&mut self, up: bool) {
        let n = self.fields.flutes.parse::<f64>().unwrap_or(0.);
        let next = if up { n.floor() + 1. } else { n.ceil() - 1. };
        self.edit_flutes(next.clamp(1., 12.).to_string());
    }
}
