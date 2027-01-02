//! Finite Euler angles only. Keep the same reduction and evaluation order
//! as V8, adapted from Sun fdlibm (libm 0.2.16 atan.rs and atan2.rs).
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//
// Developed at SunPro, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.

use std::f64::consts::{FRAC_PI_2, FRAC_PI_4, PI};
/// For non-negative arguments only.
pub(in crate::machining) fn atan(v: f64) -> f64 {
    const HI: [f64; 4] = [
        4.63647609000806093515e-1,
        FRAC_PI_4,
        9.82793723247329054082e-1,
        FRAC_PI_2,
    ];
    const LO: [f64; 4] = [
        2.26987774529616870924e-17,
        3.06161699786838301793e-17,
        1.39033110312309984516e-17,
        6.12323399573676603587e-17,
    ];
    const AT: [f64; 11] = [
        3.33333333333329318027e-1,
        -1.99999999998764832476e-1,
        1.42857142725034663711e-1,
        -1.11111104054623557880e-1,
        9.09088713343650656196e-2,
        -7.69187620504482999495e-2,
        6.66107313738753120669e-2,
        -5.83357013379057348645e-2,
        4.97687799461593236017e-2,
        -3.65315727442169155270e-2,
        1.62858201153657823623e-2,
    ];
    let (id, x) = if v < 0.4375 {
        (None, v)
    } else if v < 0.6875 {
        (Some(0), (2. * v - 1.) / (2. + v))
    } else if v < 1.1875 {
        (Some(1), (v - 1.) / (v + 1.))
    } else if v < 2.4375 {
        (Some(2), (v - 1.5) / (1. + 1.5 * v))
    } else {
        (Some(3), -1. / v)
    };
    let z = x * x;
    let w = z * z;
    let s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
    let s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
    let t = x * (s1 + s2);
    match id {
        None => x - t,
        Some(i) => HI[i] - ((t - LO[i]) - x),
    }
}

pub(in crate::machining) fn atan2(y: f64, x: f64) -> f64 {
    if y == 0. {
        return if x.is_sign_negative() {
            PI.copysign(y)
        } else {
            y
        };
    }
    if x == 0. {
        return FRAC_PI_2.copysign(y);
    }
    let ratio = (y / x).abs();
    if ratio > 2_f64.powi(60) {
        return FRAC_PI_2.copysign(y);
    }
    let z = atan(ratio);
    (if x < 0. {
        PI - (z - 1.2246467991473531772e-16)
    } else {
        z
    })
    .copysign(y)
}

/// Arc cosine in [-1, 1], from acos.rs of the same library.
pub(in crate::machining) fn acos(v: f64) -> f64 {
    const TAIL: f64 = 6.12323399573676603587e-17;
    const P: [f64; 6] = [
        1.66666666666666657415e-1,
        -3.25565818622400915405e-1,
        2.01212532134862925881e-1,
        -4.00555345006794114027e-2,
        7.91534994289814532176e-4,
        3.47933107596021167570e-5,
    ];
    const Q: [f64; 4] = [
        -2.40339491173441421878,
        2.02094576023350569471,
        -6.88283971605453293030e-1,
        7.70381505559019352791e-2,
    ];
    let ratio = |z: f64| {
        let p = z * (P[0] + z * (P[1] + z * (P[2] + z * (P[3] + z * (P[4] + z * P[5])))));
        p / (1. + z * (Q[0] + z * (Q[1] + z * (Q[2] + z * Q[3]))))
    };
    if v.is_nan() || v.abs() > 1. {
        return f64::NAN;
    }
    if v.abs() == 1. {
        return if v > 0. { 0. } else { PI + 2. * TAIL };
    }
    if v.abs() < 0.5 {
        if v.abs().to_bits() >> 32 <= 0x3c600000 {
            return FRAC_PI_2 + TAIL;
        }
        return FRAC_PI_2 - (v - (TAIL - v * ratio(v * v)));
    }
    if v < 0. {
        let z = (1. + v) * 0.5;
        let s = z.sqrt();
        return PI - 2. * (s + (ratio(z) * s - TAIL));
    }
    let z = (1. - v) * 0.5;
    let s = z.sqrt();
    let head = f64::from_bits(s.to_bits() & 0xffff_ffff_0000_0000);
    let c = (z - head * head) / (s + head);
    2. * (head + (ratio(z) * s + c))
}

#[cfg(test)]
mod tests {
    // Bits of Math.acos in the reference engine, V8 13.6.
    #[test]
    fn the_arc_cosine_keeps_the_bits_of_the_reference() {
        for (v, bits) in [
            (-1., 0x400921fb54442d18_u64),
            (-0.9, 0x400586476251e745),
            (-0.3, 0x3ffe0200bbc96ad8),
            (0., 0x3ff921fb54442d18),
            (1e-20, 0x3ff921fb54442d18),
            (0.3, 0x3ff441f5ecbeef59),
            (0.5, 0x3ff0c152382d7366),
            (0.95, 0x3fd452e8fa93e43c),
            (0.99999, 0x3f725160dad27316),
            (1., 0),
        ] {
            assert_eq!(super::acos(v).to_bits(), bits, "{v}");
        }
        assert!(super::acos(1.0000000000000002).is_nan());
    }
}
