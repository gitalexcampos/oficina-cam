//! pt-BR #sim-speed, src/index.html:89 and workspace.css:165-168.
//! Changing this select never seeks, resumes or acknowledges a safety pause.
use super::paint::BODY;
use crate::{localization::Language, render::contact::FACE};
use egui::{
    pos2, vec2, Align2, Color32 as C, Event, EventFilter, FontFamily, FontId, Frame, Key, Popup,
    Rect, Response, Role, Sense, Shape, Stroke, StrokeKind, Ui, WidgetInfo,
};

const OPTIONS: [(u16, &str); 4] = [(1, "1×"), (10, "10×"), (50, "50×"), (200, "200×")];
const LABEL: &str = "Velocidade";
const WIDTH: f32 = 65.;
const INK: C = C::from_rgb(216, 234, 250);
const FILL: C = C::from_rgb(52, 69, 84);
const BORDER: C = C::from_rgb(96, 121, 141);

pub(super) struct Speed {
    selected: usize,
    // A highlighted option in the popup is not yet the playback rate.
    pending: Option<usize>,
}

impl Default for Speed {
    fn default() -> Self {
        Self {
            selected: 2,
            pending: None,
        }
    }
}

impl Speed {
    pub(super) fn multiplier(&self) -> u16 {
        OPTIONS[self.selected].0
    }

    fn activate(&mut self) {
        if let Some(index) = self.pending.take() {
            self.selected = index;
        } else {
            self.pending = Some(self.selected);
        }
    }

    fn navigate(&mut self, key: Key) -> bool {
        if key == Key::Escape {
            return self.pending.take().is_some();
        }
        if key == Key::Tab {
            if self.pending.is_some() {
                self.activate();
            }
            return false;
        }
        let last = OPTIONS.len() - 1;
        let index = self.pending.as_mut().unwrap_or(&mut self.selected);
        *index = match key {
            Key::ArrowLeft | Key::ArrowUp => index.saturating_sub(1),
            Key::ArrowRight | Key::ArrowDown => (*index + 1).min(last),
            Key::Home => 0,
            Key::End => last,
            _ => return false,
        };
        true
    }

    fn keyboard(&mut self, ui: &Ui, response: &Response) {
        if !response.has_focus() && self.pending.is_none() {
            return;
        }
        let mut refocus = false;
        ui.input_mut(|input| {
            input.events.retain(|event| {
                let Event::Key {
                    pressed: true,
                    key,
                    modifiers: m,
                    ..
                } = event
                else {
                    return true;
                };
                if m.ctrl || m.alt || m.command || m.mac_cmd || !self.navigate(*key) {
                    return true;
                }
                refocus |= *key == Key::Escape;
                false
            });
        });
        // Escape can already have cleared egui's focus before this pass.
        if refocus {
            response.request_focus();
        }
    }

    pub(super) fn show(
        &mut self,
        ui: &Ui,
        reset: Rect,
        restore: Rect,
        keyboard_focus: bool,
        language: Language,
    ) -> Response {
        let rect = Rect::from_min_size(
            pos2(restore.left() - 6. - WIDTH, reset.top()),
            vec2(WIDTH, reset.height()),
        );
        let label = pos2(reset.right() + 6., reset.center().y);
        let caption_label = language.text(LABEL);
        let id = ui.make_persistent_id("sim-speed");
        // The wrapping HTML label activates the same select, with one Tab stop.
        let hit = Rect::from_min_max(pos2(label.x, rect.top()), rect.max);
        let mut response = ui.interact(hit, id, Sense::click());
        response.rect = rect;
        let before = self.selected;
        self.keyboard(ui, &response);
        // egui folds a primary tap, Enter, Space and accessibility activation
        // into clicked(). Listening to Touch separately would toggle twice.
        if response.clicked() {
            response.request_focus();
            self.activate();
        }
        if let Some(cursor) = self.pending {
            let mut open = true;
            if let Some(index) = options(&response, cursor, &mut open) {
                self.pending = None;
                self.selected = index;
                response.request_focus();
            } else if !open {
                self.pending = None;
            }
        }
        if response.has_focus() {
            ui.memory_mut(|memory| {
                memory.set_focus_lock_filter(
                    id,
                    EventFilter {
                        horizontal_arrows: true,
                        vertical_arrows: true,
                        escape: self.pending.is_some(),
                        ..Default::default()
                    },
                )
            });
        }
        if before != self.selected {
            response.mark_changed();
        }
        let text = OPTIONS[self.selected].1;
        response.widget_info(|| {
            let mut info = WidgetInfo::labeled(Role::ComboBox, ui.is_enabled(), caption_label);
            info.current_text_value = Some(text.into());
            info
        });
        ui.ctx().accesskit_node_builder(id, |node| {
            node.set_expanded(self.pending.is_some());
        });
        let p = ui.painter();
        let font = FontId::new(10., FontFamily::Name(BODY.into()));
        p.text(
            label,
            Align2::LEFT_CENTER,
            caption_label,
            font,
            C::from_rgb(195, 220, 240),
        );
        p.rect(rect, 3., FILL, Stroke::new(1., BORDER), StrokeKind::Inside);
        caption(ui, rect, text);
        let arrow = rect.right_center() - vec2(8., 0.);
        p.add(Shape::line(
            vec![
                arrow - vec2(4., 2.),
                arrow + vec2(0., 2.),
                arrow + vec2(4., -2.),
            ],
            Stroke::new(1.5, INK),
        ));
        if keyboard_focus && response.has_focus() {
            p.rect_stroke(
                rect.expand(3.),
                6.,
                Stroke::new(2., C::from_rgb(158, 216, 255)),
                StrokeKind::Middle,
            );
        }
        response
    }
}

