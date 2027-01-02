//! cavity.js: closed chains of a horizontal section of the STL. Vertex
//! identity is exact. Near endpoints are never joined to close a mesh gap.
//!
//! `detect` runs when a point is picked, `openings` draws one section, and
//! `geometry` checks the saved chains again before every calculation.
use super::region::{check, extent, join, key, load_edges, order, Edge, Plan, Point};
use super::region::{Region, Stop, EDGES};
use oficina_parity::kernels::PlanarIndex;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

const BUDGET: u64 = 30_000_000;
const TRIANGLES: usize = 500_000;
pub(super) type Loop = Vec<Point>;
type Vertex = [f64; 3];

/// Work of one search. Past the limit no further height is tried.
#[derive(Default)]
struct Work(u64);

impl Work {
    fn tick(&mut self) -> Plan<()> {
        self.add(1)
    }
    fn add(&mut self, count: u64) -> Plan<()> {
        self.0 += count;
        if self.0 > BUDGET {
            return Err("Busca automática da cavidade muito complexa. Informe a altura da silhueta e selecione novamente.".into());
        }
        Ok(())
    }
}

fn turn(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

/// Squared distance from a segment to a point.
fn nearest([a, b]: Edge, [x, y]: Point) -> f64 {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let q = dx * dx + dy * dy;
    let t = if q == 0. {
        0.
    } else {
        (((x - a[0]) * dx + (y - a[1]) * dy) / q).clamp(0., 1.)
    };
    let (u, v) = (x - (a[0] + t * dx), y - (a[1] + t * dy));
    u * u + v * v
}

fn touch(s: Edge, t: Edge) -> bool {
    let ([a, b], [c, d]) = (s, t);
    let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
    let (vx, vy) = (d[0] - c[0], d[1] - c[1]);
    let (qx, qy) = (c[0] - a[0], c[1] - a[1]);
    let det = ux * vy - uy * vx;
    if det != 0. {
        let along = (qx * vy - qy * vx) / det;
        let other = (qx * uy - qy * ux) / det;
        if (0.0..=1.).contains(&along) && (0.0..=1.).contains(&other) {
            return true;
        }
    }
    [nearest(s, c), nearest(s, d), nearest(t, a), nearest(t, b)].contains(&0.)
}

fn inside(points: &[Point], [x, y]: Point) -> bool {
    let mut found = false;
    let mut b = points[points.len() - 1];
    for &a in points {
        if (a[1] > y) != (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] {
            found = !found;
        }
        b = a;
    }
    found
}

fn area(points: &[Point]) -> f64 {
    let fan = points[1..].windows(2);
    fan.fold(0., |sum, w| sum + turn(points[0], w[0], w[1])) / 2.
}

fn holds([x0, x1, y0, y1]: [f64; 4], [x, y]: Point) -> bool {
    x >= x0 && x <= x1 && y >= y0 && y <= y1
}

fn sides(points: &[Point]) -> impl Iterator<Item = Edge> + '_ {
    (0..points.len()).map(|i| [points[i], points[(i + 1) % points.len()]])
}

/// The index of valid chains, with their edges in order.
fn chains(loops: &[Loop], work: &mut Work, cancelled: Stop) -> Plan<(PlanarIndex, Vec<Edge>)> {
    for points in loops {
        for (i, &b) in points.iter().enumerate() {
            let a = points[(i + points.len() - 1) % points.len()];
            let c = points[(i + 1) % points.len()];
            let dot = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
            if turn(a, b, c) == 0. && dot < 0. {
                return Err("Contorno da cavidade volta sobre a mesma aresta.".into());
            }
        }
    }
    let edges: Vec<_> = loops.iter().flat_map(|l| sides(l)).collect();
    let mut index = PlanarIndex::default();
    load_edges(&mut index, &edges)?;
    let mut first = 0;
    for points in loops {
        let size = points.len();
        for i in 0..size {
            let id = first + i;
            if id % 1024 == 0 {
                check(cancelled)?;
            }
            let [a, b] = edges[id];
            if a == b {
                return Err("Contorno da cavidade contém uma aresta sem comprimento.".into());
            }
            let count = index.validate(id, first + (i + 1) % size, first + (i + size - 1) % size);
            work.add(u64::from(count.unsigned_abs()))?;
            if count < 0 {
                return Err(
                    "Contornos da cavidade se cruzam ou se tocam. Selecione outra altura.".into(),
                );
            }
        }
        first += size;
    }
    Ok((index, edges))
}

