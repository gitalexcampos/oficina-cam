//! 2d/area.js, selection-geometry.js and face-resolution.js: the machining area
//! chosen by faces, silhouette or cavity, and the two ways to keep a path in it.
//!
//! `select` gives the exact boundary. `build` samples it as complete support
//! cells, for the planners of a fixed grid. `clip` cuts straight rows on the
//! boundary itself. None of them knows an operation: the caller passes the
//! widest radius of its cutter, and states when it wants only the raw cells.
use super::cavity::{self, Cavities};
use super::js_sort::sort;
use super::region::{check, cross, key, union, Edge, Mesh, Plan, Point, Region, Stop};
use super::selection::cad_faces_for;
use super::surface::length;
use oficina_parity::kernels::Sample;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet, VecDeque};

type Spot = [f64; 3];
type Rows = Vec<Vec<Spot>>;

const INDEX: &str = "UNSUPPORTED_OPERATION";
const INVALID: &str = "Área de usinagem inválida.";
const LOST: &str = "Seleção de face inválida.";
const DENSE: &str = "Seleção excede 350 mil pontos. Aumente a resolução.";
/// Support cells of a finished mask, and of a raw one used only for planning.
const CELLS: [usize; 2] = [80_000, 170_000];
const POINTS: usize = 350_000;

pub(super) fn mesh(model: &Value) -> Plan<Vec<[f64; 9]>> {
    let rows = model["triangles"].as_array().ok_or(INDEX)?;
    let read = |row: &Value| serde_json::from_value(row.clone()).map_err(|_| INDEX.into());
    rows.iter().map(read).collect()
}

/// The position of an item, when the value is an integer inside the list.
fn position(v: &Value, count: usize) -> Option<usize> {
    let n = v.as_f64()?;
    (n.fract() == 0. && n >= 0. && n < count as f64).then_some(n as usize)
}

fn unique(ids: impl IntoIterator<Item = usize>) -> Vec<usize> {
    let mut seen = HashSet::new();
    ids.into_iter().filter(|&i| seen.insert(i)).collect()
}

/// areaMode, as every planner reads it. An absent mode is the whole stock.
pub(super) fn mode(p: &Value) -> &str {
    match &p["areaMode"] {
        Value::Null => "stock",
        v => v.as_str().unwrap_or(""),
    }
}

/// The checks of engine.validate on the area of a 3-axis mesh operation.
pub(super) fn validate(p: &Value) -> Result<(), &'static str> {
    if !matches!(mode(p), "stock" | "silhouette" | "faces" | "cavity") {
        return Err(INVALID);
    }
    if mode(p) != "cavity" {
        return Ok(());
    }
    let list = cavity::selected(p)?;
    let closed = |data: &&Value| data["loops"].as_array().is_some_and(|l| !l.is_empty());
    if list.is_empty() || !list.iter().all(closed) {
        return Err("Selecione a abertura de uma ou mais cavidades antes de calcular.");
    }
    Ok(())
}

/// The boundary of one selection: a single region, or several cavities. Their
/// largest signed distance is a safe value for the union of them.
pub(super) struct Boundary {
    regions: Vec<Region>,
}

impl Boundary {
    pub(super) fn edges(&self) -> impl Iterator<Item = &Edge> {
        self.regions.iter().flat_map(|r| &r.edges)
    }

    pub(super) fn into_regions(self) -> Vec<Region> {
        self.regions
    }

    /// Triangles given to the union. Only the report of an area shows it.
    fn source(&self) -> usize {
        self.regions.iter().map(|r| r.source).sum()
    }

    fn spent(&self) -> Plan<()> {
        let total: u64 = self.regions.iter().map(Region::checks).sum();
        if self.regions.len() > 1 && total > 150_000_000 {
            return Err("Consultas das cavidades excedem o limite geométrico. Aumente a tolerância ou reduza a região.".into());
        }
        Ok(())
    }

    pub(super) fn query(&mut self, p: Point) -> Plan<(f64, Point)> {
        let mut best: Option<(f64, Point)> = None;
        for region in &mut self.regions {
            let hit = region.query(p)?;
            if best.is_none_or(|old| hit.0 > old.0) {
                best = Some(hit);
            }
        }
        self.spent()?;
        best.ok_or_else(|| INDEX.into())
    }

    /// One region must hold the whole segment. It never bridges a gap.
    pub(super) fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        let mut best = -1_f64;
        for region in &mut self.regions {
            best = best.max(region.clearance(a, b)?);
        }
        self.spent()?;
        Ok(best)
    }
}

impl From<Region> for Boundary {
    fn from(region: Region) -> Self {
        Self {
            regions: vec![region],
        }
    }
}

