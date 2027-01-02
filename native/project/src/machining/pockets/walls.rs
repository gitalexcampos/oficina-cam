//! pocket-walls.js: the chains of the opening moved by the radius, apart from
//! the grid which finds the contours. A missing stretch replaces the first
//! offset, and the coverage counts what is still missing at the end.
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::{acos, atan2};
use crate::machining::refine::Level;
use std::collections::HashMap;

const COMPLEX: &str = "Fronteira da seleção muito complexa. Reduza a região.";

/// A vertex with its identity. Two equal places are still different vertices.
type Spot = (Point, u32);
pub(super) type Chain = Vec<Spot>;

fn gap(a: Point, b: Point) -> f64 {
    length(a[0] - b[0], a[1] - b[1])
}

fn middle(a: Point, b: Point) -> Point {
    [(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.]
}

fn sagitta(tolerance: f64) -> f64 {
    0.004_f64.min(tolerance / 12.)
}

pub(super) fn points(chain: &Chain) -> Vec<Point> {
    chain.iter().map(|spot| spot.0).collect()
}

// The material stays on the right of each directed edge.
fn offset(ring: &[Point], hole: bool, r: f64, sag: f64) -> Plan<Chain> {
    let n = ring.len();
    let area = (0..n).fold(0., |sum, i| {
        let ([x, y], [u, v]) = (ring[i], ring[(i + 1) % n]);
        sum + x * v - u * y
    });
    let mut ring = ring.to_vec();
    if (area < 0.) != hole {
        ring.reverse();
    }
    let normals: Vec<Point> = (0..n)
        .map(|i| {
            let (a, b) = (ring[i], ring[(i + 1) % n]);
            let d = gap(a, b);
            [(a[1] - b[1]) / d, (b[0] - a[0]) / d]
        })
        .collect();
    let mut chain: Chain = Vec::new();
    for (i, [x, y]) in ring.into_iter().enumerate() {
        let ([u, v], [a, b]) = (normals[(i + n - 1) % n], normals[i]);
        let turn = atan2(u * b - v * a, u * a + v * b);
        // A reentrant corner becomes a fan, so that even the middle of a
        // chord keeps the radius.
        let parts = (-turn / (2. * acos(r / (r + sag)))).ceil();
        if !parts.is_finite() || chain.len() as f64 + parts.max(1.) > 1_000_000. {
            return Err(COMPLEX.into());
        }
        let parts = parts.max(1.);
        let reach = r / trig(turn / (2. * parts)).1;
        for j in 0..parts as usize {
            let t = atan2(v, u) + (j as f64 + 0.5) * turn / parts;
            let (sin, cos) = trig(t);
            chain.push(([x + reach * cos, y + reach * sin], chain.len() as u32));
        }
    }
    chain.push(chain[0]);
    Ok(chain)
}

/// pocketWalls. The first loop of each cavity is its outline.
pub(super) fn offsets(cavities: &[Vec<Vec<Point>>], guard: f64, tol: f64) -> Plan<Vec<Chain>> {
    let mut list = Vec::new();
    for loops in cavities {
        for (i, ring) in loops.iter().enumerate() {
            list.push(offset(ring, i > 0, guard + 0.001, sagitta(tol))?);
        }
    }
    Ok(list)
}

struct Clip<'a> {
    boundary: &'a mut dyn Level,
    belongs: &'a dyn Fn(Point) -> bool,
    guard: f64,
    sag: f64,
    calls: usize,
    next: u32,
    chains: Vec<Chain>,
}

impl Clip<'_> {
    fn part(&mut self, a: Spot, b: Spot) -> Plan<()> {
        self.calls += 1;
        if self.calls > 1_000_000 {
            return Err(COMPLEX.into());
        }
        let d = gap(a.0, b.0);
        if d < 1e-9 {
            return Ok(());
        }
        let m = middle(a.0, b.0);
        if self.boundary.clearance(a.0, b.0)? >= self.guard + 0.0008 {
            if !(self.belongs)(m) {
                return Ok(());
            }
            match self.chains.last_mut() {
                Some(chain) if chain.last().is_some_and(|last| last.1 == a.1) => chain.push(b),
                _ => self.chains.push(vec![a, b]),
            }
            return Ok(());
        }
        if d <= self.sag || self.boundary.query(m)?.0 + d / 2. < self.guard {
            return Ok(());
        }
        let m = (m, self.next);
        self.next += 1;
        self.part(a, m)?;
        self.part(m, b)
    }
}

/// clipPocketWalls: only the stretches that no other wall hides.
pub(super) fn clip(
    offsets: &[Chain],
    boundary: &mut dyn Level,
    guard: f64,
    tolerance: f64,
    belongs: &dyn Fn(Point) -> bool,
) -> Plan<Vec<Chain>> {
    let mut walls = Vec::new();
    let mut calls = 0;
    for chain in offsets {
        let mut clip = Clip {
            boundary: &mut *boundary,
            belongs,
            guard,
            sag: sagitta(tolerance),
            calls,
            next: chain.len() as u32,
            chains: Vec::new(),
        };
        for ab in chain.windows(2) {
            clip.part(ab[0], ab[1])?;
        }
        calls = clip.calls;
        let mut chains = clip.chains;
        let end = |chain: &Chain| chain[chain.len() - 1].1;
        if chains.len() > 1 && chains[0][0].1 == end(&chains[chains.len() - 1]) {
            if let Some(mut last) = chains.pop() {
                last.extend_from_slice(&chains[0][1..]);
                chains[0] = last;
            }
        }
        walls.extend(chains);
    }
    Ok(walls)
}

