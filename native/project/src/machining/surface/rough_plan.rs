//! Port of surface-resolution.js for roughing along one model axis. It has
//! no authority: rough_proof.rs never reads a height or interval from here.
use super::*;

const INF: f64 = f64::INFINITY;
/// Contact tolerance of the reference, in millimetres.
const TOUCH: f64 = 1e-9;
const MAX_DEPTH: u32 = 24;

/// Radial profile of the cutter, as raster::profile reports it.
#[derive(Clone, Copy)]
pub(super) struct Tool {
    pub kind: Kind,
    pub radius: f64,
    pub tip: f64,
    pub tangent: f64,
    pub join: f64,
    pub slope: f64,
}

struct Sweep {
    height: f64,
    t: f64,
}

impl Tool {
    pub fn new(kind: Kind, profile: [f64; 5]) -> Self {
        let [radius, tip, tangent, join, slope] = profile;
        Self {
            kind,
            radius,
            tip,
            tangent,
            join,
            slope,
        }
    }

    pub fn offset(&self, d: f64) -> f64 {
        match self.kind {
            Kind::Flat => 0.,
            Kind::Taper if d > self.tangent => self.join + (d - self.tangent) / self.slope,
            _ => self.tip - (self.tip * self.tip - d * d).max(0.).sqrt(),
        }
    }

    /// Displacement, height and axial offset of the contact with a plane.
    fn support(&self, gx: f64, gy: f64) -> Support {
        let n = length([gx, gy]);
        if n == 0. {
            return Support::default();
        }
        let mut r = self.radius;
        if self.kind != Kind::Flat {
            r = self.tip * n / (1. + n * n).sqrt();
            if self.kind == Kind::Taper && r > self.tangent {
                r = self.radius;
            }
        }
        let offset = self.offset(r);
        Support {
            d: [gx / n * r, gy / n * r],
            height: n * r - offset,
            offset,
        }
    }

    /// Lowest cutter surface over (x, y) while the tip goes from a to b.
    fn sweep(&self, x: f64, y: f64, a: Point, b: Point) -> Sweep {
        let (ux, uy, dz) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        let (vx, vy) = (x - a[0], y - a[1]);
        let q = ux * ux + uy * uy;
        let r = self.radius;
        let none = Sweep { height: INF, t: 0. };
        if q < 1e-24 {
            let d = length([vx, vy]);
            if d > r + TOUCH {
                return none;
            }
            return Sweep {
                height: a[2].min(b[2]) + self.offset(r.min(d)),
                t: if a[2] <= b[2] { 0. } else { 1. },
            };
        }
        let center = (vx * ux + vy * uy) / q;
        let across = vx * uy - vy * ux;
        let perp = across * across / q;
        let remaining = (r + TOUCH) * (r + TOUCH) - perp;
        if remaining < 0. {
            return none;
        }
        let span = (remaining / q).sqrt();
        let (lo, hi) = ((center - span).max(0.), (center + span).min(1.));
        if lo > hi {
            return none;
        }
        let clamp = |t: f64| lo.max(hi.min(t));
        if self.kind == Kind::Flat {
            let t = if dz == 0. {
                clamp(center)
            } else if dz > 0. {
                lo
            } else {
                hi
            };
            return Sweep {
                height: a[2] + dz * t,
                t,
            };
        }
        let squared = |t: f64| perp + q * ((t - center) * (t - center));
        let mut candidates = vec![lo, hi];
        let sphere = self.tip * self.tip - perp;
        let limit = self.tangent * self.tangent;
        if sphere >= 0. {
            let t = clamp(center - dz * sphere.sqrt() / (q.sqrt() * (q + dz * dz).sqrt()));
            if self.kind == Kind::Ball || squared(t) <= limit + 1e-12 {
                candidates.push(t);
            }
        }
        if self.kind == Kind::Taper {
            let k = 1. / self.slope;
            let den = k * k * q - dz * dz;
            if den > 0. {
                let t = clamp(center - dz * perp.sqrt() / (q.sqrt() * den.sqrt()));
                if squared(t) >= limit - 1e-12 {
                    candidates.push(t);
                }
            }
            if limit >= perp {
                let join = ((limit - perp) / q).sqrt();
                let both = [center - join, center + join];
                candidates.extend(both.iter().filter(|t| (lo..=hi).contains(*t)));
            }
        }
        let mut best = Sweep { height: INF, t: lo };
        for t in candidates {
            let height = a[2] + dz * t + self.offset(r.min(squared(t).max(0.).sqrt()));
            if height < best.height {
                best = Sweep { height, t };
            }
        }
        best
    }
}

