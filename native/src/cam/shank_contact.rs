//! Shank-only query for simulation-stock-clearance.js:11-221.
//! A straight feed/plunge on a single-valued flat/ball detail field only.
//! No rapid, spindle rotation about A/B, hidden cavities, holder, fixture,
//! monitor, acknowledgement or NC decision. None is not machine clearance.
use super::region_playback::{Cut, DetailPlayback, Profile};

const EPS: f64 = 1e-7;

// The reference uses two-argument Math.hypot for the prior cutter and
// clearance. Normalize first, as in Edge. f64::hypot can differ by an ulp
// on the approach to the first shank contact.
fn planar_length(x: f64, y: f64) -> f64 {
    let scale = x.abs().max(y.abs());
    if scale == 0. || !scale.is_finite() {
        return scale;
    }
    let a = x / scale;
    let b = y / scale;
    (a * a + b * b).sqrt() * scale
}

/// Already resolved by the host as in fixtures.js:83-133. Distances in mm.
#[derive(Clone, Copy, Debug)]
pub struct Shank {
    pub flute: f64,
    pub reach: f64,
    pub radius: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Contact {
    pub collision: bool,
    /// Linear distance fraction, not elapsed time.
    pub fraction: f64,
    pub gap: f64,
}

#[derive(Debug, PartialEq, Eq)]
pub struct InvalidContact;

/// Read the current material BEFORE removal. Pass the original seed maximum,
/// not the machining limit or the maximum of a decimated rendering grid.
/// The Cut here describes the proposed feed, never permission to apply it.
pub fn shank_contact(
    stock: &DetailPlayback,
    max_initial_height: f64,
    cut: Cut,
    shank: Shank,
    margin: f64,
) -> Result<Option<Contact>, InvalidContact> {
    let Shank {
        flute,
        reach,
        radius,
    } = shank;
    let a = cut.from;
    let b = cut.to;
    let delta = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    if ![flute, reach, radius, cut.radius, margin, max_initial_height]
        .into_iter()
        .chain(a)
        .chain(b)
        .chain(delta)
        .all(f64::is_finite)
        || margin < 0.
        || radius <= EPS
        || cut.radius <= EPS
        || flute <= 0.
        || reach <= flute + 1e-8
        || (cut.profile == Profile::Ball && flute < cut.radius)
        || max_initial_height < stock.bottom()
    {
        return Err(InvalidContact);
    }

    let grid = stock.grid();
    let [nx, ny] = grid.cells;
    let [dx, dy] = grid.pitch;
    let [x0, y0] = grid.origin_xy;
    let bottom = stock.bottom();
    let low_z = a[2].min(b[2]) + flute;
    if low_z > max_initial_height + margin
        || a[2].max(b[2]) + reach + margin < bottom
        || a[0].max(b[0]) + radius + margin < x0
        || a[0].min(b[0]) - radius - margin > x0 + nx as f64 * dx
    {
        return Ok(None);
    }

    let [du, dv, dh] = delta;
    let cx = x0 + dx * 0.5;
    let cy = y0 + dy * 0.5;
    let extent = radius + margin;
    let min_gap = low_z - max_initial_height;
    let heights = stock.material().heights();
    let mut best = None;
    let start = ((a[1].min(b[1]) - extent - cy) / dy).ceil() as usize;
    let end = (((a[1].max(b[1]) + extent - cy) / dy).floor() + 1.) as usize;
    for j in start..end.min(ny) {
        let v = cy + j as f64 * dy - a[1];
        // Intersect this row with the swept strip, preserving JS visit order.
        let (ta, tb) = if dv == 0. {
            (0., 1.)
        } else {
            (
                ((-dv.signum() * extent - v) / dv).max(0.),
                ((dv.signum() * extent - v) / dv).min(1.),
            )
        };
        let xa = a[0] - du * ta;
        let xb = a[0] - du * tb;
        let left = ((xa.min(xb) - extent - cx) / dx).ceil() as usize;
        let end_x = (((xa.max(xb) + extent - cx) / dx).floor() + 1.) as usize;
        for i in left..end_x.min(nx) {
            let z = heights[j * nx + i];
            if z < low_z - margin || z <= bottom + EPS {
                continue;
            }
            let column = Column {
                u: cx + i as f64 * dx - a[0],
                v,
                h: z - a[2],
                bottom: bottom - a[2],
                du,
                dv,
                dh,
            };
            best = column.inspect(shank, cut, margin, best);
            if let Some(hit) = best {
                if (hit.collision && hit.fraction == 0.) || (!hit.collision && hit.gap <= min_gap) {
                    return Ok(best);
                }
            }
        }
    }
    Ok(best)
}

/// Position of one solid column relative to the tip, and its displacement.
struct Column {
    u: f64,
    v: f64,
    h: f64,
    bottom: f64,
    du: f64,
    dv: f64,
    dh: f64,
}

impl Column {
    fn inspect(
        &self,
        shank: Shank,
        cut: Cut,
        margin: f64,
        best: Option<Contact>,
    ) -> Option<Contact> {
        let Self {
            u,
            v,
            h,
            bottom,
            du,
            dv,
            dh,
        } = *self;
        let Shank {
            flute: low,
            reach: high,
            radius,
        } = shank;
        let mut from = 0_f64;
        let mut to = best.filter(|b| b.collision).map_or(1., |b| b.fraction);
        // Intersect the Z slab and XY disk on the same interval.
        if dh > 0. {
            from = from.max((low + EPS - h) / dh);
            to = to.min((high - EPS - bottom) / dh);
        } else if dh < 0. {
            from = from.max((high - EPS - bottom) / dh);
            to = to.min((low + EPS - h) / dh);
        } else if h <= low + EPS || bottom >= high - EPS {
            to = -1.;
        }
        let speed2 = du * du + dv * dv;
        let nearest = if speed2 == 0. {
            0.
        } else {
            -(u * du + v * dv) / speed2
        };
        let r = radius - EPS;
        if from <= to {
            if speed2 != 0. {
                let dx = u + nearest * du;
                let dy = v + nearest * dv;
                let remaining = r * r - dx * dx - dy * dy;
                if remaining < 0. {
                    to = -1.;
                } else {
                    let d = (remaining / speed2).sqrt();
                    from = from.max(nearest - d);
                    to = to.min(nearest + d);
                }
            } else if u * u + v * v >= r * r {
                to = -1.;
            }
        }
        if from <= to {
            // A downfeed exempts only the material inside the preceding cutter.
            if dh > 0. {
                let t = from.min((low - h) / dh);
                if t > 0. {
                    let z = h + t * dh;
                    let r = cut.radius;
                    let prior = match cut.profile {
                        Profile::Ball if z < r => (2. * r * z - z * z).max(0.).sqrt(),
                        _ => r,
                    };
                    if planar_length(u + t * du, v + t * dv) < prior - EPS {
                        return best;
                    }
                }
            }
            return Some(Contact {
                collision: true,
                gap: 0.,
                fraction: from,
            });
        }
        if margin == 0. || best.is_some_and(|b| b.collision || b.gap == 0.) {
            return best;
        }
        let limit = best.map_or(margin, |b| b.gap);
        self.approach(shank, nearest, speed2, limit).or(best)
    }