/// createSelectionGeometry. `None` is the whole stock.
pub(super) fn select(model: &Value, p: &Value, cancelled: Stop) -> Plan<Option<Boundary>> {
    let all;
    let indices = match mode(p) {
        "stock" => return Ok(None),
        "cavity" => {
            let regions = cavity::geometry(model, &cavity::selected(p)?, true, cancelled)?.regions;
            return Ok(Some(Boundary { regions }));
        }
        "faces" if p.get("cadFaces").is_some() => {
            let faces = cad_faces_for(model, &p["cadFaces"])?;
            if faces["projectedIds"].as_array().is_none_or(Vec::is_empty) {
                return Err("As faces CAD selecionadas não têm área na projeção XY. Inclua uma face que cubra uma área vista de cima.".into());
            }
            all = faces["projectedIndices"].clone();
            &all
        }
        "faces" => &p["areaFaces"],
        "silhouette" => {
            let count = model["triangles"].as_array().map_or(0, Vec::len);
            all = (0..count).collect();
            &all
        }
        _ => return Err(INVALID.into()),
    };
    let mesh = mesh(model)?;
    let indices = picked(indices, mesh.len()).ok_or("Selecione uma face ou a silhueta da peça.")?;
    Ok(Some(union(&mesh, &indices, cancelled)?.into()))
}

fn picked(list: &Value, count: usize) -> Option<Vec<usize>> {
    let list = list.as_array().filter(|list| !list.is_empty())?;
    let found: Option<Vec<_>> = list.iter().map(|v| position(v, count)).collect();
    found.map(unique)
}

/// What a cavity adds to the report of an area.
struct Floors {
    planes: Vec<f64>,
    islands: usize,
}

impl Floors {
    fn record(&self, area: &mut Value) {
        area["planeZ"] = json!(self.planes[0]);
        area["planeZs"] = json!(self.planes);
        area["islands"] = json!(self.islands);
    }
}

/// The result of buildArea. A cell is set only when it is entirely inside.
pub(super) struct Area {
    mode: String,
    pub h: f64,
    pub nx: usize,
    pub ny: usize,
    /// Cells where the centre of the cutter may pass.
    pub mask: Vec<bool>,
    /// Cells of the selection itself.
    pub raw: Vec<bool>,
    pub selected: usize,
    cad: bool,
    floors: Option<Floors>,
}

/// An area with the same boundary and guard it was sampled from, for the
/// planners which sweep closer to the edge than a cell allows.
pub(super) struct Built {
    pub area: Area,
    pub boundary: Boundary,
    pub radius: f64,
}

/// What changes between the planners which ask for an area.
#[derive(Default)]
pub(super) struct Options<'a> {
    /// Widest radius of the cutting part of the tool.
    pub cutter: f64,
    /// Only the cells of the selection, for a planner with offsets of its own.
    pub raw: bool,
    /// Trims of the original CAD faces, for `cadParallelFaces`.
    pub regions: Option<&'a [Value]>,
    /// Triangles which cover the openings of future holes.
    pub caps: &'a Mesh,
}

fn grid(model: &Value, p: &Value) -> Plan<(f64, [usize; 2], bool)> {
    let h = p["resolution"].as_f64().unwrap_or(f64::NAN);
    let side = |i: usize| (model["size"][i].as_f64().unwrap_or(f64::NAN) / h).ceil();
    let (nx, ny) = (side(0), side(1));
    // The size is read again with the mesh. Here only the count matters.
    let fine = h >= 0.02 && h.is_finite();
    Ok((h, [nx as usize, ny as usize], fine))
}

fn fits([nx, ny]: [usize; 2], raw: bool) -> bool {
    nx.saturating_mul(ny) <= CELLS[usize::from(raw)]
}

/// buildArea. `None` is the whole stock.
pub(super) fn build(
    model: &Value,
    p: &Value,
    options: &Options,
    cancelled: Stop,
) -> Plan<Option<Built>> {
    match mode(p) {
        "stock" => Ok(None),
        "cavity" => build_cavity(model, p, options, cancelled).map(Some),
        "silhouette" | "faces" => build_faces(model, p, options, cancelled).map(Some),
        _ => Err(INVALID.into()),
    }
}

