//! Interactive probe: the same stock, tool and camera drive the scene before
//! and after reset. Continuation requires an extended, clock-controlled fixture.
use super::{overlays::Overlays, pause, readouts, Scene};
mod assembly;
mod camera;
mod dock;
mod inspection;
mod machine;
mod mouse_drag;
pub mod origin;
mod panel;
mod sampling;
mod touch;
mod transport;
use camera::Buttons;
use egui::{Context, FontData, FontDefinitions, FontFamily, Ui};
use egui_wgpu::RenderState;
use oficina_parity::editor::{detail_readout::DetailReadout, timeline_position::Save};
use oficina_parity::{cam::detail_seek::Kind, editor::detail_readout::ReadoutState};
use oficina_ui::{
    render::{annotations, contact, detail::DetailLayer, sim_tool},
    timeline::{Timeline, BODY, MONO, MONO_BOLD},
};

pub fn fonts(ctx: &Context, fonts: Vec<Vec<u8>>) {
    let names = [
        sim_tool::FACE,
        annotations::FACE,
        contact::FACE,
        BODY,
        "symbols",
        MONO,
        MONO_BOLD,
        "Segoe UI Bold",
        "Times New Roman Bold",
    ];
    assert_eq!(fonts.len(), names.len());
    let mut defs = FontDefinitions::default();
    for (name, data) in names.into_iter().zip(fonts) {
        defs.font_data
            .insert(name.into(), FontData::from_owned(data).into());
        let mut family = vec![name.to_owned()];
        if name == contact::FACE || name == BODY {
            family.push("symbols".to_owned())
        }
        if name == contact::FACE {
            // Edge resolves U+2161 (the Pause glyph) to this system fallback.
            family.push("Times New Roman Bold".to_owned());
        }
        defs.families.insert(FontFamily::Name(name.into()), family);
    }
    // Hover text goes through egui's normal text style even for custom
    // painted buttons. Reuse the local system typeface in this probe.
    defs.families.insert(
        FontFamily::Proportional,
        vec![BODY.into(), "symbols".into()],
    );
    ctx.set_fonts(defs);
}

pub struct Player {
    scene: Scene,
    inspection: Option<inspection::Inspection>,
    assembly: Option<assembly::Assembly>,
    transport: transport::Transport,
    buttons: Buttons,
    contacts: touch::Contacts,
    panel: panel::Panel,
    legend: oficina_ui::legend::Legend,
    legend_state: oficina_ui::legend::Display,
    renderer: RenderState,
    timeline: Timeline,
    tablet: bool,
    mounting: [f64; 17],
    duration: f64,
    readout: DetailReadout,
    saved: Option<[f64; 2]>,
    values: Vec<f64>,
    requested: Option<u16>,
}
impl Player {
    pub fn new(ctx: &Context, renderer: &RenderState, input: &[f64], tablet: bool) -> Self {
        let duration = input[23];
        let mounting: [f64; 17] = input[24..41].try_into().unwrap();
        let mut buttons = Buttons::new(input);
        let (mut scene, assembly) = if input[0] == 5. {
            let mut model = assembly::Assembly::new(input);
            let start = oficina_ui::region_fields::Choice::Region(String::new());
            let scene = model
                .build(ctx, renderer, &mut buttons, &mounting, 0., start)
                .expect("initial stock at t=0");
            (scene, Some(model))
        } else {
            let mut v = input.to_owned();
            assert_eq!(v[0], 3.);
            assert!(v[22] > 0.);
            v[0] = 4.; // interactive, do not run the automatic replay adapter
            (Scene::prepare(ctx, renderer, &v), None)
        };
        let mut readout = readouts::values(
            &scene.playback,
            duration,
            mounting[9..12].try_into().unwrap(),
            scene.contact,
        );
        if assembly.is_some() {
            readout
                .set_whole_volume(scene.playback.material().removed())
                .unwrap();
        }
        scene.report.message = readout.contact.clone();
        Self {
            scene,
            inspection: None,
            transport: transport::Transport::new(ctx),
            contacts: Default::default(),
            buttons,
            assembly,
            panel: panel::Panel::single_instance(input),
            legend: Default::default(),
            legend_state: Default::default(),
            renderer: renderer.clone(),
            timeline: Timeline::default(),
            tablet,
            mounting,
            duration,
            readout,
            saved: None,
            requested: None,
            values: vec![],
        }
    }
    fn update(&mut self, ctx: &Context, request: Option<u16>) {
        let scene = &mut self.scene;
        let cursor = scene.cursor.as_mut().unwrap();
        if let Some(step) = request {
            if self.transport.refusal.is_some() {
                return;
            }
            let target = f64::from(step) / 1000. * self.duration;
            if let Err(e) = cursor.seek(&mut scene.playback, target) {
                return self.refuse(transport::Refusal::Seek(e));
            }
        } else {
            cursor.reset(&mut scene.playback);
            if self.transport.refusal.take().is_some() {
                self.transport.clock = Default::default();
            }
        }
        self.requested = request;
        self.transport.drain = self.transport.clock.playing() && request.is_none();
        self.transport.clock.pause(cursor);
        self.describe();
        ctx.request_repaint();
    }
    #[cfg(target_arch = "wasm32")]
    pub(crate) fn browser_contacts(
        &mut self,
        events: Vec<oficina_parity::editor::touch_navigation::Input>,
    ) {
        self.contacts.browser = Some(events);
    }

