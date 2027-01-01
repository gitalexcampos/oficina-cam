//! Convert host contacts to logical scene events. Decide ownership on the
//! first press, before a moving finger can reach an overlay.
use egui::{Event, Pos2, Rect, TouchPhase, Ui};
use oficina_parity::editor::{
    gestures,
    touch_navigation::{Input, Navigation, Phase, Target},
    view_preset::Camera,
};

#[derive(Default)]
pub(super) struct Contacts {
    navigation: Navigation,
    pub(super) rotating: bool,
    pub(super) browser: Option<Vec<Input>>,
}

#[derive(Default)]
pub(super) struct Change {
    pub focus: bool,
    pub edits: u32,
    pub suppress: bool,
}

impl Contacts {
    pub(super) fn update(
        &mut self,
        ui: &Ui,
        view: Rect,
        camera: &mut Camera,
        previously_focused: bool,
        anchor_y: f64,
        target: impl Fn(Pos2) -> Target,
    ) -> Change {
        // On the web Chromium filters touchmove near the tap boundary.
        // Use the canvas PointerEvent stream once. Keep egui's normal
        // pointer and touch events for the actual handle buttons.
        let mut events = if let Some(pending) = self.browser.as_mut() {
            std::mem::take(pending)
        } else {
            ui.input(|i| {
                i.events
                    .iter()
                    .filter_map(|event| {
                        let Event::Touch { id, phase, pos, .. } = event else {
                            return None;
                        };
                        let phase = match phase {
                            TouchPhase::Start => Phase::Start,
                            TouchPhase::Move => Phase::Move,
                            TouchPhase::End => Phase::End,
                            TouchPhase::Cancel => Phase::Cancel,
                        };
                        Some(Input {
                            id: id.0,
                            phase,
                            point: [pos.x.into(), pos.y.into()],
                            target: Target::Covered,
                        })
                    })
                    .collect()
            })
        };
        if ui.input(|i| {
            !i.focused
                || i.events
                    .iter()
                    .any(|e| matches!(e, Event::WindowFocused(false)))
        }) {
            self.navigation.reset();
            self.rotating = false;
            return Change::default();
        }
        let mut preserve = previously_focused && !events.is_empty();
        for event in &mut events {
            if event.phase == Phase::Start {
                event.target = target(egui::pos2(event.point[0] as f32, event.point[1] as f32));
                if event.target == Target::Covered {
                    preserve = false;
                }
            } else if !self.navigation.captures(event.id) {
                // A tap on an overlay can end a frame after its press.
                // Do not reclaim focus from the newly activated widget.
                preserve = false;
            }
        }
        let rect = gestures::Rect {
            left: view.left().into(),
            top: view.top().into(),
            width: view.width().into(),
            height: view.height().into(),
        };
        // app.js:2708 uses the displayed camera, including the picker offset.
        let frame = self.navigation.frame(&events, camera, rect, anchor_y);
        self.rotating = frame.rotating;
        let touch = ui.input(|i| i.events.iter().any(|e| matches!(e, Event::Touch { .. })));
        Change {
            focus: frame.focus || preserve,
            edits: frame.edits,
            suppress: frame.block_click && (touch || !events.is_empty()),
        }
    }
}
