//! Enabled #sim-progress (src/index.html:89, workspace.css:101).
//! Only the simulation owns the acknowledged value. A seek is a request:
//! a safety pause may stop the next frame before the requested position.
use egui::{
    accesskit::{Action, ActionData},
    pos2, vec2, Color32, CursorIcon, Event, EventFilter, Key, PointerButton, Rect, Response, Sense,
    Stroke, StrokeKind, Ui, WidgetInfo,
};

const MAX: u16 = 1000;
const INSET: f32 = 8.;

fn thumb_x(rect: Rect, value: u16) -> f32 {
    let travel = rect.width() - 2. * INSET;
    rect.left() + INSET + (travel * f32::from(value) / f32::from(MAX)).round()
}

fn pointer(ui: &Ui, response: &Response, value: u16, cover: Option<Rect>) -> Option<u16> {
    let rect = response.rect;
    let travel = rect.width() - 2. * INSET;
    if travel <= 0. {
        return None;
    }
    let seek = |x: f32| {
        let fraction = ((x - rect.left() - INSET) / travel).clamp(0., 1.);
        (fraction * f32::from(MAX)).round() as u16
    };
    // The host synthesizes one primary pointer stream for touch. Do not also
    // interpret Touch events or begin a drag on the timeline's move handle.
    let capture = response.id.with("primary-drag");
    let captured = response.is_pointer_button_down_on()
        || response.drag_stopped_by(PointerButton::Primary)
        || response.clicked_by(PointerButton::Primary);
    let mut active = ui.data(|d| d.get_temp::<bool>(capture).unwrap_or(false));
    let direct = ui.input(|i| i.events.iter().any(|e| matches!(e, Event::Touch { .. })));
    let hit = response.contains_pointer() || captured;
    let mut requested = None;
    for event in ui.input(|i| i.events.clone()) {
        match event {
            Event::PointerButton {
                button: PointerButton::Primary,
                pos,
                pressed: true,
                ..
            } => {
                // Same-layer egui responses can both contain the pointer.
                // The picker footer owns presses in its bounds, not a drag
                // captured earlier on an exposed part of the range.
                active = hit && rect.contains(pos) && !cover.is_some_and(|r| r.contains(pos));
                if active {
                    // Pressing the thumb itself does not jump to its edge.
                    if (pos.x - thumb_x(rect, value)).abs() > INSET
                        || (pos.y - rect.center().y).abs() > INSET
                    {
                        requested = Some(seek(pos.x));
                    }
                }
            }
            Event::PointerMoved(pos) if active => requested = Some(seek(pos.x)),
            Event::PointerButton {
                button: PointerButton::Primary,
                pressed: false,
                ..
            } => {
                // The WebRunner may emit a preliminary pointer-down pass before
                // the matching Touch event. Resolve mouse focus on release.
                if active && !direct {
                    response.request_focus();
                }
                active = false;
            }
            Event::PointerGone | Event::WindowFocused(false) => active = false,
            _ => {}
        }
    }
    ui.data_mut(|d| {
        if active {
            d.insert_temp(capture, true);
        } else {
            d.remove::<bool>(capture);
        }
    });
    requested
}

fn keyboard(ui: &Ui, response: &Response, value: u16) -> u16 {
    if !response.has_focus() {
        return value;
    }
    ui.memory_mut(|m| {
        m.set_focus_lock_filter(
            response.id,
            EventFilter {
                horizontal_arrows: true,
                vertical_arrows: true,
                ..Default::default()
            },
        )
    });
    let mut next = value;
    ui.input_mut(|input| {
        input.events.retain(|e| {
            let Event::Key {
                key,
                pressed: true,
                modifiers: m,
                ..
            } = e
            else {
                return true;
            };
            if m.alt || m.ctrl || m.command || m.mac_cmd {
                return true;
            }
            next = match key {
                Key::Home => 0,
                Key::End => MAX,
                Key::ArrowLeft | Key::ArrowDown => next.saturating_sub(1),
                Key::ArrowRight | Key::ArrowUp => (next + 1).min(MAX),
                Key::PageDown => next.saturating_sub(MAX / 10),
                Key::PageUp => (next + MAX / 10).min(MAX),
                _ => return true,
            };
            false
        });
    });
    next
}

fn accessible_input(ui: &Ui, response: &Response, value: u16) -> u16 {
    ui.input(|input| {
        let id = response.id;
        let up = input.num_accesskit_action_requests(id, Action::Increment);
        let down = input.num_accesskit_action_requests(id, Action::Decrement);
        let requested = input
            .accesskit_action_requests(id, Action::SetValue)
            .filter_map(|request| match request.data {
                Some(ActionData::NumericValue(v)) if v.is_finite() => Some(v),
                _ => None,
            })
            .last()
            .unwrap_or(f64::from(value) + up as f64 - down as f64);
        requested.round().clamp(0., f64::from(MAX)) as u16
    })
}

