//! Interactive probe: the same stock, tool and camera drive the scene before
//! and after reset. Only the first contact is supported. No acknowledgement.
use super::{overlays::Overlays, pause, readouts, Scene};
mod camera;
mod panel;
use camera::Buttons;
use egui::{Context, FontData, FontDefinitions, FontFamily, Ui};
use egui_wgpu::RenderState;
use oficina_parity::editor::{detail_readout::DetailReadout, timeline_position::Save};
use oficina_parity::{
    cam::detail_seek::Kind,
    editor::detail_readout::{detail_readout, ReadoutState},
};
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
    buttons: Buttons,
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
        let mut v = input.to_owned();
        assert_eq!(v[0], 3.);
        assert!(v[22] > 0.);
        v[0] = 4.; // interactive, do not run the automatic replay adapter
        let mut scene = Scene::prepare(ctx, renderer, &v);
        let duration = v[23];
        let mounting: [f64; 17] = v[24..41].try_into().unwrap();
        let readout = readouts::values(
            &scene.playback,
            duration,
            mounting[9..12].try_into().unwrap(),
            scene.contact,
        );
        scene.report.message = readout.contact.clone();
        Self {
            scene,
            buttons: Buttons::new(input),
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
        self.requested = request;
        if let Some(step) = request {
            let target = f64::from(step) / 1000. * self.duration;
            cursor
                .seek(&mut scene.playback, target)
                .expect("outside validated prefix");
        } else {
            cursor.reset(&mut scene.playback);
        }
        scene.contact = pause::paused(cursor);
        let view = scene.overlays.take().unwrap().view;
        let pos = cursor.position();
        // Only fixed i1, G54 zero, vertical plunge within the XY envelope.
        // Motion labels follow path-display.js and currentDisplayKind().
        let (state, tip) = match cursor.kind() {
            Kind::Ready => (ReadoutState::Ready, "Ponta da fresa"),
            Kind::Dwell => (ReadoutState::Dwell, "G1 · corte"),
            Kind::Plunge if pos[2] >= view.block.top => (ReadoutState::Travel, "Deslocamento"),
            Kind::Plunge => (ReadoutState::Entry, "G1 · entrada"),
            Kind::Cut if cursor.paused() => (ReadoutState::ShankPause, "G1 · corte"),
            Kind::Cut => panic!("outside discrete range probe"),
        };
        assert!(
            cursor.contact().is_none() || cursor.paused(),
            "approach warnings are not supported by this probe"
        );
        self.readout = detail_readout(
            state,
            cursor.time(),
            self.duration,
            pos,
            scene.playback.material().removed(),
        )
        .unwrap();
        scene.report.message = self.readout.contact.clone();
        scene.report.rect.set(None);
        scene.layer =
            DetailLayer::prepare(ctx, &view, &scene.playback, Some(&self.renderer)).unwrap();
        let mut mounting = self.mounting;
        mounting[9..12].copy_from_slice(&pos);
        let mut overlay = Overlays::new(view, &mounting, scene.contact, true);
        overlay.label = tip;
        scene.overlays = Some(overlay);
        ctx.request_repaint();
    }
    pub fn ui(&mut self, ui: &mut Ui) {
        let before = self.legend.visible_planes();
        self.scene.paint_geometry(ui.ctx(), before);
        let view = ui.ctx().content_rect();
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
        self.scene.paint_contact(ui.painter(), view);
        if self.buttons.show(
            ui,
            view,
            self.tablet,
            &mut self.scene,
            &self.renderer,
            &self.mounting,
        ) {
            ui.ctx().request_repaint();
            return;
        }
        let r = self.timeline.show(ui, view, self.tablet, &self.readout);
        self.panel.observe(&r);
        if let Some(action) = self.timeline.position.take_save() {
            self.saved = match action {
                Save::Store(f) => Some(f),
                Save::Clear => None,
            };
        }
        if r.restart || r.requested.is_some() {
            self.update(ui.ctx(), r.requested);
            return;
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
    }
    pub fn cube(&self) -> Vec<f64> {
        self.buttons.cube(&self.scene, &self.values)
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