fn build_faces(model: &Value, p: &Value, options: &Options, cancelled: Stop) -> Plan<Built> {
    const NONE: &str = "Clique em Selecionar faces e escolha uma região da peça.";
    let faces = mode(p) == "faces";
    let trim = p["operation"] == "parallel" && faces && super::active(&p["cadParallelFaces"]);
    let cad = match p.get("cadFaces") {
        Some(ids) if faces => Some(cad_faces_for(model, ids)?),
        _ => None,
    };
    let ids = |name: &str| cad.as_ref().and_then(|cad| cad[name].as_array());
    if ids("projectedIds").is_some_and(Vec::is_empty) {
        return Err(
            "As faces CAD selecionadas não formam uma área no plano XY da montagem.".into(),
        );
    }
    let mut mesh = mesh(model)?;
    let mut trims = 0;
    if trim {
        let wanted = p["cadParallelFaces"].as_array().map_or(0, Vec::len);
        let regions = options
            .regions
            .filter(|rows| wanted > 0 && rows.len() == wanted)
            .ok_or("Selecione uma ou mais faces CAD antes de calcular.")?;
        let rows: Vec<_> = regions.iter().collect();
        cavity::geometry(model, &rows, false, cancelled)?;
        mesh = region_triangles(regions)?;
        trims = wanted;
    }
    let indices = if let Some(rows) = ids("indices") {
        rows.iter()
            .filter_map(|v| position(v, mesh.len()))
            .collect()
    } else if trim || !faces {
        (0..mesh.len()).collect()
    } else {
        picked(&p["areaFaces"], mesh.len()).ok_or(NONE)?
    };
    if indices.is_empty() {
        return Err(NONE.into());
    }
    let (h, [nx, ny], fine) = grid(model, p)?;
    if !fine || !fits([nx, ny], options.raw) {
        return Err(
            "Seleção excede a malha de 80 mil células. Aumente a resolução (mínimo 0,02 mm)."
                .into(),
        );
    }
    let mut region = if !options.caps.is_empty() {
        let count = mesh.len();
        mesh.extend_from_slice(options.caps);
        let all: Vec<_> = indices.iter().copied().chain(count..mesh.len()).collect();
        union(&mesh, &all, cancelled)?
    } else if let Some(rows) = ids("projectedIndices") {
        let rows: Vec<_> = rows
            .iter()
            .filter_map(|v| position(v, mesh.len()))
            .collect();
        union(&mesh, &rows, cancelled)?
    } else {
        union(&mesh, &indices, cancelled)?
    };
    // Keep the sweep inside the sampled CAD boundary, with a guard for the
    // tessellation. The other .003 covers the rounding of the written XY.
    let guard = match (&cad, &model["cadTessellationToleranceMM"]) {
        (None, _) | (_, Value::Null) => 0.,
        (_, v) => v.as_f64().ok_or(INDEX)?,
    };
    let sampled = if trim || cad.is_some() { 0.002 } else { 0. };
    let radius = if options.raw {
        0.
    } else {
        options.cutter + 0.003 + sampled + guard
    };
    let field = region
        .sample(Sample::Support, [nx, ny], h, [0.; 2], cancelled)?
        .ok_or(INDEX)?;
    let raw: Vec<_> = field.iter().map(|&v| v >= guard).collect();
    let mask = if options.raw {
        raw.clone()
    } else {
        field.iter().map(|&v| v >= guard && v >= radius).collect()
    };
    if cad.is_some() && !raw.contains(&true) {
        return Err("A projeção das faces CAD é estreita demais para a malha de apoio. Escolha faces adicionais ou use uma malha mais fina.".into());
    }
    if !options.raw && !mask.contains(&true) {
        return Err("A fresa não cabe na área selecionada nesta resolução. Escolha uma área maior, uma fresa menor ou uma resolução mais fina.".into());
    }
    let selected = match ids("projectedIds") {
        Some(ids) => ids.len(),
        None if trim => trims,
        None => indices.len(),
    };
    Ok(Built {
        area: Area {
            mode: mode(p).into(),
            h,
            nx,
            ny,
            mask,
            raw,
            selected,
            cad: trim || cad.is_some(),
            floors: None,
        },
        boundary: region.into(),
        radius,
    })
}

