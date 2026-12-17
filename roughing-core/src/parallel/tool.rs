//! Convex cutters. The JS adapter supplies the exact trig constants from
//! cutterProfile. Candidate order matters when a whole edge is tangent.
use super::{hypot, Point, INF};
#[derive(Clone, Copy)]
pub(super) struct Tool {
    pub kind: u32, // 0 flat, 1 ball, 2 tapered-ball
    pub radius: f64,
    pub tip: f64,
    pub tangent: f64,
    pub join_z: f64,
    pub slope: f64,
}
#[derive(Clone, Copy, Default)]
pub(super) struct Support {
    pub x: f64,
    pub y: f64,
    pub height: f64,
    pub offset: f64,
}
impl Tool {
    #[inline]
    pub fn offset(self, d: f64) -> f64 {
        if self.kind == 0 {
            return 0.;
        }
        if self.kind == 2 && d > self.tangent {
            return self.join_z + (d - self.tangent) / self.slope;
        }
        self.tip - (self.tip * self.tip - d * d).max(0.).sqrt()
    }
    pub fn support(self, gx: f64, gy: f64) -> Support {
        let n = hypot(gx, gy);
        if n == 0. {
            return Support::default();
        }
        let mut r = self.radius;
        if self.kind != 0 {
            r = self.tip * n / (1. + n * n).sqrt();
            if self.kind == 2 && r > self.tangent {
                r = self.radius;
            }
        }
        let offset = self.offset(r);
        Support {
            x: gx / n * r,
            y: gy / n * r,
            height: n * r - offset,
            offset,
        }
    }
    // Lowest swept cutter surface at XY and the minimizing fraction.
    pub fn sweep(self, x: f64, y: f64, a: Point, b: Point) -> (f64, f64) {
        let (ux, uy, dz, vx, vy) = (b[0] - a[0], b[1] - a[1], b[2] - a[2], x - a[0], y - a[1]);
        let q = ux * ux + uy * uy;
        let r = self.radius;
        if q < 1e-24 {
            let d = hypot(vx, vy);
            return if d > r + 1e-9 {
                (INF, 0.)
            } else {
                (
                    a[2].min(b[2]) + self.offset(r.min(d)),
                    if a[2] <= b[2] { 0. } else { 1. },
                )
            };
        }
        let center = (vx * ux + vy * uy) / q;
        let cross = vx * uy - vy * ux;
        let perp = cross * cross / q;
        let remaining = (r + 1e-9) * (r + 1e-9) - perp;
        if remaining < 0. {
            return (INF, 0.);
        }
        let span = (remaining / q).sqrt();
        let (lo, hi) = ((center - span).max(0.), (center + span).min(1.));
        if lo > hi {
            return (INF, 0.);
        }
        let clamp = |t: f64| lo.max(hi.min(t));
        if self.kind == 0 {
            let t = if dz == 0. {
                clamp(center)
            } else if dz > 0. {
                lo
            } else {
                hi
            };
            return (a[2] + dz * t, t);
        }
        let distance2 = |t: f64| perp + q * ((t - center) * (t - center));
        let mut best = (INF, lo);
        let mut consider = |t: f64| {
            let h = a[2] + dz * t + self.offset(r.min(distance2(t).max(0.).sqrt()));
            if h < best.0 {
                best = (h, t);
            }
        };
        consider(lo);
        consider(hi);
        let sphere = self.tip * self.tip - perp;
        let join2 = self.tangent * self.tangent;
        if sphere >= 0. {
            let t = clamp(center - dz * sphere.sqrt() / (q.sqrt() * (q + dz * dz).sqrt()));
            if self.kind == 1 || distance2(t) <= join2 + 1e-12 {
                consider(t);
            }
        }
        if self.kind == 2 {
            let k = 1. / self.slope;
            let den = k * k * q - dz * dz;
            if den > 0. {
                let t = clamp(center - dz * perp.sqrt() / (q.sqrt() * den.sqrt()));
                if distance2(t) >= join2 - 1e-12 {
                    consider(t);
                }
            }
            if join2 >= perp {
                let join = ((join2 - perp) / q).sqrt();
                for t in [center - join, center + join] {
                    if t >= lo && t <= hi {
                        consider(t);
                    }
                }
            }
        }
        best
    }
    // Endpoint and vertex checks already cover the boundary of the
    // (edge, travel) parameter square. Only the interior support remains.
    pub fn interior(self, a: Point, b: Point, c: Point, d: Point) -> f64 {
        let (ex, ey, ez) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        let (dx, dy, dz) = (d[0] - c[0], d[1] - c[1], d[2] - c[2]);
        let det = ex * dy - ey * dx;
        if det == 0. {
            return -INF;
        }
        if det.abs() < hypot(ex, ey) * hypot(dx, dy) * 1e-8 {
            return self.numeric(a, b, c, d);
        }
        let s = self.support((ez * dy - dz * ey) / det, (ex * dz - dx * ez) / det);
        let (vx, vy) = (s.x - a[0] + c[0], s.y - a[1] + c[1]);
        let (u, t) = ((vx * dy - vy * dx) / det, (ey * vx - ex * vy) / det);
        if (0. ..=1.).contains(&u) && (0. ..=1.).contains(&t) {
            a[2] - c[2] + ez * u - dz * t - self.offset(self.radius.min(hypot(s.x, s.y))) + 1e-7
        } else {
            -INF
        }
    }
    // For nearly parallel edges retain the reference's bounded search
    // over the complete intersection with the tool capsule.
    fn numeric(self, a: Point, b: Point, c: Point, d: Point) -> f64 {
        let Some((mut lo, mut hi)) = capsule(a, b, c, d, self.radius + 1e-9) else {
            return -INF;
        };
        let at = |t: f64| {
            let p = std::array::from_fn::<_, 3, _>(|i| a[i] + (b[i] - a[i]) * t);
            p[2] - self.sweep(p[0], p[1], c, d).0
        };
        let k = (5f64.sqrt() - 1.) / 2.;
        let (mut l, mut h) = (hi - k * (hi - lo), lo + k * (hi - lo));
        let (mut fl, mut fh) = (at(l), at(h));
        let mut best = at(lo).max(at(hi)).max(fl).max(fh);
        for _ in 0..64 {
            if hi - lo <= 4e-16 {
                break;
            }
            if fl < fh {
                lo = l;
                l = h;
                fl = fh;
                h = lo + k * (hi - lo);
                fh = at(h);
            } else {
                hi = h;
                h = l;
                fh = fl;
                l = hi - k * (hi - lo);
                fl = at(l);
            }
            best = best.max(fl).max(fh);
        }
        let delta = hypot(b[0] - a[0], b[1] - a[1]) * (hi - lo);
        let length = hypot(d[0] - c[0], d[1] - c[1]);
        let slope = if length != 0. {
            (d[2] - c[2]).abs() / length
        } else {
            0.
        };
        let cone = if self.kind == 2 { 1. / self.slope } else { 0. };
        let residual = (b[2] - a[2]).abs() * (hi - lo)
            + (1. + slope) * (8. * self.radius * delta).sqrt()
            + cone * delta
            + 1e-8;
        best + residual
    }
}

