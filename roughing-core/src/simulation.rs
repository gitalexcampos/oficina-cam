//! Material removal for the playback height field. One private Wasm instance
//! per simulation. No allocations after init: the renderer keeps a live view.
use crate::stock::js_length as hypot;
use std::cell::RefCell;
use std::f64::INFINITY;

struct Grid {
    nx: usize,
    ny: usize,
    dx: f64,
    dy: f64,
    x0: f64,
    y0: f64,
    bottom: f64,
    heights: Vec<f64>,
}

thread_local! {
    static GRID: RefCell<Option<Grid>> = const { RefCell::new(None) };
}

#[no_mangle]
pub extern "C" fn simulation_init(
    nx: usize,
    ny: usize,
    dx: f64,
    dy: f64,
    x0: f64,
    y0: f64,
    bottom: f64,
) -> *mut f64 {
    if nx == 0 || ny == 0 || nx > 900 || ny > 900 || dx <= 0. || dy <= 0. {
        return std::ptr::null_mut();
    }
    let mut heights = Vec::new();
    if heights.try_reserve_exact(nx * ny).is_err() {
        return std::ptr::null_mut();
    }
    heights.resize(nx * ny, 0.);
    let ptr = heights.as_mut_ptr();
    GRID.with(|slot| {
        *slot.borrow_mut() = Some(Grid {
            nx,
            ny,
            dx,
            dy,
            x0,
            y0,
            bottom,
            heights,
        })
    });
    ptr
}

const FLAT: u32 = 0;
const BALL: u32 = 1;
const TAPER: u32 = 2;
const DRILL: u32 = 3;
const VBIT: u32 = 4;

struct Tool {
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    drill_length: f64,
}

impl Tool {
    #[inline]
    fn offset(&self, d: f64) -> f64 {
        match self.kind {
            VBIT => ((d - self.tip) / self.slope).max(0.),
            DRILL => d / self.radius * self.drill_length,
            TAPER if d > self.tangent => self.join_z + (d - self.tangent) / self.slope,
            TAPER => self.tip - (self.tip * self.tip - d * d).max(0.).sqrt(),
            _ => unreachable!(),
        }
    }
}

struct Motion {
    z: f64,
    low: f64,
    ux: f64,
    uy: f64,
    dz: f64,
    q: f64,
    ball_denom: f64,
}

impl Motion {
    // Playback uses the exact cutter disk, unlike the conservative surface
    // search in parallel finishing. Keep the JS projection and operation order.
    #[inline]
    fn height(&self, vx: f64, vy: f64, tool: &Tool) -> f64 {
        let r = tool.radius;
        let d2 = vx * vx + vy * vy;
        if self.q < 1e-18 {
            if tool.kind <= BALL {
                if d2 > r * r {
                    return INFINITY;
                }
                return if tool.kind == BALL {
                    self.low + (r - (r * r - d2).max(0.).sqrt())
                } else {
                    // The JS flat profile adds a positive zero, even for -0.
                    self.low + 0.
                };
            }
            let d = hypot(vx, vy);
            return if d > r {
                INFINITY
            } else {
                self.low + tool.offset(d)
            };
        }
        let center = (vx * self.ux + vy * self.uy) / self.q;
        let remaining = r * r - (d2 - center * center * self.q).max(0.);
        if remaining < 0. {
            return INFINITY;
        }
        let span = (remaining / self.q).sqrt();
        let mut lo = (center - span).max(0.);
        let mut hi = (center + span).min(1.);
        if lo > hi {
            return INFINITY;
        }
        if tool.kind == FLAT {
            return self.z + self.dz * if self.dz >= 0. { lo } else { hi } + 0.;
        }
        if tool.kind == BALL {
            let t = (center - self.dz * remaining.sqrt() / self.ball_denom)
                .min(hi)
                .max(lo);
            let diff = t - center;
            return self.z
                + self.dz * t
                + (r - (remaining - self.q * (diff * diff)).max(0.).sqrt());
        }
        let at =
            |t: f64| self.z + self.dz * t + tool.offset(hypot(vx - self.ux * t, vy - self.uy * t));
        if self.dz == 0. {
            return at(center.min(hi).max(lo));
        }

        // Check both disk endpoints and the same 40 golden-section steps as
        // the reference. Sampling a ramp at fixed intervals can miss a groove.
        let best = at(lo).min(at(hi));
        let k = (5_f64.sqrt() - 1.) / 2.;
        let mut l = hi - k * (hi - lo);
        let mut h = lo + k * (hi - lo);
        let (mut fl, mut fh) = (at(l), at(h));
        for _ in 0..40 {
            if fl < fh {
                hi = h;
                h = l;
                fh = fl;
                l = hi - k * (hi - lo);
                fl = at(l);
            } else {
                lo = l;
                l = h;
                fl = fh;
                h = lo + k * (hi - lo);
                fh = at(h);
            }
        }
        best.min(fl).min(fh).min(at((lo + hi) / 2.))
    }
}