fn model_size(model: &Value) -> Plan<Vertex> {
    serde_json::from_value::<Vertex>(model["size"].clone())
        .ok()
        .filter(|s| s[0] > 0. && s[1] > 0. && s[2] >= 0.)
        .ok_or_else(|| "Modelo inválido para selecionar cavidade.".into())
}

struct Facet {
    vertices: [usize; 3],
    low: f64,
    high: f64,
}

struct Solid {
    size: Vertex,
    vertices: Vec<Vertex>,
    facets: Vec<Facet>,
    /// Heights of the vertices, from the highest.
    levels: Vec<f64>,
}

impl Solid {
    fn new(model: &Value, cancelled: Stop) -> Plan<Self> {
        let size = model_size(model)?;
        let rows = model["triangles"]
            .as_array()
            .filter(|rows| !rows.is_empty() && rows.len() <= TRIANGLES)
            .ok_or("STL inválido ou muito grande para selecionar cavidade.")?;
        let mut ids = HashMap::new();
        let mut vertices: Vec<Vertex> = Vec::new();
        let mut facets = Vec::with_capacity(rows.len());
        for (n, row) in rows.iter().enumerate() {
            if n % 4096 == 0 {
                check(cancelled)?;
            }
            let t: [f64; 9] = serde_json::from_value(row.clone())
                .map_err(|_| "STL contém coordenadas inválidas.")?;
            let corners = [0, 3, 6].map(|k| {
                let p = [t[k], t[k + 1], t[k + 2]];
                *ids.entry(p.map(key)).or_insert_with(|| {
                    vertices.push(p);
                    vertices.len() - 1
                })
            });
            let [a, b, c] = corners.map(|i: usize| vertices[i][2]);
            facets.push(Facet {
                vertices: corners,
                low: a.min(b).min(c),
                high: a.max(b).max(c),
            });
        }
        // Both zeros are the same height, as in a JavaScript Set.
        let mut levels: Vec<_> = vertices.iter().map(|p| p[2] + 0.).collect();
        levels.sort_by(|a, b| b.total_cmp(a));
        levels.dedup();
        Ok(Self {
            size,
            vertices,
            facets,
            levels,
        })
    }

    fn scale(&self) -> f64 {
        self.size.into_iter().fold(1., f64::max)
    }

    /// Facets which cross some height, from the highest one.
    fn descending(&self) -> Vec<usize> {
        let steep = |&i: &usize| self.facets[i].high > self.facets[i].low;
        let mut ids: Vec<_> = (0..self.facets.len()).filter(steep).collect();
        let high = |i: usize| self.facets[i].high + 0.;
        ids.sort_by(|&a, &b| high(b).total_cmp(&high(a)));
        ids
    }

    /// Height of the surface over a point, or minus infinity.
    fn hit(&self, p: Point) -> f64 {
        let mut highest = f64::NEG_INFINITY;
        for t in &self.facets {
            let [a, b, c] = t.vertices.map(|i| self.vertices[i]);
            let [u, v, w] = [a, b, c].map(|[x, y, _]| [x, y]);
            let den = turn(u, v, w);
            if den == 0. {
                continue;
            }
            let r = turn(p, v, w) / den;
            let s = turn(u, p, w) / den;
            let q = 1. - r - s;
            if r >= -1e-12 && s >= -1e-12 && q >= -1e-12 {
                highest = highest.max(r * a[2] + s * b[2] + q * c[2]);
            }
        }
        highest
    }

    /// Moves a plane away from its own vertices, never past another height.
    fn plane(&self, z: f64) -> Plan<f64> {
        let Some(i) = self.levels.iter().position(|&level| level == z) else {
            return Ok(z);
        };
        let Some(&next) = self.levels.get(i + 1) else {
            return Ok(z);
        };
        let plane = z - (self.scale() * 1e-9).min((z - next) / 4.);
        if !(plane < z && plane > next) {
            return Err(
                "Alturas do STL próximas demais para distinguir a cadeia da cavidade.".into(),
            );
        }
        Ok(plane)
    }

