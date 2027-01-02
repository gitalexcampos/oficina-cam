//! Nominal cutter rebuilt from diameter, flute and angle, over integers.
//! Lengths are in units of 2^-72 um, except where the name says nanometres.
//! Each approximation states the side on which it errs.
use super::wide::Wide;
use super::{exact, Kind, Request, ONE};

/// The reference accepts contact up to 1e-9 mm beyond the radius. The outer
/// rim used against collisions contains that strip.
pub(super) const CONTACT: i128 = ONE / 999_999;
/// Scale of the trigonometric bounds.
const BITS: u32 = 60;

type Range = [i128; 2];

pub(super) struct Cutter {
    /// Radius of the cutting section, never above the real one.
    pub radius: i128,
    /// Radius of the tip, when it is round.
    pub sphere: Option<i128>,
    /// Outer radius, rounded up, and the height where it starts.
    pub rim: [i128; 2],
    shape: Shape,
}

enum Shape {
    Flat { radius: i128 },
    Ball,
    Taper(Cone),
}

struct Cone {
    /// Tangent radius, join height, outer radius and flute, inside the cone.
    inner: [i128; 4],
    tangent: Range,
    join: Range,
    sin: Range,
    cos: Range,
}

impl Cutter {
    pub fn new(q: &Request) -> Option<Self> {
        let r = exact(q.diameter)? / 2;
        let flute = exact(q.flute)?;
        match q.kind {
            Kind::Flat => Some(Self {
                radius: r,
                sphere: None,
                rim: [r + CONTACT, 0],
                shape: Shape::Flat { radius: r },
            }),
            Kind::Ball => (flute >= r).then_some(Self {
                radius: r,
                sphere: Some(r),
                rim: [r + CONTACT, r],
                shape: Shape::Ball,
            }),
            Kind::Taper => {
                let cone = Cone::new(q.taper, r, flute)?;
                let [low, high] = [cone.join[1], cone.join[0]];
                if flute <= low {
                    return None;
                }
                let tan = cone.tan();
                let outer = cone.tangent[1] + scaled(flute - high, tan[1]) + SLACK;
                Some(Self {
                    radius: cone.inner[2],
                    sphere: Some(r),
                    rim: [outer + CONTACT, flute],
                    shape: Shape::Taper(cone),
                })
            }
        }
    }

    /// Cutter surface over the tip at `d` nanometres from the axis, never
    /// above the real one. The tangent line of the cone also stays below
    /// the sphere, so it is a valid bound on both sides of the join.
    pub fn lower(&self, d: i128) -> i128 {
        match (&self.shape, self.sphere) {
            (Shape::Taper(cone), _) if d > down(cone.tangent[0]) => {
                let [_, t] = nano(cone.tangent);
                let [j, _] = nano(cone.join);
                let run = d - t;
                let [c, s] = if run >= 0 {
                    [cone.cos[0], cone.sin[1]]
                } else {
                    [cone.cos[1], cone.sin[0]]
                };
                j + (run * c).div_euclid(s) - 1
            }
            (_, Some(r)) => {
                let [_, r] = nano([r, r]);
                r - root(r * r - d * d) - 1
            }
            _ => 0,
        }
    }

    /// Same height, never below the real one. The sphere stays above the
    /// cone, so it is used up to the largest possible tangent radius.
    pub fn upper(&self, d: i128) -> i128 {
        match (&self.shape, self.sphere) {
            (Shape::Taper(cone), _) if d > down(cone.tangent[1]) => {
                let [t, _] = nano(cone.tangent);
                let [_, j] = nano(cone.join);
                j + ((d - t) * cone.cos[1]).div_euclid(cone.sin[0]) + 1
            }
            (_, Some(r)) => {
                let [r, _] = nano([r, r]);
                r + 1 - root(r * r - d * d)
            }
            _ => 0,
        }
    }

    /// Point at distance sqrt(`r2`) of the axis and height `h`, both times
    /// `k`, inside the cutter.
    pub fn holds(&self, r2: Wide, h: i128, k: i128) -> Option<bool> {
        let within = |r: i128| Some(!r2.exceeds(Wide::product(r * k, r * k)?)?);
        if let Shape::Flat { radius } = self.shape {
            return within(radius);
        }
        // A short cone ends before the equator of its own sphere.
        let ends = match &self.shape {
            Shape::Taper(cone) => within(cone.inner[2])?,
            _ => true,
        };
        if let Some(s) = self.sphere {
            if ends && within(s)? {
                let d = s * k - h;
                let sum = r2.add(Wide::product(d, d)?)?;
                if d <= 0 || !sum.exceeds(Wide::product(s * k, s * k)?)? {
                    return Some(true);
                }
            }
        }
        let Shape::Taper(cone) = &self.shape else {
            return Some(false);
        };
        let [t, j, o, f] = cone.inner;
        if h >= f * k {
            return within(o);
        }
        if h <= j * k {
            return Some(false);
        }
        // d (f - j) <= t (f - j) + (h - j)(o - t)
        let span = f - j;
        let right = Wide::product(t * k, span)?.add(Wide::product(h - j * k, o - t)?)?;
        let left = r2.mul(Wide::product(span, span)?)?;
        Some(!left.exceeds(right.mul(right)?)?)
    }
}

/// Covers the two truncations of `scaled`.
const SLACK: i128 = 1 << 42;

/// v * k / 2^60. The product stays below 2^113 and errs by 2^40 + 1.
fn scaled(v: i128, k: i128) -> i128 {
    (v >> 40) * k >> 20
}