#[derive(Clone, Copy)]
struct Line {
    a: Point,
    d: Point,
    q: f64,
}

impl Line {
    fn fits(&self, p: Point, r: f64) -> bool {
        let (x, y) = (p[0] - self.a[0], p[1] - self.a[1]);
        let [dx, dy] = self.d;
        let t = if self.q == 0. {
            0.
        } else {
            ((x * dx + y * dy) / self.q).clamp(0., 1.)
        };
        let (ex, ey) = (x - t * dx, y - t * dy);
        ex * ex + ey * ey <= r * r
    }
}

struct Bins {
    pitch: f64,
    lines: HashMap<i64, Vec<Line>>,
}

impl Bins {
    fn bin(&self, v: f64) -> i64 {
        (v / self.pitch).floor() as i64
    }

    fn key(x: i64, y: i64) -> i64 {
        x + y * 1_048_576
    }

    fn covered(&self, a: Point, b: Point, r: f64) -> bool {
        let (x, y) = (self.bin(a[0]), self.bin(a[1]));
        let mut start = false;
        for u in x - 1..=x + 1 {
            for v in y - 1..=y + 1 {
                for line in self.lines.get(&Self::key(u, v)).into_iter().flatten() {
                    if line.fits(a, r) {
                        start = true;
                        if line.fits(b, r) {
                            return true;
                        }
                    }
                }
            }
        }
        if !start || gap(a, b) < 0.0001 {
            return false;
        }
        let m = middle(a, b);
        self.covered(a, m, r) && self.covered(m, b, r)
    }
}

/// missingWallSegments: parts of the walls farther than the tolerance from
/// every cut.
pub(super) fn missing(walls: &[Chain], rows: &[&[Pose]], tolerance: f64) -> usize {
    // The rounding of the program and the fitted arcs take their share.
    let uncertainty = 0.001 + 0.02_f64.min(tolerance / 4.);
    let mut bins = Bins {
        pitch: (8. * tolerance).max(1.),
        lines: HashMap::new(),
    };
    for ab in rows.iter().flat_map(|row| row.windows(2)) {
        let a = [ab[0][0], ab[0][1]];
        let d = [ab[1][0] - a[0], ab[1][1] - a[1]];
        let q = d[0] * d[0] + d[1] * d[1];
        let n = (d[0].abs().max(d[1].abs()) / bins.pitch).ceil().max(1.);
        let mut previous = None;
        for j in 0..=n as usize {
            let at = |i: usize| bins.bin(a[i] + d[i] * j as f64 / n);
            let key = Bins::key(at(0), at(1));
            if previous == Some(key) {
                continue;
            }
            previous = Some(key);
            bins.lines.entry(key).or_default().push(Line { a, d, q });
        }
    }
    let mut missing = 0;
    for ab in walls.iter().flat_map(|wall| wall.windows(2)) {
        let (a, b) = (ab[0].0, ab[1].0);
        let r = tolerance - uncertainty;
        if bins.covered(a, b, r) {
            continue;
        }
        // At a corner each edge keeps its own chord budget, but never more
        // than two tolerances along it.
        let t = (2. * tolerance / gap(a, b)).min(0.5);
        let u = [0, 1].map(|i| a[i] + t * (b[i] - a[i]));
        let v = [0, 1].map(|i| b[i] + t * (a[i] - b[i]));
        if !bins.covered(a, u, r + tolerance)
            || !bins.covered(v, b, r + tolerance)
            || t < 0.5 && !bins.covered(u, v, r)
        {
            missing += 1;
        }
    }
    missing
}

/// wallLoops: the clipped chains joined at the two mouths of a neck. `None`
/// when a gap has no certified bridge.
pub(super) fn closed(
    walls: &[Chain],
    boundary: &mut dyn Level,
    guard: f64,
    tolerance: f64,
) -> Plan<Option<Vec<Vec<Point>>>> {
    let (mut loops, mut open) = (Vec::new(), Vec::new());
    for wall in walls {
        let whole = wall[0].1 == wall[wall.len() - 1].1;
        let list = if whole { &mut loops } else { &mut open };
        list.push(points(wall));
    }
    while let Some(mut row) = open.pop() {
        loop {
            let a = row[row.len() - 1];
            let mut best = 2. * tolerance;
            let mut found = None;
            for i in 0..=open.len() {
                let next = i.checked_sub(1);
                let b = next.map_or(row[0], |i| open[i][0]);
                let d = gap(a, b);
                if d < best && boundary.clearance(a, b)? >= guard + 0.0008 {
                    (best, found) = (d, Some(next));
                }
            }
            match found {
                None => return Ok(None),
                Some(None) => {
                    row.push(row[0]);
                    loops.push(row);
                    break;
                }
                Some(Some(i)) => row.extend(open.remove(i)),
            }
        }
    }
    let mut result = Vec::with_capacity(loops.len());
    for row in loops {
        let area = row.windows(2).fold(0., |sum, ab| {
            sum + ab[0][0] * ab[1][1] - ab[0][1] * ab[1][0]
        });
        // Long straight spans keep places for a seam.
        let mut points: Vec<Point> = Vec::new();
        for ab in row.windows(2) {
            let (a, b) = (ab[0], ab[1]);
            let n = (gap(a, b) / (2. * guard)).ceil();
            if points.len() as f64 + n > 1_000_000. {
                return Err(COMPLEX.into());
            }
            for j in 0..n as usize {
                points.push([0, 1].map(|i| a[i] + (b[i] - a[i]) * j as f64 / n));
            }
        }
        points.push(points[0]);
        if area > 0. {
            points.reverse();
        }
        result.push(points);
    }
    Ok(Some(result))
}