    /// Closed chains of the facets given, which must be those of the plane.
    fn section(
        &self,
        active: &[usize],
        z: f64,
        work: &mut Work,
        cancelled: Stop,
    ) -> Plan<Vec<Loop>> {
        let mut names: HashMap<[usize; 2], usize> = HashMap::new();
        let mut trace = Trace::default();
        let mut seen = HashSet::new();
        for &id in active {
            work.tick()?;
            let ids = self.facets[id].vertices;
            let mut hits = Vec::with_capacity(2);
            for i in 0..3 {
                let (i, j) = (ids[i], ids[(i + 1) % 3]);
                if (self.vertices[i][2] > z) == (self.vertices[j][2] > z) {
                    continue;
                }
                let name = [i.min(j), i.max(j)];
                hits.push(*names.entry(name).or_insert_with(|| {
                    let [a, b] = name.map(|i| self.vertices[i]);
                    let t = (z - a[2]) / (b[2] - a[2]);
                    trace.point([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])
                }));
            }
            if hits.is_empty() {
                continue;
            }
            if hits.len() != 2 || hits[0] == hits[1] {
                return Err("Interseção ambígua na cavidade. Selecione outra altura.".into());
            }
            if seen.insert([hits[0].min(hits[1]), hits[0].max(hits[1])]) {
                trace.link([hits[0], hits[1]]);
            }
        }
        if trace.segments.is_empty() {
            return Err("Nenhuma cadeia fechada nessa altura.".into());
        }
        let errors = [
            "Cadeia da cavidade aberta ou ramificada no STL. Selecione outra altura ou repare a malha.",
            "Cadeia da cavidade não fecha corretamente.",
            "Contorno de cavidade aberto ou sem área.",
        ];
        let loops = trace.loops(errors, &mut || Ok(()))?;
        chains(&loops, work, cancelled)?;
        Ok(loops)
    }
}

/// Segments between named points, to follow into closed loops.
#[derive(Default)]
struct Trace {
    points: Vec<Point>,
    segments: Vec<[usize; 2]>,
    joints: Vec<Vec<usize>>,
}

impl Trace {
    fn point(&mut self, p: Point) -> usize {
        self.points.push(p);
        self.joints.push(Vec::new());
        self.points.len() - 1
    }

    fn link(&mut self, ends: [usize; 2]) {
        for end in ends {
            self.joints[end].push(self.segments.len());
        }
        self.segments.push(ends);
    }

    fn loops(
        &self,
        [branch, twice, open]: [&str; 3],
        tick: &mut dyn FnMut() -> Plan<()>,
    ) -> Plan<Vec<Loop>> {
        if self.joints.iter().any(|j| j.len() != 2) {
            return Err(branch.into());
        }
        let mut used = vec![false; self.segments.len()];
        let mut loops = Vec::new();
        for i in 0..self.segments.len() {
            if used[i] {
                continue;
            }
            let start = self.segments[i][0];
            let (mut current, mut edge) = (start, Some(i));
            let mut found = Vec::new();
            while let Some(id) = edge {
                tick()?;
                if used[id] {
                    return Err(twice.into());
                }
                used[id] = true;
                found.push(self.points[current]);
                let [a, b] = self.segments[id];
                current = if a == current { b } else { a };
                edge = self.joints[current].iter().copied().find(|&n| !used[n]);
                if current == start {
                    break;
                }
            }
            if current != start || found.len() < 3 || area(&found) == 0. {
                return Err(open.into());
            }
            loops.push(found);
        }
        Ok(loops)
    }
}

