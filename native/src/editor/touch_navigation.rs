//! Frame-coalesced two-finger navigation from src/ui/touch-gestures.js:6–102.
//! The host supplies logical viewport points only. Selection stays with the
//! actual handle buttons. Camera updates do not acknowledge a safety stop.
use super::{
    gestures::{anchored_view, move_view_drag, Drag, DragMode, Gesture, Pointer, Rect, View},
    view_preset::Camera,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Phase {
    Start,
    Move,
    End,
    Cancel,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Target {
    Scene,
    Handle,
    Covered,
}

#[derive(Clone, Copy, Debug)]
pub struct Input {
    pub id: u64,
    pub phase: Phase,
    pub point: [f64; 2],
    pub target: Target,
}

#[derive(Default, Debug)]
pub struct Frame {
    pub focus: bool,
    pub rotating: bool,
    pub edits: u32,
    pub block_click: bool,
}

#[derive(Default, Copy, Clone)]
struct Pair {
    center: [f64; 2],
    distance: f64,
}

impl Pair {
    fn new(a: [f64; 2], b: [f64; 2]) -> Self {
        let [x, y] = [(b[0] - a[0]).abs(), (b[1] - a[1]).abs()];
        let scale = x.max(y);
        let distance = if scale == 0. {
            0.
        } else {
            let x = x / scale;
            let y = y / scale;
            (x * x + y * y).sqrt() * scale
        };
        Self {
            center: [(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.],
            distance,
        }
    }
}

#[derive(Default)]
pub struct Navigation {
    contacts: Vec<(u64, [f64; 2])>,
    ignored: Vec<u64>,
    drag: Option<(Drag, [f64; 2])>,
    multi: bool,
    block_click: bool,
    pending: bool,
    last: Pair,
    anchor: f64,
    zooming: bool,
}

impl Navigation {
    /// A release over a control belongs to the canvas only when this contact
    /// started a gesture there. An unrelated button release must keep its focus.
    pub fn captures(&self, id: u64) -> bool {
        self.contacts.iter().any(|p| p.0 == id)
    }

    /// A window blur releases capture, without applying a pending motion.
    pub fn reset(&mut self) {
        *self = Self {
            block_click: self.block_click,
            ..Self::default()
        };
    }

    fn start(&mut self, event: Input, result: &mut Frame) {
        if self.contacts.is_empty() && self.ignored.is_empty() {
            self.block_click = false;
        }
        if !self.multi && self.contacts.is_empty() && event.target == Target::Covered {
            return;
        }
        if self.ignored.contains(&event.id) || self.contacts.iter().any(|p| p.0 == event.id) {
            return;
        }
        if self.contacts.len() == 2 || (!self.ignored.is_empty() && self.contacts.is_empty()) {
            self.ignored.push(event.id);
            return;
        }
        self.contacts.push((event.id, event.point));
        if self.contacts.len() == 2 {
            // A remaining finger never becomes a single rotation after a pair.
            self.drag = None;
            self.multi = true;
            self.block_click = true;
            self.last = Pair::new(self.contacts[0].1, self.contacts[1].1);
            self.anchor = self.last.distance;
            self.zooming = false;
        } else if !self.multi && event.target == Target::Scene {
            let [x, y] = event.point;
            self.drag = Some((
                Drag {
                    x,
                    y,
                    mode: DragMode::Rotate,
                    moved: false,
                },
                event.point,
            ));
            result.focus = true;
        }
    }

    fn movement(&mut self, event: Input, camera: &mut Camera, result: &mut Frame) {
        let Some(contact) = self.contacts.iter_mut().find(|p| p.0 == event.id) else {
            return;
        };
        contact.1 = event.point;
        if self.contacts.len() == 2 {
            self.pending = true;
            return;
        }
        let Some((drag, start)) = self.drag.as_mut() else {
            return;
        };
        let old = View {
            yaw: camera.angles[0],
            pitch: camera.angles[1],
            pan_x: camera.projection.pan_x,
            pan_y: camera.projection.pan_y,
        };
        let input = Pointer {
            pointer_type: "touch",
            client_x: event.point[0],
            client_y: event.point[1],
        };
        if let Some(view) = move_view_drag(drag, *start, input, old, true) {
            camera.angles[0] = view.yaw;
            camera.angles[1] = view.pitch;
            result.edits += 1;
        }
    }

    fn flush(&mut self, camera: &mut Camera, rect: Rect, anchor_y: f64, result: &mut Frame) {
        if !std::mem::take(&mut self.pending) || self.contacts.len() != 2 {
            return;
        }
        let pair = Pair::new(self.contacts[0].1, self.contacts[1].1);
        let last = std::mem::replace(&mut self.last, pair);
        let mut ratio = 1.;
        if pair.distance < 24. || last.distance < 24. {
            self.zooming = false;
            self.anchor = pair.distance;
        } else if self.zooming {
            ratio = pair.distance / last.distance;
        } else if (pair.distance - self.anchor).abs() >= 12. {
            // Arm here. Applying the entire dead band would jump the view.
            self.zooming = true;
        }
        let [x, y] = pair.center;
        let dx = x - last.center[0];
        let dy = y - last.center[1];
        if dx != 0. || dy != 0. || ratio != 1. {
            camera.projection = anchored_view(
                camera.projection,
                Gesture {
                    x,
                    y,
                    dx,
                    dy,
                    ratio,
                },
                rect,
                [0.25, 20.],
                [1., 1.],
                anchor_y,
            );
            result.edits += 1;
        }
    }

    pub fn frame(
        &mut self,
        input: &[Input],
        camera: &mut Camera,
        rect: Rect,
        anchor_y: f64,
    ) -> Frame {
        let mut result = Frame::default();
        for &event in input {
            match event.phase {
                Phase::Start => self.start(event, &mut result),
                Phase::Move => self.movement(event, camera, &mut result),
                Phase::End | Phase::Cancel => {
                    if let Some(index) = self.contacts.iter().position(|p| p.0 == event.id) {
                        if event.phase == Phase::End {
                            self.flush(camera, rect, anchor_y, &mut result);
                        } else {
                            self.pending = false;
                        }
                        self.contacts.remove(index);
                        self.drag = None;
                    } else {
                        self.ignored.retain(|id| *id != event.id);
                    }
                    if self.contacts.is_empty() && self.ignored.is_empty() {
                        self.multi = false;
                    }
                }
            }
        }
        self.flush(camera, rect, anchor_y, &mut result);
        result.rotating = self.drag.is_some();
        result.block_click = self.block_click;
        result
    }
}
