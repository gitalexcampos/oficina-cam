//! Placement controls share both the egui view and the existing model commands.
mod assembly;
mod rotary;
use crate::localization::Language;
use oficina_project_probe::machining::Value;

pub enum Placement {
    Assembly(assembly::Assembly),
    Rotary(rotary::Rotary),
}

impl Placement {
    pub fn bind_step_canvas(
        &mut self,
        state: &egui_wgpu::RenderState,
        trig: fn(f64) -> (f64, f64),
        exp: fn(f64) -> f64,
    ) {
        if let Self::Assembly(panel) = self {
            panel.bind_canvas(state, trig, exp);
        }
    }

    pub fn new(request: Value, lang: Language) -> Result<Self, String> {
        match request["probe"].as_str() {
            Some("instances") => assembly::Assembly::new(request, lang).map(Self::Assembly),
            Some("poses") => rotary::Rotary::new(request, lang).map(Self::Rotary),
            _ => Err("INVALID_ARGUMENT".into()),
        }
    }
    pub fn ui(&mut self, ui: &mut egui::Ui) {
        match self {
            Self::Assembly(a) => a.ui(ui),
            Self::Rotary(r) => r.ui(ui),
        }
    }
    pub fn target(&self, id: &str) -> Option<egui::Pos2> {
        match self {
            Self::Assembly(a) => a.target(id),
            Self::Rotary(r) => r.target(id),
        }
    }
    /// Changes made outside this panel: {"machine":…} or {"operation":…}.
    pub fn host(&mut self, command: &Value) -> Result<(), String> {
        match self {
            Self::Assembly(_) => Err("INVALID_ARGUMENT".into()),
            Self::Rotary(r) => r.host(command),
        }
    }
    pub fn output(&self) -> Value {
        match self {
            Self::Assembly(a) => a.output(),
            Self::Rotary(r) => r.output(),
        }
    }
    pub fn text(&self, key: &str) -> String {
        match self {
            Self::Assembly(a) => a.text(key),
            Self::Rotary(r) => r.text(key),
        }
    }
    pub fn error(&self) -> String {
        match self {
            Self::Assembly(a) => a.error(),
            Self::Rotary(r) => r.error(),
        }
    }
}