/// The smallest chain around the point, followed by its direct islands.
fn choose(
    loops: &[Loop],
    seed: Point,
    scale: f64,
    work: &mut Work,
    parity: usize,
) -> Plan<Vec<Loop>> {
    let bounds: Vec<_> = loops.iter().map(|l| extent(l)).collect();
    let areas: Vec<_> = loops.iter().map(|l| area(l).abs()).collect();
    let epsilon = scale * 1e-11;
    let mut around = Vec::new();
    for (k, points) in loops.iter().enumerate() {
        if !holds(bounds[k], seed) {
            continue;
        }
        for side in sides(points) {
            work.tick()?;
            if nearest(side, seed) <= epsilon * epsilon {
                return Err(
                    "Ponto sobre a borda da cavidade. Clique mais para dentro da abertura.".into(),
                );
            }
        }
        if inside(points, seed) {
            around.push(k);
        }
    }
    let chosen = around
        .iter()
        .copied()
        .reduce(|a, b| if areas[a] < areas[b] { a } else { b })
        .filter(|_| around.len() % 2 == parity)
        .ok_or("O ponto não está em uma cavidade fechada nessa altura.")?;
    let mut result = vec![loops[chosen].clone()];
    for (k, points) in loops.iter().enumerate() {
        let p = points[0];
        if k == chosen
            || areas[k] >= areas[chosen]
            || !holds(bounds[chosen], p)
            || !inside(&loops[chosen], p)
        {
            continue;
        }
        let mut direct = true;
        for (j, other) in loops.iter().enumerate() {
            if j == chosen
                || j == k
                || areas[j] <= areas[k]
                || areas[j] >= areas[chosen]
                || !holds(bounds[j], p)
            {
                continue;
            }
            work.tick()?;
            if inside(other, p) {
                direct = false;
                break;
            }
        }
        if direct {
            result.push(points.clone());
        }
    }
    Ok(result)
}

/// The limits of an open section, where points with equal coordinates join.
/// A later point replaces the earlier one, which may differ in a zero's sign.
#[derive(Default)]
struct Border {
    ids: HashMap<[u64; 2], usize>,
    trace: Trace,
    /// Axis along the piece border and width, for each edge of a mouth.
    channels: HashMap<[[u64; 2]; 2], (usize, f64)>,
}

fn pair(side: Edge) -> [[u64; 2]; 2] {
    let mut ends = side.map(|p| p.map(key));
    ends.sort_unstable();
    ends
}

impl Border {
    fn add(&mut self, side: Edge, channel: Option<(usize, f64)>) {
        let names = side.map(|p| p.map(key));
        if names[0] == names[1] {
            return;
        }
        let ends = [0, 1].map(|i| {
            let trace = &mut self.trace;
            let id = *self
                .ids
                .entry(names[i])
                .or_insert_with(|| trace.point(side[i]));
            trace.points[id] = side[i];
            id
        });
        self.trace.link(ends);
        if let Some(channel) = channel {
            self.channels.insert(pair(side), channel);
        }
    }
}

/// The empty part of a section which reaches an edge of the piece through a
/// mouth narrower than itself. New edges lie only on the piece rectangle.
fn open_section(
    loops: &[Loop],
    seed: Point,
    [width, height, _]: Vertex,
    work: &mut Work,
    cancelled: Stop,
) -> Plan<Vec<Loop>> {
    // Axis, position, length and the direction into the piece.
    let borders = [
        (0, 0., height, 1.),
        (0, width, height, -1.),
        (1, 0., width, 1.),
        (1, height, width, -1.),
    ];
    let mut breaks = borders.map(|(_, _, length, _)| vec![0., length]);
    let mut border = Border::default();
    for side in loops.iter().flat_map(|l| sides(l)) {
        work.tick()?;
        let [a, b] = side;
        let mut on = false;
        for (&(axis, value, _, _), breaks) in borders.iter().zip(&mut breaks) {
            for p in side {
                if p[axis] == value {
                    breaks.push(p[1 - axis] + 0.);
                }
            }
            on |= a[axis] == value && b[axis] == value;
        }
        if !on {
            border.add(side, None);
        }
    }
    for (&(axis, value, length, inward), breaks) in borders.iter().zip(&mut breaks) {
        breaks.sort_by(f64::total_cmp);
        breaks.dedup();
        let across = 1 - axis;
        let mut free = Vec::with_capacity(breaks.len());
        for w in breaks.windows(2) {
            // A ray into the piece tells the material next to this border.
            let position = (w[0] + w[1]) / 2.;
            let mut solid = false;
            for points in loops {
                let mut b = points[points.len() - 1];
                for &a in points {
                    work.tick()?;
                    if (a[across] > position) != (b[across] > position) {
                        let hit = a[axis]
                            + (position - a[across]) * (b[axis] - a[axis])
                                / (b[across] - a[across]);
                        if (hit - value) * inward > 0. {
                            solid = !solid;
                        }
                    }
                    b = a;
                }
            }
            free.push(!solid);
        }
        let point = |v: f64| if axis == 0 { [value, v] } else { [v, value] };
        let mut i = 0;
        while i < free.len() {
            if !free[i] {
                i += 1;
                continue;
            }
            let first = i;
            while i < free.len() && free[i] {
                i += 1;
            }
            let (lo, hi) = (breaks[first], breaks[i]);
            let channel = (lo > 0. && hi < length).then_some((across, hi - lo));
            for w in breaks[first..=i].windows(2) {
                border.add([point(w[0]), point(w[1])], channel);
            }
        }
    }
    if border.channels.is_empty() {
        return Err(
            "A cavidade não tem um canal delimitado até a borda da peça nessa altura.".into(),
        );
    }
    let errors = [
        "Limite aberto da cavidade é ambíguo nessa altura.",
        "Limite da abertura não fecha corretamente.",
        "Abertura sem contorno fechado dentro dos limites da peça.",
    ];
    let regions = border.trace.loops(errors, &mut || work.tick())?;
    chains(&regions, work, cancelled)?;
    let scale = width.max(height).max(1.);
    let chosen = choose(&regions, seed, scale, work, 1)?;
    let [x0, x1, y0, y1] = extent(&chosen[0]);
    let span = [x1 - x0, y1 - y0];
    // A recessed terrace between two blocks also touches the border. Only a
    // mouth narrower than the space behind it belongs to a cavity.
    let wider = |&(axis, width): &(usize, f64)| span[axis] > width + scale * 1e-10;
    if !sides(&chosen[0]).any(|side| border.channels.get(&pair(side)).is_some_and(wider)) {
        return Err("O ponto não pertence a uma cavidade com canal até a borda.".into());
    }
    Ok(chosen)
}

