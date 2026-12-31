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

/// Keep material, orientation and the same paused cursor in the player.
/// Do not open a second layer or use reference projections as inputs.
pub(super) fn paused(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    assert_ne!(mode, "classic");
    let stem = format!("{mode}-paused-touch");
    let script = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut file = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    for action in script.lines() {
        let mut parts = action.split_whitespace();
        let state = parts.next().unwrap();
        let shot = parts.next().unwrap() == "1";
        drive(h, parts);
        let p = h
            .state()
            .as_ref()
            .expect("contact must not activate the picker");
        assert!(p.heights() == stock);
        assert!(!p.playing() && p.playback_refusal().is_empty());
        let row = probe.borrow().paused_navigation(p);
        assert_eq!(row.len(), 31);
        assert_eq!(&row[15..17], &[1., 0.]);
        assert_eq!(&row[29..], &[1., 1.]);
        writeln!(
            file,
            "{state}|{}|{}",
            row.iter().map(f64::to_string).collect::<Vec<_>>().join(" "),
            p.labels()
        )
        .unwrap();
        if shot {
            let mut image =
                File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
            h.render()
                .unwrap()
                .write_to(&mut image, image::ImageFormat::Png)
                .unwrap();
        }
    }
    let mut raw = File::create_new(dir.join(format!("{stem}.native.bin"))).unwrap();
    raw.write_all(
        &stock
            .iter()
            .flat_map(|v| v.to_le_bytes())
            .collect::<Vec<_>>(),
    )
    .unwrap();
}
