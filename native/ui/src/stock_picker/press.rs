//! Follow the primary press across frames. The web backend may emit a
//! primary up at finger one's position when finger two is lifted. Keep
//! the changed contact IDs as well as the pointer, as in touch-gestures.js.
use egui::{Event, PointerButton, Pos2, TouchDeviceId, TouchId, TouchPhase, Ui};

#[derive(Clone, Default)]
struct Press {
    contacts: Vec<(TouchDeviceId, TouchId)>,
    circle: Option<usize>,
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
                                self.circle = None;
                                released = None;
                            }
                        }
                        TouchPhase::End | TouchPhase::Cancel => {
                            if phase == TouchPhase::Cancel {
                                self.circle = None;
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
                        self.circle = if self.multiple { None } else { target(pos) };
                    } else {
                        released = self.circle.take();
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

/// Only the circular part counts. A rectangular egui press may have begun
/// in a transparent corner or under the simulation panel.
pub(super) fn released(ui: &Ui, target: impl Fn(Pos2) -> Option<usize>) -> Option<usize> {
    let key = ui.make_persistent_id("stock-zero-press");
    let mut press = ui.data(|d| d.get_temp::<Press>(key)).unwrap_or_default();
    let released = ui.input(|i| press.update(&i.events, target));
    ui.data_mut(|d| d.insert_temp(key, press));
    released
}