fn bounds_json(points: &[Point]) -> Value {
    let [x0, x1, y0, y1] = extent(points);
    json!({"min":[x0, y0],"max":[x1, y1]})
}

/// detectCavity: the saved selection for a picked point, at a given height or
/// at the highest one which closes around it.
pub(super) fn detect(model: &Value, at: &Value, cancelled: Stop) -> Plan<Value> {
    let data = Solid::new(model, cancelled)?;
    let [width, height, depth] = data.size;
    let seed = ["x", "y"].map(|k| at[k].as_f64().unwrap_or(f64::NAN));
    if !(seed[0] >= 0. && seed[0] <= width && seed[1] >= 0. && seed[1] <= height) {
        return Err("Clique dentro da peça para selecionar uma cavidade.".into());
    }
    let manual = !at["z"].is_null();
    let z = at["z"].as_f64().unwrap_or(f64::NAN);
    if manual && !(z <= 0. && z >= -depth) {
        return Err("Altura da silhueta deve ficar entre a base e o topo do STL.".into());
    }
    let hit = data.hit(seed);
    let candidates: Vec<_> = if manual {
        vec![z]
    } else {
        let free = |&v: &f64| v > hit && v >= -depth && v <= 0.;
        data.levels.iter().copied().filter(free).collect()
    };
    if candidates.is_empty() {
        return Err(
            "Clique na abertura ou no fundo de uma cavidade, não sobre o topo da peça.".into(),
        );
    }
    let scale = width.max(height).max(1.);
    let mut work = Work::default();
    let starts = data.descending();
    let mut active = Vec::new();
    let mut start = 0;
    let mut last = None;
    for &level in &candidates {
        check(cancelled)?;
        work.tick()?;
        let exact = data.plane(level)?;
        let plane = if manual {
            exact
        } else {
            exact.min(level - data.scale() * 1e-9)
        };
        if !manual && plane <= hit {
            continue;
        }
        while start < starts.len() && data.facets[starts[start]].high > plane {
            active.push(starts[start]);
            start += 1;
        }
        // The planes only go down: a facet left above never comes back.
        active.retain(|&id: &usize| data.facets[id].low < plane);
        let found = data
            .section(&active, plane, &mut work, cancelled)
            .and_then(|section| {
                let closed = choose(&section, seed, scale, &mut work, 0);
                match closed {
                    Ok(loops) => Ok((loops, false)),
                    Err(error) if !hit.is_finite() || hit >= plane => Err(error),
                    Err(_) => open_section(&section, seed, data.size, &mut work, cancelled)
                        .map(|loops| (loops, true)),
                }
            });
        match found {
            Ok((loops, clipped)) => {
                let bounds = bounds_json(&loops[0]);
                let mut result = json!({"planeZ":plane,"loops":loops,"bounds":bounds,"seed":seed});
                if clipped {
                    result["clippedToModelBounds"] = json!(true);
                }
                return Ok(result);
            }
            Err(error) if manual || work.0 > BUDGET || error == "cancelled" => return Err(error),
            Err(error) => last = Some(error),
        }
    }
    Err(last.unwrap_or_else(|| {
        concat!(
            "Não foi encontrada uma cavidade fechada nesse ponto. ",
            "Informe a altura da silhueta ou selecione outra abertura."
        )
        .into()
    }))
}