#[derive(Clone, Copy, Default)]
struct Support {
    d: [f64; 2],
    height: f64,
    offset: f64,
}

struct Plane {
    g: [f64; 2],
    c: f64,
    roundoff: f64,
    support: Support,
}

struct Facet {
    v: [Point; 3],
    det: f64,
    plane: Option<Plane>,
    lo: [f64; 2],
    hi: [f64; 2],
    top: f64,
}

struct Contact {
    height: f64,
    witness: Option<Point>,
}

impl Facet {
    fn new(v: [Point; 3], tool: &Tool) -> Self {
        let [a, b, c] = v;
        let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
        let (vx, vy) = (c[0] - a[0], c[1] - a[1]);
        let det = ux * vy - uy * vx;
        let plane = (det.abs() > 1e-18).then(|| {
            let gx = ((b[2] - a[2]) * vy - (c[2] - a[2]) * uy) / det;
            let gy = (ux * (c[2] - a[2]) - vx * (b[2] - a[2])) / det;
            let size = v
                .iter()
                .fold(1_f64, |m, q| m.max(q[0].abs()).max(q[1].abs()));
            Plane {
                g: [gx, gy],
                c: a[2] - gx * a[0] - gy * a[1],
                roundoff: 64. * f64::EPSILON * size * (1. + gx.abs() + gy.abs()),
                support: tool.support(gx, gy),
            }
        });
        Self {
            v,
            det,
            plane,
            lo: [0, 1].map(|k| a[k].min(b[k]).min(c[k])),
            hi: [0, 1].map(|k| a[k].max(b[k]).max(c[k])),
            top: a[2].max(b[2]).max(c[2]),
        }
    }

    fn edge(&self, i: usize) -> [Point; 2] {
        [self.v[i], self.v[(i + 1) % 3]]
    }

    fn inside(&self, x: f64, y: f64) -> bool {
        (0..3).all(|i| {
            let [a, b] = self.edge(i);
            let side = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
            self.det.signum() * side >= 0.
        })
    }

    fn height(&self, plane: &Plane, x: f64, y: f64) -> f64 {
        let a = self.v[0];
        a[2] + plane.g[0] * (x - a[0]) + plane.g[1] * (y - a[1])
    }

    fn contact(&self, x: f64, y: f64, tool: &Tool) -> Contact {
        let mut best = Contact {
            height: -INF,
            witness: None,
        };
        if let Some(plane) = &self.plane {
            let [px, py] = [x + plane.support.d[0], y + plane.support.d[1]];
            if self.inside(px, py) {
                let z = self.height(plane, px, py);
                best = Contact {
                    height: z - plane.support.offset,
                    witness: Some([px, py, z]),
                };
                if plane.roundoff <= 1e-7 {
                    return best;
                }
            }
        }
        for i in 0..3 {
            let [a, b] = self.edge(i);
            let s = tool.sweep(x, y, [a[0], a[1], -a[2]], [b[0], b[1], -b[2]]);
            if -s.height > best.height {
                best = Contact {
                    height: -s.height,
                    witness: Some(std::array::from_fn(|k| a[k] + (b[k] - a[k]) * s.t)),
                };
            }
        }
        best
    }

    fn gap(&self, lo: [f64; 2], hi: [f64; 2]) -> f64 {
        length([0, 1].map(|k| (lo[k] - self.hi[k]).max(self.lo[k] - hi[k]).max(0.)))
    }
}

/// Contact of an edge of the cutter path with an edge of the facet.
fn interior(a: Point, b: Point, c: Point, d: Point, tool: &Tool) -> Checked<f64> {
    let (ex, ey, ez) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let (dx, dy, dz) = (d[0] - c[0], d[1] - c[1], d[2] - c[2]);
    let det = ex * dy - ey * dx;
    if det == 0. {
        return Ok(-INF);
    }
    // The reference solves almost parallel edges by search. Not supported.
    if det.abs() < length([ex, ey]) * length([dx, dy]) * 1e-8 {
        return Err(OUTSIDE.into());
    }
    let s = tool.support((ez * dy - dz * ey) / det, (ex * dz - dx * ez) / det);
    let (vx, vy) = (s.d[0] - a[0] + c[0], s.d[1] - a[1] + c[1]);
    let u = (vx * dy - vy * dx) / det;
    let w = (ey * vx - ex * vy) / det;
    if !(0.0..=1.).contains(&u) || !(0.0..=1.).contains(&w) {
        return Ok(-INF);
    }
    let offset = tool.offset(tool.radius.min(length(s.d)));
    Ok(a[2] - c[2] + ez * u - dz * w - offset)
}

