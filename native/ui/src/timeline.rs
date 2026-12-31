//! First working part of the simulation timeline. Slots for disconnected
//! playback and speed controls deliberately have no widgets or events.
mod layout;
mod paint;
mod progress;

use egui::{vec2, Event, EventFilter, Key, PointerButton, Rect, Role, Sense, Ui, WidgetInfo};
use oficina_parity::editor::{detail_readout::DetailReadout, timeline_position::TimelinePosition};
pub use paint::{BODY, MONO, MONO_BOLD};

#[derive(Default)]
pub struct Timeline {
    pub position: TimelinePosition,
    keyboard_focus: bool,
}
pub struct TimelineResponse {
    pub restart: bool,
    pub requested: Option<u16>,
    pub boxes: [Rect; 9],
    pub focus: Option<&'static str>,
}
impl Timeline {
    pub fn show(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        text: &DetailReadout,
    ) -> TimelineResponse {
        let layout = layout::layout(view.size(), tablet, text);
        let dim = |r: Rect| [r.width() as f64, r.height() as f64];
        let [x, y] = self
            .position
            .layout(dim(view).map(f64::round), dim(layout.panel))
            .expect("visible timeline viewport");
        let d = view.min.to_vec2() + vec2(x as f32, y as f32);
        let boxes = [
            layout.panel,
            layout.handle,
            layout.restore,
            layout.reset,
            layout.time,
            layout.position,
            layout.volume,
            layout.progress,
            layout.percent,
        ]
        .map(|r| r.translate(d));
        let [panel, handle, restore, reset, ..] = boxes;
        ui.interact(panel, ui.make_persistent_id("sim-timeline"), Sense::hover())
            .widget_info(|| {
                WidgetInfo::labeled(Role::Group, true, "Progresso da simulação na vista 3D")
            });
        let button = |id, label, rect, sense| {
            let r = ui.interact(rect, ui.make_persistent_id(id), sense);
            r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
            r
        };
        let grip = button(
            "sim-timeline-handle",
            "Mover painel de progresso",
            handle,
            Sense::click_and_drag(),
        );
        let restart = button("sim-reset", "↺ Reiniciar", reset, Sense::click());
        let home = button(
            "sim-timeline-reset",
            "Reposicionar progresso na parte inferior",
            restore,
            Sense::click(),
        );
        let pos = |p: egui::Pos2| [p.x as f64, p.y as f64];
        // egui emits one primary pointer sequence even on touch devices.
        for event in ui.input(|i| i.events.clone()) {
            match event {
                Event::PointerButton {
                    button: PointerButton::Primary,
                    pressed: true,
                    pos: p,
                    ..
                } => {
                    // Re-pressing an already keyboard-focused handle in the
                    // reference leaves its :focus-visible outline in place.
                    self.keyboard_focus &= grip.has_focus() && handle.contains(p);
                    if grip.contains_pointer()
                        && handle.contains(p)
                        && self.position.pointer_down(0, pos(p), 0, true)
                    {
                        grip.request_focus();
                    }
                    if restart.contains_pointer() && reset.contains(p) {
                        restart.request_focus()
                    }
                    if home.contains_pointer() && restore.contains(p) {
                        home.request_focus()
                    }
                }
                Event::PointerMoved(p) if self.position.dragging() => {
                    self.position.pointer_move(0, pos(p));
                }
                Event::PointerButton {
                    button: PointerButton::Primary,
                    pressed: false,
                    ..
                }
                | Event::PointerGone
                | Event::WindowFocused(false) => {
                    self.position.pointer_end(0);
                }
                Event::Key { pressed: true, .. } => self.keyboard_focus = true,
                _ => {}
            }
        }
        if grip.has_focus() {
            ui.memory_mut(|m| {
                m.set_focus_lock_filter(
                    grip.id,
                    EventFilter {
                        horizontal_arrows: true,
                        vertical_arrows: true,
                        ..Default::default()
                    },
                )
            });
            ui.input_mut(|i| {
                i.events.retain(|e| {
                    let Event::Key {
                        key,
                        pressed: true,
                        modifiers: m,
                        ..
                    } = e
                    else {
                        return true;
                    };
                    let command = match key {
                        Key::Home => "Home",
                        Key::ArrowUp => "ArrowUp",
                        Key::ArrowDown => "ArrowDown",
                        Key::ArrowLeft => "ArrowLeft",
                        Key::ArrowRight => "ArrowRight",
                        _ => return true,
                    };
                    !self
                        .position
                        .key(command, m.shift, m.alt || m.ctrl || m.command || m.mac_cmd)
                })
            });
        }
        if grip.clicked() {
            grip.request_focus()
        }
        if home.clicked() {
            home.request_focus();
            self.position.reset();
        }
        if restart.clicked() {
            restart.request_focus()
        }
        if self.position.position() != Some([x, y]) {
            ui.ctx().request_repaint();
        }
        let focus = [
            ("sim-timeline-handle", &grip),
            ("sim-timeline-reset", &home),
            ("sim-reset", &restart),
        ]
        .into_iter()
        .find(|(_, r)| r.has_focus());
        paint::panel(ui, &boxes, text, tablet);
        if let Some((_, r)) = focus.filter(|_| self.keyboard_focus) {
            ui.painter().rect_stroke(
                r.rect.expand(3.),
                4.,
                egui::Stroke::new(2., egui::Color32::from_rgb(158, 216, 255)),
                egui::StrokeKind::Middle,
            );
        }
        let (requested, slider_focus) = progress::progress(
            ui,
            layout.progress.translate(d),
            text.progress,
            self.keyboard_focus,
        );
        let focus = if slider_focus {
            Some("sim-progress")
        } else {
            focus.map(|p| p.0)
        };
        grip.on_hover_cursor(if self.position.dragging() {
            egui::CursorIcon::Grabbing
        } else {
            egui::CursorIcon::Grab
        });
        let result = TimelineResponse {
            restart: restart.clicked(),
            requested,
            boxes,
            focus,
        };
        home.on_hover_cursor(egui::CursorIcon::PointingHand);
        restart.on_hover_cursor(egui::CursorIcon::PointingHand);
        result
    }
}