/// cavitySectionOpenings: every opening of one section, only to draw it.
pub(super) fn openings(model: &Value, z: Option<f64>, cancelled: Stop) -> Plan<Value> {
    struct Ring {
        area: f64,
        bounds: [f64; 4],
        depth: usize,
        parent: Option<usize>,
    }
    let data = Solid::new(model, cancelled)?;
    let mut work = Work::default();
    let height = z.unwrap_or(data.levels[0]);
    if !(height <= 0. && height >= -data.size[2]) {
        return Ok(json!([]));
    }
    let exact = data.plane(height)?;
    let plane = if z.is_some() {
        exact
    } else {
        exact.min(height - data.scale() * 1e-9)
    };
    let mut active = data.descending();
    active.retain(|&i| data.facets[i].high > plane && data.facets[i].low < plane);
    let loops = data.section(&active, plane, &mut work, cancelled)?;
    let mut rings: Vec<_> = loops
        .iter()
        .map(|l| Ring {
            area: area(l).abs(),
            bounds: extent(l),
            depth: 0,
            parent: None,
        })
        .collect();
    for i in 0..rings.len() {
        check(cancelled)?;
        for j in 0..rings.len() {
            work.tick()?;
            if rings[j].area <= rings[i].area || !holds(rings[j].bounds, loops[i][0]) {
                continue;
            }
            work.add(loops[j].len() as u64 + 1)?;
            if !inside(&loops[j], loops[i][0]) {
                continue;
            }
            rings[i].depth += 1;
            if rings[i]
                .parent
                .is_none_or(|k| rings[j].area < rings[k].area)
            {
                rings[i].parent = Some(j);
            }
        }
    }
    let result = (0..rings.len())
        .filter(|&i| rings[i].depth % 2 == 1)
        .map(|i| {
            let islands = (0..rings.len()).filter(|&j| rings[j].parent == Some(i));
            let all: Vec<_> = std::iter::once(i)
                .chain(islands)
                .map(|j| &loops[j])
                .collect();
            json!({"planeZ":plane,"loops":all,"bounds":bounds_json(&loops[i])})
        })
        .collect();
    Ok(result)
}

/// selectedCavities. A list is final even when empty. An operation saved by an
/// older version has one cavity.
pub(super) fn selected(p: &Value) -> Result<Vec<&Value>, &'static str> {
    if let Some(list) = p.get("areaCavities") {
        let list = list
            .as_array()
            .ok_or("Lista de cavidades inválida. Selecione novamente.")?;
        return Ok(list.iter().collect());
    }
    let one = &p["areaCavity"];
    Ok(if super::active(one) {
        vec![one]
    } else {
        vec![]
    })
}

/// A saved chain with every coordinate inside the piece.
struct Saved {
    loops: Vec<Loop>,
    /// Absent when the caller does not ask for it.
    seed: Option<Point>,
}

fn saved(size: Vertex, data: &Value, check_seed: bool) -> Plan<Saved> {
    let rows = data["loops"]
        .as_array()
        .filter(|rows| !rows.is_empty())
        .ok_or("Selecione uma cavidade antes de calcular.")?;
    let seed = serde_json::from_value::<Point>(data["seed"].clone()).ok();
    let plane = data["planeZ"].as_f64();
    if !plane.is_some_and(|z| z <= 0. && z >= -size[2]) || check_seed && seed.is_none() {
        return Err("Dados da cavidade inválidos. Selecione novamente.".into());
    }
    let mut count = 0;
    let mut loops = Vec::with_capacity(rows.len());
    for row in rows {
        let row = row
            .as_array()
            .filter(|row| row.len() >= 3)
            .ok_or("Contorno da cavidade inválido.")?;
        count += row.len();
        if count > EDGES {
            return Err("Contorno da cavidade muito complexo. Simplifique o STL.".into());
        }
        let within = |p: &Point| (0..2).all(|i| p[i] >= 0. && p[i] <= size[i]);
        let points: Option<Loop> = row
            .iter()
            .map(|p| serde_json::from_value(p.clone()).ok().filter(within))
            .collect();
        loops.push(points.ok_or("Coordenadas da cavidade fora do modelo. Selecione novamente.")?);
    }
    let [x0, x1, y0, y1] = extent(&loops[0]);
    let corner = |name: &str| serde_json::from_value::<Point>(data["bounds"][name].clone()).ok();
    if corner("min") != Some([x0, y0]) || corner("max") != Some([x1, y1]) {
        return Err("Limites da cavidade inválidos. Selecione novamente.".into());
    }
    Ok(Saved {
        loops,
        seed: seed.filter(|_| check_seed),
    })
}