fn build_cavity(model: &Value, p: &Value, options: &Options, cancelled: Stop) -> Plan<Built> {
    let list = cavity::selected(p)?;
    let Cavities {
        regions,
        bounds,
        planes,
        islands,
    } = cavity::geometry(model, &list, true, cancelled)?;
    let mut boundary = Boundary { regions };
    let (h, [nx, ny], fine) = grid(model, p)?;
    if !fine || !fits([nx, ny], options.raw) {
        let limit = if options.raw { "170.000" } else { "80.000" };
        return Err(format!("Silhueta da cavidade excede a malha de {limit} células. Aumente a resolução (mínimo 0,02 mm)."));
    }
    // A disk around the whole cell certifies it, even across concave walls or
    // islands smaller than one cell.
    let diagonal = h * std::f64::consts::SQRT_2 / 2.;
    let radius = options.cutter + 0.003;
    let mut raw = vec![false; nx * ny];
    let mut mask = vec![false; nx * ny];
    let mut mark = |k: usize, distance: f64| {
        raw[k] |= distance >= diagonal + 1e-9;
        mask[k] |= if options.raw {
            distance >= diagonal + 1e-9
        } else {
            distance >= diagonal + radius
        };
    };
    let sparse = options.raw && p["operation"] == "contours2d" && p["contourOrder"] == "cavity";
    if boundary.regions.len() == 1 {
        let field = boundary.regions[0]
            .sample(Sample::Center, [nx, ny], h, [0.; 2], cancelled)?
            .ok_or(INDEX)?;
        for (k, &distance) in field.iter().enumerate() {
            mark(k, distance);
        }
    } else if sparse {
        // Skip the gaps between pockets. Each one has its own cells.
        for (i, [min, max]) in bounds.iter().enumerate() {
            let low = min.map(|v| (v / h).floor());
            let count = [0, 1].map(|k| ((max[k] / h).ceil() - low[k]) as usize);
            // The grid of cell centres starts at the origin of the model.
            let (kind, from) = if low == [0.; 2] {
                (Sample::Center, [0.; 2])
            } else {
                (Sample::Offset, low.map(|v| (v + 0.5) * h))
            };
            let field = boundary.regions[i]
                .sample(kind, count, h, from, cancelled)?
                .ok_or(INDEX)?;
            let low = low.map(|v| v as usize);
            for (k, &distance) in field.iter().enumerate() {
                mark(
                    (low[1] + k / count[0]) * nx + low[0] + k % count[0],
                    distance,
                );
            }
            boundary.spent()?;
        }
    } else {
        for y in 0..ny {
            check(cancelled)?;
            for x in 0..nx {
                let at = [(x as f64 + 0.5) * h, (y as f64 + 0.5) * h];
                mark(y * nx + x, boundary.query(at)?.0);
            }
        }
    }
    if !mask.contains(&true) {
        return Err(if options.raw {
            "A silhueta da cavidade não contém células completas nesta resolução. Reduza a malha de apoio ou selecione outra cavidade."
        } else {
            "A fresa não cabe na cavidade nesta resolução. Use uma fresa menor ou uma malha mais fina."
        }
        .into());
    }
    Ok(Built {
        area: Area {
            mode: "cavity".into(),
            h,
            nx,
            ny,
            mask,
            raw,
            selected: list.len(),
            cad: false,
            floors: Some(Floors { planes, islands }),
        },
        boundary,
        radius,
    })
}

impl Area {
    pub(super) fn json(&self) -> Value {
        let cells = |mask: &[bool]| mask.iter().map(|&v| u8::from(v)).collect::<Vec<_>>();
        let mut area = json!({"mode":self.mode,"h":self.h,"nx":self.nx,"ny":self.ny,
            "mask":cells(&self.mask),"rawMask":cells(&self.raw),"selected":self.selected});
        if self.cad {
            area["cad"] = json!(true);
        }
        if let Some(floors) = &self.floors {
            floors.record(&mut area);
        }
        area
    }

    /// The mask at a cell which may be outside the grid.
    pub(super) fn open(&self, x: f64, y: f64) -> bool {
        let inside = x >= 0. && y >= 0. && x < self.nx as f64 && y < self.ny as f64;
        inside && self.mask[y as usize * self.nx + x as usize]
    }

    /// restrictArea: the parts of each row over the cells of the mask. Rows are
    /// cut on the lines of the grid, and no height is changed.
    pub(super) fn restrict(&self, rows: &[Vec<Spot>], empty: bool, cancelled: Stop) -> Plan<Rows> {
        let h = self.h;
        let mut out: Rows = Vec::new();
        let mut count = 0;
        for row in rows {
            check(cancelled)?;
            let mut run = Vec::new();
            for w in row.windows(2) {
                let (a, b) = (w[0], w[1]);
                let mut cuts = vec![0., 1.];
                for axis in 0..2 {
                    let delta = b[axis] - a[axis];
                    if delta.abs() < 1e-12 {
                        continue;
                    }
                    let mut line = (a[axis].min(b[axis]) / h).floor() + 1.;
                    while line * h < a[axis].max(b[axis]) - 1e-10 {
                        cuts.push((line * h - a[axis]) / delta);
                        line += 1.;
                    }
                }
                cuts.sort_by(ascending);
                let at = |t: f64| -> Spot { std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t) };
                for part in cuts.windows(2) {
                    let (lo, hi) = (part[0], part[1]);
                    if hi - lo < 1e-12 {
                        continue;
                    }
                    let mid = at((lo + hi) / 2.);
                    if !self.open((mid[0] / h).floor(), (mid[1] / h).floor()) {
                        out.extend((!run.is_empty()).then(|| std::mem::take(&mut run)));
                        continue;
                    }
                    if run.is_empty() {
                        run.push(at(lo));
                    }
                    run.push(at(hi));
                    count += 1;
                    if count > POINTS {
                        return Err(DENSE.into());
                    }
                }
            }
            out.extend((!run.is_empty()).then_some(run));
        }
        if out.is_empty() && !empty {
            return Err(
                "Nenhum corte na interseção da área selecionada com os limites de altura.".into(),
            );
        }
        if out.iter().map(Vec::len).sum::<usize>() > POINTS {
            return Err(DENSE.into());
        }
        Ok(out)
    }

    /// A connection of local-links.js: the mask must hold all of it.
    pub(super) fn holds(&self, a: Spot, b: Spot, cancelled: Stop) -> Plan<bool> {
        let gap = |u: Spot, v: Spot| length([v[0] - u[0], v[1] - u[1], v[2] - u[2]]);
        let mut current = a;
        for piece in self.restrict(&[vec![a, b]], true, cancelled)? {
            if gap(current, piece[0]) > 1e-8 {
                return Ok(false);
            }
            current = piece[piece.len() - 1];
        }
        Ok(gap(current, b) <= 1e-8)
    }
}

