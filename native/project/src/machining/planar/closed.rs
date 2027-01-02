//! profile-2d.js for every closed contour: silhouette, faces, cavity, CAD and
//! drawing profiles, with every mill that the planner accepts.
//!
//! Drawings of circles alone with a flat end mill stay in `circle`, which also
//! proves close neighbors. This module never admits two close circles.
use super::*;
use crate::machining::leads::options::{Leads, Side};
use crate::machining::leads::selection::{bind, Binding};
use crate::machining::leads::UNSAFE;
use crate::machining::region::Stop;
use crate::machining::surface::arc;
use crate::machining::{cavity, refine::Level, refine::Stats};
use leads::Around;
use offset::{Field, Offset};
use outline::{Circle, Profile};
use row::{Layer, Metric, Sample};
use tabs::Tabs;

mod leads;
mod offset;
mod options;
mod outline;
pub(in crate::machining) use outline::silhouettes as rings;
mod row;
mod tabs;
use options::Options;

const SELECT_CAVITY: &str = "Selecione a abertura de uma ou mais cavidades antes de calcular.";
const SIZE: &str = "A combinação de passagens laterais e alturas é muito grande. Revise largura, passo lateral e descida máxima.";
const DEPTH: &str =
    "A descida vertical exige o topo do bloco e alcance suficiente até o fundo do corte.";
const CLEARANCE: &str =
    "Não há espaço livre para a descida vertical. Confira as guias e a folga da fresa.";
const NEIGHBOR: &str =
    "Há outra borda selecionada dentro do alcance da fresa. Confira a distância entre os perfis.";
const BUDGET: f64 = 1_500_000.;
/// The JavaScript planner has no limit of its own for a stepped ramp. Past
/// these the request is refused here as not covered: points of one ramp or of
/// the whole result, and samples planned for all ramps together.
const POINTS: f64 = 3_000_000.;
const SAMPLES: f64 = 60_000_000.;

fn value(p: &Value, key: &str, default: f64) -> f64 {
    if p[key].is_null() {
        default
    } else {
        p[key].as_f64().unwrap_or(f64::NAN)
    }
}

fn within(x: f64, label: &str, min: f64, max: f64) -> Plan<()> {
    if (min..=max).contains(&x) {
        return Ok(());
    }
    Err(format!("{label} fora da faixa permitida."))
}

/// A drawing where only circles are chosen belongs to `circle`.
fn circles_only(input: &Value) -> bool {
    let p = &input["p"];
    if p["tool"] != "flat" || p["areaMode"] != "dxf-profile" {
        return false;
    }
    let Some(ids) = p["dxfProfileIds"].as_array().filter(|ids| !ids.is_empty()) else {
        return true;
    };
    let Ok(paths) = drawing_paths(&input["model"]["dxf"]) else {
        return true;
    };
    ids.iter().all(|id| {
        let path = paths
            .iter()
            .find(|path| Some(path.id as u64) == id.as_u64());
        path.is_some_and(|path| path.kind == "closed" && path.circle.is_some())
    })
}

pub(super) fn generate(input: &Value, job: &Job, cancelled: Stop) -> Plan<Value> {
    let leads = Leads::of(&input["p"])?;
    if leads.is_none() && circles_only(input) {
        return circle::generate(input, &job.origin, &job.limits, cancelled);
    }
    options::validate(&input["p"], job)?;
    let mut planner = Planner::new(input, job, leads.as_ref(), cancelled)?;
    planner.run()?;
    planner.finish()
}

/// Rows of feed moves with what the writer needs of each one.
#[derive(Default)]
struct Moves {
    rows: Vec<Vec<Pose>>,
    feeds: Vec<f64>,
    ramp_ends: Vec<usize>,
    continuations: Vec<bool>,
    entries: Vec<f64>,
    retracts: Vec<f64>,
    arcs: Vec<Vec<Value>>,
    points: usize,
}

/// A selected contour and the region on the side of the cut.
struct Source<'a> {
    profile: Profile,
    field: Option<Field<'a>>,
    /// The region on the side of a neighbor, outside and then inside.
    sides: [Option<Field<'a>>; 2],
}

