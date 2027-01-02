//! Conventional planar roughing. The field, offset chains and whole-cell
//! coverage live in one private Wasm instance for each layer of a pocket.
use crate::{isolines::pocket_isolines, stock::js_length as hypot};
use std::cell::RefCell;

// Lower envelope of one parabola per grid cell (squared Euclidean metric).
// Keep both tie comparisons in the same direction as the JS transform.
fn transform(f: &[f64], d: &mut [f64], v: &mut [usize], z: &mut [f64]) {
    let mut k = 0;
    v[0] = 0;
    z[0] = f64::NEG_INFINITY;
    z[1] = f64::INFINITY;
    for q in 1..f.len() {
        let s = loop {
            let p = v[k];
            let x = q as f64;
            let y = p as f64;
            let s = ((f[q] + x * x) - (f[p] + y * y)) / (2. * (x - y));
            if k == 0 || s > z[k] {
                break s;
            }
            k -= 1;
        };
        k += 1;
        v[k] = q;
        z[k] = s;
        z[k + 1] = f64::INFINITY;
    }
    k = 0;
    for (q, value) in d.iter_mut().enumerate().take(f.len()) {
        while z[k + 1] < q as f64 {
            k += 1;
        }
        let delta = q as f64 - v[k] as f64;
        *value = delta * delta + f[v[k]];
    }
}

pub(crate) fn squared_distances(field: &mut [f64], nx: usize, ny: usize) {
    if nx == 0 || ny == 0 {
        return;
    }
    let n = nx.max(ny);
    let mut f = vec![0.; n];
    let mut d = vec![0.; n];
    let mut v = vec![0; n];
    let mut z = vec![0.; n + 1];
    for row in field.chunks_exact_mut(nx) {
        transform(row, &mut d, &mut v, &mut z);
        row.copy_from_slice(&d[..nx]);
    }
    for x in 0..nx {
        for y in 0..ny {
            f[y] = field[y * nx + x];
        }
        transform(&f[..ny], &mut d, &mut v, &mut z);
        for y in 0..ny {
            field[y * nx + x] = d[y];
        }
    }
}

#[derive(Default)]
struct Pocket {
    nx: usize,
    ny: usize,
    h: f64,
    mask: Vec<u8>,
    field: Vec<f64>,
    points: Vec<f64>,
    coverage: Coverage,
    segments: Vec<[f64; 4]>,
}

thread_local! {
    static POCKET: RefCell<Pocket> = RefCell::new(Pocket::default());
}

#[no_mangle]
pub extern "C" fn pocket_init(nx: usize, ny: usize, h: f64) -> *mut u8 {
    // The planner bounds the original area at 170k cells. The transform
    // adds an excluded border on all four sides, even for single-row areas.
    if nx < 3 || ny < 3 || nx > 600_000 / ny || h <= 0. || !h.is_finite() {
        return std::ptr::null_mut();
    }
    let mut mask = Vec::new();
    if mask.try_reserve_exact(nx * ny).is_err() {
        return std::ptr::null_mut();
    }
    mask.resize(nx * ny, 0);
    let ptr = mask.as_mut_ptr();
    POCKET.with(|slot| {
        *slot.borrow_mut() = Pocket {
            nx,
            ny,
            h,
            mask,
            ..Pocket::default()
        }
    });
    ptr
}

#[no_mangle]
pub extern "C" fn pocket_field() -> f64 {
    POCKET.with(|slot| {
        let p = &mut *slot.borrow_mut();
        p.field = p
            .mask
            .iter()
            .map(|&b| if b == 0 { 0. } else { 1e12 })
            .collect();
        squared_distances(&mut p.field, p.nx, p.ny);
        let mut maximum: f64 = 0.;
        for v in &mut p.field {
            *v = v.sqrt() * p.h;
            maximum = maximum.max(*v);
        }
        maximum
    })
}

#[no_mangle]
pub extern "C" fn pocket_level(level: f64) -> i32 {
    POCKET.with(|slot| {
        let p = &mut *slot.borrow_mut();
        if !pocket_isolines(&p.field, p.nx, p.ny, p.h, level, &mut p.points) {
            return -1;
        }
        p.points.len() as i32
    })
}

#[no_mangle]
pub extern "C" fn pocket_points() -> *const f64 {
    POCKET.with(|slot| slot.borrow().points.as_ptr())
}

#[derive(Default)]
struct Coverage {
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    cells: Vec<u8>,
}

fn range(a: f64, b: f64, r: f64, origin: f64, h: f64, count: usize) -> std::ops::Range<usize> {
    let lo = ((a.min(b) - r - origin) / h - 0.5).ceil() as usize;
    let hi = (((a.max(b) + r - origin) / h - 0.5).floor() + 1.) as usize;
    lo..hi.min(count)
}

