//! P24 lot 1. Called exclusively from an unconditional error return. The
//! witness describes JS polygon semantics, never nominal clearance or motion.
//! No path, tool authorization, distance or success outcome leaves this module.
use super::{circle, Point, Source, BUDGET, UNSUPPORTED};

const INVASION: &str =
    "O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.";

// Exact fixed-point arithmetic for the diagnostic only. Based on the isolated
// P24 prototype (p24-258d0364/ORIGEM.sha256). Seven limbs cover the square of
// a 203-bit determinant. A carry beyond them discards the entire explanation.
const N: usize = 7;
pub(super) type Vertex = [i128; 2];

#[derive(Clone, Copy)]
pub(super) struct Integer {
    negative: bool,
    limbs: [u64; N],
}

impl Integer {
    pub(super) fn from(v: i128) -> Self {
        let mag = v.unsigned_abs();
        let mut limbs = [0; N];
        limbs[0] = mag as u64;
        limbs[1] = (mag >> 64) as u64;
        Self {
            negative: v < 0,
            limbs,
        }
    }

    pub(super) fn sign(self) -> i8 {
        if self.limbs == [0; N] {
            0
        } else if self.negative {
            -1
        } else {
            1
        }
    }

    pub(super) fn magnitude_lt(self, other: Self) -> bool {
        self.limbs.iter().rev().lt(other.limbs.iter().rev())
    }

    fn add(self, other: Self) -> Option<Self> {
        let mut limbs = [0; N];
        if self.negative == other.negative {
            let mut carry = 0u128;
            for (i, output) in limbs.iter_mut().enumerate() {
                carry += u128::from(self.limbs[i]) + u128::from(other.limbs[i]);
                *output = carry as u64;
                carry >>= 64;
            }
            return (carry == 0).then_some(Self {
                negative: self.negative,
                limbs,
            });
        }
        let (big, small) = if self.magnitude_lt(other) {
            (other, self)
        } else {
            (self, other)
        };
        let mut borrow = false;
        for (i, output) in limbs.iter_mut().enumerate() {
            let (v, first) = big.limbs[i].overflowing_sub(small.limbs[i]);
            let (w, second) = v.overflowing_sub(u64::from(borrow));
            *output = w;
            borrow = first || second;
        }
        (!borrow).then_some(Self {
            negative: big.negative && limbs != [0; N],
            limbs,
        })
    }

    pub(super) fn mul(self, other: Self) -> Option<Self> {
        let mut limbs = [0u64; N];
        for (i, &a) in self.limbs.iter().enumerate() {
            if a == 0 {
                continue;
            }
            let mut carry = 0u128;
            for (j, &b) in other.limbs.iter().enumerate() {
                if i + j >= N {
                    if b != 0 || carry != 0 {
                        return None;
                    }
                    continue;
                }
                // (2^64-1)^2 + 2*(2^64-1) fits exactly in u128.
                carry += u128::from(a) * u128::from(b) + u128::from(limbs[i + j]);
                limbs[i + j] = carry as u64;
                carry >>= 64;
            }
            if carry != 0 {
                return None;
            }
        }
        Some(Self {
            negative: self.negative != other.negative,
            limbs,
        })
    }
}

fn scaled(x: f64) -> Option<i128> {
    let v = x * (1u128 << 72) as f64;
    (v.abs() < (1u128 << 100) as f64 && v.fract() == 0.).then(|| v as i128)
}

// Each input coordinate is below 2^100 in magnitude. Differences and their
// negations fit in i128. All products use the checked, wider representation.
pub(super) fn delta(a: Vertex, b: Vertex) -> Vertex {
    [a[0] - b[0], a[1] - b[1]]
}

pub(super) fn dot(a: Vertex, b: Vertex) -> Option<Integer> {
    Integer::from(a[0])
        .mul(Integer::from(b[0]))?
        .add(Integer::from(a[1]).mul(Integer::from(b[1]))?)
}

pub(super) fn cross(a: Vertex, b: Vertex) -> Option<Integer> {
    dot(a, [b[1], -b[0]])
}

fn inside(q: Vertex, ring: &[Vertex]) -> Option<bool> {
    let mut hit = false;
    for edge in ring.windows(2) {
        let (a, b) = (edge[0], edge[1]);
        if (a[1] > q[1]) != (b[1] > q[1]) {
            let sign = cross(delta(b, a), delta(q, a))?.sign();
            if (b[1] > a[1] && sign > 0) || (b[1] < a[1] && sign < 0) {
                hit = !hit;
            }
        }
    }
    Some(hit)
}

