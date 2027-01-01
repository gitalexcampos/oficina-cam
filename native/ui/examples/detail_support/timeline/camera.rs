//! Fixed G54 X+, XYZ, no fixtures. Keep the timeline and
//! simulation cursor alive. A view command is not a stock rebuild.
use super::super::{host_trig, Rotation};
use super::mouse_drag::MouseDrag;
use super::{DetailLayer, Overlays, RenderState, Scene};
use egui::{Rect, Ui};
use oficina_parity::editor::{gestures::Projection, view_preset::Camera};
pub(super) struct Buttons {
    drag: MouseDrag,
    camera: Camera,
    cube: oficina_ui::view_cube::Orientation,
    display: Option<oficina_ui::view_cube::Display>,
    rects: [Rect; 4],
    focused: usize,
    ring: usize,
    activations: u32,
    pub(super) motion_edits: u32,
    canvas_focus: bool,
}
impl Buttons {
    pub fn new(v: &[f64]) -> Self {
        Self {
            drag: Default::default(),
            cube: Default::default(),
            display: None,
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
            ring: 0,
            activations: 0,
            motion_edits: 0,
            canvas_focus: false,
        }
    }
    pub fn view_focus(&self) -> [f64; 3] {
        [
            self.focused as f64,
            self.ring as f64,
            self.activations.into(),
        ]
    }
    pub fn view_focused(&self) -> bool {
        self.canvas_focus
    }
    pub fn camera(&self) -> Camera {
        self.camera
    }
    pub fn set_camera(&mut self, camera: Camera) {
        self.camera = camera;
    }
    pub fn display_boxes(&self) -> [Rect; 2] {
        self.display
            .as_ref()
            .map_or([Rect::NOTHING; 2], |d| [d.rect, d.home])
    }
    pub(super) fn picker_cube(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        rotation: Rotation,
        covered: &[Rect],
    ) -> Option<[f64; 2]> {
        let display = self.cube.show_below(ui, view, tablet, rotation, covered);
        let selected = display.selected;
        self.display = Some(display);
        selected
    }

    pub(super) fn view_boxes(&self) -> [Rect; 4] {
        self.rects
    }
    pub fn edits(&self) -> u32 {
        self.activations
    }
    /// Shared command row, also active while the stock picker owns the scene.
    pub(super) fn presets(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
    ) -> Option<oficina_parity::editor::view_preset::Preset> {
        let buttons = oficina_ui::view_buttons::show(ui, view, tablet);
        self.rects = buttons.rects;
        self.focused = buttons.focused;
        self.ring = buttons.ring;
        if buttons.action.is_some() {
            self.activations += 1;
        }
        buttons.action
    }
    pub(super) fn covers(&self, pos: egui::Pos2) -> bool {
        self.rects.iter().any(|r| r.contains(pos))
            || self.display.as_ref().is_some_and(|d| d.captures(pos))
    }
    /// Reuse pointer capture and wheel scaling with the stock picker.
    /// A covered start must never reach the canvas. Drags keep capture.
    pub(super) fn navigate(
        &mut self,
        ui: &Ui,
        canvas: &egui::Response,
        view: Rect,
        picking: bool,
        covered: impl Fn(egui::Pos2) -> bool,
    ) -> (bool, u32) {
        let display = self.display.as_ref().unwrap();
        let available = |p| {
            view.contains(p)
                && !display.captures(p)
                && !covered(p)
                && !self.rects.iter().any(|r| r.contains(p))
        };
        let (focus, dragged, mut edits) = ui.input(|i| {
            self.drag
                .update(&i.events, available, &mut self.camera, picking)
        });
        if focus {
            canvas.request_focus();
        }
        self.canvas_focus = canvas.has_focus();
        if let Some(icon) = self.drag.cursor() {
            ui.ctx().set_cursor_icon(icon);
        }
        let mut wheel = false;
        if let Some(pos) = ui.input(|i| i.pointer.hover_pos()) {
            if view.contains(pos)
                && !covered(pos)
                && ![display.rect, display.home].iter().any(|r| r.contains(pos))
                && !self.rects.iter().any(|r| r.contains(pos))
            {
                ui.input(|i| {
                    for event in &i.events {
                        if let egui::Event::MouseWheel { delta, .. } = event {
                            let zoom = &mut self.camera.projection.zoom;
                            *zoom = (*zoom
                                * super::super::rotation::host_exp(f64::from(delta.y) * 0.001))
                            .clamp(0.25, 20.);
                            wheel = true;
                            edits += 1;
                        }
                    }
                });
            }
        }
        (wheel || dragged, edits)
    }