// Both zeros are equal, so their order is the one in which they came.
fn ascending(a: &f64, b: &f64) -> std::cmp::Ordering {
    a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal)
}

fn same(a: Spot, b: Spot) -> bool {
    (0..3).all(|i| (a[i] - b[i]).abs() < 1e-9)
}

/// Adds a point, and keeps only the ends of a straight run.
fn append(run: &mut Vec<Spot>, point: Spot) {
    if run.last().is_some_and(|&q| same(q, point)) {
        return;
    }
    if let [.., a, b] = run[..] {
        let u: Spot = std::array::from_fn(|i| b[i] - a[i]);
        let v: Spot = std::array::from_fn(|i| point[i] - b[i]);
        let normal = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0],
        ];
        let forward = (0..3).fold(0., |s, i| s + u[i] * v[i]) >= 0.;
        if length(normal) <= 1e-10 * (length(u) * length(v)).max(1.) && forward {
            run.pop();
        }
    }
    run.push(point);
}

/// clipPathsToSelection: straight rows kept at `radius` from the boundary.
/// Each transition lies on the capsule of an edge, so the parameters are
/// enumerated and no narrow hole can fall between two probes.
pub(super) fn clip(
    rows: &[Vec<Spot>],
    boundary: &mut Boundary,
    radius: f64,
    cancelled: Stop,
) -> Plan<Rows> {
    fn flush(run: &mut Vec<Spot>, out: &mut Rows, points: &mut usize) -> Plan<()> {
        let run = std::mem::take(run);
        if run.len() > 1 {
            *points += run.len();
            if *points > POINTS {
                return Err("A seleção por tolerância excede 350 mil pontos. Reduza a região ou a quantidade de passadas.".into());
            }
            out.push(run);
        }
        Ok(())
    }
    let edges: Vec<_> = boundary.edges().copied().collect();
    let mut out = Vec::new();
    let (mut work, mut points) = (0_u32, 0);
    for row in rows {
        let mut run: Vec<Spot> = Vec::new();
        for w in row.windows(2) {
            check(cancelled)?;
            let (a, b) = (w[0], w[1]);
            let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
            let norm = dx * dx + dy * dy;
            if norm < 1e-20 {
                if boundary.query([a[0], a[1]])?.0 >= radius {
                    if !run.last().is_some_and(|&q| same(q, a)) {
                        flush(&mut run, &mut out, &mut points)?;
                    }
                    append(&mut run, a);
                    append(&mut run, b);
                } else {
                    flush(&mut run, &mut out, &mut points)?;
                }
                continue;
            }
            let mut events = vec![0., 1.];
            let mut event = |t: f64| {
                if t > 1e-12 && t < 1. - 1e-12 {
                    events.push(t);
                }
            };
            for &[c, d] in &edges {
                work += 1;
                if work > 20_000_000 {
                    return Err("Limite de cálculo da seleção por tolerância. Reduza a quantidade de passadas ou a complexidade da seleção.".into());
                }
                if work % 65_536 == 0 {
                    check(cancelled)?;
                }
                if (0..2).any(|i| {
                    a[i].max(b[i]) + radius < c[i].min(d[i])
                        || a[i].min(b[i]) - radius > c[i].max(d[i])
                }) {
                    continue;
                }
                for end in [c, d] {
                    let (x, y) = (a[0] - end[0], a[1] - end[1]);
                    let dot = x * dx + y * dy;
                    let inner = dot * dot - norm * (x * x + y * y - radius * radius);
                    if inner >= 0. {
                        let root = inner.sqrt();
                        event((-dot - root) / norm);
                        event((-dot + root) / norm);
                    }
                }
                let (ex, ey) = (d[0] - c[0], d[1] - c[1]);
                let edge = ex * ex + ey * ey;
                let turn = ex * dy - ey * dx;
                let at = ex * (a[1] - c[1]) - ey * (a[0] - c[0]);
                if edge > 1e-20 && turn.abs() > 1e-20 {
                    for sign in [-1., 1.] {
                        let t = (sign * radius * edge.sqrt() - at) / turn;
                        let along =
                            ((a[0] + t * dx - c[0]) * ex + (a[1] + t * dy - c[1]) * ey) / edge;
                        if (-1e-10..=1. + 1e-10).contains(&along) {
                            event(t);
                        }
                    }
                }
            }
            events.sort_by(ascending);
            let far = |&i: &usize| i == 0 || events[i] - events[i - 1] > 1e-11;
            let stops: Vec<_> = (0..events.len()).filter(far).map(|i| events[i]).collect();
            let at = |t: f64| -> Spot { std::array::from_fn(|i| a[i] + t * (b[i] - a[i])) };
            for part in stops.windows(2) {
                let (lo, hi) = (part[0], part[1]);
                let mid = (lo + hi) / 2.;
                let (start, end) = (at(lo), at(hi));
                let near = boundary.query([a[0] + mid * dx, a[1] + mid * dy])?.0 < radius - 1e-9;
                if near
                    || boundary.clearance([start[0], start[1]], [end[0], end[1]])? < radius - 1e-8
                {
                    flush(&mut run, &mut out, &mut points)?;
                    continue;
                }
                if !run.last().is_some_and(|&q| same(q, start)) {
                    flush(&mut run, &mut out, &mut points)?;
                }
                append(&mut run, start);
                append(&mut run, end);
            }
        }
        flush(&mut run, &mut out, &mut points)?;
    }
    if out.is_empty() {
        return Err("Nenhum corte dentro da seleção para esta ferramenta. Confira a área, o diâmetro e as alturas.".into());
    }
    Ok(out)
}

