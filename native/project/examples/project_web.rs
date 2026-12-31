//! In-memory wasm-bindgen transport for the isolated desktop test.
//! No app runtime, storage API, code generation or file picker.
#![cfg(target_arch = "wasm32")]

#[path = "../tests/support/mod.rs"]
mod support;

use oficina_parity::render::path_preview::{pack, Preview};
use oficina_project_probe::Example;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct BrowserProject(support::Run);

impl BrowserProject {
    fn projection(&self, reopened: bool) -> &Preview {
        if reopened {
            &self.0.recalculation
        } else {
            &self.0.preview
        }
    }
}

#[wasm_bindgen]
impl BrowserProject {
    #[wasm_bindgen(constructor)]
    pub fn new(before: &[u8], diameter: f64) -> Result<BrowserProject, String> {
        support::run(before, diameter)
            .map(BrowserProject)
            .map_err(|e| format!("{e:?}"))
    }

    pub fn document(&self, stage: usize) -> Result<Vec<u8>, String> {
        self.0
            .documents
            .get(stage)
            .cloned()
            .ok_or_else(|| "unknown stage".into())
    }

    pub fn counts(&self, reopened: bool) -> Vec<u32> {
        let p = self.projection(reopened);
        vec![
            p.count as u32,
            p.motion_count as u32,
            p.segments.len() as u32,
        ]
    }

    pub fn ordinals(&self, reopened: bool) -> Vec<u32> {
        self.projection(reopened)
            .segments
            .iter()
            .map(|(i, _)| *i as u32)
            .collect()
    }

    pub fn categories(&self, reopened: bool) -> Vec<u8> {
        self.projection(reopened)
            .segments
            .iter()
            .map(|(_, m)| m.category as u8)
            .collect()
    }

    pub fn coordinates(&self, reopened: bool) -> Vec<f64> {
        self.projection(reopened)
            .segments
            .iter()
            .flat_map(|(_, m)| m.start.into_iter().chain(m.end))
            .collect()
    }

    pub fn packed(&self, reopened: bool) -> Result<Vec<u8>, String> {
        pack(self.projection(reopened)).map_err(str::to_owned)
    }
}

// Negative control for altered copies of the in-memory output.
#[wasm_bindgen]
pub fn check_copy(before: &[u8], copy: &[u8]) -> Result<(), String> {
    Example::from_before(before)
        .and_then(|host| host.reopen(copy))
        .map(drop)
        .map_err(|e| format!("{e:?}"))
}
