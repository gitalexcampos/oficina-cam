//! Machine-time model. All speeds here are mm/s. The host supplies rounded
//! G54 tangents, exact NC arc lengths and command/operation boundaries.
use std::cell::RefCell;
use std::f64::consts::SQRT_2;

const RAPID: u32 = 1;
const DWELL: u32 = 2;
const OPERATION: u32 = 4;
const SAME_COMMAND: u32 = 8;
const EXACT: u32 = 16;
const DESTINATION_ONLY: u32 = 32;
const AXIS_X: u32 = 64;
const NORMALIZE: u32 = 512;

const PAGE: usize = 16384;
const LENGTH: usize = 0;
const LIMIT: usize = 1;
const ACCEL: usize = 2;
const ENTRY: usize = 3;
const PAUSE: usize = 4;
const END: usize = 5;
type Columns = [Vec<f64>; 6];
type Point = [f64; 3];

#[derive(Default)]
struct Limits {
    end: Point,
    speed: f64,
    acceleration: f64,
    flags: u32,
}

#[derive(Default)]
struct Timing {
    max_feed: f64,
    rapid_feed: f64,
    acceleration: f64,
    deviation: f64,
    axis_feed: Point,
    axis_accel: Point,
    previous: Option<Limits>,
    pages: Vec<Columns>,
    len: usize,
    duration: f64,
    profile: [f64; 11],
    rounded: Point,
}

thread_local! {
    static TIMING:RefCell<Timing>=RefCell::new(Timing::default());
}

fn junction(prev: &Limits, start: Point, curr: &Limits, deviation: f64) -> f64 {
    let flags = curr.flags;
    if flags & OPERATION != 0 || (prev.flags ^ flags) & RAPID != 0 {
        return 0.;
    }
    let cap = prev.speed.min(curr.speed);
    // Display subdivisions of one NC arc never introduce exact stops.
    if flags & SAME_COMMAND != 0 {
        return cap;
    }
    if prev.flags & EXACT != 0 || flags & (EXACT | DESTINATION_ONLY) == EXACT {
        return 0.;
    }
    let dot = prev.end[0] * start[0] + prev.end[1] * start[1] + prev.end[2] * start[2];
    let cosine = dot.clamp(-1., 1.);
    if cosine > 1. - 1e-12 {
        return cap;
    }
    if cosine < -1. + 1e-12 || deviation == 0. {
        return 0.;
    }
    let sin = ((1. + cosine) / 2.).sqrt();
    let accel = prev.acceleration.min(curr.acceleration);
    cap.min((accel * deviation * sin / (1. - sin).max(1e-15)).sqrt())
}

fn profile(length: f64, entry: f64, exit: f64, limit: f64, accel: f64) -> [f64; 11] {
    if length <= 0. {
        return [0.; 11];
    }
    let peak = entry.max(exit).max(
        limit.min(
            (accel * length + (entry * entry + exit * exit) / 2.)
                .max(0.)
                .sqrt(),
        ),
    );
    let up = ((peak * peak - entry * entry) / (2. * accel)).max(0.);
    let down = ((peak * peak - exit * exit) / (2. * accel)).max(0.);
    let flat = (length - up - down).max(0.);
    let t_up = ((peak - entry) / accel).max(0.);
    let t_down = ((peak - exit) / accel).max(0.);
    let t_flat = flat / peak;
    [
        length,
        entry,
        exit,
        peak,
        accel,
        t_up + t_flat + t_down,
        t_up,
        t_flat,
        t_down,
        up,
        flat,
    ]
}

impl Timing {
    fn append(&mut self, fields: [f64; 6]) {
        if self.len % PAGE == 0 {
            // Small operations need only a fraction of the first page.
            let capacity = if self.len == 0 { 64 } else { PAGE };
            self.pages
                .push(std::array::from_fn(|_| Vec::with_capacity(capacity)));
        }
        for (column, value) in self.pages.last_mut().unwrap().iter_mut().zip(fields) {
            column.push(value);
        }
        self.len += 1;
    }