/// The area of applyFaceResolution, for rows already cut by `clip`.
pub(super) fn exact_json(p: &Value, boundary: &Boundary) -> Plan<Value> {
    let mut area = json!({"mode":mode(p),"h":0,"selected":boundary.source(),
        "method":"exact-selection-boundary"});
    if mode(p) == "cavity" {
        let list = cavity::selected(p)?;
        let loops = |data: &&Value| data["loops"].as_array().map_or(0, Vec::len);
        area["selected"] = json!(list.len());
        let plane = |data: &&Value| data["planeZ"].as_f64().unwrap_or(f64::NAN);
        Floors {
            planes: list.iter().map(plane).collect(),
            islands: list.iter().map(|data| loops(data) - 1).sum(),
        }
        .record(&mut area);
    }
    Ok(area)
}

/// cadRegionTriangles: exact trapezoids of sampled CAD trims, with even-odd
/// fill for the inner loops.
fn region_triangles(regions: &[Value]) -> Plan<Vec<[f64; 9]>> {
    #[derive(Default)]
    struct Event {
        add: Vec<usize>,
        remove: Vec<usize>,
    }
    let mut out = Vec::new();
    for region in regions {
        let loops: Vec<Vec<Point>> =
            serde_json::from_value(region["loops"].clone()).map_err(|_| INDEX)?;
        let mut edges: Vec<Edge> = Vec::new();
        let mut events: HashMap<u64, Event> = HashMap::new();
        for points in &loops {
            for i in 0..points.len() {
                let (mut a, mut b) = (points[i], points[(i + 1) % points.len()]);
                if a[1] == b[1] {
                    continue;
                }
                if a[1] > b[1] {
                    (a, b) = (b, a);
                }
                events.entry(key(a[1])).or_default().add.push(edges.len());
                events
                    .entry(key(b[1]))
                    .or_default()
                    .remove
                    .push(edges.len());
                edges.push([a, b]);
            }
        }
        let mut levels: Vec<_> = events.keys().map(|&bits| f64::from_bits(bits)).collect();
        levels.sort_by(f64::total_cmp);
        let x = |id: usize, y: f64| {
            let [a, b] = edges[id];
            if y == a[1] {
                a[0]
            } else if y == b[1] {
                b[0]
            } else {
                a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
            }
        };
        let mut active: Vec<usize> = Vec::new();
        for w in levels.windows(2) {
            let (low, high) = (w[0], w[1]);
            let mid = (low + high) / 2.;
            let change = &events[&key(low)];
            active.retain(|id| !change.remove.contains(id));
            active.extend(&change.add);
            let mut ordered: Vec<_> = active.iter().map(|&id| id as u32).collect();
            sort(&mut ordered, |a, b| x(a as usize, mid) - x(b as usize, mid));
            if ordered.len() % 2 == 1 {
                return Err("A projeção da face CAD está aberta ou é ambígua.".into());
            }
            for pair in ordered.chunks_exact(2) {
                let [left, right] = [pair[0] as usize, pair[1] as usize];
                let a = [x(left, low), low, 0.];
                let b = [x(right, low), low, 0.];
                let c = [x(right, high), high, 0.];
                let d = [x(left, high), high, 0.];
                let row = |p: [Spot; 3]| std::array::from_fn(|i| p[i / 3][i % 3]);
                if a[0] != b[0] {
                    out.push(row([a, b, c]));
                }
                if c[0] != d[0] {
                    out.push(row([a, c, d]));
                }
                if out.len() > 160_000 {
                    return Err("Fronteira CAD muito complexa. Selecione menos faces.".into());
                }
            }
        }
    }
    Ok(out)
}

