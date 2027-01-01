//! The Windows CRT and V8 can round the same arc sample differently.
//! Preserve the polynomial evaluation order and split pi/2 of fdlibm for
//! ordinary CAD angles. Coefficients from the Sun kernels (also in libm
//! 0.2.16, src/math/{k_sin,k_cos,rem_pio2}.rs).
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//
// Developed at SunSoft / SunPro, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.

fn reduce(a: f64) -> (i32, f64, f64) {
    let n = (a * std::f64::consts::FRAC_2_PI).round();
    let mut head = a - n * 1.5707963267341256;
    let mut tail = n * 6.077100506506192e-11;
    let mut x = head - tail;
    let exponent = |f: f64| (f.abs().to_bits() >> 52) as i32;
    for (shift, hi, lo) in [
        (16, 6.077100506303966e-11, 2.0222662487959506e-21),
        (49, 2.0222662487111665e-21, 8.4784276603689e-32),
    ] {
        if exponent(a) - exponent(x) <= shift {
            break;
        }
        let prev = head;
        head -= n * hi;
        tail = n * lo - ((prev - head) - n * hi);
        x = head - tail;
    }
    (n as i32, x, (head - x) - tail)
}

pub(in crate::imports) fn trig(a: f64) -> (f64, f64) {
    if a.abs() > 8e5 || !a.is_finite() {
        return a.sin_cos();
    }
    let direct = a.abs().to_bits() >> 32 <= 0x3fe921fb;
    let (n, x, y) = if direct { (0, a, 0.) } else { reduce(a) };
    let z = x * x;
    let v = z * x;
    let s1 = -1.6666666666666632e-1;
    let s2 = 8.33333333332249e-3;
    let s3 = -1.984126982985795e-4;
    let s4 = 2.7557313707070068e-6;
    let s5 = -2.5050760253406863e-8;
    let s6 = 1.58969099521155e-10;
    let r = s2 + z * (s3 + z * (s4 + z * (s5 + z * s6)));
    let sine = if x == 0. {
        x
    } else if direct {
        x + v * (s1 + z * r)
    } else {
        x - ((z * (0.5 * y - v * r) - y) - v * s1)
    };
    let c1 = 4.16666666666666e-2;
    let c2 = -1.388888888887411e-3;
    let c3 = 2.480158728947673e-5;
    let c4 = -2.7557314351390663e-7;
    let c5 = 2.087572321298175e-9;
    let c6 = -1.1359647557788195e-11;
    let r = z * (c1 + z * (c2 + z * (c3 + z * (c4 + z * (c5 + z * c6)))));
    let hi = x.abs().to_bits() >> 32;
    let q = if hi < 0x3fd33333 {
        0.
    } else if hi > 0x3fe90000 {
        0.28125
    } else {
        f64::from_bits((hi - 0x200000) << 32)
    };
    let cosine = (1. - q) - ((0.5 * z - q) - (z * r - x * y));
    match n.rem_euclid(4) {
        0 => (sine, cosine),
        1 => (cosine, -sine),
        2 => (-sine, -cosine),
        _ => (-cosine, sine),
    }
}