    fn plan(&mut self) {
        // Brake for all following moves before limiting the forward pass.
        // The carry must span page boundaries, including a dwell at the seam.
        let mut next = 0_f64;
        for page in self.pages.iter_mut().rev() {
            for i in (0..page[LENGTH].len()).rev() {
                let length = page[LENGTH][i];
                next = if length == 0. || page[PAUSE][i] > 0. {
                    0.
                } else {
                    let reachable = (next * next + 2. * page[ACCEL][i] * length).sqrt();
                    page[ENTRY][i].min(page[LIMIT][i]).min(reachable)
                };
                page[ENTRY][i] = next;
            }
        }
        let mut available = 0_f64;
        for page in &mut self.pages {
            for i in 0..page[LENGTH].len() {
                let entry = page[ENTRY][i].min(available);
                page[ENTRY][i] = entry;
                available = if page[PAUSE][i] > 0. {
                    0.
                } else {
                    page[LIMIT][i]
                        .min((entry * entry + 2. * page[ACCEL][i] * page[LENGTH][i]).sqrt())
                };
            }
        }
        self.duration = 0.;
    }

    fn motion(&self, index: usize) -> [f64; 11] {
        let page = &self.pages[index / PAGE];
        let i = index % PAGE;
        let exit = if index + 1 == self.len {
            0.
        } else {
            self.pages[(index + 1) / PAGE][ENTRY][(index + 1) % PAGE]
        };
        profile(
            page[LENGTH][i],
            page[ENTRY][i],
            exit,
            page[LIMIT][i],
            page[ACCEL][i],
        )
    }
}

#[no_mangle]
pub extern "C" fn timing_init(
    max_feed: f64,
    rapid_feed: f64,
    acceleration: f64,
    deviation: f64,
    fx: f64,
    fy: f64,
    fz: f64,
    ax: f64,
    ay: f64,
    az: f64,
) {
    TIMING.with(|state| {
        *state.borrow_mut() = Timing {
            max_feed,
            rapid_feed,
            acceleration,
            deviation,
            axis_feed: [fx, fy, fz],
            axis_accel: [ax, ay, az],
            ..Timing::default()
        }
    });
}

// Round in the work coordinate system just as the post does. Convert
// integer ticks back to mm with one correctly-rounded division. When the
// integer itself would lose precision, the caller uses its decimal parser.
fn round_work(value: f64) -> Option<f64> {
    let ticks = crate::nc::scaled(value, 3).ok()?;
    if ticks.unsigned_abs() > (1_u128 << 53) {
        return None;
    }
    Some(if ticks == 0 && value < 0. {
        -0.
    } else {
        ticks as f64 / 1000.
    })
}

#[no_mangle]
pub extern "C" fn timing_round(
    x: f64,
    y: f64,
    z: f64,
    ox: f64,
    oy: f64,
    oz: f64,
    xx: f64,
    xy: f64,
    xz: f64,
    yx: f64,
    yy: f64,
    yz: f64,
    zx: f64,
    zy: f64,
    zz: f64,
) -> *const f64 {
    let (x, y, z) = (x - ox, y - oy, z - oz);
    let Some(u) = round_work(0. + xx * x + xy * y + xz * z) else {
        return std::ptr::null();
    };
    let Some(v) = round_work(0. + yx * x + yy * y + yz * z) else {
        return std::ptr::null();
    };
    let Some(w) = round_work(0. + zx * x + zy * y + zz * z) else {
        return std::ptr::null();
    };
    TIMING.with(|state| {
        let mut t = state.borrow_mut();
        t.rounded = [
            ox + (0. + u * xx + v * yx + w * zx),
            oy + (0. + u * xy + v * yy + w * zy),
            oz + (0. + u * xz + v * yz + w * zz),
        ];
        t.rounded.as_ptr()
    })
}

#[no_mangle]
pub extern "C" fn timing_push(
    flags: u32,
    length: f64,
    feed: f64,
    radius: f64,
    x: f64,
    y: f64,
    z: f64,
    u: f64,
    v: f64,
    w: f64,
) -> u32 {
    TIMING.with(|state| {
        let mut t = state.borrow_mut();
        if flags & DWELL != 0 {
            if !length.is_finite() || length < 0. {
                return 2;
            }
            t.append([0., 0., 0., 0., length, 0.]);
            t.previous = None;
            return 0;
        }
        let programmed = if flags & RAPID != 0 {
            t.rapid_feed
        } else {
            feed
        };
        if programmed.is_nan() || programmed <= 0. || !length.is_finite() || length < 0. {
            return 1;
        }
        let mut speed = t.max_feed.min(programmed) / 60.;
        if speed <= 0. {
            return 1;
        }
        let mut accel = t.acceleration;
        let mut start = [x, y, z];
        let mut end = [u, v, w];
        if flags & NORMALIZE != 0 {
            start = if length > 0. {
                start.map(|d| d / length)
            } else {
                [0.; 3]
            };
            end = start;
        }
        if radius > 0. {
            for i in 0..3 {
                if (flags & (AXIS_X << i)) != 0 {
                    speed = speed.min(t.axis_feed[i] / 60.);
                    accel = accel.min(t.axis_accel[i]);
                }
            }
            accel /= SQRT_2;
            speed = speed.min((accel * radius).sqrt());
        } else {
            for (i, value) in start.iter().enumerate() {
                let component = value.abs();
                if component <= 1e-12 {
                    continue;
                }
                speed = speed.min(t.axis_feed[i] / 60. / component);
                accel = accel.min(t.axis_accel[i] / component);
            }
        }
        let current = Limits {
            end,
            speed,
            acceleration: accel,
            flags,
        };
        let entry = t
            .previous
            .as_ref()
            .map_or(0., |prev| junction(prev, start, &current, t.deviation));
        t.append([length, speed, accel, entry, 0., 0.]);
        t.previous = Some(current);
        0
    })
}