// Saturating casts clip negative cell indices. The upper bound is exclusive.
fn cells(
    a: f64,
    b: f64,
    radius: f64,
    origin: f64,
    step: f64,
    count: usize,
) -> std::ops::Range<usize> {
    let start = ((a.min(b) - radius - origin) / step - 0.5).ceil() as usize;
    let end = (((a.max(b) + radius - origin) / step - 0.5).floor() + 1.) as usize;
    start..end.min(count)
}

impl Grid {
    fn sweep(
        &mut self,
        a: [f64; 3],
        b: [f64; 3],
        bounds: f64,
        tool: &Tool,
        mut removed: f64,
    ) -> f64 {
        let cols = cells(a[0], b[0], bounds, self.x0, self.dx, self.nx);
        let rows = cells(a[1], b[1], bounds, self.y0, self.dy, self.ny);
        if cols.is_empty() || rows.is_empty() {
            return -1.;
        }
        let (ux, uy, dz) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        let q = ux * ux + uy * uy;
        let low = a[2].min(b[2]);
        let ball_denom = if tool.kind == BALL {
            q.sqrt() * (q + dz * dz).sqrt()
        } else {
            0.
        };
        let motion = Motion {
            z: a[2],
            low,
            ux,
            uy,
            dz,
            q,
            ball_denom,
        };
        // Include the rounded end of the interpolated ramp in this lower bound.
        let floor = low.min(a[2] + dz);
        let mut changed = false;
        for j in rows {
            let vy = self.y0 + (j as f64 + 0.5) * self.dy - a[1];
            let row = &mut self.heights[j * self.nx..(j + 1) * self.nx];
            for (k, cell) in row[cols.clone()].iter_mut().enumerate() {
                if *cell <= floor && *cell >= self.bottom {
                    continue;
                }
                let vx = self.x0 + ((cols.start + k) as f64 + 0.5) * self.dx - a[0];
                let cut = (*cell).min(motion.height(vx, vy, tool));
                // Preserve a cut at +0 when the lower plane is -0.
                let next = if cut < self.bottom { self.bottom } else { cut };
                changed |= next < *cell;
                // Accumulate in row-major order starting with the running
                // volume. A per-segment subtotal would change rounding.
                removed += (*cell - next) * self.dx * self.dy;
                *cell = next;
            }
        }
        // A tiny update may not change the rounded volume. Track the actual
        // cell changes separately so the renderer's revision stays exact.
        if changed {
            removed
        } else {
            -1.
        }
    }
}

#[no_mangle]
pub extern "C" fn simulation_sweep(
    ax: f64,
    ay: f64,
    az: f64,
    bx: f64,
    by: f64,
    bz: f64,
    removed: f64,
    bounds: f64,
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    drill_length: f64,
) -> f64 {
    let tool = Tool {
        kind,
        radius,
        tip,
        tangent,
        join_z,
        slope,
        drill_length,
    };
    GRID.with(|slot| {
        slot.borrow_mut().as_mut().unwrap().sweep(
            [ax, ay, az],
            [bx, by, bz],
            bounds,
            &tool,
            removed,
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allocation_limits_and_tangent_cells() {
        assert!(simulation_init(901, 1, 1., 1., 0., 0., -5.).is_null());
        assert!(simulation_init(1, 0, 1., 1., 0., 0., -5.).is_null());
        assert!(!simulation_init(3, 3, 1., 1., 0., 0., -5.).is_null());
        let plunge = |removed| {
            simulation_sweep(
                1.5, 1.5, 1., 1.5, 1.5, -9., removed, 1., FLAT, 1., 1., 0., 0., 0., 0.,
            )
        };
        assert_eq!(plunge(2.), 27.);
        assert_eq!(plunge(27.), -1.);
        GRID.with(|slot| {
            assert_eq!(
                slot.borrow().as_ref().unwrap().heights,
                [0., -5., 0., -5., -5., -5., 0., -5., 0.]
            )
        });
    }

    #[test]
    fn tiny_change_still_revises_a_large_volume() {
        assert!(!simulation_init(1, 1, 1., 1., 0., 0., -2.).is_null());
        let previous = 1e12;
        let cut = || {
            simulation_sweep(
                0., 0.5, -1e-8, 1., 0.5, -1e-8, previous, 1., BALL, 1., 1., 0., 0., 0., 0.,
            )
        };
        assert_eq!(cut(), previous);
        assert_eq!(cut(), -1.);
    }
}
