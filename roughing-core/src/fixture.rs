//! Whole-assembly checks for vertical planning access and final rounded
//! machine motions. Each report owns its setup and its first-hit masks.
use crate::{
    cutter::{Tool, BALL, DRILL, FLAT, TAPER, VBIT},
    stock::js_length as hypot,
};
use std::cell::RefCell;

const EPS: f64 = 1e-8;
type XY = [f64; 2];
type Point = [f64; 3];

// Host writes ten f64 values per validated fixture. Use the original JS
// sine and cosine to preserve tangencies after rotation into local space.
#[repr(C)]
#[derive(Clone, Copy, Default)]
struct Fixture {
    x: f64,
    y: f64,
    z: f64,
    height: f64,
    clearance: f64,
    cos: f64,
    sin: f64,
    w: f64,
    d: f64,
    cylinder_radius: f64,
}
impl Fixture {
    fn local(&self, x: f64, y: f64) -> XY {
        let (x, y) = (x - self.x, y - self.y);
        [self.cos * x + self.sin * y, -self.sin * x + self.cos * y]
    }
    // Planning asks for signed inside distance. The final swept test
    // measures distance to the full closed footprint instead.
    fn distance(&self, p: XY, signed: bool) -> f64 {
        if self.cylinder_radius >= 0. {
            let d = hypot(p[0], p[1]) - self.cylinder_radius;
            return if signed { d } else { d.max(0.) };
        }
        let (x, y) = (p[0].abs() - self.w, p[1].abs() - self.d);
        let d = hypot(x.max(0.), y.max(0.));
        if signed {
            d + 0f64.min(x.max(y))
        } else {
            d
        }
    }
    fn span(&self, a: XY, b: XY) -> f64 {
        let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
        let q = dx * dx + dy * dy;
        let distance = |x: f64, y: f64| {
            let (x, y) = (x - a[0], y - a[1]);
            let t = if q == 0. {
                0.
            } else {
                ((x * dx + y * dy) / q).clamp(0., 1.)
            };
            hypot(x - t * dx, y - t * dy)
        };
        if self.cylinder_radius >= 0. {
            return (distance(0., 0.) - self.cylinder_radius).max(0.);
        }
        let (mut lo, mut hi) = (0f64, 1f64);
        for (p, delta, half) in [(a[0], dx, self.w), (a[1], dy, self.d)] {
            if delta.abs() < 1e-20 {
                if p.abs() > half {
                    lo = 2.;
                    break;
                }
            } else {
                let (l, h) = ((-half - p) / delta, (half - p) / delta);
                lo = lo.max(l.min(h));
                hi = hi.min(l.max(h));
            }
        }
        if lo <= hi {
            return 0.;
        }
        let mut best = self.distance(a, false).min(self.distance(b, false));
        for x in [-self.w, self.w] {
            for y in [-self.d, self.d] {
                best = best.min(distance(x, y));
            }
        }
        best
    }

    // A multi-axis rapid may travel along the sides of the bounding box.
    // Rotating all four corners bounds that entire box in fixture space.
    fn rapid_distance(&self, a: Point, b: Point) -> f64 {
        let mut min = [f64::INFINITY; 2];
        let mut max = [f64::NEG_INFINITY; 2];
        for x in [a[0], b[0]] {
            for y in [a[1], b[1]] {
                let p = self.local(x, y);
                for i in 0..2 {
                    min[i] = min[i].min(p[i]);
                    max[i] = max[i].max(p[i]);
                }
            }
        }
        let gap = |i: usize, half: f64| 0f64.max(min[i] - half).max(-half - max[i]);
        if self.cylinder_radius >= 0. {
            (hypot(gap(0, 0.), gap(1, 0.)) - self.cylinder_radius).max(0.)
        } else {
            hypot(gap(0, self.w), gap(1, self.d))
        }
    }
}

