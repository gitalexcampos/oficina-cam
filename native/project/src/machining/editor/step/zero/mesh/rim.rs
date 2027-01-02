//! P17. Port of boreRim and outsideRim for the origin picker only.
use super::{key, triangle, Candidate, Key, Point, Triangle, Value, RADIAL};
use std::collections::{HashMap, HashSet};

fn cross(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

fn same_xy(a: Point, b: Point) -> bool {
    a[0] == b[0] && a[1] == b[1]
}

#[derive(Clone, Copy)]
struct Lip {
    a: Point,
    b: Point,
    face: usize,
}

struct HalfEdge {
    face: usize,
    start: Key,
    opposite: Point,
}

type Edges = HashMap<[Key; 2], Vec<HalfEdge>>;

fn edge(a: Point, b: Point) -> [Key; 2] {
    let (a, b) = (key(a), key(b));
    if a < b {
        [a, b]
    } else {
        [b, a]
    }
}

fn pair(edges: &Edges, a: Point, b: Point) -> Option<&[HalfEdge]> {
    let pair = edges.get(&edge(a, b))?;
    (pair.len() == 2 && pair[0].start != pair[1].start).then_some(pair)
}

fn across(edges: &Edges, a: Point, b: Point, face: usize) -> Option<&HalfEdge> {
    pair(edges, a, b)?.iter().find(|part| part.face != face)
}

fn outside(t: &Triangle, rim: &[Lip]) -> bool {
    if rim
        .iter()
        .any(|e| t.iter().all(|&p| cross(e.a, e.b, p) >= 0.))
    {
        return true;
    }
    (0..3).any(|i| {
        let (a, b) = (t[i], t[(i + 1) % 3]);
        let sign = cross(a, b, t[(i + 2) % 3]);
        sign != 0. && rim.iter().all(|e| sign.signum() * cross(a, b, e.a) <= 0.)
    })
}

fn closed(rim: &[Lip], center: Point) -> Option<()> {
    let next: HashMap<_, _> = rim.iter().map(|e| (key(e.a), e)).collect();
    let ends: HashSet<_> = rim.iter().map(|e| key(e.b)).collect();
    if next.len() != rim.len() || ends.len() != rim.len() {
        return None;
    }
    let mut angle = 0.;
    for &Lip { a, b, .. } in rim {
        if cross(a, b, next.get(&key(b))?.b) >= 0. {
            return None;
        }
        let dot = (a[0] - center[0]) * (b[0] - center[0]) + (a[1] - center[1]) * (b[1] - center[1]);
        let turn = (-cross(a, b, center)).atan2(dot);
        if turn > std::f64::consts::FRAC_PI_8 + 1e-5 {
            return None;
        }
        angle += turn;
    }
    ((angle - std::f64::consts::TAU).abs() <= 1e-7).then_some(())
}

// A single wall must have both triangular halves and a paired lower edge.
fn wall(edges: &Edges, Lip { a, b, face }: Lip) -> Option<(f64, bool)> {
    let first = across(edges, a, b, face)?;
    let c = first.opposite;
    if c[2] >= 0. || (!same_xy(c, a) && !same_xy(c, b)) {
        return None;
    }
    let opposite = if same_xy(c, a) { b } else { a };
    let second = across(edges, c, opposite, first.face)?;
    let d = second.opposite;
    if d[2] != c[2] || !same_xy(d, opposite) {
        return None;
    }
    pair(edges, a, if same_xy(c, a) { c } else { d })?;
    let base = across(edges, c, d, second.face)?.opposite;
    let side = cross(a, b, base);
    (base[2] == c[2] && side != 0.).then_some((c[2], side > 0.))
}

pub(super) fn verify(rows: &[Value], hole: &Candidate, tests: &mut i64) -> Option<()> {
    let on_rim = |v: Point| {
        let r = (v[0] - hole.center[0]).hypot(v[1] - hole.center[1]);
        v[2] == 0. && (r - hole.radius).abs() <= RADIAL
    };
    let mut edges = Edges::new();
    let mut rim = Vec::new();
    let mut nearby = Vec::new();
    for &face in &hole.faces {
        let t = triangle(rows.get(face)?)?;
        nearby.push(t);
        let top = t.iter().all(|p| p[2] == 0.);
        for j in 0..3 {
            let (a, b, c) = (t[j], t[(j + 1) % 3], t[(j + 2) % 3]);
            edges.entry(edge(a, b)).or_default().push(HalfEdge {
                face,
                start: key(a),
                opposite: c,
            });
            if top && on_rim(a) && on_rim(b) {
                if cross(a, b, c) <= 0. || cross(a, b, hole.center) >= 0. {
                    return None;
                }
                rim.push(Lip { a, b, face });
            }
        }
    }
    if rim.len() < 16 {
        return None;
    }
    *tests -= rim.len() as i64 * nearby.len() as i64;
    if *tests < 0 {
        return None;
    }
    closed(&rim, hole.center)?;
    let (bottom, through) = wall(&edges, rim[0])?;
    for &lip in &rim[1..] {
        if wall(&edges, lip)? != (bottom, through) {
            return None;
        }
    }
    let mut floor_area = 0.;
    for t in nearby {
        if outside(&t, &rim) {
            continue;
        }
        if through || t.iter().any(|v| v[2] > bottom) {
            return None;
        }
        if t.iter().all(|v| v[2] < bottom) {
            continue;
        }
        for (i, &v) in t.iter().enumerate() {
            if v[2] != bottom || rim.iter().any(|e| cross(e.a, e.b, v) > 0.) {
                return None;
            }
            pair(&edges, v, t[(i + 1) % 3])?;
        }
        let area = cross(t[0], t[1], t[2]);
        if area <= 0. {
            return None;
        }
        floor_area += area;
    }
    let signed_area = rim
        .iter()
        .map(|e| cross(e.a, e.b, hole.center))
        .sum::<f64>();
    (through || (floor_area + signed_area).abs() <= hole.radius * hole.radius * 1e-8).then_some(())
}
