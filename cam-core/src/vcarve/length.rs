//! Edge length with the bits of the Wasm build on every target. The system
//! function of Windows rounds some lengths to the other neighbour.

#[cfg(target_family = "wasm")]
pub(super) fn hypot(x: f64, y: f64) -> f64 {
    x.hypot(y)
}

// The function that Rust 1.101 links into Wasm returns the nearest double, ties
// to even. That result is unique, so exact integers give it without its source.
#[cfg(not(target_family = "wasm"))]
pub(super) fn hypot(x: f64, y: f64) -> f64 {
    let (x, y) = (x.abs(), y.abs());
    if x.is_infinite() || y.is_infinite() {
        return f64::INFINITY;
    }
    if x.is_nan() || y.is_nan() {
        return f64::NAN;
    }
    let (x, y) = if x < y { (y, x) } else { (x, y) };
    if y == 0. {
        return x;
    }
    let ((long, scale), (short, low)) = (parts(x), parts(y));
    // Ten extra bits in the root. What leaves the short side only breaks ties.
    let square = short * short;
    let (kept, lost) = match 20 - 2 * (scale - low) {
        up @ 0.. => (square << up, false),
        down @ -127..0 => (square >> -down, square << (128 + down) != 0),
        _ => (0, true),
    };
    let sum = (long * long << 20) + kept;
    let root = sum.isqrt();
    let inexact = lost || root * root != sum;
    let scale = scale - 10;
    let bits = 128 - root.leading_zeros() as i32;
    let drop = (bits - 53).max(-1074 - scale);
    let rest = root & ((1 << drop) - 1);
    let half = 1 << (drop - 1);
    let mut value = root >> drop;
    if rest > half || rest == half && (inexact || value & 1 == 1) {
        value += 1;
    }
    value as f64 * power(scale + drop)
}

/// Integer mantissa and exponent of a positive number.
#[cfg(not(target_family = "wasm"))]
fn parts(x: f64) -> (u128, i32) {
    let bits = x.to_bits();
    let exponent = (bits >> 52) as i32;
    let fraction = u128::from(bits & ((1 << 52) - 1));
    if exponent == 0 {
        (fraction, -1074)
    } else {
        (fraction | 1 << 52, exponent - 1075)
    }
}

/// Exact power of two, subnormal ones included.
#[cfg(not(target_family = "wasm"))]
fn power(exponent: i32) -> f64 {
    f64::from_bits(if exponent < -1022 {
        1 << (exponent + 1074)
    } else {
        ((exponent + 1023) as u64) << 52
    })
}

/// Exact bits for the comparison of both targets in `tests/parity/f5`.
#[cfg(feature = "rust-kernels")]
pub fn drawing_length(x: f64, y: f64) -> f64 {
    hypot(x, y)
}
