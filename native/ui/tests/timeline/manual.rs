//! Only resume a manual pause in the unblocked plunge. No collision is acknowledged.
use super::{
    play::{choose, press_play, save},
    *,
};
pub(super) fn exercise_manual(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let path = |state: &str| dir.join(format!("windows-{mode}-{state}"));
    h.state_mut().as_mut().unwrap().control_clock(true);
    choose(h, 1);
    click(h, RESET);
    save(h, path("ready"), "ready");
    let initial = h.state().as_ref().unwrap().heights().to_vec();
    for (phase, end) in [("start", "hold"), ("resume", "reset")] {
        let bytes = fs::read(dir.join(format!("{mode}-{phase}.clock"))).unwrap();
        assert_eq!(bytes.len() % 8, 0);
        let mut times: Vec<_> = bytes
            .chunks_exact(8)
            .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
            .collect();
        let idle = times.pop().unwrap();
        let before = h.state().as_ref().unwrap().playback_metrics();
        if phase == "resume" && mode == "classic" {
            h.key_press(Key::Enter);
            h.run_steps(3);
        } else {
            press_play(h);
        }
        let playing = h.state().as_ref().unwrap().playback_metrics();
        assert_eq!(playing[1], 0.);
        assert_eq!(playing[2], before[2]);
        assert_eq!(playing[3], 1.);
        let (data, _) = h.state_mut().as_mut().unwrap().sample_ticks(&times);
        save_words(path(phase).with_extension("metrics"), &data);
        h.run_steps(3);
        let active = h.state().as_ref().unwrap().playback_metrics();
        assert!(active[2] > 5. && active[2] < 7. && active[11] > 0.);
        match (end, mode) {
            ("hold", "classic") => {
                h.key_press(Key::Space);
                h.run_steps(3);
            }
            ("hold", _) => press_play(h),
            _ => click(h, RESET),
        }
        let stopped = h.state().as_ref().unwrap().playback_metrics();
        assert_eq!(stopped[3..5], [0., 0.]);
        save_words(
            path(&format!("{end}-command")).with_extension("metrics"),
            &stopped,
        );
        if end == "hold" {
            assert_eq!(active[5..], stopped[5..]);
            assert_eq!(active[2], stopped[2]);
        } else {
            assert_eq!(stopped[2], 0.);
            assert_eq!(stopped[10], active[10] + 1.);
            assert_eq!(h.state().as_ref().unwrap().heights(), initial.as_slice());
        }
        h.state_mut().as_mut().unwrap().finish_pause(idle);
        save(h, path(end), end);
        let frozen = h.state().as_ref().unwrap().playback_metrics();
        let grid = h.state().as_ref().unwrap().heights().to_vec();
        h.run_steps(5);
        assert_eq!(h.state().as_ref().unwrap().playback_metrics(), frozen);
        assert_eq!(h.state().as_ref().unwrap().heights(), grid.as_slice());
        println!(
            "Manual {mode} {end} {} ticks, t={} rev={}",
            times.len(),
            frozen[2],
            frozen[10]
        );
    }
}
