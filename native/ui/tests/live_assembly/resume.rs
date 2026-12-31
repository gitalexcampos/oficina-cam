//! One explicit Continue in the fixed assembly simulation. Playback uses the
//! two recorded host times only. On a stop, only Continue or Reset is sent.
use super::*;

fn numbers(dir: &Path, mode: &str, ext: &str, count: usize) -> Vec<f64> {
    let text = fs::read_to_string(dir.join(format!("{mode}.{ext}"))).unwrap();
    let values: Vec<f64> = text
        .split_whitespace()
        .map(|v| v.parse().unwrap())
        .collect();
    assert_eq!(values.len(), count);
    assert!(values.iter().all(|v| v.is_finite()));
    values
}

fn capture(h: &Live<'_>, file: &mut File, paused: bool) -> Vec<f64> {
    let player = h.state().as_ref().unwrap();
    let mut frame = player.playback_metrics();
    assert_eq!(frame.len(), 17);
    frame.extend_from_slice(&player.play_boxes()[..4]);
    assert!(frame.iter().all(|v| v.is_finite()));
    assert!(frame[19] > 0. && frame[20] > 0.);
    let labels = player.play_labels();
    let numbers = frame
        .iter()
        .map(f64::to_string)
        .collect::<Vec<_>>()
        .join(" ");
    writeln!(file, "{numbers}\t{labels}").unwrap();

    // The shank/stock collision remains visible while acknowledged.
    assert_eq!(frame[0], frame[2]);
    assert_eq!(frame[3..7], [f64::from(!paused), f64::from(paused), 3., 2.]);
    assert_eq!(frame[12..14], [26., 1.]);
    assert!(frame[14] > 0. && frame[14] < 1.);
    assert_eq!(frame[15..17], [0., 1.]);
    let words: Vec<_> = labels.split('\t').collect();
    assert_eq!(words.len(), 9);
    let (action, title) = if paused {
        assert_eq!(frame[1], 0.);
        (
            "▶ Continuar simulação",
            "Pausa automática · Possível colisão",
        )
    } else {
        ("Ⅱ Pausar", "Possível colisão")
    };
    assert_eq!(words[4..6], [action, title]);
    assert!(words[6].starts_with("Haste / Material restante · "));
    assert_eq!(words[8], format!("{title} · Haste / Material restante"));
    frame
}