fn caption(ui: &Ui, rect: Rect, text: &str) {
    let font = FontId::new(10., FontFamily::Name(FACE.into()));
    ui.painter().text(
        rect.left_center() + vec2(5., 0.),
        Align2::LEFT_CENTER,
        text,
        font,
        INK,
    );
}

// HTML delegates the open picker to the platform. Its native appearance
// requires separate qualification from the closed CSS field.
fn options(response: &Response, cursor: usize, open: &mut bool) -> Option<usize> {
    Popup::from_response(response)
        .open_bool(open)
        .width(WIDTH)
        .frame(Frame::NONE.fill(FILL).stroke(Stroke::new(1., BORDER)))
        .show(|ui| {
            ui.spacing_mut().item_spacing = egui::Vec2::ZERO;
            let mut chosen = None;
            let size = vec2(WIDTH - 2., response.rect.height());
            let sense = Sense::click() - Sense::focusable_noninteractive();
            for (i, (_, text)) in OPTIONS.into_iter().enumerate() {
                let (row, option) = ui.allocate_exact_size(size, sense);
                option.widget_info(|| WidgetInfo::labeled(Role::ListBoxOption, true, text));
                ui.ctx().accesskit_node_builder(option.id, |node| {
                    node.set_selected(i == cursor);
                });
                if option.hovered() || i == cursor {
                    ui.painter().rect_filled(row, 0., BORDER);
                }
                caption(ui, row, text);
                if option.clicked() {
                    chosen = Some(i);
                }
            }
            chosen
        })
        .and_then(|popup| popup.inner)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn closed_select_matches_edge_and_leaves_tab_to_the_timeline() {
        let mut speed = Speed::default();
        assert_eq!(speed.multiplier(), 50);
        for (key, expected) in [
            (Key::ArrowUp, 10),
            (Key::Home, 1),
            (Key::End, 200),
            (Key::ArrowLeft, 50),
            (Key::ArrowRight, 200),
            (Key::ArrowDown, 200),
            (Key::Home, 1),
            (Key::ArrowUp, 1),
        ] {
            assert!(speed.navigate(key));
            assert_eq!(speed.multiplier(), expected);
        }
        assert!(!speed.navigate(Key::Tab));
        assert!(!speed.navigate(Key::Escape));
    }

    #[test]
    fn cancel_or_commit_highlight_without_changing_playback_during_preview() {
        let mut speed = Speed::default();
        speed.activate();
        assert!(speed.navigate(Key::ArrowUp));
        assert_eq!(speed.multiplier(), 50);
        assert!(speed.navigate(Key::Escape));
        assert_eq!(speed.pending, None);
        assert_eq!(speed.multiplier(), 50);
        speed.activate();
        assert!(speed.navigate(Key::End));
        speed.activate();
        assert_eq!(speed.multiplier(), 200);
        assert_eq!(speed.pending, None);
    }
}
