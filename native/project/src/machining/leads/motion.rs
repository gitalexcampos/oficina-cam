//! leadTransition of lead-motion.js: the moves outside the cut, built outwards
//! from the contact and proved one by one.
use super::options::{Leads, Side};
use super::selection::distance;
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::acos;
use std::f64::consts::PI;

/// Chords that keep the sagitta small even in posts that only write G1.
fn chords(radius: f64, angle: f64) -> Plan<usize> {
    let n = (angle / (2. * acos((1. - 0.0005 / radius).max(-1.)))).ceil();
    if !n.is_finite() || n > 6000. {
        return Err(INVALID.into());
    }
    Ok(n.max(3.) as usize)
}

/// `None` when the option has no move of its own on that side. The entry runs
/// backwards here, so that a side is always relative to the cut.
pub(in crate::machining) fn transition(
    leads: &Leads,
    safe: f64,
    row: &[Pose],
    incoming: bool,
    auto: Side,
    verify: &mut dyn FnMut(Pose, Pose) -> Plan<bool>,
) -> Plan<Option<Vec<Pose>>> {
    let s = leads.shape(incoming);
    if !s.active() {
        return Ok(None);
    }
    let mut along: Box<dyn Iterator<Item = &Pose>> = if incoming {
        Box::new(row.iter())
    } else {
        Box::new(row.iter().rev())
    };
    let point = *along.next().ok_or(UNSAFE)?;
    let [mut ux, mut uy] = loop {
        let next = along.next().ok_or(UNSAFE)?;
        let d = distance(point, *next);
        if d >= 1e-7 {
            break [(point[0] - next[0]) / d, (point[1] - next[1]) / d];
        }
    };
    let side = if s.side.unwrap_or(auto) == Side::Right {
        -1.
    } else {
        1.
    };
    let sign = side * if incoming { -1. } else { 1. };
    let sweep = s.angle * PI / 180.;
    let mut points = vec![point];
    if s.radius != 0. {
        let n = chords(s.radius, sweep)?;
        for j in 1..=n {
            let (sin, cos) = trig(sweep * j as f64 / n as f64);
            let (x, y) = (s.radius * sin, sign * s.radius * (1. - cos));
            points.push([
                point[0] + x * ux - y * uy,
                point[1] + x * uy + y * ux,
                point[2],
            ]);
        }
        let (sin, cos) = trig(sweep);
        [ux, uy] = [ux * cos - uy * sign * sin, uy * cos + ux * sign * sin];
    }
    if s.length != 0. {
        let tail = points[points.len() - 1];
        points.push([tail[0] + s.length * ux, tail[1] + s.length * uy, point[2]]);
    }
    if s.vertical != 0. {
        let base = points[points.len() - 1];
        let n = chords(s.vertical, PI / 2.)?;
        for j in 1..=n {
            let (sin, cos) = trig(PI * j as f64 / (2. * n as f64));
            let x = s.vertical * sin;
            points.push([
                base[0] + ux * x,
                base[1] + uy * x,
                base[2] + s.vertical * (1. - cos),
            ]);
        }
    }
    if points[points.len() - 1][2] > safe + 1e-9 {
        return Err(UNSAFE.into());
    }
    for ab in points.windows(2) {
        if !ab[1].iter().all(|v| v.is_finite()) || !verify(ab[0], ab[1])? {
            return Err(UNSAFE.into());
        }
    }
    if incoming {
        points.reverse();
    }
    Ok(Some(points))
}
