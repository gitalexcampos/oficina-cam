//! Follow the primary press across frames. The web backend may emit a
//! primary up at finger one's position when finger two is lifted. Keep
//! the changed contact IDs as well as the pointer, as in touch-gestures.js.
use egui::{Event, PointerButton, Pos2, TouchDeviceId, TouchId, TouchPhase, Ui};

#[derive(Clone, Default)]
struct Press {
    contacts: Vec<(TouchDeviceId, TouchId)>,
    pressed_target: Option<usize>,
    multiple: bool,
}

impl Press {
    fn update(
        &mut self,
        events: &[Event],
        target: impl Fn(Pos2) -> Option<usize>,
    ) -> Option<usize> {
        let mut released = None;
        for event in events {
            match *event {
                Event::Touch {
                    device_id,
                    id,
                    phase,
                    ..
                } => {
                    let contact = (device_id, id);
                    match phase {
                        TouchPhase::Start => {
                            if !self.contacts.contains(&contact) {
                                self.contacts.push(contact);
                            }
                            if self.contacts.len() > 1 {
                                self.multiple = true;
                                self.pressed_target = None;
                                released = None;
                            }
                        }
                        TouchPhase::End | TouchPhase::Cancel => {
                            if phase == TouchPhase::Cancel {
                                self.pressed_target = None;
                                released = None;
                            }
                            self.contacts.retain(|c| *c != contact);
                            if self.contacts.is_empty() {
                                self.multiple = false
                            }
                        }
                        TouchPhase::Move => {}
                    }
                }
                Event::PointerButton {
                    button: PointerButton::Primary,
                    pos,
                    pressed,
                    ..
                } => {
                    if pressed {
                        self.pressed_target = if self.multiple { None } else { target(pos) };
                    } else {
                        released = self.pressed_target.take();
                    }
                }
                Event::WindowFocused(false) => {
                    *self = Self::default();
                    released = None;
                }
                _ => {}
            }
        }
        released
    }
}

/// Remember the exact target under the initial press. egui's interaction
/// radius extends beyond the button, including into covered controls.
pub(super) fn released(
    ui: &Ui,
    group: &'static str,
    target: impl Fn(Pos2) -> Option<usize>,
) -> Option<usize> {
    let key = ui.make_persistent_id(("stock-zero-press", group));
    let mut press = ui.data(|d| d.get_temp::<Press>(key)).unwrap_or_default();
    let released = ui.input(|i| press.update(&i.events, target));
    ui.data_mut(|d| d.insert_temp(key, press));
    released
}
