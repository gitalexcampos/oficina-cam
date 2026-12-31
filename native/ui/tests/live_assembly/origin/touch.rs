//! One real contact batch per frame. Only the primary contact contributes
//! compatibility pointer events, and a cancelled contact never clicks.
use super::*;
use egui::{TouchDeviceId, TouchId, TouchPhase};

pub(super) fn drive(h: &mut Live<'_>, mut parts: std::str::SplitWhitespace<'_>) {
    let phase = parts.next().unwrap();
    let delay = parts.next().unwrap().parse::<u32>().unwrap();
    if phase == "0" {
        return;
    }
    let phase = match phase {
        "1" => TouchPhase::Start,
        "2" => TouchPhase::Move,
        "3" => TouchPhase::End,
        "4" => TouchPhase::Cancel,
        _ => panic!("unsupported touch phase"),
    };
    let events = &mut h.input_mut().events;
    while let Some(id) = parts.next() {
        let id = id.parse::<u64>().unwrap();
        let pos = pos2(
            parts.next().unwrap().parse().unwrap(),
            parts.next().unwrap().parse().unwrap(),
        );
        events.push(Event::Touch {
            device_id: TouchDeviceId(1),
            id: TouchId(id),
            phase,
            pos,
            force: None,
        });
        if id != 1 {
            continue;
        }
        if matches!(phase, TouchPhase::Start | TouchPhase::Move) {
            events.push(Event::PointerMoved(pos));
        }
        if matches!(phase, TouchPhase::Start | TouchPhase::End) {
            events.push(Event::PointerButton {
                pos,
                button: PointerButton::Primary,
                pressed: phase == TouchPhase::Start,
                modifiers: Modifiers::NONE,
            });
        }
        if matches!(phase, TouchPhase::End | TouchPhase::Cancel) {
            events.push(Event::PointerGone);
        }
    }
    // Logical egui steps only. Late browser compatibility clicks are tested
    // separately on the WebRunner with the recorded wall-time observation.
    h.run_steps(if delay == 0 { 4 } else { 8 });
}