fn capsule(a: Point, b: Point, c: Point, d: Point, r: f64) -> Option<(f64, f64)> {
    let (ex, ey, ux, uy) = (b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]);
    let (vx, vy) = (a[0] - c[0], a[1] - c[1]);
    let q = ux * ux + uy * uy;
    let (u0, du) = if q != 0. {
        ((vx * ux + vy * uy) / q, (ex * ux + ey * uy) / q)
    } else {
        (0., 0.)
    };
    let mut cuts = [0., 1., 0., 0.];
    let mut n = 2;
    if du != 0. {
        for t in [-u0 / du, (1. - u0) / du] {
            if t > 0. && t < 1. {
                cuts[n] = t;
                n += 1;
            }
        }
    }
    cuts[..n].sort_by(f64::total_cmp);
    let (mut first, mut last) = (INF, -INF);
    for pair in cuts[..n].windows(2) {
        let (mut lo, mut hi) = (pair[0], pair[1]);
        let u = u0 + du * (lo + hi) / 2.;
        let (px, py, dx, dy) = if q != 0. && (0. ..=1.).contains(&u) {
            (vx - u0 * ux, vy - u0 * uy, ex - du * ux, ey - du * uy)
        } else if q != 0. && u > 1. {
            (vx - ux, vy - uy, ex, ey)
        } else {
            (vx, vy, ex, ey)
        };
        let (aa, bb, cc) = (
            dx * dx + dy * dy,
            2. * (px * dx + py * dy),
            px * px + py * py - r * r,
        );
        if aa < 1e-24 {
            if cc > 0. {
                continue;
            }
        } else {
            let disc = bb * bb - 4. * aa * cc;
            if disc < 0. {
                continue;
            }
            let root = disc.max(0.).sqrt();
            lo = lo.max((-bb - root) / (2. * aa));
            hi = hi.min((-bb + root) / (2. * aa));
        }
        if lo <= hi {
            first = first.min(lo);
            last = last.max(hi);
        }
    }
    (first <= last).then_some((first, last))
}
