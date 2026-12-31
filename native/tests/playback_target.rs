use oficina_parity::editor::playback_target::{playback_target, tick_dt};

// tests/auto/simulation/stock-frames.test.mjs:124-131.
#[test]
fn playback_target_preserves_pause_seek_speed_indexed_limits_and_end() {
    assert_eq!(playback_target(2., 4., 2., false, 1., 1., None), 2.);
    assert_eq!(playback_target(2., 4., 2., true, 0.25, 4., None), 3.);
    assert_eq!(playback_target(2., 4., 2., true, 0.5, 6., None), 4.);
    assert_eq!(playback_target(2., 4., 3., true, 0.25, 4., None), 3.);
    let indexed = playback_target(2., 4., 2., true, 0.2, 5., Some(&mut |dt| dt / 2.));
    assert_eq!(indexed, 0.5);
}

#[test]
fn exact_threshold_defers_both_directions_before_calling_the_indexed_host() {
    let edge = 1e-7_f64;
    let mut calls = Vec::new();
    let mut host = |delta| {
        calls.push(delta);
        6.
    };
    for (time, target, playing) in [(0., edge, true), (edge, 0., true), (0., 0., false)] {
        let actual = playback_target(time, 4., target, playing, 0.25, 2., Some(&mut host));
        assert_eq!(actual, target);
    }
    let inside = edge.next_down();
    assert_eq!(
        playback_target(0., 4., inside, true, 0.25, 2., None),
        inside + 0.5
    );
    let indexed = playback_target(0., 4., inside, true, 0.25, 2., Some(&mut host));
    assert_eq!(indexed, 6.);
    assert_eq!(calls, [0.5]);
}

#[test]
fn only_the_frame_tick_caps_elapsed_seconds_and_keeps_the_actual_timestamp() {
    let mut last = 0.;
    assert_eq!(tick_dt(&mut last, 1000.), 0.);
    assert_eq!(tick_dt(&mut last, 1025.), 0.025);
    assert_eq!(tick_dt(&mut last, 1275.), 0.1);
    assert_eq!(last, 1275.);
    assert_eq!(tick_dt(&mut last, 1295.), 0.02);
    assert_eq!(playback_target(0., 4., 0., true, 0.25, 1., None), 0.25);
}
