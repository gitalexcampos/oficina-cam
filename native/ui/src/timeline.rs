//! Simulation timeline. Continue requires a host with a checked continuation.
mod layout;
mod paint;
mod progress;
mod speed;

use crate::localization::Language;
use egui::{
    vec2, Event, EventFilter, Key, PointerButton, Rect, Role, Sense, Ui, UiBuilder, WidgetInfo,
};
use oficina_parity::editor::{detail_readout::DetailReadout, timeline_position::TimelinePosition};
pub use paint::{BODY, MONO, MONO_BOLD};

#[derive(Default)]
pub struct Timeline {
    pub position: TimelinePosition,
    keyboard_focus: bool,
    speed: speed::Speed,
}
pub struct TimelineResponse {
    pub restart: bool,
    pub toggle: bool,
    pub play: Rect,
    pub requested: Option<u16>,
    pub boxes: [Rect; 9],
    pub focus: Option<&'static str>,
    pub speed: Rect,
    pub multiplier: u16,
    pub keyboard_ring: bool,
}
/// Availability of the actual controls even when a simulation result is absent.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct TimelineControls {
    pub handle: bool,
    pub play: bool,
    pub restart: bool,
    pub progress: bool,
    pub speed: bool,
    pub restore: bool,
}

pub struct EmptyTimelineResponse {
    pub boxes: [Rect; 9],
    pub play: Rect,
    pub speed: Rect,
    pub controls: TimelineControls,
    pub multiplier: u16,
    pub focus: Option<&'static str>,
    pub keyboard_ring: bool,
}

enum Mode {
    Live {
        can_resume: bool,
        pointer_cover: Option<Rect>,
    },
    Empty(Language),
}

struct Rendered {
    response: TimelineResponse,
    controls: TimelineControls,
}

fn empty_readout(language: Language) -> DetailReadout {
    DetailReadout {
        progress: 0,
        percent: "0%".into(),
        time: "00:00 / 00:00".into(),
        position: language.text("X —   Y —   Z —").into(),
        volume: language.text("Removido ≈ 0 cm³").into(),
        state: String::new(),
        play: "▶ Simular",
        collision: false,
        alert_title: "",
        alert_hit: String::new(),
        contact: None,
    }
}

impl Timeline {
    /// The speed preference survives closing the inspector, even without a player.
    pub fn multiplier(&self) -> u16 {
        self.speed.multiplier()
    }

    fn placement(
        &mut self,
        view: Rect,
        tablet: bool,
        text: &DetailReadout,
    ) -> (layout::Layout, [f64; 2]) {
        let layout = layout::layout(view.size(), tablet, text);
        let dim = |r: Rect| [r.width() as f64, r.height() as f64];
        let [x, y] = self
            .position
            .layout(dim(view).map(f64::round), dim(layout.panel))
            .expect("visible timeline viewport");
        (layout, [x, y])
    }

    /// Reflow against the outer viewport when picking expands the tablet.
    /// Its inner canvas does not determine the timeline's occlusion.
    pub fn panel_rect(&mut self, view: Rect, tablet: bool, text: &DetailReadout) -> Rect {
        let (layout, [x, y]) = self.placement(view, tablet, text);
        layout
            .panel
            .translate(view.min.to_vec2() + vec2(x as f32, y as f32))
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        text: &DetailReadout,
        can_resume: bool,
        pointer_cover: Option<Rect>,
    ) -> TimelineResponse {
        self.show_body(
            ui,
            view,
            tablet,
            text,
            Mode::Live {
                can_resume,
                pointer_cover,
            },
        )
        .response
    }

    /// Hit testing of lower layers precedes painting the floating panel.
    pub fn empty_rect(&mut self, view: Rect, tablet: bool, language: Language) -> Rect {
        self.panel_rect(view, tablet, &empty_readout(language))
    }