/// A vertex to one millionth, as in the text keys of area.js. Math.round takes
/// ties up, and both zeros have the same text.
fn vertex(p: Spot) -> [u64; 3] {
    p.map(|v| {
        let v = v * 1e6;
        let low = v.floor();
        key(if v - low < 0.5 { low } else { low + 1. })
    })
}

fn corners(t: &[f64; 9]) -> [Spot; 3] {
    [0, 3, 6].map(|k| [t[k], t[k + 1], t[k + 2]])
}

type Side = [[u64; 3]; 2];

fn side(a: Spot, b: Spot) -> Side {
    let mut ends = [vertex(a), vertex(b)];
    ends.sort_unstable();
    ends
}

fn dot(a: Spot, b: Spot) -> f64 {
    (0..3).fold(0., |s, i| s + a[i] * b[i])
}

fn normal(t: &[f64; 9]) -> Spot {
    let [a, b, c] = corners(t);
    let u: Spot = std::array::from_fn(|i| b[i] - a[i]);
    let v: Spot = std::array::from_fn(|i| c[i] - a[i]);
    let n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        cross(u[0], u[1], v[0], v[1]),
    ];
    let size = length(n);
    n.map(|v| v / if size == 0. { 1. } else { size })
}

/// planarFace: the coplanar triangles which touch the picked one.
pub(super) fn planar_face(model: &Value, seed: &Value) -> Plan<Vec<usize>> {
    let mesh = mesh(model)?;
    let seed = position(seed, mesh.len()).ok_or("Selecione uma face válida.")?;
    let n = normal(&mesh[seed]);
    let [origin, ..] = corners(&mesh[seed]);
    if n[2].abs() < 1e-5 {
        return Err("Face vertical não tem área usinável na projeção XY. Selecione uma face superior ou inclinada.".into());
    }
    let mut sides: HashMap<usize, [Side; 3]> = HashMap::new();
    let mut around: HashMap<Side, Vec<usize>> = HashMap::new();
    for (i, t) in mesh.iter().enumerate() {
        let offset = |p: Spot| dot(n, std::array::from_fn(|k| p[k] - origin[k])).abs();
        if dot(n, normal(t)).abs() < 1. - 1e-8 || corners(t).into_iter().any(|p| offset(p) > 1e-5) {
            continue;
        }
        let [a, b, c] = corners(t);
        let rows = [side(a, b), side(b, c), side(c, a)];
        for row in rows {
            around.entry(row).or_default().push(i);
        }
        sides.insert(i, rows);
    }
    let mut seen = HashSet::from([seed]);
    let mut found = vec![seed];
    let mut queue = VecDeque::from([seed]);
    while let Some(i) = queue.pop_front() {
        for row in sides.get(&i).into_iter().flatten() {
            for &next in &around[row] {
                if seen.insert(next) {
                    found.push(next);
                    queue.push_back(next);
                }
            }
        }
    }
    Ok(found)
}

/// faceOutline: the free edges of the selected triangles, only to draw them.
pub(super) fn face_outline(model: &Value, indices: &[Value]) -> Plan<Value> {
    let mesh = mesh(model)?;
    let mut places: HashMap<Side, usize> = HashMap::new();
    let mut edges: Vec<([Spot; 2], usize)> = Vec::new();
    let mut lo = [f64::INFINITY; 2];
    let mut hi = [f64::NEG_INFINITY; 2];
    let mut seen = HashSet::new();
    for index in indices {
        let i = position(index, mesh.len()).ok_or(LOST)?;
        if !seen.insert(i) {
            continue;
        }
        let points = corners(&mesh[i]);
        for p in points {
            for axis in 0..2 {
                lo[axis] = lo[axis].min(p[axis]);
                hi[axis] = hi[axis].max(p[axis]);
            }
        }
        for k in 0..3 {
            let (a, b) = (points[k], points[(k + 1) % 3]);
            let place = *places.entry(side(a, b)).or_insert_with(|| {
                edges.push(([a, b], 0));
                edges.len() - 1
            });
            edges[place].1 += 1;
        }
    }
    let free: Vec<_> = edges.iter().filter(|e| e.1 == 1).map(|e| e.0).collect();
    let bounds = (!indices.is_empty()).then(|| json!({"min":lo,"max":hi}));
    Ok(json!({"edges":free,"bounds":bounds}))
}