/// Linear lower bound of the contact height over an interval of one row.
#[derive(Clone, Copy, PartialEq)]
struct Bound {
    lo: f64,
    hi: f64,
    slope: f64,
    at: f64,
}

#[derive(Clone, Copy)]
struct Sample {
    u: f64,
    p: Point,
    witness: Option<Point>,
}

/// What every layer of one row shares.
#[derive(Default)]
struct Row {
    bounds: Vec<Bound>,
    contacts: Vec<(f64, f64, Option<Point>)>,
}

struct Planner<'a> {
    q: &'a Request,
    work: &'a Work<'a>,
    tool: Tool,
    facets: Vec<Facet>,
    base: f64,
    guard: f64,
    axis: usize,
    limits: [f64; 2],
    cross: f64,
    level: f64,
    row: Row,
    /// Bounds and contacts of every row, for the layers still to come.
    shared: Vec<Row>,
    out: Vec<Point>,
    #[cfg(test)]
    sweeps: Cell<usize>,
}

// Math.round breaks ties towards positive infinity.
fn js_round(v: f64) -> f64 {
    let floor = v.floor();
    if v - floor >= 0.5 {
        floor + 1.
    } else {
        floor
    }
}

impl<'a> Planner<'a> {
    fn new(q: &'a Request, profile: [f64; 5], work: &'a Work<'a>) -> Self {
        let tool = Tool::new(q.kind, profile);
        Self {
            facets: q.faces.iter().map(|&v| Facet::new(v, &tool)).collect(),
            q,
            work,
            tool,
            base: -q.size[2],
            guard: q.allowance + 0.004,
            axis: usize::from(!q.along_x),
            limits: [0.; 2],
            cross: 0.,
            level: 0.,
            row: Row::default(),
            shared: Vec::new(),
            out: Vec::new(),
            #[cfg(test)]
            sweeps: Cell::new(0),
        }
    }

    fn quant(&self, v: f64, k: usize) -> f64 {
        let zero = self.q.origin[k];
        zero + js_round((v - zero) * 1000.) / 1000.
    }

    fn ceil(&self, v: f64) -> f64 {
        self.q.ceil(v)
    }

    fn contact(&self, x: f64, y: f64) -> Contact {
        let mut best = Contact {
            height: self.base,
            witness: None,
        };
        for f in &self.facets {
            let d = f.gap([x, y], [x, y]);
            let reached = d <= self.tool.radius + TOUCH;
            if !reached || f.top - self.tool.offset(self.tool.radius.min(d)) <= best.height {
                continue;
            }
            let c = f.contact(x, y, &self.tool);
            if c.height > best.height {
                best = c;
            }
        }
        best.height += self.guard;
        best
    }

    /// How far the sweep from a to b goes below the protected surface.
    fn violation(&self, a: Point, b: Point) -> Checked<f64> {
        self.work.tick()?;
        #[cfg(test)]
        self.sweeps.set(self.sweeps.get() + 1);
        let (tool, guard) = (&self.tool, self.guard);
        let low = a[2].min(b[2]);
        let lo = [0, 1].map(|k| a[k].min(b[k]));
        let hi = [0, 1].map(|k| a[k].max(b[k]));
        let mut best = (self.base + guard - low).max(-1e-7);
        for f in &self.facets {
            let d = f.gap(lo, hi);
            if d > tool.radius + TOUCH || f.top + guard - low - tool.offset(d) <= best {
                continue;
            }
            if let Some(plane) = f.plane.as_ref().filter(|p| p.roundoff <= 1e-7) {
                let s = &plane.support;
                let at = |q: Point| f.height(plane, q[0] + s.d[0], q[1] + s.d[1]) - s.offset - q[2];
                if at(a).max(at(b)) + guard + plane.roundoff <= best {
                    continue;
                }
            }
            for q in [a, b] {
                let c = f.contact(q[0], q[1], tool);
                best = best.max(c.height + guard - q[2] + 1e-7);
            }
            for v in f.v {
                let s = tool.sweep(v[0], v[1], a, b);
                best = best.max(v[2] - s.height + guard + 1e-7);
            }
            for i in 0..3 {
                let [c, d] = f.edge(i);
                best = best.max(interior(c, d, a, b, tool)? + 1e-7 + guard);
            }
        }
        Ok(best)
    }