/// One compensated contour of a radial pass.
struct Track {
    xy: Vec<Point>,
    /// Contour whose tabs hold it. All of them for the silhouette.
    owner: Option<usize>,
    /// A CAD circle on the output grid.
    exact: Option<Circle>,
    /// A circle which a helix may follow.
    helix: Option<Circle>,
    /// Arcs may be fitted, against the region of its source.
    mixed: bool,
}

struct Planner<'a> {
    input: &'a Value,
    p: &'a Value,
    job: &'a Job,
    o: Options<'a>,
    leads: Option<&'a Leads>,
    /// The picked positions of each contour.
    bindings: Vec<Binding>,
    markers: Vec<Value>,
    cancelled: Stop<'a>,
    /// The mesh of a plain silhouette. Every other selection has sources.
    legacy: Option<Field<'a>>,
    sources: Vec<Source<'a>>,
    tabs: Tabs,
    stats: Stats,
    moves: Moves,
    /// Points against the limit of the JavaScript planner.
    spent: f64,
    /// Samples of every other ramp, against `SAMPLES`.
    planned: f64,
    ramps: Vec<Value>,
    cuts: usize,
}

impl<'a> Planner<'a> {
    fn new(
        input: &'a Value,
        job: &'a Job,
        leads: Option<&'a Leads>,
        cancelled: Stop<'a>,
    ) -> Plan<Self> {
        let (model, p) = (&input["model"], &input["p"]);
        let clipped = |data: &&Value| active(&data["clippedToModelBounds"]);
        let vertical = p["profilePassMode"] == "vertical";
        if vertical && p["areaMode"] == "cavity" && cavity::selected(p)?.iter().any(clipped) {
            return Err(VERTICAL.into());
        }
        let profiles = outline::resolve(input, cancelled)?;
        let mut o = Options::new(input, job)?;
        let mut bindings = Vec::new();
        if let Some(leads) = leads {
            let chains: Vec<_> = profiles.iter().map(|row| row.original.as_slice()).collect();
            bindings = bind(leads, &chains)?;
        }
        o.check_edges(p, &profiles)?;
        let count = profiles.len();
        let mut sources = Vec::with_capacity(count);
        let mut legacy = None;
        if o.legacy {
            legacy = Some(if o.inside {
                let loops: Vec<_> = profiles.iter().map(|row| row.ring.clone()).collect();
                outline::interior(model, &loops, cancelled)?
            } else {
                let height = num(&model["size"][2])?;
                Field::mesh(model, -height - 0.01, cancelled)?
            });
        }
        for profile in profiles {
            let needed = !o.legacy && (profile.circle.is_none() || !o.inside && count > 1);
            let field = if needed {
                Some(Field::ring(&profile.ring, !o.inside, cancelled)?)
            } else {
                None
            };
            sources.push(Source {
                profile,
                field,
                sides: [None, None],
            });
        }
        o.measure(p, job, if o.legacy { 1 } else { count })?;
        let rings: Vec<_> = sources.iter().map(|s| s.profile.ring.as_slice()).collect();
        let reach = o.radius * 2. + o.allowance + o.width + 0.02;
        let tabs = Tabs::new(p, &rings, reach, &job.limits, cancelled)?;
        if o.vertical && (num(&p["safe"])? < o.entry_top - 1e-9 || o.levels.is_empty()) {
            return Err(DEPTH.into());
        }
        Ok(Self {
            input,
            p,
            job,
            o,
            leads,
            bindings,
            markers: Vec::new(),
            cancelled,
            legacy,
            sources,
            tabs,
            stats: Stats::default(),
            moves: Moves::default(),
            spent: 0.,
            planned: 0.,
            ramps: Vec::new(),
            cuts: 0,
        })
    }

    fn run(&mut self) -> Plan<()> {
        for pass in 0..self.o.offsets.len() {
            check(self.cancelled)?;
            let compensation = self.o.radius + self.o.allowance + self.o.offsets[pass];
            let tracks = if self.legacy.is_some() {
                self.silhouettes(compensation)?
            } else {
                (0..self.sources.len())
                    .map(|index| self.track(index, compensation))
                    .collect::<Plan<Vec<_>>>()?
            };
            if self.o.vertical && tracks.len() != self.sources.len() {
                return Err(CLEARANCE.into());
            }
            let (count, mut used) = (tracks.len(), Vec::new());
            for (index, track) in tracks.into_iter().enumerate() {
                let source = if self.leads.is_some() {
                    self.source_of(index, &track.xy, count, &mut used)?
                } else {
                    index
                };
                self.cut(source, track, compensation)?;
            }
        }
        if self.moves.rows.is_empty() {
            return Err("O Contorno 2D não gerou passagens.".into());
        }
        Ok(())
    }

