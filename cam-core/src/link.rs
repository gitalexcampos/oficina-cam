//! Conservative playback for local transfers. No assumptions about preceding
//! operations: the first row sees the full initial stock envelope.
use crate::{cutter::Tool, stock::js_length as hypot};
use std::cell::RefCell;
use std::ops::Range;

type Point = [f64; 3];

struct Job {
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    diagonal: f64,
    initial: f64,
    cells: Vec<f64>,
    tested: u32,
    budget: u32,
    cutter: Tool,
    shank: f64,
    holder: f64,
    flute: f64,
    reach: f64,
    scallop: bool,
    guard: f64,
    clearance: f64,
    safe: f64,
    oz: f64,
    output: [f64; 2],
}

struct Segment {
    a: Point,
    b: Point,
    dx: f64,
    dy: f64,
    q: f64,
}
impl Segment {
    fn new(a: Point, b: Point) -> Self {
        let dx = b[0] - a[0];
        let dy = b[1] - a[1];
        Self {
            a,
            b,
            dx,
            dy,
            q: dx * dx + dy * dy,
        }
    }
    fn project(&self, x: f64, y: f64) -> (f64, f64) {
        let u = x - self.a[0];
        let v = y - self.a[1];
        let t = if self.q == 0. {
            0.
        } else {
            ((u * self.dx + v * self.dy) / self.q).clamp(0., 1.)
        };
        (hypot(u - t * self.dx, v - t * self.dy), t)
    }
    fn xy_range(&self, axis: usize, origin: f64, h: f64, r: f64, n: usize) -> Range<usize> {
        let lo = self.a[axis].min(self.b[axis]);
        let hi = self.a[axis].max(self.b[axis]);
        let start = ((lo - r - origin) / h).floor() as usize;
        let end = (((hi + r - origin) / h).floor() + 1.) as usize;
        start..end.min(n)
    }
}

impl Job {
    // A cell is lowered only when *one* physical tool position covers every
    // corner. The caller replays a sampled arc as individual disks.
    fn cut(&mut self, line: Segment) {
        let r = self.cutter.radius - self.guard;
        let cols = line.xy_range(0, self.x0, self.h, r, self.nx);
        for j in line.xy_range(1, self.y0, self.h, r, self.ny) {
            let y = self.y0 + (j as f64 + 0.5) * self.h;
            for i in cols.clone() {
                self.tested += 1;
                if self.tested > self.budget {
                    return;
                }
                let x = self.x0 + (i as f64 + 0.5) * self.h;
                let (d, t) = line.project(x, y);
                let distance = d + self.diagonal + self.guard;
                if distance > self.cutter.radius {
                    continue;
                }
                let axial = self.cutter.offset(distance);
                if self.scallop && axial + self.guard > self.flute {
                    continue;
                }
                let upper = line.a[2] + (line.b[2] - line.a[2]) * t + axial + self.guard;
                let k = j * self.nx + i;
                if upper.is_finite() {
                    self.cells[k] = self.cells[k].min(upper);
                }
            }
        }
    }
    fn upper(&mut self, line: Segment) -> f64 {
        let r = self.cutter.radius.max(self.shank).max(self.holder) + self.guard;
        let cols = line.xy_range(0, self.x0, self.h, r, self.nx);
        let [ax, ay, _] = line.a;
        let [bx, by, _] = line.b;
        let mut upper = f64::NEG_INFINITY;
        for j in line.xy_range(1, self.y0, self.h, r, self.ny) {
            let y = self.y0 + (j as f64 + 0.5) * self.h;
            for i in cols.clone() {
                if self.tested >= self.budget {
                    self.tested = self.budget + 1;
                    return self.initial;
                }
                self.tested += 1;
                let stock = self.cells[j * self.nx + i];
                // All offsets are nonnegative. With a sufficiently high
                // witness already found, this cell can only tie or lower it.
                if stock < upper {
                    continue;
                }
                let x = self.x0 + (i as f64 + 0.5) * self.h;
                // A scallop rapid may move either XY axis first. Include the
                // rectangle swept by both orders and the mounted assembly.
                let d = if self.scallop {
                    hypot(
                        (ax.min(bx) - x).max(x - ax.max(bx)).max(0.),
                        (ay.min(by) - y).max(y - ay.max(by)).max(0.),
                    )
                } else {
                    line.project(x, y).0
                };
                let nearest = (d - self.diagonal - self.guard).max(0.);
                if d <= self.cutter.radius + self.guard + self.diagonal {
                    upper = upper.max(stock - self.cutter.offset(self.cutter.radius.min(nearest)));
                }
                if self.shank > 0. && nearest <= self.shank {
                    upper = upper.max(stock - self.flute);
                }
                if self.holder > 0. && nearest <= self.holder {
                    upper = upper.max(stock - self.reach);
                }
            }
        }
        upper
    }
    fn ceil_z(&self, z: f64) -> f64 {
        self.oz + ((z - self.oz) * 1000. - 1e-8).ceil() / 1000.
    }
    fn plan(&mut self, line: Segment, raw_from: f64, raw_to: f64) {
        let target = self.upper(Segment::new(line.b, line.b)) + self.clearance;
        let entry = self.ceil_z(raw_to.max(line.b[2]).max(target));
        let entry = if entry.is_finite() && entry <= self.safe && entry >= raw_to {
            entry
        } else {
            self.safe
        };
        let floor = raw_from
            .max(line.a[2])
            .max(raw_to)
            .max(line.b[2])
            .max(entry);
        let target = self.upper(line) + self.clearance;
        let retract = self.ceil_z(floor.max(target));
        let retract = if retract.is_finite() && retract <= self.safe && retract >= entry {
            retract
        } else {
            self.safe
        };
        self.output = [entry, retract];
    }
}

