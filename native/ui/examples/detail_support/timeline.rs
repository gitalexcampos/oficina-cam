//! Interactive probe: the same stock, tool and camera drive the scene before
//! and after reset. Only the first contact is supported. No acknowledgement.
use super::{overlays::Overlays, readouts, Scene};
use egui::{Context, FontData, FontDefinitions, FontFamily, Ui};
use egui_wgpu::RenderState;
use oficina_parity::editor::{detail_readout::DetailReadout, timeline_position::Save};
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
    ctx.set_fonts(defs);
}

pub struct Player {
    scene: Scene,
    renderer: RenderState,
    timeline: Timeline,
    tablet: bool,
    mounting: [f64; 17],
    duration: f64,
    readout: DetailReadout,
    saved: Option<[f64; 2]>,
    values: Vec<f64>,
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
            renderer: renderer.clone(),
            timeline: Timeline::default(),
            tablet,
            mounting,
            duration,
            readout,
            saved: None,
            values: vec![],
        }
    }
    fn reset(&mut self, ctx: &Context) {
        let s = &mut self.scene;
        s.playback.reset();
        s.contact = None;
        let view = s.overlays.take().unwrap().view;
        s.layer = DetailLayer::prepare(ctx, &view, &s.playback, Some(&self.renderer)).unwrap();
        s.overlays = Some(Overlays::new(view, &self.mounting, None, true));
        self.readout = readouts::values(
            &s.playback,
            self.duration,
            self.mounting[9..12].try_into().unwrap(),
            None,
        );
        s.report.message = None;
        s.report.rect.set(None);
        ctx.request_repaint();
    }
    pub fn ui(&mut self, ui: &mut Ui) {
        self.scene.paint(ui.ctx());
        let view = ui.ctx().content_rect();
        let r = self.timeline.show(ui, view, self.tablet, &self.readout);
        if let Some(action) = self.timeline.position.take_save() {
            self.saved = match action {
                Save::Store(f) => Some(f),
                Save::Clear => None,
            };
        }
        if r.restart {
            self.reset(ui.ctx());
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
            _ => 0.,
        };
        let s = self.scene.playback.material();
        words.extend([
            focus,
            s.revision() as f64,
            s.removed(),
            self.scene.contact.map_or(0., |v| v[2]),
            self.readout.progress as f64,
            f64::from(self.scene.report.rect.get().is_some()),
        ]);
        words.extend(self.saved.unwrap_or([-1., -1.]));
    }
    pub fn snapshot(&self) -> Vec<f64> {
        self.values.clone()
    }
    pub fn heights(&self) -> &[f64] {
        self.scene.playback.material().heights()
    }
}