    fn offset(&self, distance: f64, single: bool) -> Plan<Offset> {
        Ok(Offset {
            inside: self.o.inside,
            distance,
            tolerance: self.o.tolerance,
            resolution: num(&self.p["resolution"])?,
            diameter: num(&self.p["diameter"])?,
            exact: false,
            single,
        })
    }

    fn silhouettes(&mut self, compensation: f64) -> Plan<Vec<Track>> {
        let offset = self.offset(compensation, false)?;
        let field = self.legacy.as_mut().ok_or(INVALID)?;
        let rings = offset.contours(field, &mut self.stats)?;
        let track = |xy| Track {
            xy,
            owner: None,
            exact: None,
            helix: None,
            mixed: false,
        };
        Ok(rings.into_iter().map(track).collect())
    }

    /// The centre of the tool around one circle, and its rounded version.
    fn around(
        &self,
        circle: Circle,
        compensation: f64,
        on_edge: bool,
    ) -> Plan<[Option<Circle>; 2]> {
        let o = &self.o;
        if o.shaped && o.inside && circle.radius <= compensation + 0.004 {
            return Err(o.fit_error().into());
        }
        let side = if o.inside { -1. } else { 1. };
        let radius = if on_edge {
            circle.radius
        } else {
            circle.radius + side * (compensation + 0.004)
        };
        let line = Circle {
            center: circle.center,
            radius,
        };
        let free = o.inside || self.sources.len() == 1;
        if self.p["areaMode"] != "cad-profile" || self.p["profileTabs"] == true || !free {
            return Ok([Some(line), None]);
        }
        let zero = self.job.origin.position;
        let center =
            [0, 1].map(|k| zero[k] + outline::rounded((line.center[k] - zero[k]) * 1000.) / 1000.);
        let radius = outline::rounded(line.radius * 1000.) / 1000.;
        let moved = distance(center, line.center) + (radius - line.radius).abs();
        let exact = (radius >= 0.05 && moved <= o.tolerance).then_some(Circle { center, radius });
        Ok([Some(line), exact])
    }

    fn track(&mut self, index: usize, compensation: f64) -> Plan<Track> {
        let on_edge = self.o.shaped && compensation == 0.;
        let free = self.o.inside || self.sources.len() == 1;
        let circle = self.sources[index].profile.circle;
        let [line, exact] = match circle {
            Some(circle) => self.around(circle, compensation, on_edge)?,
            None => [None, None],
        };
        let xy = if let Some(line) = line {
            exact.unwrap_or(line).points(exact.is_some())?
        } else if on_edge {
            self.sources[index].profile.ring.clone()
        } else {
            let offset = self.offset(compensation, true)?;
            let field = self.sources[index].field.as_mut().ok_or(INVALID)?;
            offset.contours(field, &mut self.stats)?.swap_remove(0)
        };
        self.neighbors(&xy, index)?;
        if let Some(line) = line {
            self.close_circles(line, index)?;
        }
        let authored = self.p["areaMode"] == "cad-profile" && self.p["profileTabs"] != true;
        Ok(Track {
            xy,
            owner: Some(index),
            exact,
            helix: exact.or(line).filter(|_| self.o.helix && free),
            mixed: !on_edge && authored && circle.is_none() && free,
        })
    }

    /// checkProfileNeighbors.
    fn neighbors(&mut self, row: &[Point], index: usize) -> Plan<()> {
        let count = self.sources.len();
        if count < 2 {
            return Ok(());
        }
        if self.o.shaped || self.o.vertical {
            return self.heads(row, index);
        }
        if self.o.inside {
            return Ok(());
        }
        let clearance = self.o.radius + 0.0015;
        let [x0, x1, y0, y1] = crate::machining::region::extent(row);
        let (min, max) = ([x0, y0], [x1, y1]);
        for other in (0..count).filter(|&i| i != index) {
            check(self.cancelled)?;
            let field = self.sources[other].field.as_mut().ok_or(INVALID)?;
            let [low, high] = field.bounds;
            if (0..2).any(|k| min[k] > high[k] + clearance || max[k] < low[k] - clearance) {
                continue;
            }
            for ab in row.windows(2) {
                if field.clearance(ab[0], ab[1])? < clearance {
                    return Err("O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.".into());
                }
            }
        }
        Ok(())
    }