fn tick(h: &mut Live<'_>, now: f64) {
    let player = h.state_mut().as_mut().unwrap();
    assert!(player.playing());
    let (sample, labels) = player.sample_ticks(&[now]);
    h.run_steps(3);
    let painted = h.state().as_ref().unwrap();
    assert_eq!(painted.playback_metrics(), &sample[..17]);
    assert_eq!(labels, format!("{}\n", painted.play_labels()));
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    let feeds = numbers(dir, mode, "feeds", 28 * 16);
    let ticks = numbers(dir, mode, "ticks", 2);
    assert!(ticks[1] > ticks[0] && ticks[0] > 0.);
    let player = h.state_mut().as_mut().unwrap();
    player.control_clock(true);
    player.prepare_resume(&feeds);
    move_to(h, park);
    assert_eq!(metrics(h)[37..42], [1., 0., 0., 0., 0.]);
    playing::tab_to(h, true, |p| p.panel()[14] == 3.);
    key(h, Key::Home);
    assert_eq!(h.state().as_ref().unwrap().play_boxes()[13], 1.);
    focus(h, PROGRESS, false);
    key(h, Key::End);

    let cycle = env::var("OFICINA_LIVE_RESUME").as_deref() == Ok("reset");
    let first = save(h, dir, mode, "stop");
    assert_eq!([first[36], first[41], first[44]], [4., 1., 1000.]);
    assert_eq!(first[84..90], [1., 0., 288., 288., 1., 0.]);
    let mut file = File::create_new(dir.join(format!("{mode}.native.resume"))).unwrap();
    let stop = capture(h, &mut file, true);
    // Only resume the exact first stop from region-resume/reference.
    assert_eq!(stop[2], 7.489671661366022);
    assert_eq!(stop[10], 3.);
    assert_eq!(stop[14], 0.15312657993083656);
    let stock = h.state().as_ref().unwrap().heights().to_vec();

    let [x, y, w, height]: [f64; 4] = stop[17..21].try_into().unwrap();
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    view_focus::hit_at(h, pos, mode != "classic");
    move_to(h, park);
    let start = capture(h, &mut file, false);
    assert_eq!(start[..3], stop[..3]);
    assert_eq!(start[5..17], stop[5..17]);
    assert!(h.state().as_ref().unwrap().heights() == stock);

    // The first animation frame establishes the time base without a cut.
    tick(h, ticks[0]);
    let base = capture(h, &mut file, false);
    assert_eq!(base[1], ticks[0]);
    assert_eq!(base[0], start[0]);
    assert_eq!(base[2..], start[2..]);
    assert!(h.state().as_ref().unwrap().heights() == stock);

    tick(h, ticks[1]);
    let second = save(h, dir, mode, "second-stop");
    let end = capture(h, &mut file, true);
    assert_eq!([second[36], second[41]], [5., 1.]);
    assert_eq!(second[84..90], first[84..90]);
    assert_eq!(end[17..], stop[17..]);
    let target = base[0] + ((ticks[1] - ticks[0]) / 1000.).min(0.1);
    assert!(end[2] > base[2] && end[2] < target);
    let expected = match (cycle, mode) {
        (true, "classic") => [7.498216651595206, 0.4674189627310916],
        (true, "landscape") => [7.498216651620215, 0.4685537826366506],
        (true, "portrait") => [7.4982166515930375, 0.46962622627455985],
        (false, "classic") => [7.498216651620215, 0.4685537826365902],
        (false, "landscape") => [7.498216651629837, 0.19666280753936238],
        (false, "portrait") => [7.498216651615, 0.4707703773784715],
        _ => unreachable!(),
    };
    assert_eq!([end[2], end[14]], expected);
    assert_eq!(end[10], 4.);
    assert!(end[11] > stop[11]);
    assert!(h.state().as_ref().unwrap().heights() != stock);
    assert!(h.state().as_ref().unwrap().playback_refusal().is_empty());
    if env::var("OFICINA_LIVE_RESUME").as_deref() == Ok("guard") {
        // Negative test of the isolated adapter, after all paired captures.
        // No such command is sent to the original application.
        let stock = h.state().as_ref().unwrap().heights().to_vec();
        view_focus::hit_at(h, pos, mode != "classic");
        move_to(h, park);
        let refused = h.state().as_ref().unwrap();
        assert_eq!(refused.playback_refusal(), "unverified continuation");
        assert_eq!(refused.playback_metrics(), end[..17]);
        assert!(refused.heights() == stock);
        reset(h, park);
        let clean = h.state().as_ref().unwrap();
        assert!(clean.playback_refusal().is_empty());
        let frame = clean.playback_metrics();
        let delayed = h
            .state_mut()
            .as_mut()
            .unwrap()
            .sample_ticks(&[ticks[1] + 250.]);
        assert!(delayed.0.is_empty() && delayed.1.is_empty());
        h.run_steps(2);
        let frozen = h.state().as_ref().unwrap();
        assert_eq!(frozen.playback_refusal(), "inactive clock");
        assert_eq!(frozen.playback_metrics(), frame);
        assert!(frozen.heights().iter().all(|z| *z == 0.));
        reset(h, park);
        assert!(h.state().as_ref().unwrap().playback_refusal().is_empty());
        println!("{mode}: unverified continuation and delayed sample refused, reset recovered");
    }
    if !cycle {
        return;
    }

    let touch = mode != "classic";
    let [rx, ry, rw, rh]: [f64; 4] = second[12..16].try_into().unwrap();
    let restart = pos2((rx + rw / 2.) as f32, (ry + rh / 2.) as f32);
    view_focus::hit_at(h, restart, touch);
    move_to(h, park);
    let zero = save(h, dir, mode, "reset");
    assert_eq!(zero[36..42], [3., 5., 0., 0., 0., 0.]);
    assert_eq!(zero[44..46], [-1., 0.]);
    assert_eq!(zero[88..90], [0., 0.]);
    let clean = h.state().as_ref().unwrap().playback_metrics();
    assert_eq!(clean[0..7], [0.; 7]);
    assert_eq!(clean[13..17], [-1., -1., -1., 1.]);
    for _ in 0..5 {
        h.run_steps(1);
        assert_eq!(metrics(h), zero);
        let p = h.state().as_ref().unwrap();
        assert_eq!(p.playback_metrics(), clean);
        assert!(p.heights().iter().all(|z| *z == 0.));
        assert!(p.playback_refusal().is_empty());
    }

    focus(h, PROGRESS, false);
    key(h, Key::End);
    let again = save(h, dir, mode, "again");
    assert_eq!(again[37], 7.);
    assert_eq!(again[..37], first[..37]);
    assert_eq!(again[38..], first[38..]);
    assert!(h.state().as_ref().unwrap().heights() == stock);
    assert!(h.state().as_ref().unwrap().playback_refusal().is_empty());
}
