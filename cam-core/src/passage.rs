//! Continuous passage proofs for an already cleared blank. Preserve the JS
//! sample order and conservative cutoffs. No proof accepts new material.
use crate::stock::{js_length, Stock, Sweep};
use crate::with;
use std::cell::RefCell;

type Point = [f64; 2];

// Each Wasm instance owns one stock. JS supplies its original trigonometric
// samples. Reuse only the axis coordinates after a call, never its verdict.
#[derive(Default)]
struct Scratch {
    probes: [Point; 12],
    xs: Vec<f64>,
    ys: Vec<f64>,
}
thread_local! {
    static SCRATCH: RefCell<Scratch> = RefCell::new(Scratch::default());
}

#[inline]
fn distance(segment: &Sweep, x: f64, y: f64) -> f64 {
    let (u, v) = segment.residual(x, y);
    js_length(u, v)
}

// The reference pushes squares left-to-right, then pops them in reverse.
// Storing the original incremental coordinates avoids both a Cartesian
// product allocation and the rounding change of stepping backwards.
fn centers(values: &mut Vec<f64>, a: f64, b: f64, radius: f64) -> bool {
    values.clear();
    let tile = radius / 4.;
    let mut start = a.min(b) - radius;
    let end = a.max(b) + radius;
    while start < end {
        values.push(start + tile / 2.);
        let next = start + tile;
        if next <= start {
            return false;
        }
        start = next;
    }
    true
}

fn square(stock: &mut Stock, axis: &Sweep, extra: Option<&Sweep>, x: f64, y: f64, h: f64) -> bool {
    let diagonal = h * std::f64::consts::SQRT_2;
    if distance(axis, x, y) > stock.radius + diagonal
        || stock.clear::<false>(x, y, diagonal)
        || extra.is_some_and(|s| distance(s, x, y) + diagonal <= stock.radius)
    {
        return true;
    }
    if h < 0.016 {
        return false;
    }
    let k = h / 2.;
    for dx in [k, -k] {
        for dy in [k, -k] {
            if !square(stock, axis, extra, x + dx, y + dy, k) {
                return false;
            }
        }
    }
    true
}

fn sweep(stock: &mut Stock, a: Point, b: Point, extra: Option<&Sweep>) -> bool {
    SCRATCH.with_borrow_mut(|tmp| {
        let r = stock.radius;
        let axis = Sweep::new(a[0], a[1], b[0], b[1], r);
        for i in 0..=8 {
            let t = i as f64 / 8.;
            let (x, y) = (a[0] + t * axis.dx, a[1] + t * axis.dy);
            for &[ux, uy] in &tmp.probes {
                let (px, py) = (x + r * ux, y + r * uy);
                if !stock.clear::<true>(px, py, 0.)
                    && !extra.is_some_and(|s| distance(s, px, py) <= r)
                {
                    return false;
                }
            }
        }
        if !centers(&mut tmp.xs, a[0], b[0], r) || !centers(&mut tmp.ys, a[1], b[1], r) {
            return false;
        }
        for &x in tmp.xs.iter().rev() {
            for &y in tmp.ys.iter().rev() {
                if !square(stock, &axis, extra, x, y, r / 8.) {
                    return false;
                }
            }
        }
        true
    })
}

struct Rectangle<'a> {
    stock: &'a mut Stock,
    origin: Point,
    unit: Point,
    bin: Option<(i32, i32)>,
    budget: usize,
}

impl Rectangle<'_> {
    #[inline]
    fn point(&self, s: f64, t: f64) -> Point {
        let [x, y] = self.origin;
        let [ux, uy] = self.unit;
        [x + ux * s - uy * t, y + uy * s + ux * t]
    }
    fn cover(&mut self, s: f64, t: f64, hw: f64, hh: f64) -> bool {
        if self.budget == 0 {
            return false;
        }
        self.budget -= 1;
        let [x, y] = self.point(s, t);
        if self.stock.clear::<false>(x, y, js_length(hw, hh)) {
            return true;
        }
        let corners = [
            self.point(s - hw, t - hh),
            self.point(s + hw, t - hh),
            self.point(s - hw, t + hh),
            self.point(s + hw, t + hh),
        ];
        if !corners
            .iter()
            .all(|&[u, v]| self.stock.clear::<true>(u, v, 0.))
        {
            return false;
        }
        // Use the same ordered full-radius witnesses as nearbySweeps. A
        // single convex capsule must contain the center AND all four corners.
        let r = self.stock.radius;
        let bin = ((x / r).floor() as i32, (y / r).floor() as i32);
        if self.bin != Some(bin) {
            self.stock.neighbors(x, y);
            self.bin = Some(bin);
        }
        if self.stock.nearby.iter().rev().any(|&id| {
            let w = &self.stock.sweeps[id as usize];
            w.contains(x, y, 0.) && corners.iter().all(|&[u, v]| w.contains(u, v, 0.))
        }) {
            return true;
        }
        if hw.max(hh) < 0.02 {
            return false;
        }
        if hw >= hh {
            self.cover(s - hw / 2., t, hw / 2., hh) && self.cover(s + hw / 2., t, hw / 2., hh)
        } else {
            self.cover(s, t - hh / 2., hw, hh / 2.) && self.cover(s, t + hh / 2., hw, hh / 2.)
        }
    }
}

// Only called after the endpoint disks are certified. The JS hybrid linker
// can supply its own endpoint predicate, which may include other disk proofs.
fn rectangle(stock: &mut Stock, a: Point, b: Point, length: f64) -> bool {
    let r = stock.radius;
    Rectangle {
        stock,
        origin: a,
        unit: [(b[0] - a[0]) / length, (b[1] - a[1]) / length],
        bin: None,
        budget: 1800,
    }
    .cover(length / 2., 0., length / 2., r)
}

#[no_mangle]
pub extern "C" fn passage_probes_ptr() -> *mut Point {
    SCRATCH.with_borrow_mut(|tmp| tmp.probes.as_mut_ptr())
}

#[no_mangle]
pub extern "C" fn stock_sweep_clear(
    x: f64,
    y: f64,
    bx: f64,
    by: f64,
    has_extra: bool,
    ex: f64,
    ey: f64,
    fx: f64,
    fy: f64,
) -> bool {
    with(|k| {
        let extra = has_extra.then(|| Sweep::new(ex, ey, fx, fy, k.stock.radius));
        sweep(&mut k.stock, [x, y], [bx, by], extra.as_ref())
    })
}

#[no_mangle]
pub extern "C" fn stock_rectangle_clear(x: f64, y: f64, bx: f64, by: f64, length: f64) -> bool {
    with(|k| rectangle(&mut k.stock, [x, y], [bx, by], length))
}

#[no_mangle]
pub extern "C" fn stock_link_clear(x: f64, y: f64, bx: f64, by: f64) -> bool {
    with(|k| {
        let stock = &mut k.stock;
        if stock.axis(x, y, bx, by) || sweep(stock, [x, y], [bx, by], None) {
            return true;
        }
        let length = js_length(bx - x, by - y);
        stock.axis(x, y, x, y)
            && (length == 0.
                || (stock.axis(bx, by, bx, by) && rectangle(stock, [x, y], [bx, by], length)))
    })
}

#[cfg(feature = "rust-kernels")]
pub(crate) mod bridge;
