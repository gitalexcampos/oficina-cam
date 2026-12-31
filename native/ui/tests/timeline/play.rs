//! Repeat the observed input schedule, then exercise an ordinary live run.
use super::*;

pub(super) fn choose(h: &mut Timeline<'_>, speed: u16) {
    if h.state().as_ref().unwrap().play_boxes()[13] == f64::from(speed) {
        return;
    }
    let v = h.state().as_ref().unwrap().panel();
    let pos = pos2((v[9] + v[11] / 2.) as f32, (v[10] + v[12] / 2.) as f32);
    move_to(h, pos);
    pointer(h, pos, true);
    pointer(h, pos, false);
    h.key_press(Key::Home);
    for _ in 0..[1, 10, 50, 200].iter().position(|&v| v == speed).unwrap() {
        h.key_press(Key::ArrowDown);
    }
    h.key_press(Key::Enter);
    h.run_steps(3);
    assert_eq!(
        h.state().as_ref().unwrap().play_boxes()[13],
        f64::from(speed)
    );
}

pub(super) fn press_play(h: &mut Timeline<'_>) {
    let v = h.state().as_ref().unwrap().play_boxes();
    let pos = pos2((v[0] + v[2] / 2.) as f32, (v[1] + v[3] / 2.) as f32);
    move_to(h, pos);
    pointer(h, pos, true);
    pointer(h, pos, false);
    h.run_steps(2);
}

pub(super) fn save(h: &mut Timeline<'_>, path: PathBuf, state: &str) {
    h.run_steps(2);
    let p = h.state().as_ref().unwrap();
    save_words(path.with_extension("boxes"), &p.play_boxes());
    save_words(path.with_extension("metrics"), &p.playback_metrics());
    File::create_new(path.with_extension("labels"))
        .unwrap()
        .write_all(p.play_labels().as_bytes())
        .unwrap();
    if state != "start" {
        save_words(path.with_extension("heights"), p.heights());
        let mut out = File::create_new(path.with_extension("png")).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut out, image::ImageFormat::Png)
            .unwrap();
    }
}

pub(super) fn exercise_play(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let speeds: &[u16] = match mode {
        "classic" => &[50, 1],
        "landscape" => &[200],
        "portrait" => &[10],
        _ => unreachable!(),
    };
    h.state_mut().as_mut().unwrap().control_clock(true);
    for &speed in speeds {
        let id = format!("{mode}-{speed}");
        let path = |s: &str| dir.join(format!("windows-{id}-{s}"));
        let bytes = fs::read(dir.join(format!("{id}.clock"))).unwrap();
        assert_eq!(bytes.len() % 8, 0);
        let times: Vec<_> = bytes
            .chunks_exact(8)
            .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
            .collect();
        choose(h, speed);
        click(h, RESET);
        save(h, path("reset"), "reset");
        press_play(h);
        save(h, path("start"), "start");
        let (words, labels) = h.state_mut().as_mut().unwrap().sample_ticks(&times);
        save_words(path("frames").with_extension("metrics"), &words);
        File::create_new(path("frames").with_extension("labels"))
            .unwrap()
            .write_all(labels.as_bytes())
            .unwrap();
        save(h, path("pause"), "pause");
        let p = h.state().as_ref().unwrap();
        assert!(!p.playing() && p.playback_metrics()[4] == 1.);
        println!("Published {id} {} ticks", times.len());
    }
    // Independent of the recorded clock. No input may acknowledge the hit.
    h.state_mut().as_mut().unwrap().control_clock(false);
    choose(h, 200);
    click(h, RESET);
    press_play(h);
    for _ in 0..30 {
        if !h.state().as_ref().unwrap().playing() {
            break;
        }
        h.run_steps(1);
    }
    h.run_steps(2);
    let p = h.state().as_ref().unwrap();
    let end = p.playback_metrics();
    assert!(!p.playing() && end[4] == 1. && end[2] > 7.47 && end[2] < 7.48);
    press_play(h);
    assert_eq!(h.state().as_ref().unwrap().playback_metrics(), end);
    save(h, dir.join(format!("windows-{mode}-live")), "live");
}
