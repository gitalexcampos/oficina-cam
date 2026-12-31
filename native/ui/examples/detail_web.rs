//! Isolated WebAssembly viewport. No networking, storage, app controls or NC.
#![cfg(target_arch = "wasm32")]
mod detail_support;
mod region_support;
#[path = "region_support/web.rs"]
mod region_web;
#[path = "detail_support/web_player.rs"]
mod web_player;
use detail_support::Scene;
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;

struct Display {
    scene: Rc<Scene>,
    ready: Rc<RefCell<String>>,
    backend: String,
}
impl eframe::App for Display {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        self.scene.paint(ui.ctx());
        *self.ready.borrow_mut() = self.backend.clone();
    }
}

#[wasm_bindgen]
pub struct DetailProbe {
    runner: eframe::WebRunner,
    scene: Rc<RefCell<Option<Rc<Scene>>>>,
    ready: Rc<RefCell<String>>,
}

#[wasm_bindgen]
impl DetailProbe {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            runner: eframe::WebRunner::new(),
            scene: Rc::default(),
            ready: Rc::default(),
        }
    }

    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        input: Vec<f64>,
        normal: Vec<u8>,
        bold: Vec<u8>,
        semibold: Vec<u8>,
    ) -> Result<(), JsValue> {
        let ready = self.ready.clone();
        let saved = self.scene.clone();
        self.runner
            .start(
                canvas,
                eframe::WebOptions::default(),
                Box::new(move |cc| {
                    if input.first().is_some_and(|&r| r >= 2.) {
                        detail_support::fonts(&cc.egui_ctx, normal, bold, semibold);
                    }
                    let render = cc.wgpu_render_state.as_ref().ok_or("no renderer")?;
                    let backend = format!("{:?}", render.adapter.get_info().backend);
                    let scene = Rc::new(Scene::prepare(&cc.egui_ctx, render, &input));
                    *saved.borrow_mut() = Some(scene.clone());
                    Ok(Box::new(Display {
                        scene,
                        ready,
                        backend,
                    }))
                }),
            )
            .await
    }
    pub fn backend(&self) -> String {
        self.ready.borrow().clone()
    }
    pub fn trace(&self) -> Vec<f64> {
        self.scene.borrow().as_ref().unwrap().trace()
    }
    pub fn overlays(&self) -> Vec<f64> {
        self.scene.borrow().as_ref().unwrap().overlays()
    }
    pub fn readouts(&self) -> String {
        self.scene
            .borrow()
            .as_ref()
            .unwrap()
            .report
            .lines
            .join("\n")
    }
    pub fn reset_heights(&self) -> Vec<f64> {
        self.scene.borrow().as_ref().unwrap().report.reset.clone()
    }
    pub fn banner(&self) -> Vec<f64> {
        self.scene.borrow().as_ref().unwrap().report.bounds()
    }
    pub fn heights(&self) -> Vec<f64> {
        self.scene
            .borrow()
            .as_ref()
            .unwrap()
            .playback
            .material()
            .heights()
            .to_vec()
    }
    pub fn metrics(&self) -> Vec<f64> {
        self.scene.borrow().as_ref().unwrap().metrics()
    }
}
