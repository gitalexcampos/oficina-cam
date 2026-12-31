//! Estimate only one complete continuous, axis-aligned XYZ face operation.
//! No tool change, inter-operation connector, collision check or NC output.
//! The host supplies G54-rounded moves before envelope clipping and sampling.
use crate::render::path_preview::{Category, Motion};
use oficina_cam_core::{timing_init, timing_plan, timing_push, timing_run};

/// Already resolved XYZ limits in mm/min, mm/s² and mm. For an omitted axis
/// the profile supplies its global value, as in src/cam/timing-kernel.js.
#[derive(Clone, Copy, Debug)]
pub struct Machine {
    pub max_feed: f64,
    pub rapid_feed: f64,
    pub acceleration: f64,
    pub junction_deviation: f64,
    pub axis_feed: [f64; 3],
    pub axis_acceleration: [f64; 3],
}

// cam-core/src/timing.rs flags for the two kinds needed besides linear feed.
const RAPID: u32 = 1;
const DWELL: u32 = 2;
const SPINDLE_SECONDS: f64 = 3.;

fn valid_feed(v: f64) -> bool {
    v > 0. && v <= 1_000_000.
}

fn valid_acceleration(v: f64) -> bool {
    v > 0. && v <= 100_000.
}

fn resolved_rate(v: f64) -> bool {
    // The host must have applied motionFeedValue before crossing this boundary.
    valid_feed(v) && v == (v * 1000.).round() / 1000.
}

/// Return unrounded seconds. This calls the existing thread-local planner
/// synchronously, with no callbacks or suspended partial plan. The caller must
/// not interleave this operation with another use of the same timing kernel.
pub fn estimate(
    motions: &[Motion],
    machine: &Machine,
    feed: f64,
    plunge: f64,
) -> Result<f64, &'static str> {
    let Machine {
        max_feed,
        rapid_feed,
        acceleration,
        junction_deviation,
        axis_feed: [fx, fy, fz],
        axis_acceleration: [ax, ay, az],
    } = *machine;
    if ![max_feed, rapid_feed, fx, fy, fz]
        .into_iter()
        .all(valid_feed)
        || ![acceleration, ax, ay, az]
            .into_iter()
            .all(valid_acceleration)
        || !(0.0..=100.).contains(&junction_deviation)
        || !resolved_rate(feed)
        || !resolved_rate(plunge)
    {
        return Err("unsupported face timing profile or rates");
    }
    // generate_flat_stock_face caps the single row at 350000 points.
    if !(3..=350_001).contains(&motions.len())
        || motions[0].start[2] != motions[motions.len() - 1].end[2]
    {
        return Err("incomplete face operation");
    }
    timing_init(
        max_feed,
        rapid_feed,
        acceleration,
        junction_deviation,
        fx,
        fy,
        fz,
        ax,
        ay,
        az,
    );
    // simulation.js:81,139. One spindle pause, including the first operation.
    if timing_push(DWELL, SPINDLE_SECONDS, 0., 0., 0., 0., 0., 0., 0., 0.) != 0 {
        return Err("invalid spindle pause");
    }
    let mut previous = motions[0].start;
    for (i, m) in motions.iter().enumerate() {
        if m.start != previous || !m.end.into_iter().all(f64::is_finite) {
            return Err("disconnected face path");
        }
        let [dx, dy, dz] = std::array::from_fn(|j| m.end[j] - m.start[j]);
        let (flags, rate) = match m.category {
            Category::Entry if i == 0 && dx == 0. && dy == 0. && dz < 0. => (0, plunge),
            Category::Travel if i + 1 == motions.len() && dx == 0. && dy == 0. && dz > 0. => {
                (RAPID, rapid_feed)
            }
            Category::Cut
                if i > 0 && i + 1 < motions.len() && dz == 0. && (dx == 0.) != (dy == 0.) =>
            {
                (0, feed)
            }
            _ => return Err("expected entry, linear face cuts and retract"),
        };
        // Only one nonzero component. For this frame the G54 tangent is the
        // normalized XYZ delta and the length is exactly its absolute value.
        let length = dx.abs().max(dy.abs()).max(dz.abs());
        if !length.is_finite() || length <= 1e-9 {
            return Err("invalid linear face length");
        }
        let (x, y, z) = (dx / length, dy / length, dz / length);
        if timing_push(flags, length, rate, 0., x, y, z, x, y, z) != 0 {
            return Err("invalid linear face movement");
        }
        previous = m.end;
    }
    timing_plan();
    let duration = timing_run(0, motions.len() + 1, 0.);
    if !duration.is_finite() || duration < SPINDLE_SECONDS {
        return Err("invalid face duration");
    }
    Ok(duration)
}