#[derive(Clone, Copy)]
struct Part {
    low: f64,
    high: f64,
    radius: f64,
}
struct Assembly {
    profile: Tool,
    parts: [Part; 3],
    count: usize,
    seen: [u8; 64],
}
impl Assembly {
    #[inline]
    fn radius(&self, i: usize, z: f64) -> f64 {
        let part = self.parts[i];
        if i != 0 {
            return part.radius;
        }
        let p = &self.profile;
        let z = part.low.max(part.high.min(z));
        let spherical = || (2. * p.tip * z - z * z).max(0.).sqrt();
        match p.kind {
            BALL => {
                if z >= p.tip {
                    p.tip
                } else {
                    spherical()
                }
            }
            TAPER => {
                if z <= p.join_z {
                    spherical()
                } else {
                    p.tangent + (z - p.join_z) * p.slope
                }
            }
            VBIT => p.radius.min(p.tip + z.max(0.) * p.slope),
            DRILL if p.drill_length > 0. => (z / p.drill_length * p.radius).min(p.radius).max(0.),
            FLAT | DRILL => p.radius,
            _ => unreachable!(),
        }
    }
    fn column_radius(&self, f: &Fixture, z: f64, safe: f64, guard: f64, extra: f64) -> Option<f64> {
        // Keep the host's addition order, including independent Z padding.
        let high = f.z + f.height + f.clearance + guard + extra;
        let low = f.z - f.clearance - guard - extra;
        let mut radius = f64::NEG_INFINITY;
        for i in 0..self.count {
            let c = self.parts[i];
            if z + c.low > high || safe + c.high < low {
                continue;
            }
            radius = radius.max(self.radius(i, high - z));
        }
        if radius == f64::NEG_INFINITY {
            None
        } else {
            Some(radius)
        }
    }

    fn hit(
        &self,
        i: usize,
        f: &Fixture,
        a: Point,
        b: Point,
        margin: f64,
        rapid: bool,
    ) -> Option<[f64; 2]> {
        let c = self.parts[i];
        let (low, high) = (f.z - margin, f.z + f.height + margin);
        let (zmin, zmax) = (a[2].min(b[2]), a[2].max(b[2]));
        if rapid {
            if zmin + c.low > high + EPS || zmax + c.high < low - EPS {
                return None;
            }
            let gap = f.rapid_distance(a, b) - self.radius(i, high - zmin) - margin;
            return if gap > EPS { None } else { Some([-1., gap]) };
        }
        let dz = b[2] - a[2];
        let (mut lo, mut hi) = (0f64, 1f64);
        if dz.abs() < 1e-20 {
            if a[2] + c.high < low - EPS || a[2] + c.low > high + EPS {
                return None;
            }
        } else {
            let (l, h) = ((low - c.high - a[2]) / dz, (high - c.low - a[2]) / dz);
            lo = lo.max(l.min(h));
            hi = hi.min(l.max(h));
            if lo > hi + 1e-14 {
                return None;
            }
        }
        lo = lo.clamp(0., 1.);
        hi = hi.clamp(0., 1.);
        let (start, end) = (f.local(a[0], a[1]), f.local(b[0], b[1]));
        let at = |t: f64| {
            [
                start[0] + (end[0] - start[0]) * t,
                start[1] + (end[1] - start[1]) * t,
            ]
        };
        if f.span(at(lo), at(hi)) > c.radius + margin + EPS {
            return None;
        }
        let radius = |t: f64| self.radius(i, high - a[2] - dz * t);
        let gap = |t: f64| f.distance(at(t), false) - radius(t) - margin;
        // Retain the reference search interval and order at equal minima.
        // A positive sampled gap alone cannot prove a grazing pass is clear.
        let (mut left, mut right) = (lo, hi);
        for _ in 0..64 {
            if right - left <= 1e-14 {
                break;
            }
            let (x, y) = (left + (right - left) / 3., right - (right - left) / 3.);
            if gap(x) <= gap(y) {
                right = y;
            } else {
                left = x;
            }
        }
        let mut t = lo;
        for next in [hi, (left + right) / 2.] {
            if gap(next) < gap(t) {
                t = next;
            }
        }
        let g = gap(t);
        if g > EPS && f.span(at(left), at(right)) - radius(left).max(radius(right)) - margin > EPS {
            return None;
        }
        Some([t, g])
    }
}

struct Setup {
    fixtures: Vec<Fixture>,
    tools: Vec<Assembly>,
    hits: Vec<[f64; 4]>,
}
thread_local! {static SETUP:RefCell<Option<Setup>>=const{RefCell::new(None)};}
fn with_setup<T>(f: impl FnOnce(&mut Setup) -> T) -> T {
    SETUP.with(|s| f(s.borrow_mut().as_mut().unwrap()))
}

#[no_mangle]
pub extern "C" fn fixture_init(n: usize) -> usize {
    if n == 0 || n > 64 {
        return 0;
    }
    let mut setup = Setup {
        fixtures: vec![Fixture::default(); n],
        tools: Vec::new(),
        hits: Vec::with_capacity(n * 3),
    };
    let ptr = setup.fixtures.as_mut_ptr() as usize;
    SETUP.with(|s| *s.borrow_mut() = Some(setup));
    ptr
}

