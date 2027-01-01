//! Compare both original and compensated segments. Checking only vertices
//! would miss a folding leg, crossing or neck inside a long chord.
use super::*;

struct Segment {
    a: Point,
    b: Point,
    id: usize,
    index: usize,
    cut: bool,
    lo: Point,
    hi: Point,
}

fn point_distance(q: Point, a: Point, b: Point) -> f64 {
    let x = b[0] - a[0];
    let y = b[1] - a[1];
    let t = (((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y)).clamp(0., 1.);
    distance([q[0] - a[0] - t * x, q[1] - a[1] - t * y], [0., 0.])
}

fn gap(s: &Segment, t: &Segment) -> f64 {
    let (a, b, c, d) = (s.a, s.b, t.a, t.b);
    if cross(a, b, c) * cross(a, b, d) < 0. && cross(c, d, a) * cross(c, d, b) < 0. {
        return 0.;
    }
    point_distance(a, c, d)
        .min(point_distance(b, c, d))
        .min(point_distance(c, a, b))
        .min(point_distance(d, a, b))
}

pub(super) fn verify(chains: &[Chain], d: &Dimensions, cancelled: &dyn Fn() -> bool) -> Plan<()> {
    let guard = 0.003;
    let extent = d.offset.max(d.radius) + guard;
    let mut segments = Vec::new();
    for (id, chain) in chains.iter().enumerate() {
        for (row, cut) in [(&chain.source, false), (&chain.xy, true)] {
            for (index, pair) in row.windows(2).enumerate() {
                let (a, b) = (pair[0], pair[1]);
                let lo = std::array::from_fn(|k| a[k].min(b[k]));
                let hi = std::array::from_fn(|k| a[k].max(b[k]));
                segments.push(Segment {
                    a,
                    b,
                    id,
                    index,
                    cut,
                    lo,
                    hi,
                });
            }
        }
    }
    segments.sort_by(|s, t| {
        s.lo[0]
            .partial_cmp(&t.lo[0])
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    let mut budget = 20_000_000;
    for (i, s) in segments.iter().enumerate() {
        if i % 128 == 0 {
            check(cancelled)?;
        }
        for t in &segments[i + 1..] {
            if t.lo[0] > s.hi[0] + extent {
                break;
            }
            budget -= 1;
            if budget < 0 {
                return Err(SIZE.into());
            }
            if budget % 4096 == 0 {
                check(cancelled)?;
            }
            if s.lo[1] > t.hi[1] + extent || t.lo[1] > s.hi[1] + extent {
                continue;
            }
            if s.cut == t.cut {
                if t.lo[0] > s.hi[0] || s.lo[1] > t.hi[1] || t.lo[1] > s.hi[1] {
                    continue;
                }
                let delta = t.index.abs_diff(s.index);
                let chain = &chains[s.id];
                let len = if s.cut {
                    chain.xy.len()
                } else {
                    chain.source.len()
                };
                if s.id == t.id && (delta == 1 || chain.closed && delta == len - 2) {
                    continue;
                }
                if gap(s, t) < 1e-9 {
                    return Err(OFFSET.into());
                }
            } else {
                let min_gap = if s.id == t.id {
                    (d.offset - guard).max(0.)
                } else {
                    d.radius + guard
                };
                if min_gap > 0. && gap(s, t) < min_gap {
                    return Err(OFFSET.into());
                }
            }
        }
    }
    Ok(())
}