    /// Positioning and the speed preference remain usable with no transport.
    pub fn show_empty(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        language: Language,
    ) -> EmptyTimelineResponse {
        let rendered = self.show_body(
            ui,
            view,
            tablet,
            &empty_readout(language),
            Mode::Empty(language),
        );
        let r = rendered.response;
        EmptyTimelineResponse {
            boxes: r.boxes,
            play: r.play,
            speed: r.speed,
            controls: rendered.controls,
            multiplier: r.multiplier,
            focus: r.focus,
            keyboard_ring: r.keyboard_ring,
        }
    }

    fn show_body(
        &mut self,
        ui: &mut Ui,
        view: Rect,
        tablet: bool,
        text: &DetailReadout,
        mode: Mode,
    ) -> Rendered {
        let (language, transport, can_resume, pointer_cover) = match mode {
            Mode::Live {
                can_resume,
                pointer_cover,
            } => (Language::Pt, true, can_resume, pointer_cover),
            Mode::Empty(language) => (language, false, false, None),
        };
        let (layout, [x, y]) = self.placement(view, tablet, text);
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
                WidgetInfo::labeled(
                    Role::Group,
                    ui.is_enabled(),
                    language.text("Progresso da simulação na vista 3D"),
                )
            });
        let disabled =
            (!transport).then(|| ui.new_child(UiBuilder::new().max_rect(panel).disabled()));
        let button = |id, label, rect, sense, enabled| {
            let id = ui.make_persistent_id(id);
            let widget_ui = if enabled {
                &*ui
            } else {
                disabled.as_ref().expect("disabled controls")
            };
            let r = widget_ui.interact(rect, id, sense);
            r.widget_info(|| WidgetInfo::labeled(Role::Button, r.enabled(), language.text(label)));
            if !r.enabled() {
                r.surrender_focus();
            }
            r
        };
        let grip = button(
            "sim-timeline-handle",
            "Mover painel de progresso",
            handle,
            Sense::click_and_drag(),
            true,
        );
        // Never synthesize a working button in a first-stop-only host.
        let play_rect = layout.play.translate(d);
        let play = (!transport
            || matches!(text.play, "▶ Simular" | "Ⅱ Pausar")
            || (can_resume && text.play == "▶ Continuar simulação"))
            .then(|| button("sim-play", text.play, play_rect, Sense::click(), transport));
        let restart = button("sim-reset", "↺ Reiniciar", reset, Sense::click(), transport);
        // Keep the native tab order (restart, speed, restore). Read the
        // modality before the speed menu consumes the keyboard events.
        if ui.input(|i| {
            i.events
                .iter()
                .any(|e| matches!(e, Event::Key { pressed: true, .. }))
        }) {
            self.keyboard_focus = true;
        } else if ui.input(|i| i.pointer.primary_pressed()) && !grip.has_focus() {
            self.keyboard_focus = false;
        }
        paint::panel(ui, &boxes, text, tablet, language, restart.enabled());
        if let Some(response) = &play {
            paint::play(ui, play_rect, language.text(text.play), response.enabled());
        }
        if let Some(response) = play.as_ref().filter(|r| r.enabled()) {
            if response.clicked()
                || (response.contains_pointer() && ui.input(|i| i.pointer.primary_pressed()))
            {
                response.request_focus();
            }
            response
                .clone()
                .on_hover_cursor(egui::CursorIcon::PointingHand);
        }
        let speed = self
            .speed
            .show(ui, reset, restore, self.keyboard_focus, language);
        let home = button(
            "sim-timeline-reset",
            "Reposicionar progresso na parte inferior",
            restore,
            Sense::click(),
            true,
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
                    if restart.enabled() && restart.contains_pointer() && reset.contains(p) {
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
        .chain(play.as_ref().map(|r| ("sim-play", r)))
        .find(|(_, r)| r.has_focus());
        if let Some((_, r)) = focus.filter(|_| self.keyboard_focus) {
            ui.painter().rect_stroke(
                r.rect.expand(3.),
                4.,
                egui::Stroke::new(2., egui::Color32::from_rgb(158, 216, 255)),
                egui::StrokeKind::Middle,
            );
        }
        let progress_rect = layout.progress.translate(d);
        let (requested, slider_focus) = if let Some(disabled) = &disabled {
            progress::disabled(
                ui,
                disabled,
                progress_rect,
                language.text("Progresso da simulação"),
            );
            (None, false)
        } else {
            progress::progress(
                ui,
                progress_rect,
                text.progress,
                self.keyboard_focus,
                pointer_cover,
            )
        };
        let focus = if speed.has_focus() {
            Some("sim-speed")
        } else if slider_focus {
            Some("sim-progress")
        } else {
            focus.map(|p| p.0)
        };
        grip.clone().on_hover_cursor(if self.position.dragging() {
            egui::CursorIcon::Grabbing
        } else {
            egui::CursorIcon::Grab
        });
        let result = TimelineResponse {
            restart: restart.clicked(),
            toggle: play.as_ref().is_some_and(|r| r.clicked()),
            play: play_rect,
            requested,
            boxes,
            focus,
            speed: speed.rect,
            multiplier: self.speed.multiplier(),
            keyboard_ring: focus.is_some() && self.keyboard_focus,
        };
        home.clone().on_hover_cursor(egui::CursorIcon::PointingHand);
        if restart.enabled() {
            restart
                .clone()
                .on_hover_cursor(egui::CursorIcon::PointingHand);
        }
        Rendered {
            response: result,
            controls: TimelineControls {
                handle: grip.enabled(),
                play: play.as_ref().is_some_and(|response| response.enabled()),
                restart: restart.enabled(),
                progress: transport && ui.is_enabled(),
                speed: speed.enabled(),
                restore: home.enabled(),
            },
        }
    }
}