#[no_mangle]
pub extern "C" fn fixture_tool(
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    drill_length: f64,
    flute: f64,
    count: usize,
    b0: f64,
    b1: f64,
    br: f64,
    c0: f64,
    c1: f64,
    cr: f64,
) -> usize {
    with_setup(|setup| {
        assert!((1..=3).contains(&count));
        let profile = Tool {
            kind,
            radius,
            tip,
            tangent,
            join_z,
            slope,
            drill_length,
        };
        let parts = [
            Part {
                low: 0.,
                high: flute,
                radius,
            },
            Part {
                low: b0,
                high: b1,
                radius: br,
            },
            Part {
                low: c0,
                high: c1,
                radius: cr,
            },
        ];
        let id = setup.tools.len();
        setup.tools.push(Assembly {
            profile,
            parts,
            count,
            seen: [0; 64],
        });
        id
    })
}

#[no_mangle]
pub extern "C" fn fixture_clearance(x: f64, y: f64, z: f64, safe: f64, guard: f64) -> f64 {
    with_setup(|setup| {
        let mut distance = f64::INFINITY;
        for f in &setup.fixtures {
            if let Some(r) = setup.tools[0].column_radius(f, z, safe, guard, 0.) {
                distance = distance.min(f.distance(f.local(x, y), true) - r - f.clearance - guard);
            }
        }
        distance
    })
}

#[no_mangle]
pub extern "C" fn fixture_vertical(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    z: f64,
    safe: f64,
    guard: f64,
    extra: f64,
) -> bool {
    with_setup(|setup| {
        for f in &setup.fixtures {
            if let Some(r) = setup.tools[0].column_radius(f, z, safe, guard, extra) {
                if f.span(f.local(ax, ay), f.local(bx, by)) <= r + f.clearance + guard + extra {
                    return false;
                }
            }
        }
        true
    })
}

// In report mode each fixture-component pair contributes its first hit
// per operation. Planning checks are stateless and can stop on the first hit.
#[no_mangle]
pub extern "C" fn fixture_segment(
    tool: usize,
    ax: f64,
    ay: f64,
    az: f64,
    bx: f64,
    by: f64,
    bz: f64,
    padding: f64,
    extra: f64,
    rapid: bool,
    arc: bool,
    report: bool,
) -> usize {
    with_setup(|setup| {
        let (a, b) = ([ax, ay, az], [bx, by, bz]);
        let rapid = rapid && (0..3).filter(|&i| (a[i] - b[i]).abs() > EPS).count() > 1;
        let assembly = &mut setup.tools[tool];
        setup.hits.clear();
        for (j, f) in setup.fixtures.iter().enumerate() {
            let margin = f.clearance + padding + extra + if arc { 0.0011 } else { 0. };
            for i in 0..assembly.count {
                if report && assembly.seen[j] & (1 << i) != 0 {
                    continue;
                }
                if let Some([fraction, gap]) = assembly.hit(i, f, a, b, margin, rapid) {
                    if !report {
                        return 1;
                    }
                    assembly.seen[j] |= 1 << i;
                    setup.hits.push([j as f64, i as f64, fraction, gap]);
                }
            }
        }
        setup.hits.len()
    })
}

#[no_mangle]
pub extern "C" fn fixture_hits() -> usize {
    with_setup(|setup| setup.hits.as_ptr() as usize)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn thin_box_and_cylinder_contact() {
        let f = Fixture {
            w: 0.0005,
            d: 0.0005,
            cylinder_radius: -1.,
            ..Default::default()
        };
        assert_eq!(f.span([-1000., 0.], [1000., 0.]), 0.);
        assert_eq!(f.span([-1000., 1.], [1000., 1.]), 0.9995);
        let cylinder = Fixture {
            cylinder_radius: 1.,
            ..Default::default()
        };
        assert_eq!(cylinder.span([1., 0.], [1., 0.]), 0.);
    }
    #[test]
    fn repeated_queries_do_not_hide_the_first_report_hit() {
        assert!(fixture_init(65) == 0);
        assert!(fixture_init(1) != 0);
        with_setup(|s| {
            s.fixtures[0] = Fixture {
                cos: 1.,
                height: 2.,
                cylinder_radius: 1.,
                ..Default::default()
            }
        });
        let id = fixture_tool(FLAT, 1., 1., 0., 0., 0., 0., 2., 1, 0., 0., 0., 0., 0., 0.);
        let hit =
            |report| fixture_segment(id, -9., 2., 0., 9., 2., 0., 0., 0., false, false, report);
        assert_eq!(hit(false), 1);
        assert_eq!(hit(false), 1);
        assert_eq!(hit(true), 1);
        assert_eq!(hit(true), 0);
        assert_eq!(hit(false), 1);
    }
}