fn point_near(a: Vertex, b: Vertex, q: Vertex, squared: Integer) -> Option<bool> {
    let (u, w) = (delta(b, a), delta(q, a));
    let t = dot(w, u)?;
    if t.sign() <= 0 {
        return Some(dot(w, w)?.magnitude_lt(squared));
    }
    let length = dot(u, u)?;
    if !t.magnitude_lt(length) {
        let v = delta(q, b);
        return Some(dot(v, v)?.magnitude_lt(squared));
    }
    let area = cross(u, w)?;
    Some(area.mul(area)?.magnitude_lt(squared.mul(length)?))
}

fn near(a: Vertex, b: Vertex, c: Vertex, d: Vertex, limit: i128, squared: Integer) -> Option<bool> {
    if (0..2).any(|k| {
        a[k].min(b[k]) - c[k].max(d[k]) >= limit || c[k].min(d[k]) - a[k].max(b[k]) >= limit
    }) {
        return Some(false);
    }
    let straddles = |a, b, c, d| -> Option<bool> {
        let u = delta(b, a);
        Some(cross(u, delta(c, a))?.sign() * cross(u, delta(d, a))?.sign() < 0)
    };
    Some(
        (straddles(a, b, c, d)? && straddles(c, d, a, b)?)
            || point_near(a, b, c, squared)?
            || point_near(a, b, d, squared)?
            || point_near(c, d, a, squared)?
            || point_near(c, d, b, squared)?,
    )
}

#[derive(PartialEq, Debug)]
enum Cause {
    Inclusion,
    Distance,
}

#[derive(PartialEq, Debug)]
struct Witness {
    source: usize,
    neighbor: usize,
    edge: usize,
    cause: Cause,
}

struct Ring {
    vertices: Vec<Vertex>,
    min: Point,
    max: Point,
}

impl Ring {
    fn read(points: &[Point]) -> Option<Self> {
        if points.len() < 4 || points.first() != points.last() {
            return None;
        }
        let mut min = points[0];
        let mut max = min;
        let mut vertices = Vec::with_capacity(points.len());
        for p in points {
            vertices.push([scaled(p[0])?, scaled(p[1])?]);
            for k in 0..2 {
                min[k] = min[k].min(p[k]);
                max[k] = max[k].max(p[k]);
            }
        }
        Some(Self { vertices, min, max })
    }
}

// Both sources in selection order, before reversal, for the rejected pass
// only. An arithmetic failure must not fall through to a later witness.
fn first(
    sources: &[Source],
    compensation: f64,
    clearance: f64,
    budget: usize,
    cancelled: &dyn Fn() -> bool,
) -> Result<Option<Witness>, ()> {
    let [left, right] = sources else {
        return Err(());
    };
    let limit = scaled(clearance).filter(|&v| v > 0).ok_or(())?;
    let squared = Integer::from(limit).mul(Integer::from(limit)).ok_or(())?;
    let mut remaining = budget;
    for (source, (own, other)) in [(left, right), (right, left)].into_iter().enumerate() {
        // circle() bounds the number of vertices and uses the same arithmetic
        // as the producer. Its errors cannot replace the original refusal.
        let row = circle(own.center, own.radius + (compensation + 0.004)).map_err(|_| ())?;
        let pairs = row.len().checked_mul(other.target.len()).ok_or(())?;
        remaining = remaining
            .checked_sub(pairs.checked_mul(3).ok_or(())?)
            .ok_or(())?;
        let x = Ring::read(&row).ok_or(())?;
        let w = Ring::read(&other.target).ok_or(())?;
        // checkProfileNeighbors uses binary64 bounds before querying chords.
        if (0..2).any(|k| x.min[k] > w.max[k] + clearance || x.max[k] < w.min[k] - clearance) {
            continue;
        }
        for (edge, pair) in x.vertices.windows(2).enumerate() {
            if cancelled() {
                return Err(());
            }
            let found = |cause| {
                Some(Witness {
                    source,
                    neighbor: 1 - source,
                    edge,
                    cause,
                })
            };
            let (a, b) = (pair[0], pair[1]);
            if inside(a, &w.vertices).ok_or(())? || inside(b, &w.vertices).ok_or(())? {
                return Ok(found(Cause::Inclusion));
            }
            for n in w.vertices.windows(2) {
                if near(a, b, n[0], n[1], limit, squared).ok_or(())? {
                    return Ok(found(Cause::Distance));
                }
            }
        }
    }
    Ok(None)
}

#[derive(Debug, PartialEq)]
/// A diagnosis that did not finish is not the absence of an invasion.
pub(super) enum Verdict {
    Clear,
    Refused(String),
}

