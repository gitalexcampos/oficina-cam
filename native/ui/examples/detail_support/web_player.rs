//! Isolated browser instance for real pointer and keyboard events.
use crate::detail_support::timeline::{fonts, origin::Probe, Player};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;
#[path = "web_touch.rs"]
mod web_touch;
type Shared = Rc<RefCell<Option<Player>>>;
type Origin = Rc<RefCell<Option<Probe>>>;

struct App {
    contacts: web_touch::Capture,
    state: Shared,
    picker: Origin,
    adapter: String,
    ready: Rc<RefCell<String>>,
}
impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
        let mut state = self.state.borrow_mut();
        if let Some(probe) = self.picker.borrow_mut().as_mut() {
            let events = self.contacts.take();
            if let Some(active) = probe.player_mut().or(state.as_mut()) {
                active.browser_contacts(events);
            } else {
                probe.editor_contacts(events);
            }
            probe.ui(ui, &mut state);
        } else {
            let player = state.as_mut().unwrap();
            player.browser_contacts(self.contacts.take());
            player.ui(ui);
        }
        *self.ready.borrow_mut() = self.adapter.clone();
    }
}
#[wasm_bindgen]
pub struct TimelineProbe {
    runner: eframe::WebRunner,
    state: Shared,
    picker: Origin,
    ready: Rc<RefCell<String>>,
}
impl TimelineProbe {
    fn frame_sample((data, labels): (Vec<f64>, String)) -> web_sys::js_sys::Array {
        let result = web_sys::js_sys::Array::new();
        result.push(&web_sys::js_sys::Float64Array::from(data.as_slice()));
        result.push(&JsValue::from_str(&labels));
        result
    }

    // Opening the stock picker transfers the same player into the draft.
    // No second clock or playback state in the WebRunner.
    fn playback<T>(&self, read: impl FnOnce(&Player) -> T) -> T {
        let picker = self.picker.borrow();
        let slot = self.state.borrow();
        let active = picker.as_ref().and_then(Probe::player).or(slot.as_ref());
        read(active.expect("active simulation"))
    }

    fn playback_mut<T>(&self, update: impl FnOnce(&mut Player) -> T) -> T {
        let mut picker = self.picker.borrow_mut();
        let mut slot = self.state.borrow_mut();
        let active = picker
            .as_mut()
            .and_then(Probe::player_mut)
            .or(slot.as_mut());
        update(active.expect("active simulation"))
    }
}

