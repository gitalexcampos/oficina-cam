//! vector-vcarve.js. Use the document's Rust wire catalogue for the original
//! DXF and SVG fill rules. Samples are tested only after quantization in G54.
use super::*;
use crate::document::rings::catalogue;
use crate::imports::trig;
use crate::machining::indexed::angle::{acos, atan2};
use std::f64::consts::TAU;

const PICK: &str = "Selecione uma região fechada do desenho.";
const AMBIGUOUS: &str = "Os contornos se cruzam, se tocam ou são ambíguos.";
const COMPLEX: &str = "O desenho excede o limite de cálculo do Entalhe em V.";
const WORK: u64 = 30_000_000;
const EPS: f64 = 1e-8;

struct Region {
    loops: Vec<Vec<Point>>,
    circular: Option<(Point, f64, f64)>,
    arc: f64,
}

fn regions(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Vec<Region>> {
    let p = &input["p"];
    let d = &input["model"]["dxf"];
    let paths = drawing_paths(d).map_err(|_| PICK)?;
    let rings = catalogue(d, &paths, false).map_err(|_| COMPLEX)?;
    check(cancelled)?;
    let by_id = paths
        .iter()
        .enumerate()
        .map(|(i, path)| (path.id, (i, path)))
        .collect::<HashMap<_, _>>();
    let ids = p["dxfProfileIds"]
        .as_array()
        .filter(|ids| !ids.is_empty())
        .ok_or(PICK)?;
    if ids.iter().collect::<HashSet<_>>().len() != ids.len() {
        return Err(PICK.into());
    }
    let missing = if d.get("vectorPaths").is_some() {
        "Selecione uma borda preenchida. Use Trace para caminhos abertos ou sem preenchimento."
    } else {
        "O entalhe exige perfis fechados sem ramificações. Use Trace para caminhos abertos."
    };
    let mut result = Vec::new();
    for id in ids {
        check(cancelled)?;
        let root = rings
            .iter()
            .find(|r| id.as_u64() == Some(r.id as u64))
            .ok_or(missing)?;
        if root.invalid {
            return Err(AMBIGUOUS.into());
        }
        if root.parents.len() % 2 == 1 {
            return Err("Este contorno é um furo preservado.".into());
        }
        let children = rings.iter().filter(|r| r.parents.first() == Some(&root.id));
        let mut loops = Vec::new();
        let mut circles = Vec::new();
        let mut curved = false;
        for r in std::iter::once(root).chain(children) {
            if r.invalid {
                return Err(AMBIGUOUS.into());
            }
            let &(i, path) = by_id.get(&r.id).ok_or(PICK)?;
            let mut points = path.chains[0].clone();
            if (r.area > 0.) != loops.is_empty() {
                points.reverse();
            }
            loops.push(points);
            circles.push(path.circle.as_ref());
            curved |= d["vectorPaths"][i]["approximated"] == true
                || path
                    .segment_ids
                    .iter()
                    .any(|&j| !d["segments"][j]["c"].is_null());
        }
        let circular = match circles.as_slice() {
            [Some(a)] => Some((a.center, a.radius, 0.)),
            [Some(a), Some(b)] if distance(a.center, b.center) < EPS => {
                Some((a.center, a.radius, b.radius))
            }
            _ => None,
        };
        result.push(Region {
            loops,
            circular,
            arc: if curved { 0.002 } else { 0. },
        });
    }
    Ok(result)
}

struct Side {
    a: Point,
    delta: Point,
    normal: Point,
    len: f64,
    lo: Point,
    hi: Point,
}

impl Side {
    fn new(a: Point, b: Point) -> Self {
        let len = distance(a, b);
        let delta = [b[0] - a[0], b[1] - a[1]];
        Self {
            a,
            delta,
            normal: [-delta[1] / len, delta[0] / len],
            len,
            lo: std::array::from_fn(|k| a[k].min(b[k])),
            hi: std::array::from_fn(|k| a[k].max(b[k])),
        }
    }
    fn overlap(&self, lo: Point, hi: Point, pad: f64) -> bool {
        (0..2).all(|i| self.lo[i] <= hi[i] + pad && self.hi[i] >= lo[i] - pad)
    }
    fn squared_distance(&self, x: f64, y: f64) -> f64 {
        let ax = x - self.a[0];
        let ay = y - self.a[1];
        let [dx, dy] = self.delta;
        let t = ((ax * dx + ay * dy) / (self.len * self.len)).clamp(0., 1.);
        (ax - t * dx).powi(2) + (ay - t * dy).powi(2)
    }
    // Minimum of the piecewise quadratic used by the JS fallback. Only
    // projection breakpoints and an interior minimum can attain the minimum.
    fn gap(&self, a: Pose, b: Pose, r: f64, s: f64) -> f64 {
        let (dx, dy, dr) = (b[0] - a[0], b[1] - a[1], s - r);
        let [x, y] = self.delta;
        let den = self.len * self.len;
        let u = ((a[0] - self.a[0]) * x + (a[1] - self.a[1]) * y) / den;
        let du = (dx * x + dy * y) / den;
        let mut ts = vec![0., 1.];
        if du != 0. {
            for v in [0., 1.] {
                let t = (v - u) / du;
                if t > 0. && t < 1. {
                    ts.push(t);
                }
            }
        }
        ts.sort_by(f64::total_cmp);
        let at =
            |t: f64| self.squared_distance(a[0] + dx * t, a[1] + dy * t) - (r + dr * t).powi(2);
        let mut min = f64::INFINITY;
        for pair in ts.windows(2) {
            let (l, h) = (pair[0], pair[1]);
            let (f, g, m) = (at(l), at(h), at((l + h) / 2.));
            let a = 2. * (f + g - 2. * m);
            let b = g - f - a;
            min = min.min(f).min(g);
            if a > 0. {
                let k = -b / (2. * a);
                if k > 0. && k < 1. {
                    min = min.min(at(l + (h - l) * k));
                }
            }
        }
        min
    }
}

struct Cutter<'a> {
    origin: &'a Origin,
    radius: f64,
    tip: f64,
    top: f64,
    depth: f64,
    slope: f64,
    spacing: f64,
}