thread_local! {
    static JOB:RefCell<Option<Job>>=const{RefCell::new(None)};
}

#[no_mangle]
pub extern "C" fn link_init(
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    initial: f64,
    budget: u32,
    guard: f64,
    clearance: f64,
    safe: f64,
    oz: f64,
    scallop: bool,
    shank: f64,
    holder: f64,
    flute: f64,
    reach: f64,
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    drill_length: f64,
) -> *const f64 {
    let Some(n) = nx.checked_mul(ny) else {
        return std::ptr::null();
    };
    if n == 0
        || n > 65000
        || !(h > 0.)
        || !initial.is_finite()
        || kind > crate::cutter::VBIT
        || budget == u32::MAX
    {
        return std::ptr::null();
    }
    let mut cells = Vec::new();
    if cells.try_reserve_exact(n).is_err() {
        return std::ptr::null();
    }
    cells.resize(n, initial);
    let cutter = Tool {
        kind,
        radius,
        tip,
        tangent,
        join_z,
        slope,
        drill_length,
    };
    JOB.with(|slot| {
        let mut job = slot.borrow_mut();
        let grid = job.insert(Job {
            nx,
            ny,
            x0,
            y0,
            h,
            initial,
            diagonal: h * std::f64::consts::SQRT_2 / 2.,
            cells,
            tested: 0,
            budget,
            cutter,
            shank,
            holder,
            flute,
            reach,
            scallop,
            guard,
            clearance,
            safe,
            oz,
            output: [safe; 2],
        });
        grid.output.as_ptr()
    })
}

#[no_mangle]
pub extern "C" fn link_cut(ax: f64, ay: f64, az: f64, bx: f64, by: f64, bz: f64) -> bool {
    JOB.with(|slot| {
        let mut state = slot.borrow_mut();
        let job = state.as_mut().unwrap();
        if job.tested <= job.budget {
            job.cut(Segment::new([ax, ay, az], [bx, by, bz]));
        }
        job.tested > job.budget
    })
}

// A positive result only admits a potential direct link. The host still
// checks the selected region, fixture envelope and continuous surface.
#[no_mangle]
pub extern "C" fn link_plan(
    ax: f64,
    ay: f64,
    az: f64,
    bx: f64,
    by: f64,
    bz: f64,
    raw_from: f64,
    raw_to: f64,
    step: f64,
    along: f64,
    across: f64,
    bottom: f64,
    top: f64,
) -> bool {
    let line = Segment::new([ax, ay, az], [bx, by, bz]);
    let possible = step.is_finite()
        && across >= 0.0005
        && across <= step + 0.002
        && along <= step * 2. + 0.002
        && hypot(line.dx, line.dy) <= step * 2. + 0.004
        && az.min(bz) >= bottom - 1e-9
        && az.max(bz) <= top + 1e-9;
    JOB.with(|slot| {
        slot.borrow_mut()
            .as_mut()
            .unwrap()
            .plan(line, raw_from, raw_to)
    });
    possible
}
/// The heights that link_plan left for the caller, without a pointer.
#[cfg(feature = "rust-links")]
pub fn link_heights() -> Option<[f64; 2]> {
    JOB.with(|slot| slot.borrow().as_ref().map(|job| job.output))
}