/// cadFaceOutline: the boundary which machining uses, drawn at one height.
pub(super) fn cad_outline(model: &Value, ids: &Value, top: f64, cancelled: Stop) -> Plan<Value> {
    let faces = cad_faces_for(model, ids)?;
    let mesh = mesh(model)?;
    let rows = faces["projectedIndices"].as_array().ok_or(INDEX)?;
    let rows: Vec<_> = rows
        .iter()
        .filter_map(|v| position(v, mesh.len()))
        .collect();
    let mut error = None;
    let mut edges = Vec::new();
    if !rows.is_empty() {
        match union(&mesh, &rows, cancelled) {
            Ok(region) => edges = region.edges,
            Err(reason) if reason == "cancelled" => return Err(reason),
            Err(reason) => error = Some(reason),
        }
    }
    let [x0, x1, y0, y1] = super::region::extent(edges.as_flattened());
    let bounds = (!edges.is_empty()).then(|| json!({"min":[x0, y0],"max":[x1, y1]}));
    let lines: Vec<_> = edges.iter().map(|e| e.map(|[x, y]| [x, y, top])).collect();
    let mut outline = json!({"edges":lines,"bounds":bounds,"zeroAreaIds":faces["zeroAreaIds"]});
    if let Some(error) = error {
        outline["error"] = json!(error);
    }
    Ok(outline)
}

/// Queries of the editor and of the next stages, for the comparison harness.
pub(super) fn probe(input: &Value, cancelled: Stop) -> Plan<Value> {
    let (model, p) = (&input["model"], &input["p"]);
    let read = |name: &str| serde_json::from_value(input[name].clone()).map_err(|_| INDEX);
    let answers = |boundary: &mut Boundary| -> Plan<Value> {
        let points: Vec<Point> = read("points")?;
        let hits: Plan<Vec<_>> = points.iter().map(|&q| boundary.query(q)).collect();
        let pairs: Plan<Vec<_>> = points
            .windows(2)
            .map(|w| boundary.clearance(w[0], w[1]))
            .collect();
        Ok(json!({"hits":hits?,"clearances":pairs?}))
    };
    match input["ask"].as_str() {
        Some("detect") => cavity::detect(model, &input["at"], cancelled),
        Some("openings") => cavity::openings(model, input["z"].as_f64(), cancelled),
        Some("groups") => {
            let rows: Vec<Vec<Vec<Point>>> =
                serde_json::from_value(input["cavities"].clone()).map_err(|_| INDEX)?;
            cavity::groups(&rows).map(|groups| json!(groups))
        }
        Some("planar") => planar_face(model, &input["seed"]).map(|ids| json!(ids)),
        Some("outline") => face_outline(
            model,
            input["indices"].as_array().ok_or("INVALID_ARGUMENT")?,
        ),
        Some("cad") => cad_outline(
            model,
            &input["ids"],
            input["top"].as_f64().unwrap_or(f64::NAN),
            cancelled,
        ),
        Some("select") => {
            let Some(mut boundary) = select(model, p, cancelled)? else {
                return Ok(Value::Null);
            };
            let edges: Vec<_> = boundary.edges().copied().collect();
            let mut found = answers(&mut boundary)?;
            found["edges"] = json!(edges);
            Ok(found)
        }
        Some("contour") => {
            let points: Vec<Point> =
                serde_json::from_value(input["loop"].clone()).map_err(|_| INDEX)?;
            let seed = serde_json::from_value(input["seed"].clone()).map_err(|_| INDEX)?;
            let outside = input["outside"] == true;
            let region = cavity::closed_contour(&points, seed, outside, cancelled)?;
            answers(&mut region.into())
        }
        Some("clip") => {
            let rows: Rows = serde_json::from_value(input["rows"].clone()).map_err(|_| INDEX)?;
            let radius = input["radius"].as_f64().ok_or(INDEX)?;
            let mut boundary = select(model, p, cancelled)?.ok_or(INDEX)?;
            clip(&rows, &mut boundary, radius, cancelled).map(|rows| json!(rows))
        }
        Some("build") => {
            let caps: Vec<[f64; 9]> = match &input["caps"] {
                Value::Null => vec![],
                v => serde_json::from_value(v.clone()).map_err(|_| INDEX)?,
            };
            let options = Options {
                cutter: input["cutter"].as_f64().ok_or(INDEX)?,
                raw: input["raw"] == true,
                regions: input["regions"].as_array().map(Vec::as_slice),
                caps: &caps,
            };
            let Some(mut built) = build(model, p, &options, cancelled)? else {
                return Ok(Value::Null);
            };
            let mut found = answers(&mut built.boundary)?;
            found["area"] = built.area.json();
            found["radius"] = json!(built.radius);
            Ok(found)
        }
        _ => Err("INVALID_ARGUMENT".into()),
    }
}