fn paint(ui: &Ui, rect: Rect, value: u16, outline: bool, enabled: bool) {
    // Edge dark range at DPR 1, detail-timeline classic and portrait.
    // Preserve the full 20 px hit target around the eight-pixel track.
    let p = ui.painter();
    let accent = if enabled {
        Color32::from_rgb(146, 208, 250)
    } else {
        Color32::from_gray(117)
    };
    let center = pos2(thumb_x(rect, value), rect.center().y);
    let track = Rect::from_center_size(rect.center(), vec2(rect.width() - 2., 8.));
    let (track_fill, track_border) = if enabled { (59, 133) } else { (54, 98) };
    p.rect(
        track,
        4.,
        Color32::from_gray(track_fill),
        Stroke::new(1., Color32::from_gray(track_border)),
        StrokeKind::Inside,
    );
    let mut fill = track.shrink(1.);
    fill.max.x = center.x;
    p.rect_filled(fill, 3., accent);
    p.circle_filled(center, 7.5, accent);
    if outline {
        p.rect_stroke(
            rect.expand(1.),
            3.,
            Stroke::new(1., Color32::WHITE),
            StrokeKind::Outside,
        );
    }
}

/// Empty HTML range. Keep its value/role visible but discard former capture.
pub(super) fn disabled(ui: &Ui, disabled: &Ui, rect: Rect, label: &str) {
    let id = ui.make_persistent_id("sim-progress");
    let response = disabled.interact(rect, id, Sense::click_and_drag());
    response.surrender_focus();
    ui.data_mut(|d| {
        d.remove::<bool>(id.with("primary-drag"));
        d.remove::<egui::Id>(id.with("prior-focus"));
    });
    response.widget_info(|| WidgetInfo::slider(false, 0., label));
    ui.ctx().accesskit_node_builder(id, |node| {
        node.set_min_numeric_value(0.);
        node.set_max_numeric_value(f64::from(MAX));
        node.set_numeric_value_step(1.);
    });
    if rect.width() > 2. * INSET {
        paint(ui, rect, 0, false, false);
    }
}

pub(super) fn progress(
    ui: &mut Ui,
    rect: Rect,
    value: u16,
    keyboard_focus: bool,
    cover: Option<Rect>,
) -> (Option<u16>, bool) {
    let id = ui.make_persistent_id("sim-progress");
    let mut response = ui.interact(rect, id, Sense::click_and_drag());
    let value = value.min(MAX);
    let enabled = response.enabled();
    let mut next = value;
    if enabled {
        next = pointer(ui, &response, value, cover).unwrap_or(value);
        next = keyboard(ui, &response, next);
        next = accessible_input(ui, &response, next);
    }
    if next != value {
        response.mark_changed();
    }
    response.widget_info(|| WidgetInfo::slider(enabled, f64::from(next), "Progresso da simulação"));
    ui.ctx().accesskit_node_builder(id, |node| {
        node.set_min_numeric_value(0.);
        node.set_max_numeric_value(f64::from(MAX));
        node.set_numeric_value_step(1.);
        if enabled {
            node.add_action(Action::SetValue);
            if next < MAX {
                node.add_action(Action::Increment);
            }
            if next > 0 {
                node.add_action(Action::Decrement);
            }
        }
    });
    // egui's default click handling can automatically focus a slider on
    // touch release. The measured range input keeps its prior focus instead.
    let saved = id.with("prior-focus");
    let direct = ui.input(|i| {
        i.events
            .iter()
            .any(|e| matches!(e, Event::Touch { pos, .. } if rect.contains(*pos)))
    });
    if direct {
        let prior = ui.data(|d| d.get_temp::<egui::Id>(saved));
        if prior != Some(id) {
            response.surrender_focus();
            if let Some(prev) = prior {
                ui.memory_mut(|m| m.request_focus(prev));
            }
        }
    } else {
        let now = ui.memory(|m| m.focused());
        ui.data_mut(|d| {
            if let Some(now) = now {
                d.insert_temp(saved, now);
            } else {
                d.remove::<egui::Id>(saved);
            }
        });
    }
    let focused = response.has_focus();
    if rect.width() > 2. * INSET {
        paint(ui, rect, next, focused && keyboard_focus, enabled);
    }
    response.on_hover_cursor(CursorIcon::PointingHand);
    ((next != value).then_some(next), focused)
}
