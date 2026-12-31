//! Replay only the clock inputs of region-playing.cjs. The desktop seek is
//! synchronous, including a final tick the reference worker may still owe.
use super::*;

fn check_frame(frame: &[f64], labels: &str, playing: bool) {
    assert_eq!(frame.len(), 17);
    assert!(frame[0] < 6.5 && frame[2] <= frame[0]);
    assert_eq!(frame[3..5], [f64::from(playing), 0.]);
    assert_eq!(frame[13..17], [-1., -1., -1., 1.], "contact or wrong speed");
    let words: Vec<_> = labels.split('\t').collect();
    assert_eq!(words[4], if playing { "Ⅱ Pausar" } else { "▶ Simular" });
    assert_eq!(words[5..7], ["Sem alerta no trecho", ""]);
    assert_eq!(words[8], "");
}

fn playback(h: &Live<'_>, playing: bool) -> Vec<f64> {
    let player = h.state().as_ref().unwrap();
    let frame = player.playback_metrics();
    check_frame(&frame, &player.play_labels(), playing);
    frame
}

// Unlike the stationary seek helper, this can cross Tab stops during playback.
pub(super) fn tab_to(h: &mut Live<'_>, reverse: bool, focused: impl Fn(&Player) -> bool) {
    let before = h.state().as_ref().unwrap().playback_metrics();
    for _ in 0..40 {
        let player = h.state().as_ref().unwrap();
        assert_eq!(player.playback_metrics(), before, "Tab changed playback");
        if focused(player) {
            return;
        }
        if reverse {
            h.key_press_modifiers(Modifiers::SHIFT, Key::Tab);
        } else {
            h.key_press(Key::Tab);
        }
        h.run_steps(2);
    }
    panic!("unreachable playback Tab stop");
}

fn start(h: &mut Live<'_>, park: Pos2) -> f64 {
    let ready = playback(h, false);
    assert_eq!(ready[0], ready[2]);
    let boxes = h.state().as_ref().unwrap().play_boxes();
    let [x, y, w, height]: [f64; 4] = boxes[..4].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    move_to(h, pos);
    for pressed in [true, false] {
        h.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        h.run_steps(2);
    }
    move_to(h, park);
    let started = playback(h, true);
    assert_eq!(started[..3], [ready[0], 0., ready[2]]);
    ready[2]
}

fn replay(h: &mut Live<'_>, ticks: &[f64], initial: f64, mut file: File) -> Vec<f64> {
    assert!(ticks.len() >= 2 && ticks[0] > 0.);
    assert!(ticks.iter().all(|t| t.is_finite()) && ticks.windows(2).all(|w| w[1] > w[0]));
    let (data, labels) = h.state_mut().as_mut().unwrap().sample_ticks(ticks);
    let mut rows = labels.lines();
    let mut rest = &data[..];
    let mut last = &data[..17];
    for &tick in ticks {
        // Each 17-word sample is followed by a count and sparse height pairs.
        last = &rest[..17];
        check_frame(last, rows.next().unwrap(), true);
        assert_eq!(last[1], tick);
        let words = last
            .iter()
            .map(f64::to_string)
            .collect::<Vec<_>>()
            .join(" ");
        writeln!(file, "{words}").unwrap();
        rest = &rest[18 + 2 * rest[17] as usize..];
    }
    assert!(rest.is_empty() && rows.next().is_none());
    assert_eq!(data[2], initial);
    assert!(last[2] > initial);
    h.run_steps(2);
    let before = playback(h, true);
    assert_eq!(before, last, "repaint advanced the clock");
    before
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    h.state_mut().as_mut().unwrap().control_clock(true);
    move_to(h, park);
    tab_to(h, true, |p| p.panel()[14] == 3.);
    key(h, Key::Home);
    playback(h, false);
    tab_to(h, false, |p| p.live_metrics()[PROGRESS.0] == PROGRESS.1);
    for step in 1..=18 {
        key(h, Key::ArrowRight);
        assert_eq!(playback(h, false)[12], f64::from(step));
    }
    let advance = save(h, dir, mode, "advance");
    assert_eq!(advance[36..38], [4., 2.]);
    assert!(advance[38] > 0.);
    assert_eq!(advance[83..90], [0., 1., 0., 288., 288., 0., 0.]);

    for (state, field, command, quality, part, side) in [
        ("i1", REGION, Key::ArrowDown, 1., 1., 576.),
        ("whole", REGION, Key::ArrowUp, 1., 0., 288.),
        ("standard", QUALITY, Key::Home, 0., 0., 100.),
    ] {
        let input = fs::read_to_string(dir.join(format!("{mode}-{state}.ticks"))).unwrap();
        let ticks: Vec<f64> = input
            .split_whitespace()
            .map(|s| s.parse().unwrap())
            .collect();
        let initial = start(h, park);
        let file = File::create_new(dir.join(format!("{mode}-{state}.native.before"))).unwrap();
        let before = replay(h, &ticks, initial, file);
        tab_to(h, false, |p| p.live_metrics()[field.0] == field.1);
        assert_eq!(playback(h, true), before);
        h.key_press(command);
        h.run_steps(3);
        let after = playback(h, false);
        assert_eq!([after[0], after[2]], [before[0]; 2]);
        assert_eq!(after[1], 0.);
        h.state_mut().as_mut().unwrap().control_clock(false);
        h.run_steps(4);
        h.state_mut().as_mut().unwrap().control_clock(true);
        assert_eq!(playback(h, false), after, "late frame after replacement");
        let m = save(h, dir, mode, state);
        assert_eq!(m[83..90], [field.1, quality, part, side, side, 0., 0.]);
        assert_eq!([m[37], m[39], m[41]], [2., before[0], 0.]);
        assert!(m[38] > 0.);
    }
}