#[no_mangle]
pub extern "C" fn timing_plan() {
    TIMING.with(|state| state.borrow_mut().plan());
}

// Sum the operation independently of the program. Subtracting rounded
// cumulative times would lose precision on a short operation after a long one.
#[no_mangle]
pub extern "C" fn timing_run(first: usize, end: usize, mut seconds: f64) -> f64 {
    TIMING.with(|state| {
        let mut t = state.borrow_mut();
        for i in first..end {
            let pause = t.pages[i / PAGE][PAUSE][i % PAGE];
            let elapsed = if pause > 0. { pause } else { t.motion(i)[5] };
            t.duration += elapsed;
            seconds += elapsed;
            let duration = t.duration;
            t.pages[i / PAGE][END][i % PAGE] = duration;
        }
        seconds
    })
}

#[no_mangle]
pub extern "C" fn timing_page(page: usize, field: usize) -> *const f64 {
    TIMING.with(|state| state.borrow().pages[page][field].as_ptr())
}

#[no_mangle]
pub extern "C" fn timing_profile(index: usize) -> *const f64 {
    TIMING.with(|state| {
        let mut t = state.borrow_mut();
        t.profile = t.motion(index);
        t.profile.as_ptr()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rounded_work_coordinates_keep_nc_ties() {
        assert_eq!(round_work(1.0055), Some(1.006));
        assert_eq!(round_work(-1.2345), Some(-1.234));
        assert!(round_work(-0.0004).unwrap().is_sign_negative());
        assert!(round_work(-0.).unwrap().is_sign_positive());
        assert_eq!(round_work(1e17), None);
    }

    #[test]
    fn steady_cruise_and_forced_stop() {
        timing_init(
            3000., 3000., 100., 0.02, 3000., 3000., 3000., 100., 100., 100.,
        );
        for flags in [0, EXACT | DESTINATION_ONLY, 0] {
            assert_eq!(
                timing_push(flags, 50., 3000., 0., 1., 0., 0., 1., 0., 0.),
                0
            );
        }
        timing_plan();
        assert_eq!(timing_run(0, 3, 0.), 4.);
        TIMING.with(|state| {
            let t = state.borrow();
            assert_eq!(t.pages[0][ENTRY], vec![0., 50., 0.]);
        });
    }

    #[test]
    fn exact_arc_and_pause_across_pages() {
        timing_init(
            3000., 3000., 100., 0.02, 3000., 3000., 3000., 100., 100., 100.,
        );
        for i in 0..=PAGE {
            let command = if i == 0 { 0 } else { SAME_COMMAND };
            assert_eq!(
                timing_push(
                    command | EXACT | (3 << 6),
                    0.1,
                    3000.,
                    10.,
                    1.,
                    0.,
                    0.,
                    1.,
                    0.,
                    0.
                ),
                0
            );
        }
        assert_eq!(timing_push(DWELL, -1., 0., 0., 0., 0., 0., 0., 0., 0.), 2);
        assert_eq!(timing_push(DWELL, 5., 0., 0., 0., 0., 0., 0., 0., 0.), 0);
        timing_plan();
        let duration = timing_run(0, PAGE + 1, 0.);
        assert_eq!(timing_run(PAGE + 1, PAGE + 2, 0.), 5.);
        TIMING.with(|state| {
            let t = state.borrow();
            assert!(t.pages[1][ENTRY][0] > 0.);
            assert_eq!(t.duration, duration + 5.);
        });
    }
}