    pub fn ui(&mut self, ui: &mut Ui) {
        self.ui_with_origin(ui, false, None);
    }

    fn can_pick_origin(&self) -> bool {
        self.assembly.as_ref().is_some_and(|a| a.region.is_none())
            && self.scene.cursor.as_ref().is_some_and(|c| {
                c.paused()
                    || (self.inspection.is_some() && !self.playing() && c.contact().is_some())
            })
    }

    fn ui_with_origin(&mut self, ui: &mut Ui, origin: bool, panels: Option<dock::Frame>) {
        self.present(ui.ctx());
        let before = self.legend.visible_planes();
        let Some(view) = self.viewport(ui, panels) else {
            return;
        };
        if let Some(info) = self.inspection.as_mut() {
            self.panel.set_unit(info.panel.unit);
            self.scene
                .overlays
                .as_mut()
                .unwrap()
                .set_unit(info.panel.unit);
            let light = &info.panel.lighting;
            if let Err(error) =
                self.scene
                    .layer
                    .set_lighting(light.grazing, light.angle, light.contrast)
            {
                return self.refuse(transport::Refusal::Lighting(error));
            }
            let preview =
                self.transport.clock.playing() || self.transport.clock.updating_material();
            if let Err(error) = self.scene.layer.set_material(
                &self.scene.playback,
                info.panel.material.shader_id(),
                preview,
            ) {
                return self.refuse(transport::Refusal::Material(error));
            }
            let display = self.assembly.as_ref().unwrap().display;
            if let Err(error) = info.paint(&mut self.scene, ui.ctx(), view, before, display) {
                if info.router.is_some() {
                    info.stop_machine(
                        &mut self.scene.overlays.as_mut().unwrap().view,
                        &mut self.buttons,
                    );
                    info.panel.machine.failure = Some("graphics");
                    self.buttons
                        .reframe(ui, &mut self.scene, &self.renderer, &self.mounting);
                    ui.ctx().request_repaint();
                    return;
                }
                return self.refuse(transport::Refusal::Model(error));
            }
        } else {
            self.scene.paint_geometry_in(ui.ctx(), view, before);
        }
        self.panel.dimensions(ui, view, self.tablet);
        let detail = &self.scene.overlays.as_ref().unwrap().view;
        let [w, h] = detail.viewport;
        let css = egui::Rect::from_min_size(view.min, egui::vec2(w as f32, h as f32));
        self.legend_state = self.legend.show(ui, css, self.tablet);
        if before != self.legend.visible_planes() {
            // In this fixture the visible assembly bounds the frame at Z85.
            // Hiding the clearance plane at Z10 cannot change its projection.
            assert!(
                detail.upper > self.mounting[14],
                "recompute framing for a higher clearance"
            );
            ui.ctx().request_repaint();
        }
        // The fixed assembly probe pairs classic/fine and tablet/coarse.
        // The host profiles are checked before dispatch in region-live-check.
        let hint = self
            .assembly
            .as_ref()
            .and_then(|_| panel::mouse_hint(ui, view, self.tablet));
        self.scene.paint_contact(ui.painter(), view);
        // The origin command sits above the canvas only in the whole-block
        // exercise. A press starting there must not claim camera focus.
        let toggle = (origin && self.can_pick_origin())
            .then(|| oficina_ui::stock_picker::scene::toggle_rect(css, self.tablet, false));
        if self.buttons.show(
            ui,
            view,
            self.tablet,
            self.panel.occluders(self.legend_state.panel, hint),
            toggle,
            panels,
            &mut self.contacts,
            &mut self.scene,
            &self.renderer,
            &self.mounting,
        ) {
            // The wheel changes projection without taking slider focus.
            // Keep registering the timeline in this same egui pass.
            ui.ctx().request_repaint();
        }
        self.show_timeline(ui, view, None);
    }

