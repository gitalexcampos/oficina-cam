//! Fixed G54 X+, XYZ, no fixtures or machine. Keep the timeline and
//! simulation cursor alive. A view command is not a stock rebuild.
use super::super::{host_trig, Rotation};
use super::{DetailLayer, Overlays, RenderState, Scene};
use egui::{Rect, Ui};
use oficina_parity::editor::{gestures::Projection, view_preset::Camera};
pub(super) struct Buttons {
    camera: Camera,
    rects: [Rect; 4],
    focused: usize,
}
impl Buttons {
    pub fn new(v: &[f64]) -> Self {
        Self {
            camera: Camera {
                angles: [v[15], v[16], v[17]],
                projection: Projection {
                    pan_x: v[18],
                    pan_y: v[19],
                    zoom: v[20],
                },
            },
            rects: [Rect::NOTHING; 4],
            focused: 0,
        }
    }
    pub fn show(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        s: &mut Scene,
        render: &RenderState,
        mounting: &[f64; 17],
    ) -> bool {
        let buttons = oficina_ui::view_buttons::show(ui, view, tablet);
        self.rects = buttons.rects;
        self.focused = buttons.focused;
        let Some(action) = buttons.action else {
            return false;
        };
        self.camera = self.camera.apply(action, 0.);
        let [yaw, pitch, roll] = self.camera.angles;
        let previous = s.overlays.take().unwrap();
        let mut view = previous.view;
        view.rotation = Rotation::from_angles(yaw, pitch, roll, host_trig);
        let p = self.camera.projection;
        view.zoom = p.zoom;
        view.pan = [p.pan_x, p.pan_y];
        s.layer = DetailLayer::prepare(ui.ctx(), &view, &s.playback, Some(render)).unwrap();
        let mut m = *mounting;
        m[9..12].copy_from_slice(&s.cursor.as_ref().unwrap().position());
        let mut overlays = Overlays::new(view, &m, s.contact, true);
        overlays.label = previous.label;
        s.overlays = Some(overlays);
        true
    }
    pub fn projection(&self) -> [f64; 6] {
        let [yaw, pitch, roll] = self.camera.angles;
        let p = self.camera.projection;
        [yaw, pitch, roll, p.pan_x, p.pan_y, p.zoom]
    }
    pub fn snapshot(&self, s: &Scene) -> Vec<f64> {
        let mut values = Vec::new();
        for b in self.rects {
            values.extend([b.left(), b.top(), b.width(), b.height()].map(f64::from));
        }
        let camera = s.overlays.as_ref().unwrap().view.camera().unwrap();
        values.extend(self.projection());
        let cursor = s.cursor.as_ref().unwrap();
        let m = s.playback.material();
        values.extend([
            self.focused as f64,
            cursor.time(),
            m.revision() as f64,
            m.removed(),
            f64::from(cursor.paused()),
        ]);
        let [x0, x1, y0, y1] = s.overlays.as_ref().unwrap().view.region;
        for point in [
            cursor.position(),
            [x0, y0, 0.],
            [x1, y0, 0.],
            [x0, y1, 0.],
            [x1, y1, 0.],
            [(x0 + x1) / 2., (y0 + y1) / 2., s.playback.bottom()],
        ] {
            values.extend(camera.project(point));
        }
        values
    }
}
