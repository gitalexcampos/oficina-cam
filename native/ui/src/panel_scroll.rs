//! Scroll position belongs to the drawer, not to the CAM project.
//! Keep it while folded and clip hit targets as well as paint.
use egui::{Event, Pos2, Rect, Ui};

#[derive(Default)]
pub(crate) struct Scroll {
    pub top: f32,
    pub height: f32,
    pub client: f32,
    drag: Option<Pos2>,
}

impl Scroll {
    pub fn layout(&mut self, client: f32, content: f32) {
        let end = self.height - self.client;
        let at_end = end > 0. && self.top == end;
        self.height = content.max(client);
        self.client = client;
        let max = self.height - self.client;
        self.top = if at_end { max } else { self.top.min(max) };
    }

    pub fn input(&mut self, ui: &Ui, clip: Option<Rect>) {
        self.input_except(ui, clip, &[]);
    }

    /// A gesture starting on a horizontal range belongs to that control.
    /// Wheel scrolling still applies across the whole port.
    pub fn input_except(&mut self, ui: &Ui, clip: Option<Rect>, reserved: &[Option<Rect>]) {
        let Some(clip) = clip else {
            self.drag = None;
            return;
        };
        let old = self.top;
        ui.input(|i| {
            for event in &i.events {
                match *event {
                    Event::MouseWheel { delta, .. }
                        if i.pointer.hover_pos().is_some_and(|p| clip.contains(p)) =>
                    {
                        self.top -= delta.y;
                    }
                    Event::PointerButton {
                        pressed: true, pos, ..
                    } => {
                        self.drag = (clip.contains(pos)
                            && !reserved.iter().flatten().any(|r| r.contains(pos)))
                        .then_some(pos);
                    }
                    Event::PointerMoved(pos) => {
                        if let Some(last) = &mut self.drag {
                            if i.pointer.is_decidedly_dragging() && i.any_touches() {
                                self.top += last.y - pos.y;
                                *last = pos;
                            }
                        }
                    }
                    Event::PointerButton { pressed: false, .. } | Event::PointerGone => {
                        self.drag = None;
                    }
                    _ => {}
                }
            }
        });
        self.top = self.top.clamp(0., self.height - self.client);
        if self.top != old {
            ui.ctx().request_repaint();
        }
    }
}