    /// checkShapedToolNeighbors: the complete head stays off every other edge.
    fn heads(&mut self, row: &[Point], index: usize) -> Plan<()> {
        let clearance = num(&self.p["diameter"])? / 2. + 0.003;
        for (i, other) in self.sources.iter_mut().enumerate() {
            if i == index {
                continue;
            }
            check(self.cancelled)?;
            let inside = pocket::contains(row[0], &other.profile.ring);
            let side = &mut other.sides[usize::from(inside)];
            if side.is_none() {
                *side = Some(Field::ring(&other.profile.ring, !inside, self.cancelled)?);
            }
            let field = side.as_mut().ok_or(INVALID)?;
            for ab in row.windows(2) {
                if field.clearance(ab[0], ab[1])? < clearance {
                    return Err(NEIGHBOR.into());
                }
            }
        }
        Ok(())
    }

    /// B22: the channel between two close circles has a proof of its own in
    /// `circle`. Here the pair is not covered, even if the contours are clear.
    fn close_circles(&self, line: Circle, index: usize) -> Plan<()> {
        let o = &self.o;
        if o.inside || o.shaped || o.vertical {
            return Ok(());
        }
        let near = |other: &Circle| {
            let least = line.radius + other.radius + o.radius + 0.0015;
            distance(line.center, other.center) <= least
        };
        let others = self.sources.iter().enumerate().filter(|(i, _)| *i != index);
        if others
            .filter_map(|(_, other)| other.profile.circle)
            .any(|other| near(&other))
        {
            return Err(UNSUPPORTED.into());
        }
        Ok(())
    }

    /// Samples from the lowest envelope of the tabs, and the seam itself once
    /// more at the end.
    fn samples(&self, metric: &Metric, owner: Option<usize>) -> Plan<(Vec<Sample>, usize)> {
        let (step, oz) = (self.o.sample_step, self.job.origin.position[2]);
        let guard = step + 0.004;
        let mut row: Vec<Sample> = Vec::new();
        for (i, ab) in metric.ring.windows(2).enumerate() {
            let length = distance(ab[0], ab[1]);
            let n = (length / step).ceil().max(1.) as usize;
            for j in 0..n {
                if row.len() % 128 == 0 {
                    check(self.cancelled)?;
                }
                let d = metric.along[i] + length * j as f64 / n as f64;
                let point = metric.at(d).point;
                let floor = self.tabs.floor(owner, point, self.o.radius, guard);
                row.push(Sample {
                    point,
                    d,
                    floor: ceil_z(floor, oz),
                });
            }
        }
        let mut seam = 0;
        for i in 1..row.len() {
            if row[i].floor < row[seam].floor {
                seam = i;
            }
        }
        Ok((row, seam))
    }

    fn cut(&mut self, index: usize, track: Track, compensation: f64) -> Plan<()> {
        let mut xy = track.xy;
        let reverse = match self.o.clockwise {
            Some(clockwise) => (outline::area(&xy) < 0.) != clockwise,
            None => self.leads.is_some_and(|leads| leads.reverse),
        };
        let binding = self.bindings.get(index).cloned();
        if let Some(binding) = &binding {
            let circle = track.exact.or(track.helix);
            xy = leads::start(&xy, binding, reverse, circle)?;
        } else if reverse {
            xy.reverse();
        }
        let metric = Metric::new(&xy);
        let expected = metric.length / self.o.sample_step + xy.len() as f64;
        let layers = self.o.levels.len() as f64;
        if self.o.vertical {
            if !(metric.length >= 0.001) || distance(xy[0], xy[xy.len() - 1]) > 1e-8 {
                return Err(CLEARANCE.into());
            }
            self.spent += (expected + 3.) * layers;
            if !(self.spent <= BUDGET) {
                return Err(SIZE.into());
            }
        }
        if self.o.shaped && (!(metric.length >= 0.001) || expected > BUDGET) {
            return Err(self.o.fit_error().into());
        }
        if !(expected <= POINTS) {
            return Err(UNSUPPORTED.into());
        }
        let (mut row, seam) = self.samples(&metric, track.owner)?;
        if row.is_empty() {
            return Ok(());
        }
        let bottom = num(&self.job.limits["bottom"])?;
        if self.o.vertical
            && (row[seam].floor > bottom + 1e-9 || row.iter().any(|s| s.floor > self.o.entry_top))
        {
            return Err(CLEARANCE.into());
        }
        row.rotate_left(seam);
        let start = row[0].d;
        for s in &mut row {
            s.d = ((s.d - start) % metric.length + metric.length) % metric.length;
        }
        row.push(Sample {
            d: metric.length,
            ..row[0]
        });
        let cavity = self.bridges(index, &xy)?;
        let mut around = binding.map(|binding| Around {
            binding,
            source: index,
            owner: track.owner,
            side: if self.o.inside != reverse {
                Side::Left
            } else {
                Side::Right
            },
            kept: seam == 0,
            compensation,
            cavity,
        });
        let lap = Lap {
            clockwise: outline::area(&xy) < 0.,
            xy: &xy,
            length: metric.length,
            row: &row,
            exact: track.exact,
            helix: track.helix,
            mixed: track.mixed.then_some((index, compensation)),
        };
        self.layers(&lap, around.as_mut())
    }

