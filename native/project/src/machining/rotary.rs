//! Cylindrical Trace in the unwrapped frame and air-link decisions.
//! The input paths belong to one calculation, never to a project archive.
use super::holes::slope_for_angle;
use oficina_parity::editor::preferences::Language;
use serde_json::{json, Value};
use std::f64::consts::PI;
type Point = [f64; 3];
fn n(v: &Value, k: &str) -> f64 {
    v[k].as_f64().unwrap_or(f64::NAN)
}
fn positive(v: f64) -> bool {
    v.is_finite() && v > 0.
}

pub(super) fn trim(input: &Value, stop: &dyn Fn() -> bool) -> Result<Value, String> {
    let lang = Language::parse(input["lang"].as_str().unwrap_or("en")).unwrap_or_default();
    let p = &input["p"];
    let c = &p["cylinderTrace"];
    let (length, radius, offset) = (n(c, "length"), n(c, "diameter") / 2., n(c, "offsetX"));
    if !positive(length) || !positive(radius) || !offset.is_finite() {
        return Err(lang.rotary_trace("setup").into());
    }
    let bite = n(p, "depth");
    let depth_error = lang.rotary_trace("depth");
    let tool_error = lang.rotary_trace("tool");
    let sides_error = lang.rotary_trace("sides");
    if !positive(bite) || bite >= radius {
        return Err(depth_error.into());
    }
    let depth = radius - ((radius - bite) * 1000. - 1e-8).ceil() / 1000.;
    if ["flute", "diameter", "plunge", "feed", "rpm"]
        .iter()
        .any(|k| !positive(n(p, k)))
        || !(1.0..=1e6).contains(&n(p, "rpm"))
        || bite > n(p, "flute") + 1e-9
    {
        return Err(tool_error.into());
    }
    let r = n(p, "diameter") / 2.;
    let tool = match p["tool"].as_str() {
        Some("flat") => r,
        Some("ball") => {
            if depth >= r {
                r
            } else {
                (depth * (2. * r - depth)).sqrt()
            }
        }
        Some("vbit") => {
            let a = n(p, "vAngle");
            let tip = n(p, "tipDiameter") / 2.;
            if !positive(a) || a >= 180. || !(0.0..r).contains(&tip) {
                return Err(tool_error.into());
            }
            let slope = slope_for_angle(a);
            if bite > (r - tip) / slope + 1e-9 {
                return Err(depth_error.into());
            }
            let value = r.min(tip + depth.max(0.) * slope);
            if !positive(value) {
                return Err(tool_error.into());
            }
            value
        }
        Some("tapered-ball") => {
            let a = n(p, "taperAngle");
            if !positive(a) || a > 45. {
                return Err(tool_error.into());
            }
            let (sin, cos) = crate::imports::trig(a * PI / 180.);
            let z = r * (1. - sin);
            let value = if depth <= z {
                (2. * r * depth - depth * depth).max(0.).sqrt()
            } else {
                r * cos + (depth - z) * slope_for_angle(a * 2.)
            };
            if !positive(value) {
                return Err(tool_error.into());
            }
            value
        }
        _ => return Err(tool_error.into()),
    };
    let Some(sides) = p.get("rotarySides") else {
        return Ok(input["paths"].clone());
    };
    let (left, right) = (n(sides, "left"), n(sides, "right"));
    if left < 0. || right < 0. || !(left + right < length) {
        return Err(sides_error.into());
    }
    if left == 0. && right == 0. {
        return Ok(input["paths"].clone());
    }
    let shift = offset - input["modelSize"][0].as_f64().ok_or("INVALID_ARGUMENT")? / 2.;
    let lo = if left > 0. {
        ((left - length / 2. + tool) * 1000. - 1e-9).ceil() / 1000. - shift
    } else {
        f64::NEG_INFINITY
    };
    let hi = if right > 0. {
        ((length / 2. - right - tool) * 1000. + 1e-9).floor() / 1000. - shift
    } else {
        f64::INFINITY
    };
    // A sub-micron cut may round above a non-integral blank radius. The
    // reference returns non-finite points in that case. Block this result.
    if !tool.is_finite() || lo.is_nan() || hi.is_nan() {
        return Err(depth_error.into());
    }
    if lo > hi {
        return Err(sides_error.into());
    }
    let paths: Vec<Vec<Point>> =
        serde_json::from_value(input["paths"].clone()).map_err(|_| "INVALID_ARGUMENT")?;
    let mut out = vec![];
    for path in paths {
        let mut active = false;
        for pair in path.windows(2) {
            if stop() {
                return Err("cancelled".into());
            }
            let (a, b) = (pair[0], pair[1]);
            if a[0].max(b[0]) < lo || a[0].min(b[0]) > hi {
                active = false;
                continue;
            }
            let at = |p: Point| {
                let x = p[0].clamp(lo, hi);
                if x == p[0] {
                    return p;
                }
                let t = (x - a[0]) / (b[0] - a[0]);
                [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
            };
            let (start, end) = (at(a), at(b));
            if start[..2] == end[..2] {
                if end != b {
                    active = false;
                }
                continue;
            }
            if !active || start != a {
                out.push(vec![start]);
            }
            out.last_mut().unwrap().push(end);
            active = end == b;
        }
    }
    if out.is_empty() {
        return Err(sides_error.into());
    }
    Ok(json!(out))
}

fn stopped(cruise: f64, inv: f64) -> f64 {
    // Math.min propagates 0/0 on a stationary leg. This prevents the
    // comparison from selecting a retract in rotaryAirLink.
    if cruise == 0. && inv == 0. {
        return f64::NAN;
    }
    let ramp = inv.sqrt().min(inv / cruise);
    cruise.max(ramp) + ramp
}

pub(super) fn norm(v: Point) -> f64 {
    let max = v.map(f64::abs).into_iter().fold(0., f64::max);
    if max == 0. {
        return 0.;
    }
    let (mut sum, mut correction) = (0., 0.);
    for n in v {
        let x = n / max;
        let term = x * x - correction;
        let next = sum + term;
        correction = (next - sum) - term;
        sum = next;
    }
    sum.sqrt() * max
}

pub(super) fn air_link(input: &Value, stop: &dyn Fn() -> bool) -> Result<Value, String> {
    let p = &input["p"];
    let m = &input["machine"];
    let a = &m["rotaryA"];
    let axis = if a["orientation"] == "B" { "y" } else { "x" };
    let safe = n(input, "safeZ");
    let radius = n(&p["rotaryFinish"], "diameter") / 2.;
    let path: Vec<Point> =
        serde_json::from_value(input["path"].clone()).map_err(|_| "INVALID_ARGUMENT")?;
    let start = *path.first().ok_or("INVALID_ARGUMENT")?;
    let end = *path.last().unwrap();
    let limit = |key: &str, k: &str| n(m, k).min(n(&m["axes"][key], k));
    let cap = |key: &str| limit(key, "maxFeed");
    let accel = |key: &str| limit(key, "acceleration");
    let (feed, plunge, rapid) = (n(p, "feed"), n(p, "plunge"), n(m, "rapidFeed"));
    let (angular, angular_accel) = (n(a, "maxFeed"), n(a, "acceleration"));
    if ![
        cap(axis),
        cap("z"),
        accel(axis),
        accel("z"),
        feed,
        plunge,
        rapid,
        angular,
        angular_accel,
        radius,
    ]
    .into_iter()
    .all(positive)
        || !safe.is_finite()
        || safe < start[2].max(end[2])
    {
        return Err("INVALID_ARGUMENT".into());
    }
    let linear = |d: f64, speed: f64, acc: f64| {
        stopped(60. * d / ((speed * 1000.).floor() / 1000.), d / acc)
    };
    let dx = (end[0] - start[0]).abs();
    let da = end[1] - start[1];
    let turn = if a["continuous"] == true {
        (da - 360. * (da / 360. + 0.5).floor()).abs()
    } else {
        da.abs()
    };
    let mut transfer = linear(safe - start[2], cap("z").min(rapid), accel("z"))
        + linear(safe - end[2], cap("z").min(plunge), accel("z"));
    if dx > 0. {
        transfer += linear(dx, cap(axis).min(rapid), accel(axis));
    }
    if turn > 0. {
        transfer += linear(turn, angular, angular_accel);
    }
    let mut air = 0.;
    for pair in path.windows(2) {
        if stop() {
            return Err("cancelled".into());
        }
        let (q, r) = (pair[0], pair[1]);
        let [x, t, z]: Point = std::array::from_fn(|i| (q[i] - r[i]).abs());
        let length = norm([x, t * radius.max(q[2]).max(r[2]) * PI / 180., z]);
        let down = if r[2] < q[2] { z / plunge } else { 0. };
        let cruise = 60.
            * (length / feed)
                .max(x / cap(axis))
                .max(t / angular)
                .max(z / cap("z"))
                .max(down);
        let inv = (x / accel(axis)).max(t / angular_accel).max(z / accel("z"));
        let inverse = (60e6 / stopped(cruise, inv)).floor() / 1e6;
        air += 60. / inverse;
        if air > transfer {
            return Ok(json!(true));
        }
    }
    Ok(json!(false))
}
