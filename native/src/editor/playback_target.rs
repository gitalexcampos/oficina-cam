//! Playback timing only. The host owns the frame loop and indexed motion.

// JS Math.min propagates NaN and prefers -0 when both operands are zero.
fn minimum(a: f64, b: f64) -> f64 {
    if a.is_nan() || a < b || (a == b && a.is_sign_negative()) {
        a
    } else {
        b
    }
}

/// app.js:3034-3039. Frame timestamps in ms, elapsed time in seconds.
/// The host sets the previous timestamp to zero on start or automatic pause.
pub fn tick_dt(last_ms: &mut f64, now_ms: f64) -> f64 {
    let previous = std::mem::replace(last_ms, now_ms);
    if previous == 0. || previous.is_nan() {
        0.
    } else {
        minimum(0.1, (now_ms - previous) / 1000.)
    }
}

/// stock-playback.js:1-5. Keep an outstanding seek until the cursor catches up.
/// The indexed callback takes scaled seconds and returns its own absolute target.
pub fn playback_target(
    time: f64,
    duration: f64,
    target: f64,
    playing: bool,
    dt: f64,
    speed: f64,
    indexed: Option<&mut dyn FnMut(f64) -> f64>,
) -> f64 {
    if !playing || (target - time).abs() >= 1e-7 {
        return target;
    }
    let delta = dt * speed;
    match indexed {
        Some(play_target) => play_target(delta),
        None => minimum(duration, target + delta),
    }
}