impl Coverage {
    fn paint(&mut self, ax: f64, ay: f64, bx: f64, by: f64, r: f64) {
        let cols = range(ax, bx, r, self.x0, self.h, self.nx);
        let rows = range(ay, by, r, self.y0, self.h, self.ny);
        if cols.is_empty() {
            return;
        }
        let (dx, dy) = (bx - ax, by - ay);
        let q = dx * dx + dy * dy;
        for y in rows {
            let vy = self.y0 + (y as f64 + 0.5) * self.h - ay;
            let row = &mut self.cells[y * self.nx..(y + 1) * self.nx];
            for (i, cell) in row[cols.clone()].iter_mut().enumerate() {
                if *cell != 0 {
                    continue;
                }
                let vx = self.x0 + ((cols.start + i) as f64 + 0.5) * self.h - ax;
                let t = if q == 0. {
                    0.
                } else {
                    ((vx * dx + vy * dy) / q).clamp(0., 1.)
                };
                if hypot(vx - t * dx, vy - t * dy) <= r {
                    *cell = 1;
                }
            }
        }
    }
}

#[no_mangle]
pub extern "C" fn pocket_cover_init(nx: usize, ny: usize, x0: f64, y0: f64, h: f64) -> *mut u8 {
    if nx == 0 || ny == 0 || nx > 1_500_000 / ny || h <= 0. {
        return std::ptr::null_mut();
    }
    POCKET.with(|slot| {
        let p = &mut *slot.borrow_mut();
        p.field = Vec::new();
        p.points = Vec::new();
        p.coverage = Coverage {
            nx,
            ny,
            x0,
            y0,
            h,
            cells: vec![0; nx * ny],
        };
        // Reuse the padded input for the original (unpadded) selection.
        // The wall mask or a temporary Z exclusion must not hide residuals.
        p.mask.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn pocket_covered() -> *mut u8 {
    POCKET.with(|slot| {
        let p = &mut *slot.borrow_mut();
        let (sx, sy) = (p.nx - 2, p.ny - 2);
        let grid = &mut p.coverage;
        for y in 0..grid.ny {
            let ay = (((y as f64 + 0.5) * grid.h / p.h).floor() as usize).min(sy - 1);
            for x in 0..grid.nx {
                let ax = (((x as f64 + 0.5) * grid.h / p.h).floor() as usize).min(sx - 1);
                // 2 = outside the selection, 1 = certified, 0 = must check.
                if p.mask[ay * sx + ax] == 0 {
                    grid.cells[y * grid.nx + x] = 2;
                }
            }
        }
        grid.cells.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn pocket_paint(ax: f64, ay: f64, bx: f64, by: f64, r: f64) {
    POCKET.with(|slot| slot.borrow_mut().coverage.paint(ax, ay, bx, by, r));
}

#[no_mangle]
pub extern "C" fn pocket_segments(count: usize) -> *mut [f64; 4] {
    POCKET.with(|slot| {
        let p = &mut *slot.borrow_mut();
        p.coverage = Coverage::default();
        if count == 0 || count > 2_000_000 || p.segments.try_reserve_exact(count).is_err() {
            return std::ptr::null_mut();
        }
        p.segments.resize(count, [0.; 4]);
        p.segments.as_mut_ptr()
    })
}

// Return candidates in original group/segment order. A G54 coordinate is
// rounded by at most 0.0005 mm per axis. Only discard projections too far to
// improve the current best even after rounding. JS still uses toFixed(3)
// and the exact selection, model and wall oracles to accept each link.
#[no_mangle]
pub extern "C" fn pocket_candidate(x: f64, y: f64, start: usize, best: f64) -> i32 {
    POCKET.with(|slot| {
        let p = slot.borrow();
        let bound = (best + 0.001) * (best + 0.001);
        for (i, &[ax, ay, bx, by]) in p.segments.iter().enumerate().skip(start) {
            let (dx, dy) = (bx - ax, by - ay);
            let q = dx * dx + dy * dy;
            let t = if q == 0. {
                0.
            } else {
                (((x - ax) * dx + (y - ay) * dy) / q).clamp(0., 1.)
            };
            let (vx, vy) = (ax + t * dx - x, ay + t * dy - y);
            if vx * vx + vy * vy <= bound {
                return i as i32;
            }
        }
        -1
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distance_to_nearest_excluded_cell() {
        let mut cells = vec![1e12; 35];
        cells[1] = 0.;
        cells[26] = 0.;
        squared_distances(&mut cells, 7, 5);
        for (i, &d) in cells.iter().enumerate() {
            let (x, y) = ((i % 7) as f64, (i / 7) as f64);
            assert_eq!(
                d,
                ((x - 1.).powi(2) + y * y).min((x - 5.).powi(2) + (y - 3.).powi(2))
            );
        }
    }

    #[test]
    fn paint_only_inside_the_reduced_radius() {
        let mut g = Coverage {
            nx: 4,
            ny: 3,
            x0: -1.,
            y0: 0.,
            h: 1.,
            cells: vec![0; 12],
        };
        g.paint(-0.5, 1.5, 1.5, 1.5, 0.99999);
        assert_eq!(g.cells, [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0]);
        g.paint(2.5, 0.5, 2.5, 0.5, 0.1);
        assert_eq!(g.cells[3], 1);
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