#[cfg(all(test, target_os = "windows"))]
mod tests {
    use super::*;
    use crate::test_fonts::windows_ui_fonts;
    use egui::Modifiers;
    use egui_kittest::Harness;

    #[derive(Default)]
    struct State {
        timeline: Timeline,
        shown: Option<Rendered>,
        commands: usize,
    }

    #[test]
    fn empty_timeline_disables_transport_and_keeps_speed_available() {
        let mut h = Harness::builder()
            .with_size(vec2(820., 680.))
            .with_context_setup(|ctx| {
                windows_ui_fonts(
                    ctx,
                    &[
                        (MONO, &["consola"]),
                        (MONO_BOLD, &["consolab"]),
                        (crate::render::contact::FACE, &["seguisb", "seguisym"]),
                    ],
                );
            })
            .build_ui_state(
                |ui, s: &mut State| {
                    let view = ui.ctx().content_rect();
                    let shown = s.timeline.show_body(
                        ui,
                        view,
                        false,
                        &empty_readout(Language::Pt),
                        Mode::Empty(Language::Pt),
                    );
                    let response = &shown.response;
                    s.commands += usize::from(
                        response.toggle || response.restart || response.requested.is_some(),
                    );
                    s.shown = Some(shown);
                },
                State::default(),
            );
        h.run_steps(3);
        let shown = h.state().shown.as_ref().unwrap();
        assert_eq!(shown.response.boxes[0].size(), vec2(430., 103.));
        assert_eq!(
            shown.controls,
            TimelineControls {
                handle: true,
                speed: true,
                restore: true,
                ..Default::default()
            }
        );
        let centers = [
            shown.response.play,
            shown.response.boxes[3],
            shown.response.boxes[7],
        ]
        .map(|r| r.center());
        for pos in centers {
            h.input_mut().events.push(Event::PointerMoved(pos));
            for pressed in [true, false] {
                h.input_mut().events.push(Event::PointerButton {
                    pos,
                    button: PointerButton::Primary,
                    pressed,
                    modifiers: Modifiers::NONE,
                });
                h.run_steps(2);
            }
        }
        assert_eq!(h.state().commands, 0);
        for _ in 0..6 {
            if h.state().shown.as_ref().unwrap().response.focus == Some("sim-speed") {
                break;
            }
            h.key_press(Key::Tab);
            h.run_steps(2);
        }
        assert_eq!(
            h.state().shown.as_ref().unwrap().response.focus,
            Some("sim-speed")
        );
        h.key_press(Key::End);
        h.run_steps(2);
        assert_eq!(h.state().shown.as_ref().unwrap().response.multiplier, 200);
        assert_eq!(h.state().commands, 0);
    }
}