impl Cutter<'_> {
    fn at(&self, z: f64) -> f64 {
        self.radius.min(self.tip + z.max(0.) * self.slope)
    }
    fn offset(&self, d: f64) -> f64 {
        self.depth
            .min(((d.max(0.) - self.tip) / self.slope).max(0.))
    }
    fn round(&self, point: Pose) -> Pose {
        let origin = self.origin;
        let work: Pose = std::array::from_fn(|i| {
            let v = (0..3).fold(0., |sum, k| {
                sum + origin.axes[i][k] * (point[k] - origin.position[k])
            });
            if i == 2 {
                ceil_z(v, 0.)
            } else {
                fixed3(v)
            }
        });
        std::array::from_fn(|k| {
            origin.position[k] + (0..3).fold(0., |s, i| s + work[i] * origin.axes[i][k])
        })
    }
}

struct Sweep<'a> {
    edges: Vec<Side>,
    region: &'a Region,
    tool: &'a Cutter<'a>,
    cancelled: &'a dyn Fn() -> bool,
}

impl Sweep<'_> {
    fn safe(&self, a: Pose, b: Pose) -> bool {
        let radius = |p: Pose| self.tool.at(self.tool.top - p[2]) + self.region.arc;
        let (r, s) = (radius(a), radius(b));
        let lo = std::array::from_fn(|k| a[k].min(b[k]));
        let hi = std::array::from_fn(|k| a[k].max(b[k]));
        self.edges
            .iter()
            .all(|edge| !edge.overlap(lo, hi, r.max(s)) || edge.gap(a, b, r, s) >= -1e-10)
    }
    fn circular(
        &self,
        (center, outer, inner): (Point, f64, f64),
        stats: &mut Stats,
    ) -> Plan<Vec<Vec<Pose>>> {
        let t = self.tool;
        let clearance = if inner != 0. {
            (outer - inner) / 2.
        } else {
            outer
        };
        let guard = 2. * self.region.arc + 0.002;
        let reach = (t.at(t.depth) + guard).min(clearance);
        let depth = t.offset(reach - guard);
        if depth < 0.001 {
            stats.tip_limited |= t.tip > 0.;
            return Ok(vec![]);
        }
        let mut radii = vec![outer - reach];
        if inner != 0. && outer - inner > 2. * reach + EPS {
            radii.push(inner + reach);
        }
        let mut rows = Vec::new();
        for r in radii {
            let n = if r < EPS {
                1
            } else {
                24.max((PI / acos((-1_f64).max(1. - 0.0005 / r))).ceil() as usize)
            };
            if n as u64 * self.edges.len() as u64 > WORK {
                return Err(COMPLEX.into());
            }
            let mut row = Vec::with_capacity(n + 1);
            for i in 0..n {
                let (sin, cos) = trig(TAU * i as f64 / n as f64);
                row.push(t.round([center[0] + r * cos, center[1] + r * sin, t.top - depth]));
            }
            row.push(row[0]);
            for pair in row.windows(2) {
                check(self.cancelled)?;
                if !self.safe(pair[0], pair[1]) {
                    return Err("A varredura do V não passou na verificação de borda.".into());
                }
            }
            rows.push(row);
        }
        Ok(rows)
    }

    fn sample(
        &self,
        near: &[&Side],
        [x, y]: Point,
        [nx, ny]: Point,
        limited: &mut bool,
    ) -> Option<Pose> {
        let t = self.tool;
        let margin = self.region.arc + 0.0015;
        let fits = |r: f64| {
            near.iter()
                .all(|e| e.squared_distance(x + r * nx, y + r * ny) >= (r - 1e-9).powi(2))
        };
        let mut r = t.at(t.depth) + margin;
        if !fits(r) {
            let mut lo = 0.;
            let mut hi = r;
            for _ in 0..25 {
                let m = (lo + hi) / 2.;
                if fits(m) {
                    lo = m;
                } else {
                    hi = m;
                }
            }
            r = lo;
        }
        let depth = t.offset(r - margin);
        if depth < 0.001 {
            *limited |= t.tip > 0. && r - margin < t.tip;
            return None;
        }
        let q = t.round([x + nx * r, y + ny * r, t.top - depth]);
        (q[2] < t.top - 1e-9).then_some(q)
    }

    fn polygon(&self, stats: &mut Stats) -> Plan<Vec<Vec<Pose>>> {
        let cap = self.tool.at(self.tool.depth) + (self.region.arc + 0.0015);
        let spacing = self.tool.spacing;
        let mut rows = Vec::new();
        let mut seen = HashSet::new();
        let mut offset = 0;
        for wire in &self.region.loops {
            let mut samples = Vec::new();
            let count = wire.len() - 1;
            for i in 0..count {
                check(self.cancelled)?;
                let e = &self.edges[offset + i];
                let prev = &self.edges[offset + (i + count - 1) % count];
                let near = self
                    .edges
                    .iter()
                    .filter(|f| e.overlap(f.lo, f.hi, 2. * cap + 0.002))
                    .collect::<Vec<_>>();
                let n = (e.len / spacing).ceil() as usize;
                let ([px, py], [nx, ny]) = (prev.normal, e.normal);
                let turn = atan2(px * ny - py * nx, px * nx + py * ny);
                let fan = if turn < 0. {
                    (-turn * cap / spacing).ceil() as usize
                } else {
                    0
                };
                stats.work += (n + fan + 1) as u64 * (near.len() + self.edges.len()) as u64;
                if stats.work > WORK || samples.len() + n + fan > 100000 {
                    return Err(COMPLEX.into());
                }
                for j in 0..fan {
                    if j % 128 == 0 {
                        check(self.cancelled)?;
                    }
                    let (s, c) = trig(atan2(py, px) + turn * j as f64 / fan as f64);
                    samples.push(self.sample(&near, e.a, [c, s], &mut stats.tip_limited));
                }
                let mut along = |t: f64| {
                    self.sample(
                        &near,
                        std::array::from_fn(|k| e.a[k] + e.delta[k] * t),
                        e.normal,
                        &mut stats.tip_limited,
                    )
                };
                let mut last = along(0.);
                samples.push(last);
                for j in 1..=n {
                    if j % 128 == 0 {
                        check(self.cancelled)?;
                    }
                    let mut hi = j as f64 / n as f64;
                    let next = along(hi);
                    if last.is_some() != next.is_some() {
                        let mut lo = (j - 1) as f64 / n as f64;
                        let mut limit = last.or(next);
                        while (hi - lo) * e.len > 0.0005 {
                            let mid = (lo + hi) / 2.;
                            let q = along(mid);
                            if q.is_some() {
                                limit = q;
                            }
                            if q.is_some() == last.is_some() {
                                lo = mid;
                            } else {
                                hi = mid;
                            }
                        }
                        samples.push(limit);
                    }
                    samples.push(next);
                    last = next;
                }
            }
            offset += count;
            self.emit(samples, &mut rows, &mut seen, stats)?;
        }
        Ok(rows)
    }

    fn emit(
        &self,
        samples: Vec<Option<Pose>>,
        rows: &mut Vec<Vec<Pose>>,
        seen: &mut HashSet<([u64; 3], [u64; 3])>,
        stats: &mut Stats,
    ) -> Plan<()> {
        let end = |row: &mut Vec<Pose>, rows: &mut Vec<Vec<Pose>>| {
            if !row.is_empty() {
                rows.push(std::mem::take(row));
            }
        };
        let key = |q: Pose| q.map(|v| if v == 0. { 0 } else { v.to_bits() });
        let mut previous: Option<Pose> = None;
        let mut row = Vec::new();
        for (i, &sample) in samples.iter().enumerate() {
            if i % 64 == 0 {
                check(self.cancelled)?;
            }
            let Some(q) = sample else {
                end(&mut row, rows);
                previous = None;
                continue;
            };
            let inside = |wire: &Vec<Point>| {
                let mut hit = false;
                for pair in wire.windows(2) {
                    let (a, b) = (pair[0], pair[1]);
                    if (a[1] > q[1]) != (b[1] > q[1])
                        && q[0] < a[0] + (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1])
                    {
                        hit = !hit;
                    }
                }
                hit
            };
            if self
                .region
                .loops
                .iter()
                .enumerate()
                .any(|(j, w)| inside(w) != (j == 0))
                || !self.safe(q, q)
            {
                stats.rejected += 1;
                end(&mut row, rows);
                previous = None;
                continue;
            }
            if let Some(a) = previous {
                if a == q {
                    continue;
                }
                let (u, v) = (key(a), key(q));
                let edge = if u < v { (u, v) } else { (v, u) };
                if seen.contains(&edge) {
                    end(&mut row, rows);
                } else if self.safe(a, q) {
                    if row.is_empty() {
                        row.push(a);
                    }
                    row.push(q);
                    seen.insert(edge);
                } else {
                    stats.rejected += 1;
                    end(&mut row, rows);
                }
            }
            previous = Some(q);
        }
        end(&mut row, rows);
        if let Some(q) = previous {
            if rows.is_empty() && samples.iter().flatten().all(|&v| v == q) {
                rows.push(vec![q, q]);
            }
        }
        Ok(())
    }
}