/// One grid taken out of the slot above, so that no other request can reach it
/// while the caller asks its own surface queries between two rows.
#[cfg(feature = "rust-links")]
pub struct LinkReplay(Job);

#[cfg(feature = "rust-links")]
impl LinkReplay {
    pub fn take() -> Option<Self> {
        JOB.with(|slot| slot.borrow_mut().take()).map(Self)
    }

    pub fn cut(&mut self, a: Point, b: Point) {
        if self.0.tested <= self.0.budget {
            self.0.cut(Segment::new(a, b));
        }
    }

    pub fn plan(&mut self, a: Point, b: Point, raw_from: f64, raw_to: f64) -> [f64; 2] {
        self.0.plan(Segment::new(a, b), raw_from, raw_to);
        self.0.output
    }
}

#[no_mangle]
pub extern "C" fn link_stats() -> u32 {
    JOB.with(|slot| slot.borrow().as_ref().unwrap().tested)
}

// Stopped motion only. This is the cost model for deciding whether a
// verified route should replace a transfer, not the blended NC timeline.
struct Machine {
    feed: f64,
    rapid: f64,
    accel: f64,
    axis_feed: Point,
    axis_accel: Point,
}
thread_local! {
    static MACHINE:RefCell<Option<Machine>>=const{RefCell::new(None)};
}
#[no_mangle]
pub extern "C" fn link_motion(
    feed: f64,
    rapid: f64,
    accel: f64,
    fx: f64,
    fy: f64,
    fz: f64,
    ax: f64,
    ay: f64,
    az: f64,
) {
    MACHINE.with(|slot| {
        *slot.borrow_mut() = Some(Machine {
            feed,
            rapid,
            accel,
            axis_feed: [fx, fy, fz],
            axis_accel: [ax, ay, az],
        })
    });
}
#[no_mangle]
pub extern "C" fn link_duration(
    dx: f64,
    dy: f64,
    dz: f64,
    length: f64,
    feed: f64,
    rapid: bool,
) -> f64 {
    MACHINE.with(|slot| {
        let state = slot.borrow();
        let m = state.as_ref().unwrap();
        if length == 0. {
            return 0.;
        }
        let mut speed = m.feed.min(if rapid { m.rapid } else { feed }) / 60.;
        let mut accel = m.accel;
        for (i, d) in [dx, dy, dz].iter().enumerate() {
            let component = (d / length).abs();
            if component <= 1e-12 {
                continue;
            }
            speed = speed.min(m.axis_feed[i] / 60. / component);
            accel = accel.min(m.axis_accel[i] / component);
        }
        let peak = speed.min((accel * length).sqrt());
        let distance = (peak * peak) / (2. * accel);
        let cruise = (length - distance - distance).max(0.);
        let time = peak / accel;
        time + cruise / peak + time
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stock_budget_and_whole_cell_contact() {
        let plan = link_init(
            2, 1, 0., 0., 1., 0., 3, 0.004, 0.5, 10., 0., false, 0., 0., 8., 8., 0, 1., 1., 0., 0.,
            0., 0.,
        );
        assert!(!plan.is_null());
        assert!(!link_cut(0.5, 0.5, -4., 0.5, 0.5, -4.));
        // Only the first square lies entirely inside the disk.
        JOB.with(|slot| assert_eq!(slot.borrow().as_ref().unwrap().cells, [-3.996, 0.]));
        assert!(link_cut(1.5, 0.5, -4., 1.5, 0.5, -4.));
        link_plan(0.5, 0.5, -4., 1.5, 0.5, -4., -4., -4., 1., 0., 1., -4., 0.);
        assert_eq!(link_stats(), 4);
        JOB.with(|slot| assert_eq!(slot.borrow().as_ref().unwrap().output, [0.5, 0.5]));
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