    fn approach(&self, shank: Shank, nearest: f64, speed2: f64, limit: f64) -> Option<Contact> {
        let Self {
            u,
            v,
            h,
            bottom,
            du,
            dv,
            dh,
        } = *self;
        let Shank {
            flute: low,
            reach: high,
            radius,
        } = shank;
        let distance2 = |t: f64| (u + t * du).powi(2) + (v + t * dv).powi(2);
        let mut at = nearest.clamp(0., 1.);
        let radial = (distance2(at).sqrt() - radius).max(0.);
        let axial = (low - h.max(h + dh))
            .max(bottom.min(bottom + dh) - high)
            .max(0.);
        if radial * radial + axial * axial > limit * limit {
            return None;
        }
        let gap;
        let endpoint = if (dh > 0.) == (h < low) { 1. } else { 0. };
        if dh == 0. {
            gap = planar_length(radial, axial);
        } else if speed2 == 0. {
            at = if dh > 0. {
                (low - h) / dh
            } else {
                (high - bottom) / dh
            }
            .clamp(0., 1.);
            gap = planar_length(radial, axial);
        } else if axial > 0. && distance2(endpoint) <= radius * radius {
            at = endpoint;
            gap = axial;
        } else {
            // Same twenty subdivisions and endpoint tie handling as JS.
            let gap2 = |t: f64| {
                let dr = (distance2(t).sqrt() - radius).max(0.);
                let dz = (low - h - t * dh).max(bottom + t * dh - high).max(0.);
                dr * dr + dz * dz
            };
            let (mut left, mut right) = (0., 1.);
            for _ in 0..20 {
                let x = (2. * left + right) / 3.;
                let y = (left + 2. * right) / 3.;
                if gap2(x) < gap2(y) {
                    right = y;
                } else {
                    left = x;
                }
            }
            at = (left + right) / 2.;
            if gap2(0.) < gap2(at) {
                at = 0.;
            }
            if gap2(1.) < gap2(at) {
                at = 1.;
            }
            gap = gap2(at).sqrt();
        }
        (gap <= limit).then_some(Contact {
            collision: false,
            gap,
            fraction: at,
        })
    }
}