    pub(super) fn canvas(ui: &Ui, view: Rect) -> egui::Response {
        let canvas = ui.interact(
            view,
            ui.make_persistent_id("view"),
            egui::Sense::focusable_noninteractive(),
        );
        canvas.widget_info(|| {
            egui::WidgetInfo::labeled(
                egui::Role::Image,
                ui.is_enabled(),
                "Vista 3D da peça: girar com o botão esquerdo, deslocar com o direito ou usar SpaceMouse",
            )
        });
        canvas
    }
    pub fn show(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        occluders: [Option<Rect>; 4],
        toggle: Option<Rect>,
        panels: Option<super::dock::Frame>,
        contacts: &mut super::touch::Contacts,
        s: &mut Scene,
        render: &RenderState,
        mounting: &[f64; 17],
    ) -> bool {
        let canvas = Self::canvas(ui, view);
        let preset = self.presets(ui, view, tablet);
        let detail = &s.overlays.as_ref().unwrap().view;
        let [w, h] = detail.viewport;
        let css = Rect::from_min_size(view.min, egui::vec2(w as f32, h as f32));
        let panel = ui
            .ctx()
            .read_response(ui.make_persistent_id("sim-timeline"))
            .map(|r| r.rect);
        let display = self.cube.show(ui, css, tablet, detail.rotation, panel);
        let selected = display.selected;
        self.display = Some(display);
        let covered = |p| {
            panel.is_some_and(|r| r.contains(p))
                || toggle.is_some_and(|r| r.contains(p))
                || panels.is_some_and(|frame| frame.edges().any(|r| r.contains(p)))
                || occluders.iter().flatten().any(|r| r.contains(p))
        };
        let anchor_y = if detail.machine_bounds.is_some() {
            -55.
        } else {
            0.
        };
        if !self
            .apply_input(
                ui, &canvas, css, preset, selected, contacts, anchor_y, None, covered,
            )
            .0
        {
            return false;
        }
        self.reframe(ui, s, render, mounting);
        true
    }

    /// Both editor and simulation consume the same camera input. Only the
    /// host decides whether a stock layer needs to be rebuilt afterwards.
    pub(super) fn apply_input(
        &mut self,
        ui: &Ui,
        canvas: &egui::Response,
        css: Rect,
        preset: Option<oficina_parity::editor::view_preset::Preset>,
        selected: Option<[f64; 2]>,
        contacts: &mut super::touch::Contacts,
        anchor_y: f64,
        handle: Option<&dyn Fn(egui::Pos2) -> bool>,
        covered: impl Fn(egui::Pos2) -> bool,
    ) -> (bool, bool) {
        let mut camera = self.camera;
        let change = contacts.update(ui, css, &mut camera, self.canvas_focus, anchor_y, |p| {
            use oficina_parity::editor::touch_navigation::Target;
            if handle.is_some_and(|hit| hit(p)) {
                Target::Handle
            } else if css.contains(p) && !self.covers(p) && !covered(p) {
                Target::Scene
            } else {
                Target::Covered
            }
        });
        if change.focus {
            canvas.request_focus();
        }
        self.camera = camera;
        let (navigated, edits) = self.navigate(ui, canvas, css, handle.is_some(), |p| {
            covered(p) || handle.is_some_and(|hit| hit(p))
        });
        self.motion_edits += edits + change.edits;
        if let Some(action) = preset {
            self.camera = self.camera.apply(action, 0.);
        } else if let Some([yaw, pitch]) = selected {
            // The fixture's active G54 X direction has an angle of zero.
            self.camera.angles = [yaw, pitch, 0.];
        } else if !navigated && change.edits == 0 {
            return (false, change.suppress);
        }

        (true, change.suppress)
    }
    /// Rebuild the paused projection without seeking, resetting stock or
    /// registering an extra preset for the automatic opening angle.
    pub(super) fn reframe(
        &self,
        ui: &Ui,
        s: &mut Scene,
        render: &RenderState,
        mounting: &[f64; 17],
    ) {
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
        overlays.set_near(
            s.cursor
                .as_ref()
                .unwrap()
                .contact()
                .is_some_and(|hit| !hit.collision),
        );
        s.overlays = Some(overlays);
    }
    pub fn cube(&self, s: &Scene, timeline: &[f64]) -> Vec<f64> {
        let d = self.display.as_ref().unwrap();
        let mut v = vec![];
        for b in [d.rect, d.home] {
            v.extend([b.left(), b.top(), b.width(), b.height()].map(f64::from));
        }
        v.extend([d.focus.map_or(-1., |i| i as f64), f64::from(d.ring)]);
        v.extend_from_slice(&timeline[..4]);
        v.extend(self.projection());
        let cursor = s.cursor.as_ref().unwrap();
        let projection = s.overlays.as_ref().unwrap().view.camera().unwrap();
        v.extend(projection.project(cursor.position()));
        v.extend(projection.project([0.; 3]));
        let m = s.playback.material();
        v.extend([
            cursor.time(),
            m.revision() as f64,
            m.removed(),
            f64::from(cursor.paused()),
        ]);
        for face in d.cube.faces {
            if let Some(f) = face {
                v.push(f64::from(f.pressed));
                v.extend(f.vertices.into_iter().flatten());
                v.extend(f.grid.into_iter().flatten().flatten());
                v.extend(f.matrix);
            } else {
                v.push(-1.)
            }
        }
        for a in d.cube.axes {
            v.extend(a.line.into_iter().flatten());
            v.extend(a.label);
            v.push(f64::from(a.visible));
        }
        v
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