/// Last whole nanometre not above `v`. One nanometre is no whole number of
/// units, so the product comes first. It stays below 2^103.
pub(super) fn down(v: i128) -> i128 {
    (v * 1000).div_euclid(ONE)
}

/// Whole nanometres which contain the interval.
fn nano(v: Range) -> Range {
    [down(v[0]), -down(-v[1])]
}

/// Integer square root, rounded down. Zero outside its domain.
pub(super) fn root(v: i128) -> i128 {
    if v <= 0 {
        return 0;
    }
    let mut x = (v as f64).sqrt() as i128;
    while x * x > v {
        x -= 1;
    }
    while (x + 1) * (x + 1) <= v {
        x += 1;
    }
    x
}

impl Cone {
    fn new(degrees: f64, r: i128, flute: i128) -> Option<Self> {
        if !(degrees > 0. && degrees < 45.) {
            return None;
        }
        let [sin, cos] = sin_cos(degrees)?;
        if sin[0] <= 0 {
            return None;
        }
        let mut out = Self {
            inner: [0; 4],
            tangent: [scaled(r, cos[0]) - SLACK, scaled(r, cos[1]) + SLACK],
            join: [r - scaled(r, sin[1]) - SLACK, r - scaled(r, sin[0]) + SLACK],
            sin,
            cos,
        };
        let outer = out.tangent[0] + scaled(flute - out.join[1], out.tan()[0]) - SLACK;
        out.inner = [out.tangent[0], out.join[1], outer, flute];
        Some(out)
    }

    fn tan(&self) -> Range {
        let divide = |a: i128, b: i128| (a << BITS) / b;
        [
            divide(self.sin[0], self.cos[1]) - 2,
            divide(self.sin[1], self.cos[0]) + 2,
        ]
    }
}

/// Bounds by the Taylor series. Angle under 45 degrees: each product drops
/// less than one unit, there are fewer than 30 terms and the angle errs by
/// less than 4 units. The total is far below the 2^10 units added here.
fn sin_cos(degrees: f64) -> Option<[Range; 2]> {
    // floor(pi * 2^60)
    const PI: i128 = 3_622_009_729_038_561_421;
    const ERROR: i128 = 1 << 10;
    let d = exact(degrees)? / 1000;
    let x = ((d >> 14) * PI / 180) >> 58;
    let times = |a: i128, b: i128| a * b >> BITS;
    let (mut s, mut c, mut term) = (0, 1_i128 << BITS, 1_i128 << BITS);
    for n in 1..30 {
        term = times(term, x) / n;
        match n % 4 {
            1 => s += term,
            2 => c -= term,
            3 => s -= term,
            _ => c += term,
        }
    }
    Some([[s - ERROR, s + ERROR], [c - ERROR, c + ERROR]])
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Independent double evaluation. Its error is far below a nanometre.
    fn real(r: f64, angle: f64, d: f64) -> f64 {
        let a = angle.to_radians();
        let (t, j) = (r * a.cos(), r * (1. - a.sin()));
        if d > t {
            j + (d - t) / a.tan()
        } else {
            r - (r * r - d * d).max(0.).sqrt()
        }
    }

    #[test]
    fn cone_bounds_enclose_the_profile_around_the_join() {
        for angle in [0.5, 1., 4.18, 10., 30., 44.9] {
            for r in [0.25, 1., 3.175] {
                let units = exact(r).unwrap();
                let flute = exact(20.).unwrap();
                let cone = Cone::new(angle, units, flute).unwrap();
                let cutter = Cutter {
                    radius: units,
                    sphere: Some(units),
                    rim: [0; 2],
                    shape: Shape::Taper(cone),
                };
                let join = (r * 1e6 * angle.to_radians().cos()) as i128;
                let wide = (0..2000).map(|i| i * 1000);
                let close = join - 2000..join + 2000;
                for d in wide.chain(close) {
                    let v = real(r * 1e6, angle, d as f64);
                    let (lo, hi) = (cutter.lower(d) as f64, cutter.upper(d) as f64);
                    // A short cone over a small angle gains height quickly.
                    let room = 6. + 4. / angle.to_radians().tan();
                    assert!(lo <= v + 1e-3 && v <= hi + 1e-3, "{angle} {r} {d}");
                    let near_rim = (d as f64) > 0.999 * r * 1e6 && d <= join;
                    assert!(near_rim || hi - lo <= room, "{angle} {r} {d} {lo} {hi}");
                }
            }
        }
    }

    #[test]
    fn a_short_cone_holds_nothing_beyond_its_rim() {
        let units = exact(1.).unwrap();
        let cone = Cone::new(44., units, exact(0.35).unwrap()).unwrap();
        let cutter = Cutter {
            radius: units,
            sphere: Some(units),
            rim: [0; 2],
            shape: Shape::Taper(cone),
        };
        // The outer radius is 0.762466 mm.
        let holds = |d: f64| {
            let d = exact(d).unwrap();
            let h = exact(0.404).unwrap();
            cutter.holds(Wide::product(d, d).unwrap(), h, 1).unwrap()
        };
        assert!(holds(0.75) && holds(0.762));
        assert!(!holds(0.763) && !holds(0.8));
    }

    #[test]
    fn trigonometric_bounds_are_tight() {
        for i in 1..450 {
            let a = f64::from(i) / 10.;
            let [s, c] = sin_cos(a).unwrap();
            let unit = (1_u64 << BITS) as f64;
            for (range, v) in [(s, a.to_radians().sin()), (c, a.to_radians().cos())] {
                assert!((range[0] as f64 / unit - v).abs() < 1e-14);
                assert_eq!(range[1] - range[0], 2048);
            }
        }
    }
}