fn single(
    Saved { loops, seed }: Saved,
    outside: bool,
    frame: Option<[Point; 2]>,
    cancelled: Stop,
) -> Plan<Region> {
    if loops.iter().any(|l| area(l) == 0.) {
        return Err("Contorno da cavidade sem área.".into());
    }
    let (mut index, edges) = chains(&loops, &mut Work::default(), cancelled)?;
    for (i, island) in loops.iter().enumerate().skip(1) {
        if !inside(&loops[0], island[0]) {
            return Err("Ilha fora do contorno da cavidade.".into());
        }
        for other in &loops[1..i] {
            if inside(other, island[0]) || inside(island, other[0]) {
                return Err("Ilhas da cavidade inválidas ou sobrepostas.".into());
            }
        }
    }
    if seed.is_some_and(|[x, y]| !index.inside(x, y)) {
        return Err("O ponto salvo não pertence à cavidade. Selecione novamente.".into());
    }
    Ok(Region::chain(index, edges, loops.len(), outside, frame))
}

/// One region for each selected cavity, in the order of the selection.
pub(super) struct Cavities {
    pub regions: Vec<Region>,
    /// Lowest and highest corner of each opening.
    pub bounds: Vec<[Point; 2]>,
    pub planes: Vec<f64>,
    pub islands: usize,
}

/// createCavityGeometry. Without `check_seed`, a saved chain may come from a
/// CAD face, where no point was picked.
pub(super) fn geometry(
    model: &Value,
    selections: &[&Value],
    check_seed: bool,
    cancelled: Stop,
) -> Plan<Cavities> {
    if selections.is_empty() {
        return Err("Selecione uma ou mais cavidades antes de calcular.".into());
    }
    let rows = |data: &&Value| data["loops"].as_array().cloned().unwrap_or_default();
    let count = |row: &Value| row.as_array().map_or(0, Vec::len);
    let total: usize = selections
        .iter()
        .flat_map(rows)
        .map(|row| count(&row))
        .sum();
    if selections.len() > 1 && total > EDGES {
        return Err("Contornos das cavidades muito complexos. Simplifique o STL.".into());
    }
    let size = model_size(model)?;
    let mut result = Cavities {
        regions: Vec::new(),
        bounds: Vec::new(),
        planes: Vec::new(),
        islands: 0,
    };
    for data in selections {
        check(cancelled)?;
        let chain = saved(size, data, check_seed)?;
        let [x0, x1, y0, y1] = extent(&chain.loops[0]);
        result.islands += chain.loops.len() - 1;
        result.bounds.push([[x0, y0], [x1, y1]]);
        result
            .planes
            .push(data["planeZ"].as_f64().unwrap_or(f64::NAN));
        result.regions.push(single(chain, false, None, cancelled)?);
    }
    Ok(result)
}

/// createClosedContourGeometry. A profile offset may leave the piece, so the
/// contour is asked in a frame of its own, from its lowest corner.
pub(super) fn closed_contour(
    points: &[Point],
    seed: Point,
    outside: bool,
    cancelled: Stop,
) -> Plan<Region> {
    let [x0, x1, y0, y1] = extent(points);
    if !(x1 - x0 > 0. && y1 - y0 > 0.) {
        return Err("Modelo inválido para selecionar cavidade.".into());
    }
    if points.len() < 3 {
        return Err("Contorno da cavidade inválido.".into());
    }
    if points.len() > EDGES {
        return Err("Contorno da cavidade muito complexo. Simplifique o STL.".into());
    }
    let local = |[x, y]: Point| [x - x0, y - y0];
    let chain = Saved {
        loops: vec![points.iter().map(|&p| local(p)).collect()],
        seed: Some(local(seed)),
    };
    single(chain, outside, Some([[x0, y0], [x1, y1]]), cancelled)
}