    /// Plane and parallel-edge bounds of the current row.
    fn bounds(&self) -> Vec<Bound> {
        let (tool, guard, c) = (&self.tool, self.guard, self.cross);
        let (u, v) = (self.axis, 1 - self.axis);
        let r = tool.radius + TOUCH;
        let mut out = vec![Bound {
            lo: -INF,
            hi: INF,
            slope: 0.,
            at: self.base + guard,
        }];
        let near = |f: &&Facet| f.lo[v] <= c + r && f.hi[v] >= c - r;
        for f in self.facets.iter().filter(near) {
            let Some(plane) = f.plane.as_ref().filter(|p| p.roundoff <= 1e-7) else {
                continue;
            };
            let w = c + plane.support.d[v];
            if w < f.lo[v] || w > f.hi[v] {
                continue;
            }
            let mut hits = Vec::new();
            for i in 0..3 {
                let [a, b] = f.edge(i);
                if a[v] == b[v] {
                    if w == a[v] {
                        hits.extend([a[u], b[u]]);
                    }
                    continue;
                }
                let t = (w - a[v]) / (b[v] - a[v]);
                if (0.0..=1.).contains(&t) {
                    hits.push(a[u] + t * (b[u] - a[u]));
                }
            }
            if hits.len() >= 2 {
                out.push(Bound {
                    lo: hits.iter().copied().fold(INF, f64::min) - plane.support.d[u],
                    hi: hits.iter().copied().fold(-INF, f64::max) - plane.support.d[u],
                    slope: plane.g[u],
                    at: plane.g[v] * c + plane.c + plane.support.height + guard,
                });
            }
        }
        let first = out.len();
        for f in self.facets.iter().filter(near) {
            for i in 0..3 {
                let [a, b] = f.edge(i);
                let d = (a[v] - c).abs();
                if (a[v] - b[v]).abs() > 1e-12 || a[u] == b[u] || d > r {
                    continue;
                }
                let w = tool.radius.min(d);
                let span = (tool.radius * tool.radius - w * w).max(0.).sqrt();
                let m = (b[2] - a[2]) / (b[u] - a[u]);
                let s = tool.sweep(0., 0., [-span, w, m * span], [span, w, -m * span]);
                let shift = -span + 2. * span * s.t;
                let offset = tool.offset(tool.radius.min(length([shift, w])));
                let bound = Bound {
                    lo: a[u].min(b[u]) - shift,
                    hi: a[u].max(b[u]) - shift,
                    slope: m,
                    at: a[2] - m * a[u] + m * shift - offset + guard,
                };
                if !out[first..].contains(&bound) {
                    out.push(bound);
                }
            }
        }
        out
    }

    fn sample(&mut self, u: f64) -> Sample {
        let u = self
            .quant(u, self.axis)
            .min(self.limits[1])
            .max(self.limits[0]);
        let found = self.row.contacts.iter().find(|c| c.0 == u).copied();
        let (_, height, witness) = found.unwrap_or_else(|| {
            let [x, y] = self.place(u);
            let c = self.contact(x, y);
            let entry = (u, self.ceil(c.height), c.witness);
            self.row.contacts.push(entry);
            entry
        });
        let [x, y] = self.place(u);
        Sample {
            u,
            p: [x, y, self.level.max(height)],
            witness,
        }
    }

    fn place(&self, u: f64) -> [f64; 2] {
        if self.axis == 0 {
            [u, self.cross]
        } else {
            [self.cross, u]
        }
    }

    /// Every position between a and b lies within `tolerance` of a contact.
    fn covered(&self, a: Point, b: Point, samples: &[Sample], tolerance: f64) -> bool {
        let (k, v) = (self.axis, 1 - self.axis);
        let (u0, u1) = (a[k], b[k]);
        if u1 - u0 <= 0. {
            return false;
        }
        let m = (b[2] - a[2]) / (u1 - u0);
        let c0 = a[2] - m * u0;
        let mut spans: Vec<[f64; 2]> = Vec::new();
        let level = Bound {
            lo: -INF,
            hi: INF,
            slope: 0.,
            at: self.level,
        };
        for bound in self.row.bounds.iter().chain([&level]) {
            if !(bound.lo <= u1 && bound.hi >= u0) {
                continue;
            }
            let (mut lo, mut hi) = (u0.max(bound.lo), u1.min(bound.hi));
            let (d, e) = (m - bound.slope, c0 - bound.at - tolerance);
            if d.abs() < 1e-14 {
                if e > 0. {
                    continue;
                }
            } else if d > 0. {
                hi = hi.min(-e / d);
            } else {
                lo = lo.max(-e / d);
            }
            if lo <= hi {
                spans.push([lo, hi]);
            }
        }
        for w in samples.iter().filter_map(|s| s.witness) {
            spans.extend(self.around(w, [u0, u1], [m, c0], a[v], tolerance));
        }
        spans.sort_by(|a, b| a[0].total_cmp(&b[0]));
        let mut end = u0;
        for [lo, hi] in spans {
            if lo > end + 1e-8 {
                return false;
            }
            end = end.max(hi);
            if end >= u1 - 1e-8 {
                return true;
            }
        }
        false
    }