    /// The islands of a saved cavity, which an inside profile does not follow.
    fn bridges(&self, index: usize, xy: &[Point]) -> Plan<Option<Field<'a>>> {
        let asked = self.o.vertical || self.leads.is_some();
        if !asked || !self.o.inside || self.p["areaMode"] != "cavity" {
            return Ok(None);
        }
        let selected = cavity::selected(self.p)?;
        let Some(data) = selected.get(index) else {
            return Ok(None);
        };
        if data["loops"].as_array().is_none_or(|loops| loops.len() < 2) {
            return Ok(None);
        }
        let mut field = Field::cavities(&self.input["model"], &[data], self.cancelled)?;
        for ab in xy.windows(2) {
            if !(field.clearance(ab[0], ab[1])? >= self.o.radius + 0.001) {
                return Err(UNSAFE.into());
            }
        }
        Ok(Some(field))
    }

    fn layers(&mut self, lap: &Lap, mut around: Option<&mut Around>) -> Plan<()> {
        let oz = self.job.origin.position[2];
        let stock = num(&self.job.limits["stockTop"])?;
        let mut previous = if self.o.continuous {
            ceil_z(stock, oz)
        } else {
            self.o.entry_top
        };
        let mut entry = self.moves.rows.len();
        let mut joined = false;
        if let Some(around) = around.as_deref_mut() {
            if let Some(end) = self.approach(around, lap, previous)? {
                previous = end;
                joined = true;
                entry += 1;
            }
        }
        let mut begin = 0.;
        for layer in 0..self.o.levels.len() {
            check(self.cancelled)?;
            let depth = ceil_z(self.o.levels[layer], oz);
            let start = previous.max(lap.row[0].floor);
            let on = layer > 0 || joined;
            let mut partial = None;
            if self.o.partial {
                let step = Layer {
                    samples: lap.row,
                    circle: lap.exact,
                    clockwise: lap.clockwise,
                    count: lap.xy.len() - 1,
                    start: begin,
                    from: start,
                    to: depth,
                    slope: self.o.slope,
                    budget: BUDGET - self.spent,
                };
                let (ramp, cut, end) = step.lap(self.cancelled)?;
                begin = end;
                self.spent += (ramp.len() + cut.len()) as f64;
                self.append(ramp, true, on, Vec::new())?;
                partial = Some(cut);
            } else if self.o.vertical {
                let [x, y] = lap.exact.map_or(lap.row[0].point, |_| lap.xy[0]);
                if !(previous > depth) {
                    return Err(DEPTH.into());
                }
                self.append(vec![[x, y, previous], [x, y, depth]], false, on, Vec::new())?;
                if let Some(feed) = self.moves.feeds.last_mut() {
                    *feed = num(&self.p["plunge"])?;
                }
            } else {
                self.ramp(lap, [start, depth], on)?;
            }
            self.finish_laps(lap, partial, depth)?;
            previous = depth;
        }
        if let Some(around) = around {
            self.leave(around, entry)?;
        }
        Ok(())
    }

    /// Whole turns from `start` to `depth`, ending at the same seam.
    fn ramp(&mut self, lap: &Lap, [start, depth]: [f64; 2], on: bool) -> Plan<()> {
        let o = &self.o;
        let (length, size) = (lap.length, lap.row.len() as f64);
        let drop = (start - depth).max(0.);
        let finish = o.finish as f64;
        let mut pitch = length * o.slope;
        if o.continuous {
            pitch = pitch.min(o.ramp_step);
        }
        let spare = if o.continuous { 1e-9 } else { 0. };
        let turns = (drop / pitch - spare).ceil().max(1.);
        if o.continuous {
            self.spent += (turns + finish) * size;
            if !(self.spent <= BUDGET) {
                return Err("A rampa contínua excede o limite de cálculo. Aumente a descida por volta ou o ângulo da rampa.".into());
            }
            self.ramps
                .push(json!({"turns":turns as u64,"pitch":drop/turns}));
        }
        if o.shaped && turns * size > BUDGET {
            return Err("O traço é curto demais para uma entrada em rampa segura.".into());
        }
        let helix = row::circular(
            lap.helix,
            lap.xy,
            turns,
            [start, depth],
            o.tolerance,
            BUDGET - self.spent + turns * size,
            lap.clockwise,
            self.cancelled,
        )?;
        if let Some((row, arcs)) = helix {
            self.spent += row.len() as f64 - turns * size;
            return self.append(row, true, on, arcs);
        }
        self.planned += turns * size;
        if !(turns * size <= POINTS && self.planned <= SAMPLES) {
            return Err(UNSUPPORTED.into());
        }
        let slope = drop / (turns * length);
        let mut row = Vec::with_capacity((turns * size) as usize);
        for turn in 0..turns as usize {
            check(self.cancelled)?;
            for s in &lap.row[usize::from(turn > 0)..] {
                let d = turn as f64 * length + s.d;
                row.push(s.pose(depth.max(s.floor).max(start - d * slope)));
            }
        }
        self.append(row, true, on, Vec::new())
    }

    fn finish_laps(&mut self, lap: &Lap, partial: Option<Vec<Pose>>, depth: f64) -> Plan<()> {
        let cut = if let Some(cut) = partial {
            cut
        } else if lap.exact.is_some() {
            lap.xy.iter().map(|&[x, y]| [x, y, depth]).collect()
        } else {
            lap.row.iter().map(|s| s.pose(depth.max(s.floor))).collect()
        };
        let origin = &self.job.origin;
        let mut arcs = Vec::new();
        if let Some(exact) = lap.exact {
            arcs = arc::step_circle(&cut, origin, exact.center);
        } else if let Some((index, compensation)) = lap.mixed {
            let field = self.sources[index].field.as_mut().ok_or(INVALID)?;
            let least = compensation + 0.003 + 0.00101;
            let mut accept = |points: &[Pose]| {
                for ab in points.windows(2) {
                    let [a, b] = [ab[0], ab[1]].map(|[x, y, _]| [x, y]);
                    if field.clearance(a, b)? < least {
                        return Ok(false);
                    }
                }
                Ok(true)
            };
            arcs = arc::fit(&cut, origin, self.o.tolerance, &mut accept)?;
        }
        for _ in 0..self.o.finish {
            self.append(cut.clone(), false, true, arcs.clone())?;
            self.cuts += 1;
        }
        Ok(())
    }

    fn append(&mut self, row: Vec<Pose>, ramp: bool, on: bool, arcs: Vec<Value>) -> Plan<()> {
        let row = if arcs.is_empty() {
            row::compact(row)
        } else {
            row
        };
        if row.len() < 2 {
            return Ok(());
        }
        let origin = &self.job.origin;
        if ramp {
            for ab in row.windows(2) {
                lines::check_ramp(origin, self.o.angle, ab[0], ab[1])?;
            }
        }
        let moves = &mut self.moves;
        moves.points += row.len();
        if moves.points as f64 > POINTS {
            return Err(UNSUPPORTED.into());
        }
        let (safe, start) = (num(&self.p["safe"])?, row[0][2]);
        let rounded = ceil_z((num(&self.p["top"])? + 2.).max(start), origin.position[2]);
        let rapid = safe.min(start.max(rounded));
        moves.feeds.push(if ramp {
            self.o.ramp_feed
        } else {
            num(&self.p["feed"])?
        });
        moves.ramp_ends.push(if ramp { row.len() - 1 } else { 0 });
        moves.continuations.push(on);
        moves.entries.push(if on { safe } else { rapid });
        moves.retracts.push(safe);
        moves.arcs.push(arcs);
        moves.rows.push(row);
        Ok(())
    }

    /// Tabs that no stock holds on the other side of the cut.
    fn loose_tabs(&self) -> Plan<usize> {
        let o = &self.o;
        let extent = o.radius * 2. + o.allowance + o.width + 0.01;
        let ring = |i: usize| &self.sources[i].profile.ring;
        let [mx, my] = margins(self.p)?;
        let size = finite::<3>(&self.input["model"]["size"], INVALID)?;
        let holds = |q: Point, owner: usize| {
            if !o.inside {
                return !(q[0] < -mx || q[0] > size[0] + mx || q[1] < -my || q[1] > size[1] + my);
            }
            if o.legacy {
                return (0..self.sources.len()).any(|i| pocket::contains(q, ring(i)));
            }
            pocket::contains(q, ring(owner))
        };
        Ok(self.tabs.unsupported(extent, &holds, o.inside))
    }

    fn finish(self) -> Plan<Value> {
        let unsupported = self.loose_tabs()?;
        let (o, moves, limits) = (&self.o, self.moves, &self.job.limits);
        if o.vertical && unsupported > 0 {
            return Err(CLEARANCE.into());
        }
        let rings: Vec<_> = self.sources.iter().map(|s| &s.profile.ring).collect();
        let positions = self.tabs.positions();
        let bottom = num(&limits["bottom"])?;
        let height = value(limits, "spoilboardTop", bottom) + value(self.p, "profileTabHeight", 1.);
        let base = -num(&self.input["model"]["size"][2])?;
        let below = !positions.is_empty() && height <= base + 1e-9;
        let mut report = json!({"silhouetteSide":if o.inside{"inside"}else{"outside"},
            "silhouettes":rings,"tabs":positions.len(),"tabPositions":positions,
            "unsupportedTabs":unsupported,"tabsBelowModelBase":below,"layers":o.levels.len(),
            "levels":o.levels,"radialPasses":o.offsets.len(),"radialOffsets":o.offsets,
            "width":o.width,"cutLoops":self.cuts});
        if let Some(spindle) = o.spindle {
            report["spindle"] = json!(spindle);
        }
        if o.continuous {
            report["ramps"] = Value::Array(self.ramps);
            report["finishTurns"] = json!(o.finish);
        }
        if o.vertical {
            report["vertical"] = json!(true);
        } else {
            report["rampAngle"] = json!(o.angle);
        }
        if !o.legacy {
            let circles: Vec<_> = self.sources.iter().map(|s| &s.profile.record).collect();
            let original: Vec<_> = self.sources.iter().map(|s| &s.profile.original).collect();
            let alone = if let [circle] = circles[..] {
                circle.clone()
            } else {
                Value::Null
            };
            report["originalContours"] = json!(original);
            report["targetContours"] = json!(rings);
            report["targetCircle"] = alone;
            report["targetCircles"] = json!(circles);
        }
        let side = if o.inside { "internal" } else { "external" };
        let mut mesh = self.stats.json();
        mesh["mode"] = json!("adaptive");
        mesh["tolerance"] = json!(o.tolerance);
        mesh["method"] = json!(format!("{side}-silhouette-contours"));
        mesh["geometry"] = match &self.legacy {
            Some(field) => field.report(),
            None => json!({"kind":"closed-profiles","profiles":self.sources.len()}),
        };
        let mut result = json!({"paths":moves.rows,"pathFeeds":moves.feeds,"pathRampEnds":moves.ramp_ends,
            "pathContinuations":moves.continuations,"pathEntryHeights":moves.entries,
            "pathRetractHeights":moves.retracts,"pathArcs":moves.arcs,"profile2d":report,"mesh":mesh});
        if self.leads.is_some() {
            result["leadMarkers"] = Value::Array(self.markers);
        }
        Ok(result)
    }
}

/// One contour ready to cut at every level.
struct Lap<'a> {
    xy: &'a [Point],
    length: f64,
    row: &'a [Sample],
    clockwise: bool,
    exact: Option<Circle>,
    helix: Option<Circle>,
    /// Source and compensation which an arc must respect.
    mixed: Option<(usize, f64)>,
}