    /// The picker changes the outer viewport, not ownership of the clock.
    fn show_timeline(&mut self, ui: &mut Ui, view: egui::Rect, footer: Option<egui::Rect>) -> bool {
        let resume = self.can_resume();
        let r = self
            .timeline
            .show(ui, view, self.tablet, &self.readout, resume, footer);
        self.panel.observe(&r);
        // document input, app.js:5525. Buttons and focus are not input
        // events. Report this separately from material or camera revisions.
        let input = r.requested.is_some() || self.transport.speed != r.multiplier;
        self.transport.speed = r.multiplier;
        self.transport.play_box = r.play;
        if r.toggle {
            self.toggle(ui.ctx());
            return input;
        }
        if let Some(action) = self.timeline.position.take_save() {
            self.saved = match action {
                Save::Store(f) => Some(f),
                Save::Clear => None,
            };
        }
        if r.restart || r.requested.is_some() {
            self.update(ui.ctx(), r.requested);
            return input;
        }
        let words = &mut self.values;
        words.clear();
        for b in r.boxes {
            words.extend([b.left(), b.top(), b.width(), b.height()].map(f64::from));
        }
        let focus = match r.focus {
            Some("sim-timeline-handle") => 1.,
            Some("sim-timeline-reset") => 2.,
            Some("sim-reset") => 3.,
            Some("sim-progress") => 4.,
            Some("sim-play") => 5.,
            None if self.buttons.view_focused() => 6.,
            _ => 0.,
        };
        let s = self.scene.playback.material();
        words.extend([
            focus,
            s.revision() as f64,
            s.removed(),
            self.scene.cursor.as_ref().unwrap().time(),
            self.readout.progress as f64,
            f64::from(self.scene.report.rect.get().is_some()),
        ]);
        words.extend(self.saved.unwrap_or([-1., -1.]));
        // Apply user input before consuming the next animation tick. A pause,
        // reset or slider action above returns without a stale material sweep.
        self.animate(ui.ctx());
        input
    }
    pub fn cube(&self) -> Vec<f64> {
        self.buttons.cube(&self.scene, &self.values)
    }
    pub fn view_focus(&self) -> [f64; 3] {
        self.buttons.view_focus()
    }
    pub fn camera(&self) -> Vec<f64> {
        self.buttons.snapshot(&self.scene)
    }
    pub fn snapshot(&self) -> Vec<f64> {
        self.values.clone()
    }
    pub fn range(&self) -> Vec<f64> {
        let cursor = self.scene.cursor.as_ref().unwrap();
        let mut metrics = self.snapshot();
        metrics.push(self.requested.map_or(-1., f64::from));
        metrics.push(cursor.index() as f64);
        metrics.extend(cursor.position());
        metrics
    }
    pub fn labels(&self) -> String {
        let v = &self.readout;
        [
            v.time.as_str(),
            v.position.as_str(),
            v.volume.as_str(),
            v.state.as_str(),
            v.play,
            v.alert_title,
            &v.alert_hit,
            &v.percent,
            v.contact.as_deref().unwrap_or(""),
            self.scene.overlays.as_ref().unwrap().label,
        ]
        .join("\t")
    }
    pub fn heights(&self) -> &[f64] {
        self.scene.playback.material().heights()
    }
}
