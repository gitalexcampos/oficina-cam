//! An instance owns one blank. Keep the planner's exact f64 samples and
//! ordered predicates across the JS/Wasm boundary, one call per proposed cut.
mod anchors;
mod conventional;
mod cutter;
mod fixture;
mod geometry;
mod hybrid;
mod image;
mod isolines;
mod link;
#[cfg(feature = "rust-links")]
pub use link::{link_cut, link_heights, link_init, link_plan, link_stats, LinkReplay};
mod nc;
mod parallel;
mod passage;
mod planar;
mod pocket;
mod ranking;
mod rest;
mod simulation;
#[cfg(feature = "rust-playback")]
pub use simulation::playback;
mod stock;
mod timing;
#[cfg(feature = "rust-timing")]
pub use timing::{timing_init, timing_push, timing_plan, timing_run};
mod vcarve;
#[cfg(feature = "rust-xy")]
pub use vcarve::drawing_topology;
mod z_contour;
use std::cell::RefCell;
use stock::{Stock, Sweep};

struct Kernel {
    stock: Stock,
    nominal: Option<stock::Nominal>,
    widths: [f64; 180],
    offsets: [[f64; 2]; 180],
    samples: [[[f64; 2]; 20]; 32],
    trial: Vec<Sweep>,
}

struct Cut {
    x: f64,
    y: f64,
    dx: f64,
    dy: f64,
    count: u32,
    half: f64,
    angular: f64,
    limit: i32,
    radial: f64,
    trial: bool,
}

impl Kernel {
    fn span(&mut self, c: &Cut, first: u32, end: u32) -> bool {
        let len = end - first;
        let t = (first as f64 + len as f64 / 2.) / c.count as f64;
        let (x, y) = (c.x + t * c.dx, c.y + t * c.dy);
        let m = len as f64 * c.half + c.angular + if len > 1 { 1e-10 } else { 0. };
        let (mut unresolved, mut needed, mut width) = (0, 180 - c.limit, 0.);
        for (i, &[u, v]) in self.offsets.iter().enumerate() {
            let (px, py) = (x + u, y + v);
            if self.stock.clear::<false>(px, py, m)
                || (c.trial && self.trial.iter().rev().any(|s| s.contains(px, py, m)))
            {
                needed -= 1;
                if needed <= 0 {
                    if c.radial == f64::INFINITY {
                        return true;
                    }
                    // Even if every remaining sector is charged, the angle
                    // now fits. Check the worst radial projection at sparse
                    // intervals. Add the same nonnegative widths in the same
                    // order as a full sweep, including at a rounding tie.
                    if (i & 15) == 15 {
                        let mut worst = width;
                        for &w in &self.widths[i + 1..] {
                            worst += self.stock.radius * w;
                        }
                        if worst <= c.radial + 1e-10 {
                            return true;
                        }
                    }
                }
            } else {
                unresolved += 1;
                if c.radial != f64::INFINITY {
                    width += self.stock.radius * self.widths[i]
                }
                if unresolved > c.limit || width > c.radial + 1e-10 {
                    if len == 1 {
                        return false;
                    }
                    // Keep the same last-to-first rejection order as the planner.
                    let middle = first + len / 2;
                    return self.span(c, middle, end) && self.span(c, first, middle);
                }
            }
        }
        true
    }
    fn estimate(&mut self, x: f64, y: f64, bx: f64, by: f64, heading: usize, limit: f64) -> f64 {
        let mut mid = 0;
        let mut end = 0;
        let (mx, my) = ((x + bx) / 2., (y + by) / 2.);
        for &[dx, dy] in &self.samples[heading] {
            if !self.stock.clear::<true>(mx + dx, my + dy, 0.) {
                mid += 1
            }
            if !self.stock.clear::<true>(bx + dx, by + dy, 0.) {
                end += 1
            }
            if (mid.max(end) * 9) as f64 > limit + 9. {
                return -1.;
            }
        }
        ((mid + end) * 9) as f64 / 2.
    }
}

thread_local! {
    static STATE: RefCell<Option<Box<Kernel>>> = const { RefCell::new(None) };
}
#[inline(always)]
fn with<T>(f: impl FnOnce(&mut Kernel) -> T) -> T {
    STATE.with_borrow_mut(|s| f(s.as_deref_mut().unwrap()))
}
#[no_mangle]
pub extern "C" fn kernel_version() -> u32 {
    1
}
#[no_mangle]
pub extern "C" fn stock_init(radius: f64, x: f64, y: f64, bx: f64, by: f64) -> bool {
    let Some(stock) = Stock::new(radius, [x, y, bx, by]) else {
        return false;
    };
    STATE.with_borrow_mut(|s| {
        *s = Some(Box::new(Kernel {
            stock,
            nominal: None,
            widths: [0.; 180],
            offsets: [[0.; 2]; 180],
            samples: [[[0.; 2]; 20]; 32],
            trial: vec![],
        }))
    });
    true
}