#[wasm_bindgen]
impl TimelineProbe {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            runner: eframe::WebRunner::new(),
            state: Rc::default(),
            ready: Rc::default(),
            picker: Rc::default(),
        }
    }
    pub async fn start(
        &self,
        canvas: web_sys::HtmlCanvasElement,
        input: Vec<f64>,
        tablet: bool,
        faces: Vec<JsValue>,
    ) -> Result<(), JsValue> {
        let bytes: Vec<Vec<u8>> = faces
            .into_iter()
            .map(|v| v.unchecked_into::<web_sys::js_sys::Uint8Array>().to_vec())
            .collect();
        let state = self.state.clone();
        let picker = self.picker.clone();
        let ready = self.ready.clone();
        let surface = canvas.clone();
        self.runner
            .start(
                canvas,
                eframe::WebOptions::default(),
                Box::new(move |cc| {
                    fonts(&cc.egui_ctx, bytes);
                    let renderer = cc.wgpu_render_state.as_ref().ok_or("no renderer")?;
                    let adapter = format!("{:?}", renderer.adapter.get_info().backend);
                    *state.borrow_mut() = Some(Player::new(&cc.egui_ctx, renderer, &input, tablet));
                    let contacts = web_touch::Capture::bind(surface, cc.egui_ctx.clone())
                        .map_err(|_| "cannot observe viewport touch events")?;
                    Ok(Box::new(App {
                        contacts,
                        state,
                        picker,
                        adapter,
                        ready,
                    }))
                }),
            )
            .await
    }
    /// Select this isolated exercise before starting eframe. All subsequent
    /// transitions require real input. No geometry or targets supplied by JS.
    pub fn enable_origin_exercise(&self) {
        assert!(self.state.borrow().is_none());
        *self.picker.borrow_mut() = Some(Probe::default());
    }

    /// 0 awaiting first stop or full layout, 1 toggle available, 2 picking, 3 applied, 4 closed.
    pub fn origin_metrics(&self) -> Vec<f64> {
        let owner = self.picker.borrow();
        let p = owner.as_ref().expect("origin exercise");
        if p.returned() {
            assert!(p.player().is_none() && self.state.borrow().is_none());
            return vec![4.];
        }
        if let Some(confirmation) = &p.confirmed {
            assert!(p.player().is_none() && self.state.borrow().is_none());
            let mut row = vec![3.];
            row.extend(confirmation.origin.as_ref().unwrap().position);
            return row;
        }
        // The transfer frame has a prepared stock layer, but the toggle,
        // hints and hit targets still belong to the previous layout.
        if p.layer.is_some() && p.hint.is_none() {
            return vec![0.];
        }
        let Some(button) = p.toggle else {
            return vec![0.];
        };
        let rect = |r: egui::Rect| [r.left(), r.top(), r.width(), r.height()].map(f64::from);
        let mut v = vec![if p.layer.is_some() { 2. } else { 1. }, f64::from(p.focus)];
        v.extend(rect(button));
        if let (Some(layer), Some(hint)) = (&p.layer, &p.hint) {
            v.extend([
                f64::from(layer.canvas.width()),
                f64::from(layer.canvas.height()),
                p.over.map_or(-1., |i| i as f64),
            ]);
            v.extend(rect(p.above[0]));
            for i in 0..18 {
                v.extend(layer.targets.bounds(i).map_or([-1.; 4], rect));
            }
            v.extend(rect(hint.panel));
            v.extend(rect(hint.summary));
            if let Some(finish) = hint.finish {
                v.extend(rect(finish));
            }
        }
        v
    }

    pub fn display_model(&self, input: Vec<f64>) -> Result<Vec<u8>, JsValue> {
        self.playback_mut(|p| p.display_model(&input).map_err(JsValue::from_str))
    }
    pub fn view_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .view_metrics(self.state.borrow().as_ref())
    }
    pub fn view_labels(&self) -> String {
        self.playback(Player::view_labels)
    }
    pub fn display_motion(&self, input: Vec<f64>) -> Result<Vec<u8>, JsValue> {
        self.playback_mut(|p| {
            p.display_motion(&input).map_err(JsValue::from_str)?;
            Ok(p.packed_motion().to_vec())
        })
    }
    pub fn material_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .material_metrics(self.state.borrow().as_ref())
    }

    pub fn finish_resume_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .finish_resume_metrics(self.state.borrow().as_ref())
    }

    pub fn end_labels(&self) -> String {
        self.playback(Player::end_labels)
    }
    pub fn machine_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .machine_metrics(self.state.borrow().as_ref())
    }
    pub fn machine_labels(&self) -> String {
        self.playback(Player::machine_labels)
    }
    pub fn machine_draws(&self) -> Vec<f64> {
        self.playback(Player::machine_draws)
    }
    pub fn machine_vertices(&self, tool: bool) -> Vec<u8> {
        self.playback(|p| p.machine_vertices(tool))
    }
    pub fn classic_labels(&self) -> String {
        self.playback(Player::classic_labels)
    }
    pub fn classic_tree_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .classic_tree_metrics(self.state.borrow().as_ref())
    }
    pub fn classic_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .classic_metrics(self.state.borrow().as_ref())
    }
    pub fn end_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .end_metrics(self.state.borrow().as_ref())
    }
    pub fn finish_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .finish_metrics(self.state.borrow().as_ref())
    }

    pub fn finish_labels(&self) -> String {
        self.playback(Player::finish_labels)
    }

    pub fn light_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .light_metrics(self.state.borrow().as_ref())
    }

    pub fn holder_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .holder_metrics(self.state.borrow().as_ref())
    }

    pub fn inspector_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .inspector_metrics(self.state.borrow().as_ref())
    }

    pub fn tree_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .tree_metrics(self.state.borrow().as_ref())
    }

    pub fn dock_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .dock_metrics(self.state.borrow().as_ref())
    }

    pub fn paused_navigation(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .paused_navigation(self.state.borrow().as_ref().unwrap())
    }

    pub fn origin_touch_rotating(&self) -> bool {
        self.picker
            .borrow()
            .as_ref()
            .is_some_and(Probe::touch_rotating)
    }
    pub fn origin_continue_available(&self) -> bool {
        self.picker
            .borrow()
            .as_ref()
            .is_some_and(Probe::continuation_available)
    }
    pub fn enable_simulation_command(&self) {
        self.picker
            .borrow_mut()
            .as_mut()
            .expect("origin workspace")
            .enable_simulation_command();
    }
    pub fn reopen_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .reopen_metrics(self.state.borrow().as_ref())
    }
    pub fn reopen_buffer(&self, model: bool) -> Vec<u8> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .reopen_buffer(self.state.borrow().as_ref(), model)
    }
    pub fn reserve_status(&self) {
        self.picker.borrow_mut().as_mut().unwrap().reserve_status();
    }
    pub fn enable_status(&self, passes: u32, vertices: u32) {
        self.picker
            .borrow_mut()
            .as_mut()
            .unwrap()
            .enable_status(passes, vertices);
    }
    pub fn editor_empty_labels(&self) -> String {
        self.picker.borrow().as_ref().unwrap().editor_empty_labels()
    }
    pub fn editor_empty_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .editor_empty_metrics(self.state.borrow().as_ref())
    }
    pub fn editor_empty_input_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .editor_empty_input_metrics(self.state.borrow().as_ref())
    }
    pub fn editor_legend_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .editor_legend_metrics(self.state.borrow().as_ref())
    }
    pub fn editor_zero_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .editor_zero_metrics(self.state.borrow().as_ref())
    }
    pub fn exit_metrics(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .exit_metrics(self.state.borrow().as_ref())
    }
    pub fn exit_buffer(&self, model: bool) -> Vec<u8> {
        self.picker.borrow().as_ref().unwrap().exit_buffer(model)
    }
    pub fn origin_surface(&self) -> Vec<f64> {
        self.picker.borrow().as_ref().unwrap().surface_row()
    }
    pub fn origin_measures(&self) -> String {
        self.picker
            .borrow()
            .as_ref()
            .unwrap()
            .surface_description()
            .to_owned()
    }
    pub fn origin_resume(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .map_or_else(Vec::new, Probe::resume_row)
    }

    pub fn origin_timeline(&self) -> Vec<f64> {
        self.picker
            .borrow()
            .as_ref()
            .map_or_else(Vec::new, Probe::timeline_row)
    }

    pub fn origin_cube(&self) -> Vec<f64> {
        let picker = self.picker.borrow();
        let Some(probe) = picker.as_ref() else {
            return Vec::new();
        };
        probe.cube_row(self.state.borrow().as_ref())
    }

    pub fn origin_view(&self) -> Vec<f64> {
        let picker = self.picker.borrow();
        let Some(probe) = picker.as_ref() else {
            return Vec::new();
        };
        probe.view_row(self.state.borrow().as_ref())
    }

    pub fn backend(&self) -> String {
        self.ready.borrow().clone()
    }
    pub fn prepare_resume(&self, feeds: Vec<f64>) {
        self.state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .prepare_resume(&feeds);
    }
    pub fn control_clock(&self, manual: bool) {
        self.state
            .borrow_mut()
            .as_mut()
            .unwrap()
            .control_clock(manual);
    }
    pub fn finish_pause(&self, now_ms: f64) {
        self.playback_mut(|p| p.finish_pause(now_ms));
    }
    pub fn playback_refusal(&self) -> String {
        self.playback(Player::playback_refusal)
    }
    pub fn playing(&self) -> bool {
        self.playback(Player::playing)
    }
    pub fn play_boxes(&self) -> Vec<f64> {
        self.playback(Player::play_boxes)
    }
    pub fn playback_metrics(&self) -> Vec<f64> {
        self.playback(Player::playback_metrics)
    }
    pub fn play_labels(&self) -> String {
        self.playback(Player::play_labels)
    }
    pub fn sample_ticks(&self, times: Vec<f64>) -> web_sys::js_sys::Array {
        Self::frame_sample(self.playback_mut(|p| p.sample_ticks(&times)))
    }

    pub fn sample_cursor_yield(&self, now_ms: f64) -> web_sys::js_sys::Array {
        Self::frame_sample(self.playback_mut(|p| p.sample_cursor_yield(now_ms)))
    }
    pub fn cube(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().cube()
    }
    pub fn legend(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().legend()
    }
    pub fn panel(&self) -> Vec<f64> {
        self.playback(Player::panel)
    }
    pub fn measures(&self) -> String {
        self.playback(|p| p.measures().to_owned())
    }
    pub fn view_focus(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().view_focus().to_vec()
    }
    pub fn camera(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().camera()
    }
    pub fn snapshot(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().snapshot()
    }
    pub fn live_metrics(&self) -> Vec<f64> {
        if let Some(p) = self.picker.borrow().as_ref().and_then(Probe::player) {
            return p.live_metrics();
        }
        self.state
            .borrow()
            .as_ref()
            .map_or_else(Vec::new, Player::live_metrics)
    }
    pub fn range(&self) -> Vec<f64> {
        self.state.borrow().as_ref().unwrap().range()
    }
    pub fn labels(&self) -> String {
        if let Some(p) = self.picker.borrow().as_ref().and_then(Probe::player) {
            return p.labels();
        }
        self.state.borrow().as_ref().unwrap().labels()
    }
    pub fn heights(&self) -> Vec<f64> {
        if let Some(p) = self.picker.borrow().as_ref().and_then(Probe::player) {
            return p.heights().to_vec();
        }
        self.state.borrow().as_ref().unwrap().heights().to_vec()
    }
}
