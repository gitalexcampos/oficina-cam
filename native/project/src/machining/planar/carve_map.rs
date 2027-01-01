//! residualMap from vector-vcarve.js. This is the vector planner's own
//! uncut-area report. It does not mutate a stock or simulate an NC sequence.
use super::*;

fn footprint(a: Point, b: Point, r: f64, s: f64, x: f64, y: f64) -> bool {
    let (dx, dy, dr) = (b[0] - a[0], b[1] - a[1], s - r);
    let (ax, ay) = (x - a[0], y - a[1]);
    let quad = dx * dx + dy * dy - dr * dr;
    let at = |t: f64| (ax - t * dx).powi(2) + (ay - t * dy).powi(2) - (r + t * dr).powi(2);
    let t = if quad > 0. {
        ((ax * dx + ay * dy + r * dr) / quad).clamp(0., 1.)
    } else {
        0.
    };
    at(t).min(at(1.)) <= 0.
}

pub(super) fn residual(sweep: &Sweep<'_>, rows: &[Vec<Pose>]) -> Plan<(Value, f64)> {
    let loops = &sweep.region.loops;
    let mut min = [f64::INFINITY; 2];
    let mut max = [f64::NEG_INFINITY; 2];
    for q in &loops[0] {
        for k in 0..2 {
            min[k] = min[k].min(q[k]);
            max[k] = max[k].max(q[k]);
        }
    }
    let [x0, y0] = min;
    let (w, h) = (max[0] - x0, max[1] - y0);
    let cell = 0.025_f64.max(w / 180.).max(h / 180.);
    let (nx, ny) = ((w / cell).ceil() as i64, (h / cell).ceil() as i64);
    if !(1..=181).contains(&nx) || !(1..=181).contains(&ny) {
        return Err(COMPLEX.into());
    }
    let mut wall = vec![false; (nx * ny) as usize];
    let mut floor = wall.clone();
    let mut covered = wall.clone();
    let mut visits = 0_i64;
    let mut paint = |mask: &mut [bool], a: Point, b: Point, r: f64, s: f64| -> Plan<()> {
        let radius = r.max(s);
        let lo = 0.max(((a[0].min(b[0]) - radius - x0) / cell).floor() as i64);
        let hi = (nx - 1).min(((a[0].max(b[0]) + radius - x0) / cell).floor() as i64);
        let bot = 0.max(((a[1].min(b[1]) - radius - y0) / cell).floor() as i64);
        let top = (ny - 1).min(((a[1].max(b[1]) + radius - y0) / cell).floor() as i64);
        visits += (hi - lo + 1) * (top - bot + 1);
        if visits > 40_000_000 {
            return Err(COMPLEX.into());
        }
        for j in bot..=top {
            let y = y0 + (j as f64 + 0.5) * cell;
            for k in lo..=hi {
                let bit = &mut mask[(j * nx + k) as usize];
                if !*bit && footprint(a, b, r, s, x0 + (k as f64 + 0.5) * cell, y) {
                    *bit = true;
                }
            }
        }
        Ok(())
    };
    let t = sweep.tool;
    let plane = t.top - t.depth + 0.002;
    let radius = t.at(t.depth);
    for wire in loops {
        for pair in wire.windows(2) {
            check(sweep.cancelled)?;
            paint(&mut wall, pair[0], pair[1], radius, radius)?;
        }
    }
    let xy = |q: Pose| [q[0], q[1]];
    for row in rows {
        for pair in row.windows(2) {
            check(sweep.cancelled)?;
            let (mut a, mut b) = (pair[0], pair[1]);
            paint(
                &mut covered,
                xy(a),
                xy(b),
                t.at(t.top - a[2]),
                t.at(t.top - b[2]),
            )?;
            if a[2] > plane && b[2] > plane {
                continue;
            }
            if (a[2] > plane) != (b[2] > plane) {
                let ratio = (plane - a[2]) / (b[2] - a[2]);
                let q = std::array::from_fn(|i| a[i] + (b[i] - a[i]) * ratio);
                if a[2] > plane {
                    a = q;
                } else {
                    b = q;
                }
            }
            paint(
                &mut floor,
                xy(a),
                xy(b),
                t.at(plane - a[2]),
                t.at(plane - b[2]),
            )?;
        }
    }
    let mut spans = Vec::new();
    let mut area = 0.;
    for j in 0..ny {
        check(sweep.cancelled)?;
        let y = y0 + (j as f64 + 0.5) * cell;
        let mut cuts = Vec::new();
        for wire in loops {
            for pair in wire.windows(2) {
                let (a, b) = (pair[0], pair[1]);
                if (a[1] > y) != (b[1] > y) {
                    cuts.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                }
            }
        }
        cuts.sort_by(f64::total_cmp);
        for pair in cuts.chunks_exact(2) {
            let col = |x: f64| ((x - x0) / cell - 0.5).ceil() as i64;
            let end = nx.min(col(pair[1]));
            let mut start = None;
            for k in col(pair[0]).max(0)..=end {
                let i = (j * nx + k) as usize;
                if k < end && (!covered[i] || !wall[i] && !floor[i]) {
                    if start.is_none() {
                        start = Some(k);
                    }
                } else if let Some(first) = start.take() {
                    let span = [
                        x0 + first as f64 * cell,
                        y - cell / 2.,
                        x0 + k as f64 * cell,
                        y + cell / 2.,
                    ];
                    area += (span[2] - span[0]) * (span[3] - span[1]);
                    spans.push(span);
                }
            }
        }
    }
    Ok((json!({"cell":cell,"spans":spans}), area))
}