#[derive(Default)]
struct Stats {
    work: u64,
    holes: usize,
    rejected: usize,
    tip_limited: bool,
}

#[path = "carve_map.rs"]
mod map;

pub(super) fn generate(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    let top = num(&p["top"])?;
    let (tip, slope, height) = cone(p)?;
    let oz = origin.position[2];
    let depth = num(&p["depth"])?
        .min(num(&p["flute"])?)
        .min(height)
        .min(top - num(&limits["bottom"])?);
    let regions = regions(input, cancelled)?;
    if depth < 0.001
        || num(&limits["top"])? < top - 1e-9
        || oz + fixed3(num(&p["safe"])? - oz) <= top
    {
        return Err("Confira a profundidade, os limites e o Z seguro do bloco.".into());
    }
    let spacing = p["meshTolerance"].as_f64().unwrap_or(0.1).clamp(0.03, 0.2);
    let tool = Cutter {
        origin,
        radius: num(&p["diameter"])? / 2.,
        top,
        tip,
        depth,
        slope,
        spacing,
    };
    let mut paths = Vec::new();
    let mut maps = Vec::new();
    let mut stats = Stats::default();
    let mut residual_area = 0.;
    for region in &regions {
        check(cancelled)?;
        let edges = region
            .loops
            .iter()
            .flat_map(|wire| wire.windows(2).map(|pair| Side::new(pair[0], pair[1])))
            .collect();
        let sweep = Sweep {
            region,
            edges,
            tool: &tool,
            cancelled,
        };
        stats.holes += region.loops.len() - 1;
        let rows = if let Some(circular) = region.circular {
            sweep.circular(circular, &mut stats)?
        } else {
            sweep.polygon(&mut stats)?
        };
        let (map, area) = map::residual(&sweep, &rows)?;
        residual_area += area;
        maps.push(map);
        paths.extend(rows);
    }
    if paths.is_empty() {
        return Err("A ponta não cabe nas regiões selecionadas na profundidade disponível.".into());
    }
    let mut min_depth = f64::INFINITY;
    let mut peak = 0_f64;
    for q in paths.iter().flatten() {
        min_depth = min_depth.min(top - q[2]);
        peak = peak.max(top - q[2]);
    }
    Ok(
        json!({"paths":paths,"vcarve":{"holes":stats.holes,"maps":maps,"minDepth":min_depth,"peakDepth":peak,
        "peakWidth":2.*tool.at(peak),"residualArea":residual_area,"rejected":stats.rejected,"tipLimited":stats.tip_limited}}),
    )
}