pub(super) fn refusal(
    sources: &[Source],
    compensation: f64,
    cutter: f64,
    cancelled: &dyn Fn() -> bool,
) -> Verdict {
    let stopped = std::cell::Cell::new(false);
    let stop = || {
        stopped.set(stopped.get() || cancelled());
        stopped.get()
    };
    let witness = first(sources, compensation, cutter + 0.0015, BUDGET, &stop);
    let why = if stop() {
        "cancelled"
    } else {
        match witness {
            Ok(None) => return Verdict::Clear,
            Ok(Some(_)) => INVASION,
            Err(()) => UNSUPPORTED,
        }
    };
    Verdict::Refused(why.into())
}

#[cfg(all(test, not(target_arch = "wasm32")))]
mod tests {
    use super::super::{sources, Options};
    use super::*;
    use serde_json::{json, Value};

    #[test]
    fn first_cause_from_the_rust_rings_in_selection_order() {
        let js = r#"
            import {cases} from './tests/parity/f5/profile-extra.mjs';
            import {readFileSync} from 'node:fs';
            const path='docs/migracao-rust/inventario/fe9df17/F5-PARES-DADOS.json';
            const rows=JSON.parse(readFileSync(path)).observations;
            const all=cases();
            console.log(JSON.stringify(rows.map(({id,first})=>({id,first,input:all.find(c=>c.id===id).input}))));
        "#;
        let out = std::process::Command::new("node")
            .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
            .args(["--input-type=module", "-e", js])
            .output()
            .unwrap();
        assert!(out.status.success());
        let cases: Vec<Value> = serde_json::from_slice(&out.stdout).unwrap();
        assert_eq!(cases.len(), 19);
        let mut found = 0;
        for row in cases {
            let input = &row["input"];
            let o = Options::new(input, &json!({"stockTop":0,"bottom":-3}), 0.).unwrap();
            let profiles = sources(input, &o).unwrap();
            let compensation = o.radius + input["p"]["allowance"].as_f64().unwrap() + o.offsets[0];
            let witness = first(&profiles, compensation, o.radius + 0.0015, BUDGET, &|| {
                false
            })
            .unwrap();
            let expected = &row["first"];
            let wanted = expected["source"].as_u64().map(|i| {
                found += 1;
                Witness {
                    source: i as usize,
                    neighbor: 1 - i as usize,
                    edge: expected["edge"].as_u64().unwrap() as usize,
                    cause: if expected["gap"] == -1 {
                        Cause::Inclusion
                    } else {
                        Cause::Distance
                    },
                }
            });
            assert_eq!(witness, wanted, "{}", row["id"]);
        }
        assert_eq!(found, 9);
    }

    fn profile(x: f64, r: f64) -> Source {
        let center = [x, 20.];
        let target = circle(center, r).unwrap();
        Source {
            center,
            radius: r,
            original: target.clone(),
            target,
        }
    }

    #[test]
    fn fallbacks_and_cancellation_never_create_a_success() {
        let refused = |why: &str| Verdict::Refused(why.into());
        let generic = |p: &[Source]| {
            assert_eq!(refusal(p, 1., 1., &|| false), refused(UNSUPPORTED));
        };
        generic(&[profile(20., 4.), profile(27., 4.), profile(34., 4.)]);
        let mut pair = [profile(20., 4.), profile(27., 4.)];
        assert!(first(&pair, 1., 1.0015, 4, &|| false).is_err());
        assert_eq!(refusal(&pair, 1., 1., &|| true), refused("cancelled"));
        assert_eq!(refusal(&pair, 1., 1., &|| false), refused(INVASION));
        pair[1].target[1][0] = f64::MIN_POSITIVE;
        generic(&pair);
        pair[1].target[1][0] = f64::MAX;
        generic(&pair);
        generic(&[profile(20., 2000.), profile(27., 2000.)]);
        // The budget ends at the second direction of a pair without invasion.
        let far = |y: f64| {
            let mut wide = profile(70., 61.);
            wide.center[1] = y;
            wide.target = circle(wide.center, 61.).unwrap();
            wide
        };
        generic(&[far(70.), far(194.0054)]);
        let clear = [profile(20., 4.), profile(40., 4.)];
        assert_eq!(refusal(&clear, 1., 1., &|| false), Verdict::Clear);
        let huge = Integer {
            negative: false,
            limbs: [u64::MAX; N],
        };
        assert!(huge.mul(huge).is_none() && huge.add(huge).is_none());
    }

    #[test]
    fn exact_equality_is_not_a_polygon_violation() {
        let q = Integer::from(4);
        assert!(!near([0, 0], [4, 0], [1, 2], [3, 2], 2, q).unwrap());
        assert!(near([0, 0], [4, 0], [1, 1], [3, 2], 2, q).unwrap());
        assert!(near([0, 0], [4, 0], [1, -3], [2, 3], 2, q).unwrap());
        assert!(!point_near([0, 0], [4, 0], [2, 2], q).unwrap());
    }
}