// Fixed-size buffers for V8's original trigonometric tables. The JS adapter
// refreshes memory views after growth. The addresses are stable until init.
#[no_mangle]
pub extern "C" fn widths_ptr() -> *mut f64 {
    with(|k| k.widths.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn offsets_ptr() -> *mut [f64; 2] {
    with(|k| k.offsets.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn samples_ptr() -> *mut [[f64; 2]; 20] {
    with(|k| k.samples.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn stock_add(x: f64, y: f64, bx: f64, by: f64, r: f64) {
    with(|k| k.stock.add(x, y, bx, by, r))
}
// The nominal lookup shares this instance but owns a separate append-only
// index. No unprotected stroke is ever inserted into the conservative grid.
#[no_mangle]
pub extern "C" fn nominal_init() {
    with(|k| k.nominal = Some(k.stock.nominal()))
}
#[no_mangle]
pub extern "C" fn nominal_add(x: f64, y: f64, bx: f64, by: f64) {
    with(|k| k.nominal.as_mut().unwrap().add(x, y, bx, by))
}
#[no_mangle]
pub extern "C" fn nominal_witness(x: f64, y: f64, margin: f64) -> u32 {
    with(|k| k.nominal.as_ref().unwrap().witness(x, y, margin))
}
#[no_mangle]
pub extern "C" fn stock_clear(x: f64, y: f64) -> bool {
    with(|k| k.stock.clear::<true>(x, y, 0.))
}
#[no_mangle]
pub extern "C" fn stock_certifies(x: f64, y: f64, m: f64) -> bool {
    with(|k| k.stock.clear::<false>(x, y, m))
}
#[no_mangle]
pub extern "C" fn stock_disk(x: f64, y: f64, r: f64) -> bool {
    with(|k| k.stock.disk(x, y, r))
}
#[no_mangle]
pub extern "C" fn stock_witness(x: f64, y: f64, m: f64) -> u32 {
    with(|k| k.stock.witness(x, y, m))
}
#[no_mangle]
pub extern "C" fn stock_axis(x: f64, y: f64, bx: f64, by: f64) -> bool {
    with(|k| k.stock.axis(x, y, bx, by))
}
#[no_mangle]
pub extern "C" fn stock_nearby(x: f64, y: f64) -> usize {
    with(|k| {
        k.stock.neighbors(x, y);
        k.stock.nearby.len()
    })
}
// Read-only until the next mutable call.
#[no_mangle]
pub extern "C" fn neighbors_ptr() -> *const u32 {
    with(|k| k.stock.nearby.as_ptr())
}
#[no_mangle]
pub extern "C" fn sweeps_ptr() -> *const Sweep {
    with(|k| k.stock.sweeps.as_ptr())
}
#[no_mangle]
pub extern "C" fn wave_estimate(
    x: f64,
    y: f64,
    bx: f64,
    by: f64,
    heading: usize,
    limit: f64,
) -> f64 {
    with(|k| k.estimate(x, y, bx, by, heading, limit))
}

// Previous chords of a speculative revolution are visible ONLY to its
// own checks. Committing a turn still goes through normal planner acceptance.
#[no_mangle]
pub extern "C" fn trial_reset() {
    with(|k| k.trial.clear())
}
#[no_mangle]
pub extern "C" fn trial_contains(x: f64, y: f64, margin: f64) -> bool {
    with(|k| k.trial.iter().rev().any(|s| s.contains(x, y, margin)))
}
#[no_mangle]
pub extern "C" fn trial_append(x: f64, y: f64, bx: f64, by: f64) {
    with(|k| k.trial.push(Sweep::new(x, y, bx, by, k.stock.radius)))
}

#[no_mangle]
pub extern "C" fn check_cut(
    x: f64,
    y: f64,
    bx: f64,
    by: f64,
    count: u32,
    half: f64,
    angular: f64,
    limit: i32,
    radial: f64,
    trial: bool,
) -> bool {
    with(|k| {
        let c = Cut {
            x,
            y,
            dx: bx - x,
            dy: by - y,
            count,
            half,
            angular,
            limit,
            radial,
            trial,
        };
        (0..count)
            .step_by(8)
            .rev()
            .all(|first| k.span(&c, first, (first + 8).min(count)))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn excludes_partial_and_tangent_material() {
        assert!(stock_init(2., 0., 0., 12., 12.));
        assert!(!stock_certifies(-0.001, -0.006, 0.006082762530298219));
        stock_add(2., 2., 8., 2., 1.99);
        assert!(stock_clear(5., 3.98));
        assert!(!stock_certifies(5., 3.98, 0.02));
        assert!(!stock_axis(2., 2., 8., 2.));
        stock_add(2., 2., 8., 2., 2.);
        assert!(stock_axis(8., 2., 2., 2.));
        assert_eq!(stock_witness(5., 2., 0.), 2);
    }

    #[test]
    fn trial_never_commits_and_init_replaces_state() {
        assert!(stock_init(2., 0., 0., 20., 20.));
        trial_append(3., 3., 9., 3.);
        assert!(trial_contains(6., 3., 1.));
        assert!(!stock_clear(6., 3.));
        trial_reset();
        assert!(!trial_contains(6., 3., 1.));
        stock_add(3., 3., 9., 3., 2.);
        assert!(stock_clear(6., 3.));
        assert!(stock_init(2., 0., 0., 20., 20.));
        assert!(!stock_clear(6., 3.));
    }

    #[test]
    fn rejects_oversized_grids_before_allocating() {
        assert!(!stock_init(0.01, -1e4, -1e4, 1e4, 1e4));
        assert!(!stock_init(0., 0., 0., 1., 1.));
    }
}

#[cfg(feature = "rust-xy")]
pub use parallel::SweepReader;
#[cfg(feature = "rust-xy")]
pub use z_contour::MeshSections;

#[cfg(feature = "rust-kernels")]
pub mod kernels;