    /// Interval of the row covered by one contact point.
    fn around(
        &self,
        w: Point,
        [u0, u1]: [f64; 2],
        [m, c0]: [f64; 2],
        cross: f64,
        tolerance: f64,
    ) -> Option<[f64; 2]> {
        let (k, v) = (self.axis, 1 - self.axis);
        let (tool, center, d) = (&self.tool, w[k], w[v] - cross);
        let r = tool.radius;
        if d.abs() > r {
            return None;
        }
        let span = (r * r - d * d).max(0.).sqrt();
        let (lo, hi) = (u0.max(center - span), u1.min(center + span));
        if lo > hi {
            return None;
        }
        let over = |u: f64| {
            let offset = tool.offset(r.min(length([u - center, d])));
            m * u + c0 + offset - w[2] - self.guard - tolerance
        };
        let at = |u: f64| {
            let mut p = [cross; 3];
            p[k] = u;
            p[2] = m * u + c0;
            p
        };
        let mid = lo + (hi - lo) * tool.sweep(w[0], w[1], at(lo), at(hi)).t;
        if over(mid) > 1e-8 {
            return None;
        }
        let edge = |outside: f64| {
            if over(outside) <= 0. {
                return outside;
            }
            let (mut x, mut y) = (outside, mid);
            for _ in 0..32 {
                let z = (x + y) / 2.;
                if over(z) > 0. {
                    x = z;
                } else {
                    y = z;
                }
            }
            y
        };
        Some([edge(lo), edge(hi)])
    }

    fn emit(&mut self, p: Point, vertical: bool) {
        if let Some(last) = self.out.last_mut() {
            if !vertical && last[0] == p[0] && last[1] == p[1] {
                last[2] = last[2].max(p[2]);
                return;
            }
            if (0..3).all(|i| (p[i] - last[i]).abs() <= 1e-10) {
                return;
            }
        }
        self.out.push(p);
    }

    fn refine(&mut self, l: Sample, r: Sample, depth: u32) -> Checked<()> {
        self.work.tick()?;
        let (a, b) = (l.p, r.p);
        let m = self.quant((l.u + r.u) / 2., self.axis);
        let mid = (m > l.u && m < r.u).then(|| self.sample(m));
        let lift = (self.violation(a, b)? + 1e-7).max(0.);
        let up = [a[0], a[1], self.ceil(a[2] + lift)];
        let down = [b[0], b[1], self.ceil(b[2] + lift)];
        let samples: Vec<Sample> = [Some(l), mid, Some(r)].into_iter().flatten().collect();
        let tolerance = self.q.tolerance;
        if lift <= tolerance / 4. && self.covered(up, down, &samples, tolerance * 0.75) {
            self.emit(up, false);
            self.emit(down, false);
            return Ok(());
        }
        if let Some(c) = mid.filter(|_| depth < MAX_DEPTH) {
            self.refine(l, c, depth + 1)?;
            return self.refine(c, r, depth + 1);
        }
        let high = self.ceil(a[2].max(b[2]));
        let v = self.violation([a[0], a[1], high], [b[0], b[1], high])?;
        let top = self.ceil(high + v.max(0.) + 1e-7);
        for p in [a, [a[0], a[1], top], [b[0], b[1], top], b] {
            self.emit(p, true);
        }
        Ok(())
    }