struct Node {
    bounds: [f64; 4],
    items: Vec<usize>,
    children: Option<Box<[Node; 2]>>,
}

fn tree(ids: &[u32], rows: &[[f64; 4]]) -> Node {
    if ids.len() <= 8 {
        let items: Vec<_> = ids.iter().map(|&i| i as usize).collect();
        return Node {
            bounds: items
                .iter()
                .map(|&i| rows[i])
                .reduce(join)
                .unwrap_or_default(),
            items,
            children: None,
        };
    }
    let (left, right) = ids.split_at(ids.len() / 2);
    let children = [tree(left, rows), tree(right, rows)];
    Node {
        bounds: join(children[0].bounds, children[1].bounds),
        items: vec![],
        children: Some(Box::new(children)),
    }
}

fn meet(a: [f64; 4], b: [f64; 4]) -> bool {
    a[0] <= b[1] && b[0] <= a[1] && a[2] <= b[3] && b[2] <= a[3]
}

/// cavityOpeningGroups: openings already validated, joined where they touch,
/// repeat or overlap. A pocket inside the island of another stays apart.
pub(super) fn groups(cavities: &[Vec<Loop>]) -> Plan<Vec<Vec<usize>>> {
    struct Opening<'a> {
        loops: &'a [Loop],
        bounds: [f64; 4],
        edges: Vec<Edge>,
        rows: Vec<[f64; 4]>,
        root: Node,
    }
    fn root(parent: &mut [usize], mut i: usize) -> usize {
        while parent[i] != i {
            parent[i] = parent[parent[i]];
            i = parent[i];
        }
        i
    }
    let open = |loops| {
        let loops: &[Loop] = loops;
        let edges: Vec<_> = loops.iter().flat_map(|l| sides(l)).collect();
        let rows: Vec<_> = edges.iter().map(|e| extent(e)).collect();
        Opening {
            loops,
            bounds: extent(&loops[0]),
            root: tree(&order(&rows, 8), &rows),
            edges,
            rows,
        }
    };
    let openings: Vec<_> = cavities.iter().map(|loops| open(loops)).collect();
    let mut work = Work::default();
    let mut overlaps = |a: &Opening, b: &Opening| -> Plan<bool> {
        if !meet(a.bounds, b.bounds) {
            return Ok(false);
        }
        let crosses =
            |i: usize, j: usize| meet(a.rows[i], b.rows[j]) && touch(a.edges[i], b.edges[j]);
        let mut stack = vec![(&a.root, &b.root)];
        while let Some((first, second)) = stack.pop() {
            work.tick()?;
            if !meet(first.bounds, second.bounds) {
                continue;
            }
            if let Some(next) = &first.children {
                stack.extend([(&next[0], second), (&next[1], second)]);
            } else if let Some(next) = &second.children {
                stack.extend([(first, &next[0]), (first, &next[1])]);
            } else if first
                .items
                .iter()
                .any(|&i| second.items.iter().any(|&j| crosses(i, j)))
            {
                return Ok(true);
            }
        }
        let covers = |region: &Opening, p: Point| {
            region.loops.iter().filter(|l| inside(l, p)).count() % 2 == 1
        };
        Ok(covers(a, b.loops[0][0]) || covers(b, a.loops[0][0]))
    };
    let mut parent: Vec<_> = (0..openings.len()).collect();
    for i in 0..openings.len() {
        for j in 0..i {
            let (a, b) = (root(&mut parent, i), root(&mut parent, j));
            if a != b && overlaps(&openings[i], &openings[j])? {
                parent[a] = b;
            }
        }
    }
    let mut result: Vec<(usize, Vec<usize>)> = Vec::new();
    for i in 0..openings.len() {
        let id = root(&mut parent, i);
        match result.iter_mut().find(|(k, _)| *k == id) {
            Some((_, rows)) => rows.push(i),
            None => result.push((id, vec![i])),
        }
    }
    Ok(result.into_iter().map(|(_, rows)| rows).collect())
}
