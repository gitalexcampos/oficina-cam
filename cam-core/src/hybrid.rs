//! Conservative hybrid blends. JS supplies exact trig samples for this
//! runtime. Each call consults only the accepted stock at this vertex.
use crate::stock::{js_length, Stock};
use crate::with;
use std::cell::RefCell;

// 181 projected widths, at most 360 XY offsets, 8 annulus spans and the
// angular midpoints of 16 complete binary trees with levels 0 through 7.
const WIDTHS: usize = 181;
const MAX_BINS: usize = 360;
const SINES: usize = WIDTHS + 2 * MAX_BINS;
const ANGLES: usize = SINES + 8;
const SIZE: usize = ANGLES + 16 * 255 * 2;
thread_local! {
    // A separate instance serves each level. Only hybrid stocks use this table.
    static TABLE: RefCell<Vec<f64>> = RefCell::new(vec![0.; SIZE]);
}

#[no_mangle]
pub extern "C" fn hybrid_table_ptr() -> *mut f64 {
    TABLE.with_borrow_mut(|table| table.as_mut_ptr())
}

struct Rays<'a> {
    stock: &'a mut Stock,
    sector: f64,
    slack: f64,
}
impl Rays<'_> {
    fn clear(&mut self, x: f64, y: f64, dx: f64, dy: f64, half: f64, depth: u8) -> bool {
        let (mx, my) = (x + dx / 2., y + dy / 2.);
        if self
            .stock
            .clear::<false>(mx, my, half + self.sector + self.slack)
        {
            return true;
        }
        depth > 0
            && self.clear(x, y, dx / 2., dy / 2., half / 2., depth - 1)
            && self.clear(mx, my, dx / 2., dy / 2., half / 2., depth - 1)
    }
}

// The nonzero sectors are already in angular order. Skip empty bins but
// accumulate widths in precisely that order, even at a one-ULP threshold.
fn within_load(gaps: &[u16], span: usize, widths: &[f64], limit: f64, load: f64) -> bool {
    let mut first = 0;
    for k in 0..span {
        while first < gaps.len() && (gaps[first] as usize) < k {
            first += 1;
        }
        if first == gaps.len() {
            break;
        }
        let mut width = 0.;
        for (index, &gap) in gaps[first..].iter().enumerate() {
            let offset = gap as usize - k;
            if offset >= WIDTHS {
                break;
            }
            width += widths[offset];
            if (index + 1) as f64 > limit || width > load {
                return false;
            }
        }
    }
    true
}

// One interval per invocation. A failure triggers the same conditional
// half/quarter interval retries at the JS call site.
#[no_mangle]
pub extern "C" fn hybrid_turn(
    x: f64,
    y: f64,
    span: usize,
    trim: f64,
    sector: f64,
    slack: f64,
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    mx: f64,
    my: f64,
    mid_margin: f64,
    limit: f64,
    load: f64,
) -> bool {
    if span > 180 {
        return false;
    }
    TABLE.with_borrow(|table| {
        with(|kernel| {
            let mut rays = Rays {
                stock: &mut kernel.stock,
                sector,
                slack,
            };
            let mut gaps = [0u16; MAX_BINS];
            let mut n = 0;
            for i in 0..(180 + span) {
                let px = x + table[WIDTHS + i * 2];
                let py = y + table[WIDTHS + i * 2 + 1];
                if rays.stock.clear::<false>(px, py, trim + sector) {
                    continue;
                }
                if rays.stock.clear::<false>(px, py, sector) {
                    if mid_margin >= 0.
                        && rays
                            .stock
                            .clear::<false>(px + mx / 2., py + my / 2., mid_margin)
                    {
                        continue;
                    }
                    if rays.clear(px, py, ax, ay, trim / 2., 3)
                        && rays.clear(px, py, bx, by, trim / 2., 3)
                    {
                        continue;
                    }
                }
                gaps[n] = i as u16;
                n += 1;
            }
            within_load(&gaps[..n], span, &table[..WIDTHS], limit, load)
        })
    })
}

struct Annulus<'a> {
    stock: &'a mut Stock,
    x: f64,
    y: f64,
    table: &'a [f64],
}
impl Annulus<'_> {
    fn cover(
        &mut self,
        root: usize,
        node: usize,
        level: usize,
        lo: f64,
        hi: f64,
        depth: u8,
    ) -> bool {
        let r = (lo + hi) / 2.;
        let margin = js_length(
            (hi - lo) / 2.,
            2. * (hi * r).sqrt() * self.table[SINES + level],
        ) + 1e-9;
        let i = ANGLES + 2 * (root + node);
        let x = self.x + r * self.table[i];
        let y = self.y + r * self.table[i + 1];
        if self.stock.clear::<false>(x, y, margin) {
            return true;
        }
        if depth == 0 {
            return false;
        }
        let span = std::f64::consts::FRAC_PI_8 / ((1usize << level) as f64);
        if hi - lo > r * span {
            self.cover(root, node, level, lo, r, depth - 1)
                && self.cover(root, node, level, r, hi, depth - 1)
        } else {
            self.cover(root, node * 2 + 1, level + 1, lo, hi, depth - 1)
                && self.cover(root, node * 2 + 2, level + 1, lo, hi, depth - 1)
        }
    }
}

#[no_mangle]
pub extern "C" fn hybrid_preserved(x: f64, y: f64, inner: f64, outer: f64) -> bool {
    TABLE.with_borrow(|table| {
        with(|kernel| {
            let mut ring = Annulus {
                stock: &mut kernel.stock,
                x,
                y,
                table,
            };
            (0..16).all(|i| ring.cover(i * 255, 0, 0, inner, outer, 7))
        })
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn shifting_window_keeps_both_endpoints_and_strict_load() {
        let mut widths = [0.; WIDTHS];
        widths[0] = 0.125;
        widths[180] = 0.875;
        assert!(within_load(&[0, 180, 181], 2, &widths, 2., 1.));
        assert!(!within_load(&[0, 180], 1, &widths, 1., 1.));
        assert!(!within_load(&[1, 181], 2, &widths, 2., 1. - f64::EPSILON));
        assert!(within_load(&[], 180, &widths, 0., 0.));
    }
}

#[cfg(feature = "rust-kernels")]
pub(crate) mod bridge;
