//! Keep the same order as Math.hypot for two finite components in V8.
pub(super) fn hypot(a: f64, b: f64) -> f64 {
    let scale = a.abs().max(b.abs());
    if scale == 0. {
        return 0.;
    }
    let x = a / scale;
    let y = b / scale;
    (x * x + y * y).sqrt() * scale
}

/// Tangent of half an included tool angle in degrees.
pub(crate) fn slope(degrees: f64) -> f64 {
    tan(degrees * std::f64::consts::PI / 360.)
}

// Tangent in (0, 3 pi/4), where the reduction needs at most one quadrant.
// Only a chuck with a single jaw asks for more, tan(pi), and
// keeps the system function. Adapted from Sun fdlibm and libm 0.2.16,
// src/math/k_tan.rs. Avoid mixing Windows CRT and WASM rounding.
// Copyright 2004 Sun Microsystems, Inc. All Rights Reserved.
//
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.
pub(crate) fn tan(a: f64) -> f64 {
    use std::f64::consts::FRAC_PI_4;
    const T: [f64; 13] = [
        3.33333333333334091986e-01,
        1.33333333333201242699e-01,
        5.39682539762260521377e-02,
        2.18694882948595424599e-02,
        8.86323982359930005737e-03,
        3.59207910759131235356e-03,
        1.45620945432529025516e-03,
        5.88041240820264096874e-04,
        2.46463134818469906812e-04,
        7.81794442939557092300e-05,
        7.14072491382608190305e-05,
        -1.85586374855275456654e-05,
        2.59073051863633712884e-05,
    ];
    if !(a > 0. && a < 3. * FRAC_PI_4) {
        return a.tan();
    }
    let hi = a.to_bits() >> 32;
    let odd = hi > 0x3fe921fb;
    let (mut x, mut y) = if odd {
        let mut z = a - 1.5707963267341256;
        let tail = if hi == 0x3ff921fb {
            z -= 6.077100506303966e-11;
            2.0222662487959506e-21
        } else {
            6.077100506506192e-11
        };
        let head = z - tail;
        (head, (z - head) - tail)
    } else {
        (a, 0.)
    };
    let big = x.abs().to_bits() >> 32 >= 0x3fe59428;
    let negative = x < 0.;
    if big {
        if negative {
            x = -x;
            y = -y;
        }
        x = (FRAC_PI_4 - x) + (3.061616997868383e-17 - y);
        y = 0.;
    }
    let z = x * x;
    let w = z * z;
    let r = T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * (T[9] + w * T[11]))));
    let v = z * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * (T[10] + w * T[12])))));
    let s = z * x;
    let r = y + z * (s * (r + v) + y) + s * T[0];
    let w = x + r;
    if big {
        let sign = if odd { -1. } else { 1. };
        let v = sign - 2. * (x + (r - w * w / (w + sign)));
        return if negative { -v } else { v };
    }
    if !odd {
        return w;
    }
    let high = |v: f64| f64::from_bits(v.to_bits() & 0xffff_ffff_0000_0000);
    let w0 = high(w);
    let v = r - (w0 - x);
    let a = -1. / w;
    let a0 = high(a);
    a0 + a * (1. + a0 * w0 + a0 * v)
}

#[cfg(test)]
mod tests {
    // Bits of Math.tan in the reference engine, V8 13.6.
    #[test]
    fn the_tangent_keeps_the_bits_of_the_reference() {
        for (a, bits) in [
            (0.031415926535897934, 0x3fa0171a81c87e4a_u64),
            (0.5235987755982988, 0x3fe279a74590331c),
            (0.7853981633974483, 0x3fefffffffffffff),
            (0.9, 0x3ff4299ba9c2a138),
            (1.0471975511965976, 0x3ffbb67ae8584ca8),
            (1.4, 0x401731086dc00a35),
            (2.2, 0xbff5fb2de2b500ec),
        ] {
            assert_eq!(super::tan(a).to_bits(), bits, "{a}");
        }
    }
}