    /// Rows of the current layer, after the last lift over rounded positions.
    /// A band which vanished or broke is left for the proof to refuse.
    fn finish(&mut self) -> Checked<Vec<Vec<Point>>> {
        let points: Vec<Point> = std::mem::take(&mut self.out)
            .iter()
            .map(|p| [self.quant(p[0], 0), self.quant(p[1], 1), self.ceil(p[2])])
            .collect();
        let mut rows = Vec::new();
        let mut current: Vec<Point> = Vec::new();
        for pair in points.windows(2) {
            let (mut a, mut b) = (pair[0], pair[1]);
            let lift = (self.violation(a, b)? + 1e-7).max(0.);
            if lift > 0. {
                a[2] = self.ceil(a[2] + lift);
                b[2] = self.ceil(b[2] + lift);
            }
            if let Some(&last) = current.last() {
                let apart = (0..3).any(|i| (a[i] - last[i]).abs() > 1e-9);
                if apart && (a[0] != last[0] || a[1] != last[1]) {
                    rows.push(std::mem::take(&mut current));
                }
                if apart {
                    current.push(a);
                }
            } else {
                current.push(a);
            }
            current.push(b);
        }
        rows.push(current);
        rows.retain(|r| r.len() > 1);
        Ok(rows)
    }

    fn run(&mut self) -> Checked<Paths> {
        let q = self.q;
        let (k, v) = (self.axis, 1 - self.axis);
        let width = q.size[v] + 2. * q.margin[v];
        let [rows, levels] = q.layout();
        // raster::rough_refusal already refused the larger requests.
        let sized = rows >= 1. && levels >= 1. && (rows + 1.) * levels <= 175_000.;
        if !sized {
            return Err(OUTSIDE.into());
        }
        let mut paths = Vec::new();
        let mut total = 0;
        for layer in 1..=levels as usize {
            for i in 0..=rows as usize {
                self.work.tick()?;
                self.cross = self.quant(-q.margin[v] + width * i as f64 / rows, v);
                self.limits = [-q.margin[k], q.size[k] + q.margin[k]].map(|u| self.quant(u, k));
                if layer == 1 {
                    let bounds = self.bounds();
                    self.shared.push(Row {
                        bounds,
                        contacts: Vec::new(),
                    });
                }
                self.row = std::mem::take(&mut self.shared[i]);
                self.level = q.ceil(q.level(layer));
                let (start, end) = (self.sample(self.limits[0]), self.sample(self.limits[1]));
                self.refine(start, end, 0)?;
                let mut found = self.finish()?;
                if i % 2 == 1 {
                    found.reverse();
                    found.iter_mut().for_each(|r| r.reverse());
                }
                total += found.iter().map(Vec::len).sum::<usize>();
                paths.append(&mut found);
                if total > MAX_POINTS {
                    return Err(OUTSIDE.into());
                }
                self.shared[i] = std::mem::take(&mut self.row);
            }
        }
        Ok(paths)
    }
}

/// Removes positions which the program would repeat on a straight line.
fn compact(q: &Request, row: &mut Vec<Point>) -> usize {
    let before = row.len();
    if before < 3 {
        return 0;
    }
    let (mut out, mut grid): (Vec<Point>, Vec<Point>) = (Vec::new(), Vec::new());
    for p in std::mem::take(row) {
        let c = q.work(p);
        while grid.len() >= 2 {
            let (a, b) = (grid[grid.len() - 2], grid[grid.len() - 1]);
            let u: Point = std::array::from_fn(|i| b[i] - a[i]);
            let v: Point = std::array::from_fn(|i| c[i] - b[i]);
            let bent = u[0] * v[1] != u[1] * v[0]
                || u[0] * v[2] != u[2] * v[0]
                || u[1] * v[2] != u[2] * v[1];
            if bent || u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0. {
                break;
            }
            grid.pop();
            out.pop();
        }
        grid.push(c);
        out.push(p);
    }
    *row = out;
    before - row.len()
}

pub(super) fn rows(q: &Request, profile: [f64; 5], work: &Work) -> Checked<(Paths, usize)> {
    let mut rows = Planner::new(q, profile, work).run()?;
    let removed = rows.iter_mut().map(|r| compact(q, r)).sum();
    Ok((rows, removed))
}

/// What the planner measured: contacts, sweeps and intervals of each row.
#[cfg(test)]
pub(super) fn census(
    q: &Request,
    profile: [f64; 5],
    work: &Work,
) -> Checked<(usize, usize, Vec<usize>)> {
    let mut planner = Planner::new(q, profile, work);
    planner.run()?;
    let contacts = planner.shared.iter().map(|r| r.contacts.len()).sum();
    let intervals = planner.shared.iter().map(|r| r.bounds.len()).collect();
    Ok((contacts, planner.sweeps.get(), intervals))
}
