//! Certified remaining stock. A lower height must hold over the whole
//! cell, unlike the centre samples used by the playback height field.
use crate::{cutter::Tool, stock::js_length as hypot};
use std::cell::RefCell;

const GUARD: f64 = 0.004;
const PAD: f64 = 1e-9;

struct Rest {
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    diagonal: f64,
    min_x: f64,
    max_x: f64,
    min_y: f64,
    max_y: f64,
    bottom: f64,
    heights: Vec<f64>,
    tool: Option<Tool>,
    flute: f64,
    // Cells tested, cells lowered and volume in mm³, across all tools.
    stats: [f64; 3],
}

thread_local! {
    static REST: RefCell<Option<Rest>> = const { RefCell::new(None) };
}

#[no_mangle]
pub extern "C" fn rest_init(
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    min_x: f64,
    max_x: f64,
    min_y: f64,
    max_y: f64,
    bottom: f64,
    top: f64,
) -> *mut f64 {
    let Some(count) = nx.checked_mul(ny) else {
        return std::ptr::null_mut();
    };
    // Also cover the larger planar wall checks. Nonstandard callers can
    // still use the JS reference if a grid will not fit in this instance.
    if count == 0 || count > 750_000 || !h.is_finite() || h <= 0. {
        return std::ptr::null_mut();
    }
    let mut heights = Vec::new();
    if heights.try_reserve_exact(count).is_err() {
        return std::ptr::null_mut();
    }
    heights.resize(count, top);
    let ptr = heights.as_mut_ptr();
    REST.with(|slot| {
        *slot.borrow_mut() = Some(Rest {
            nx,
            ny,
            x0,
            y0,
            h,
            diagonal: h * std::f64::consts::SQRT_2 / 2.,
            min_x,
            max_x,
            min_y,
            max_y,
            bottom,
            heights,
            tool: None,
            flute: 0.,
            stats: [0.; 3],
        });
    });
    ptr
}

#[no_mangle]
pub extern "C" fn rest_tool(
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    drill_length: f64,
    flute: f64,
) {
    REST.with(|slot| {
        let mut slot = slot.borrow_mut();
        let stock = slot.as_mut().unwrap();
        stock.tool = Some(Tool {
            kind,
            radius,
            tip,
            tangent,
            join_z,
            slope,
            drill_length,
        });
        stock.flute = flute;
    });
}

impl Rest {
    fn lower(&mut self, a: [f64; 3], b: [f64; 3], vertical: bool) {
        let tool = self.tool.as_ref().unwrap();
        let r = tool.radius;
        let min_x = self.min_x.max(a[0].min(b[0]) - r);
        let max_x = self.max_x.min(a[0].max(b[0]) + r);
        let min_y = self.min_y.max(a[1].min(b[1]) - r);
        let max_y = self.max_y.min(a[1].max(b[1]) + r);
        if min_x >= max_x || min_y >= max_y {
            return;
        }
        // Saturating float-to-usize casts clip negative indices. The JS
        // sweep includes the cell containing the upper end of the interval.
        let h = self.h;
        let i0 = ((min_x - self.x0) / h).floor() as usize;
        let i1 = ((((max_x - self.x0) / h).floor() + 1.) as usize).min(self.nx);
        let j0 = ((min_y - self.y0) / h).floor() as usize;
        let j1 = ((((max_y - self.y0) / h).floor() + 1.) as usize).min(self.ny);
        if i0 >= i1 || j0 >= j1 {
            return;
        }
        self.stats[0] += ((i1 - i0) * (j1 - j0)) as f64;
        let (dx, dy, dz) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        let q = dx * dx + dy * dy;
        let low = a[2].min(b[2]);
        let high = a[2].max(b[2]);
        for j in j0..j1 {
            let vy = self.y0 + (j as f64 + 0.5) * h - a[1];
            let height = ((self.y0 + (j + 1) as f64 * h).min(self.max_y)
                - (self.y0 + j as f64 * h).max(self.min_y))
            .max(0.);
            let row = &mut self.heights[j * self.nx + i0..j * self.nx + i1];
            for (column, cell) in row.iter_mut().enumerate() {
                let i = i0 + column;
                let vx = self.x0 + (i as f64 + 0.5) * h - a[0];
                let t = if q == 0. {
                    0.
                } else {
                    ((vx * dx + vy * dy) / q).clamp(0., 1.)
                };
                // A single actual cutter pose must certify the entire
                // square. Preserve the addition order of both margins.
                let distance = hypot(vx - t * dx, vy - t * dy) + self.diagonal + GUARD;
                if distance > r || !distance.is_finite() {
                    continue;
                }
                let z = if vertical { low } else { a[2] + dz * t };
                // A short flute below an intact column cannot certify its
                // removal. Only a vertical feed traverses every Z in it.
                let upper = (if vertical { high } else { z }) + self.flute - GUARD;
                let offset = tool.offset(distance);
                let cut = z + offset + PAD;
                let floor = if cut < self.bottom { self.bottom } else { cut };
                if !floor.is_finite()
                    || offset > self.flute
                    || *cell > upper + PAD
                    || floor >= *cell
                {
                    continue;
                }
                let width = ((self.x0 + (i + 1) as f64 * h).min(self.max_x)
                    - (self.x0 + i as f64 * h).max(self.min_x))
                .max(0.);
                self.stats[2] += (*cell - floor) * width * height;
                *cell = floor;
                self.stats[1] += 1.;
            }
        }
    }
}

#[no_mangle]
pub extern "C" fn rest_sweep(ax: f64, ay: f64, az: f64, bx: f64, by: f64, bz: f64, arc: u32) {
    REST.with(|slot| {
        let mut slot = slot.borrow_mut();
        let stock = slot.as_mut().unwrap();
        let (a, b) = ([ax, ay, az], [bx, by, bz]);
        if arc != 0 {
            // These points lie on the rounded NC arc. Its chord does not.
            stock.lower(a, a, false);
            stock.lower(b, b, false);
        } else {
            stock.lower(a, b, hypot(bx - ax, by - ay) < 1e-12);
        }
    });
}

#[no_mangle]
pub extern "C" fn rest_stats() -> *const f64 {
    REST.with(|slot| slot.borrow().as_ref().unwrap().stats.as_ptr())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cutter::FLAT;

    #[test]
    fn only_certified_poses_lower_material() {
        assert!(rest_init(usize::MAX, 2, 0., 0., 1., 0., 9., 0., 3., -8., 0.).is_null());
        assert!(!rest_init(9, 3, 0., 0., 1., 0., 9., 0., 3., -8., 0.).is_null());
        rest_tool(FLAT, 1., 1., 0., 0., 0., 0., 2.);
        // A deep horizontal pass cannot traverse the untouched column.
        rest_sweep(0.5, 1.5, -4., 8.5, 1.5, -4., 0);
        REST.with(|slot| assert_eq!(slot.borrow().as_ref().unwrap().stats, [27., 0., 0.]));
        // The two arc endpoints only cover cells centred there, not the
        // line between them, nor adjacent cells touched by the disk.
        rest_sweep(0.5, 1.5, -1., 8.5, 1.5, -1., 1);
        REST.with(|slot| {
            let slot = slot.borrow();
            let s = slot.as_ref().unwrap();
            assert_eq!(s.stats[1], 2.);
            assert_eq!(s.heights[13], 0.);
            assert_eq!(s.stats[2], 2. * (1. - PAD));
        });
        rest_sweep(4.5, 1.5, 4., 4.5, 1.5, -12., 0);
        REST.with(|slot| assert_eq!(slot.borrow().as_ref().unwrap().heights[13], -8.));
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
