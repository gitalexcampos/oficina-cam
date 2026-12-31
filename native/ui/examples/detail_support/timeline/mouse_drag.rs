//! The fixed assembly can transfer the same camera to the stock picker. Own only a
//! mouse drag begun on the free part of the viewport (app.js:3095-3137).
//! Synthetic pointer events accompanying a touch must not become mouse drags.
use egui::{CursorIcon, Event, PointerButton, Pos2};
use oficina_parity::editor::{
    gestures::{move_view_drag, Drag, DragMode, Pointer, View},
    view_preset::Camera,
};

#[derive(Default)]
pub(super) struct MouseDrag {
    active: Option<(Drag, [f64; 2])>,
    touch: bool,
}

impl MouseDrag {
    pub fn cursor(&self) -> Option<CursorIcon> {
        self.active.as_ref().map(|(d, _)| match d.mode {
            DragMode::Rotate => CursorIcon::Grabbing,
            DragMode::Pan => CursorIcon::Move,
        })
    }

    /// Return whether to focus the viewport and whether to reproject.
    pub fn update(
        &mut self,
        events: &[Event],
        available: impl Fn(Pos2) -> bool,
        camera: &mut Camera,
        picking: bool,
    ) -> (bool, bool, u32) {
        let mut focus = false;
        let mut changed = false;
        let mut edits = 0;
        let touch = events.iter().any(|e| matches!(e, Event::Touch { .. }));
        if touch {
            self.active = None;
        }
        for event in events {
            match *event {
                Event::WindowFocused(false) | Event::PointerGone => {
                    self.active = None;
                    self.touch = false;
                }
                Event::Touch { phase, .. } => {
                    self.touch = matches!(phase, egui::TouchPhase::Start | egui::TouchPhase::Move);
                }
                Event::PointerButton {
                    pos,
                    button,
                    pressed,
                    ..
                } if !touch && !self.touch => {
                    // A short captured click can arrive on a separate frame.
                    // egui clears non-interactive focus on an unhovered release.
                    // Keep the picker's canvas focus for that same mouse press.
                    if picking && !pressed {
                        focus |= self.active.as_ref().is_some_and(|(drag, _)| {
                            matches!(
                                (drag.mode, button),
                                (DragMode::Rotate, PointerButton::Primary)
                                    | (DragMode::Pan, PointerButton::Secondary)
                            )
                        });
                    }
                    if !pressed || self.active.is_some() {
                        self.active = None;
                        continue;
                    }
                    if !available(pos) {
                        continue;
                    }
                    let mode = match button {
                        PointerButton::Primary => DragMode::Rotate,
                        PointerButton::Secondary => DragMode::Pan,
                        _ => continue,
                    };
                    let [x, y] = [f64::from(pos.x), f64::from(pos.y)];
                    self.active = Some((
                        Drag {
                            mode,
                            x,
                            y,
                            moved: false,
                        },
                        [x, y],
                    ));
                    focus = true;
                }
                Event::PointerMoved(pos) => {
                    let Some((drag, start)) = &mut self.active else {
                        continue;
                    };
                    let old = View {
                        yaw: camera.angles[0],
                        pitch: camera.angles[1],
                        pan_x: camera.projection.pan_x,
                        pan_y: camera.projection.pan_y,
                    };
                    let pointer = Pointer {
                        pointer_type: "mouse",
                        client_x: f64::from(pos.x),
                        client_y: f64::from(pos.y),
                    };
                    if let Some(new) = move_view_drag(drag, *start, pointer, old, picking) {
                        // app.js:5527 marks each move after the threshold,
                        // including multiple pointer moves in the same frame.
                        if drag.moved {
                            edits += 1;
                        }
                        changed |= old != new;
                        camera.angles[0] = new.yaw;
                        camera.angles[1] = new.pitch;
                        camera.projection.pan_x = new.pan_x;
                        camera.projection.pan_y = new.pan_y;
                    }
                }
                _ => {}
            }
        }
        (focus, changed, edits)
    }
}
