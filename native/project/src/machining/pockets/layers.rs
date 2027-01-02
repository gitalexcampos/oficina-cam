//! contours-2d.js: the passes of the whole operation. By layer, by pocket, or
//! each opening at its own height. Every pass is a complete plan of one height.
use super::boundary::{outside, Cells, Selection, Solid};
use super::order::travel;
use super::pass::{count, links, run, Links, Pass, Turn};
use super::*;
use crate::machining::leads::options::Leads;
use crate::machining::leads::pocket::PocketLeads;
use crate::machining::surface::arc::Arc;
use crate::machining::{area, cavity};
use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

const NO_LAYER: &str = "A fresa não cabe na área nas alturas programadas.";
const NO_FLOOR: &str = "A fresa não alcançou o fundo CAD nas alturas programadas. Confira a ferramenta e a abertura do bolsão.";

/// A refusal of one cavity carries its number. The ones of the worker do not.
fn named(index: usize) -> impl Fn(String) -> String {
    move |error| {
        if error == OUTSIDE || error == "cancelled" {
            error
        } else {
            format!("Cavidade {index}: {error}")
        }
    }
}

/// The selection of one or more passes. A fresh one counts each pass alone.
#[derive(Clone)]
struct Shared {
    selection: Rc<RefCell<Selection>>,
    fresh: bool,
}

impl Shared {
    fn new(selection: Selection, fresh: bool) -> Self {
        Self {
            selection: Rc::new(RefCell::new(selection)),
            fresh,
        }
    }

    fn take(&self) -> std::cell::RefMut<'_, Selection> {
        let mut selection = self.selection.borrow_mut();
        if self.fresh {
            selection.restart();
        }
        selection
    }
}

/// contourDepthPlan, in thousandths above the zero of the program.
struct Levels {
    start: f64,
    target: f64,
    step: f64,
    count: usize,
}

impl Levels {
    fn new(job: &Job, floor: Option<f64>) -> Plan<Self> {
        let (p, limits) = (job.p, &job.limits);
        let drawing = !job.model["dxf"].is_null();
        let oz = job.origin.position[2];
        let (stock, bottom) = (n(limits, "stockTop"), n(limits, "bottom"));
        let requested = if drawing && p["contourDepthMode"] == "fixed" {
            stock - n(p, "contourDepth")
        } else {
            bottom
        };
        if !requested.is_finite() || requested < bottom - 1e-8 {
            return Err("A profundidade fixa excede o limite inferior de usinagem.".into());
        }
        let last = match floor {
            Some(floor) => bottom.max(floor + n(p, "allowance")),
            None if drawing => requested,
            None => requested + n(p, "allowance"),
        };
        let multi = p["contourMultiLayer"] == true;
        let start = ((stock - oz) * 1000. - 1e-8).ceil();
        let target = ((last - oz) * 1000. - 1e-8).ceil();
        let step = (n(p, if multi { "depth" } else { "flute" }) * 1000. + 1e-8).floor();
        if target >= start {
            return Err("A profundidade selecionada não deixa material para usinar.".into());
        }
        if !multi && start - target > step {
            return Err("A profundidade excede o Corte útil. Ative Múltiplas passadas ou ajuste a profundidade.".into());
        }
        let count = ((start - target) / step).ceil();
        if !count.is_finite() || count > 2000. {
            return Err("Quantidade de passadas verticais fora do intervalo permitido.".into());
        }
        Ok(Self {
            start,
            target,
            step,
            count: count as usize,
        })
    }

    /// Height of a layer, counted from one.
    fn z(&self, job: &Job, layer: usize) -> f64 {
        job.origin.position[2] + self.target.max(self.start - layer as f64 * self.step) / 1000.
    }
}

/// The rows of the whole operation.
#[derive(Default)]
struct Rows {
    paths: Vec<Vec<Pose>>,
    arcs: Vec<Vec<Arc>>,
    links: Vec<Value>,
    indices: Vec<usize>,
    residual: Vec<usize>,
}

impl Rows {
    fn end(&self) -> Option<Pose> {
        self.paths.last().and_then(|row| row.last()).copied()
    }

    fn add(&mut self, pass: &mut Pass) {
        let offset = self.paths.len();
        self.paths.append(&mut pass.rows);
        self.arcs.append(&mut pass.arcs);
        self.links.append(&mut pass.links);
        self.indices.append(&mut pass.indices);
        self.residual
            .extend(pass.residual.iter().map(|i| i + offset));
    }
}

/// The plan before the ends, the local heights and the last checks.
pub(super) struct Draft {
    pub paths: Vec<Vec<Pose>>,
    pub arcs: Vec<Vec<Arc>>,
    pub links: Vec<Value>,
    pub contours: Value,
    pub mesh: Option<Value>,
}

impl Rows {
    fn draft(self, mut contours: Value, mesh: Option<Value>) -> Draft {
        contours["loops"] = json!(self.paths.len());
        contours["passIndices"] = json!(self.indices);
        contours["residualPathIndices"] = json!(self.residual);
        Draft {
            paths: self.paths,
            arcs: self.arcs,
            links: self.links,
            contours,
            mesh,
        }
    }
}

/// The selection and its cells, as the engine prepares them for the planner.
pub(super) struct Scene {
    /// Parameters with every opening resolved as a saved cavity.
    pub planning: Value,
    cells: Option<Cells>,
    /// The `area` of the report.
    pub area: Value,
    selection: Option<Shared>,
}

fn cells(built: &area::Area) -> Cells {
    Cells {
        h: built.h,
        nx: built.nx,
        ny: built.ny,
        low: [0.; 2],
        window: None,
        outside: false,
        raw: built.raw.clone(),
    }
}

fn build(job: &Job, planning: &Value, h: f64) -> Plan<Option<area::Area>> {
    let mut sized = planning.clone();
    sized["resolution"] = json!(h);
    let options = area::Options {
        raw: true,
        ..area::Options::default()
    };
    let built = area::build(job.model, &sized, &options, job.cancelled)?;
    Ok(built.map(|built| built.area))
}

/// Outside of the silhouette, CAD floors, drawing or the saved selection. The
/// outside comes before the floors, as in engine.js.
pub(super) fn scene(job: &Job, h: f64, planning: &dyn Fn() -> Plan<Value>) -> Plan<Scene> {
    let p = job.p;
    if area::mode(p) == "silhouette" && p["silhouetteSide"] == "outside" {
        let (cells, selection) = outside(job, h)?;
        return Ok(Scene {
            planning: planning()?,
            area: cells.json(job.mesh.len()),
            cells: Some(cells),
            selection: Some(Shared::new(selection, false)),
        });
    }
    let planning = planning()?;
    let Some(built) = build(job, &planning, h)? else {
        return Ok(Scene {
            planning,
            cells: None,
            area: Value::Null,
            selection: None,
        });
    };
    let selection = Selection::new(job, &planning)?;
    Ok(Scene {
        cells: Some(cells(&built)),
        area: built.json(),
        selection: Some(Shared::new(selection, true)),
        planning,
    })
}

/// createPocketLeadPlan, once for the operation.
pub(super) fn ends<'a>(job: &'a Job, scene: &Scene) -> Plan<Option<PocketLeads<'a>>> {
    let Some(leads) = Leads::of(job.p)? else {
        return Ok(None);
    };
    let planning = &scene.planning;
    let list = if area::mode(planning) == "cavity" {
        cavity::selected(planning)?
    } else {
        Vec::new()
    };
    let mut union = if list.len() > 1 {
        Some(cavity::geometry(job.model, &list, true, job.cancelled)?.regions)
    } else {
        None
    };
    PocketLeads::new(job.p, leads, union.as_mut().map(|union| union as _)).map(Some)
}

/// generateContours2D or generateLayeredContours2D, as engine.js chooses.
pub(super) fn plan(job: &Job, scene: &Scene, leads: Option<&mut PocketLeads>) -> Plan<Draft> {
    let p = job.p;
    let cad = p["areaMode"] == "cad-pocket";
    let drawing = !job.model["dxf"].is_null();
    let list = if area::mode(&scene.planning) == "cavity" {
        cavity::selected(&scene.planning)?
    } else {
        Vec::new()
    };
    let by_pocket = p["contourOrder"] == "cavity";
    if p["contourMultiLayer"] != true && !drawing && !(cad && list.len() > 1) {
        if !cad && list.len() > 1 {
            // Tool, area and body are refused before the reference of height.
            super::pass::open(job, scene.cells.as_ref())?;
            let reference = height::reference(p)?;
            if reference.automatic {
                return openings(job, scene, &list, reference.source, leads);
            }
        }
        let floor =
            || n(&job.limits, "bottom").max(n(&p["cadPocket"], "planeZ") + n(p, "allowance"));
        return single(job, scene, cad.then(floor), leads);
    }
    if list.len() > 1 && (by_pocket || cad) {
        let groups = if cad {
            (0..list.len()).map(|i| vec![i]).collect()
        } else {
            cavity::groups(&super::pass::cavities(&scene.planning)?)?
        };
        if groups.len() > 1 {
            return Pockets::new(job, scene, Some(groups))?.run(leads);
        }
    }
    if by_pocket && !drawing && !cad && scene.cells.is_some() {
        return Pockets::new(job, scene, None)?.run(leads);
    }
    layered(job, scene, cad, leads)
}

fn single(
    job: &Job,
    scene: &Scene,
    cut: Option<f64>,
    leads: Option<&mut PocketLeads>,
) -> Plan<Draft> {
    let mut selection = scene.selection.as_ref().map(Shared::take);
    let turn = Turn {
        planning: &scene.planning,
        cells: scene.cells.as_ref(),
        selection: selection.as_deref_mut(),
        start: None,
        cut,
        allow_empty: false,
        pocket: 0,
        first: 0,
    };
    let mut pass = run(job, turn, leads)?.ok_or(NO_LAYER)?;
    let (contours, mesh) = (pass.json(job), pass.mesh.take());
    let mut rows = Rows::default();
    rows.add(&mut pass);
    Ok(rows.draft(contours, mesh))
}

/// All the selected area at each height before the next one.
fn layered(
    job: &Job,
    scene: &Scene,
    cad: bool,
    mut leads: Option<&mut PocketLeads>,
) -> Plan<Draft> {
    let floor = cad.then(|| n(&job.p["cadPocket"], "planeZ"));
    let levels = Levels::new(job, floor)?;
    let mut rows = Rows::default();
    let (mut layers, mut zs) = (Vec::new(), Vec::new());
    let mut mesh = None;
    let mut last = None;
    for layer in 1..=levels.count {
        let mut selection = scene.selection.as_ref().map(Shared::take);
        let turn = Turn {
            planning: &scene.planning,
            cells: scene.cells.as_ref(),
            selection: selection.as_deref_mut(),
            start: rows.end(),
            cut: Some(levels.z(job, layer)),
            allow_empty: job.model["dxf"].is_null(),
            pocket: 0,
            first: rows.paths.len(),
        };
        let Some(mut pass) = run(job, turn, leads.as_deref_mut())? else {
            if cad {
                return Err(NO_FLOOR.into());
            }
            break;
        };
        // The height written is the one of the plan, before the rounding.
        let z = levels.z(job, layer);
        zs.push(z);
        layers.push(json!({"z":z,"paths":pass.rows.len()}));
        let (contours, mut coverage) = (pass.json(job), pass.coverage);
        match last.take() {
            None => mesh = pass.mesh.take(),
            Some((_, before)) => {
                let now = std::mem::replace(&mut coverage, before);
                coverage.add(&now);
            }
        }
        rows.add(&mut pass);
        last = Some((contours, coverage));
    }
    let (mut contours, coverage) = last.ok_or(NO_LAYER)?;
    contours["coverage"] = coverage.json();
    contours["zs"] = json!(zs);
    contours["layers"] = json!(layers);
    contours["targetZ"] = json!(job.origin.position[2] + levels.target / 1000.);
    Ok(rows.draft(contours, mesh))
}

/// Each opening at its own automatic height. A change of height retracts, and
/// the links of the same height are proved on the union of the openings.
fn openings(
    job: &Job,
    scene: &Scene,
    list: &[&Value],
    source: Value,
    mut leads: Option<&mut PocketLeads>,
) -> Plan<Draft> {
    let h = scene.cells.as_ref().ok_or(OUTSIDE)?.h;
    let height = |i: usize| n(list[i], "planeZ");
    let level = |i: usize, z: f64| (height(i) - z).abs() < 1e-8;
    let mut heights: Vec<f64> = Vec::new();
    for i in 0..list.len() {
        if !heights.iter().any(|&z| level(i, z)) {
            heights.push(height(i));
        }
    }
    let loops: Vec<Vec<Vec<Point>>> = super::pass::cavities(&scene.planning)?;
    let mut pending: Vec<_> = (0..list.len()).collect();
    let mut rows = Rows::default();
    let mut done: Vec<(usize, Pass)> = Vec::new();
    while !pending.is_empty() {
        // The first height found ends before the next one starts.
        let found = heights
            .iter()
            .find(|&&z| pending.iter().any(|&i| level(i, z)));
        let &z = found.ok_or(OUTSIDE)?;
        let mut chosen = pending.iter().position(|&i| level(i, z)).ok_or(OUTSIDE)?;
        if let Some(at) = rows.end() {
            let mut best = f64::INFINITY;
            for (k, &i) in pending.iter().enumerate().filter(|(_, &i)| level(i, z)) {
                let distance = loops[i].iter().flatten().fold(f64::INFINITY, |least, q| {
                    least.min(length(q[0] - at[0], q[1] - at[1]))
                });
                if distance < best {
                    (best, chosen) = (distance, k);
                }
            }
        }
        let index = pending.remove(chosen);
        let mut child = scene.planning.clone();
        child["areaCavities"] = json!([list[index]]);
        let mut go = || {
            let built = build(job, &child, h)?.ok_or(OUTSIDE)?;
            let mut selection = Selection::new(job, &child)?;
            let turn = Turn {
                planning: &child,
                cells: Some(&cells(&built)),
                selection: Some(&mut selection),
                start: rows.end(),
                cut: None,
                allow_empty: false,
                pocket: index + 1,
                first: rows.paths.len(),
            };
            run(job, turn, leads.as_deref_mut())?.ok_or_else(|| NO_LAYER.into())
        };
        let mut pass = go().map_err(named(index + 1))?;
        let contours = pass.json(job);
        rows.add(&mut pass);
        pass.source = contours;
        done.push((index + 1, pass));
    }
    let mut contours = done[0].1.source.clone();
    let union = scene.selection.as_ref().ok_or(OUTSIDE)?;
    let mut union = union.take();
    let mut solids: Vec<(u64, Solid)> = Vec::new();
    let allowance = n(job.p, "allowance");
    let mut clear = |z: f64, a: Point, b: Point| {
        let place = solids.iter().position(|(key, _)| *key == z.to_bits());
        let place = match place {
            Some(place) => place,
            None => {
                solids.push((z.to_bits(), Solid::new(&job.mesh, z, allowance)?));
                solids.len() - 1
            }
        };
        Ok(union.clearance(a, b)?.min(solids[place].1.clearance(a, b)?))
    };
    let Links {
        links: joined,
        count: direct,
        distance,
    } = links(job, &rows.paths, &mut clear)?;
    rows.links = joined;
    let passes = || done.iter().map(|(_, pass)| pass);
    let mut coverage = cover::Coverage::default();
    for pass in passes() {
        coverage.h = coverage.h.max(pass.coverage.h);
        coverage.add(&pass.coverage);
    }
    let mut zs: Vec<f64> = Vec::new();
    for pass in passes() {
        if !zs.contains(&pass.z) {
            zs.push(pass.z);
        }
    }
    let record = |(index, pass): &(usize, Pass)| json!({"index":index,"z":pass.z,"passes":pass.passes,"loops":pass.source["loops"]});
    contours["zs"] = json!(zs);
    contours["passes"] = json!(passes().map(|pass| pass.passes).max());
    contours["offsetPasses"] = json!(passes().map(|pass| pass.offsets).max());
    contours["cavities"] = done.iter().map(record).collect();
    contours["heightSource"] = source;
    contours["coverage"] = coverage.json();
    contours["optimization"] = json!({"orderedContours":rows.paths.len(),"arcs":count(&rows.arcs),
        "rapidXYBefore":passes().fold(0., |sum, pass| sum + pass.before),
        "rapidXYAfter":(travel(&rows.paths, None)-distance).max(0.),
        "directLinks":direct,"directDistance":distance});
    let meshes: Vec<_> = passes().filter_map(|pass| pass.mesh.as_ref()).collect();
    let mesh = merged(&meshes);
    Ok(rows.draft(contours, mesh))
}

fn total(list: &[&Value], key: &str) -> Value {
    let values = list.iter().map(|item| &item[key]);
    json!(values.filter_map(Value::as_u64).sum::<u64>())
}

/// One mesh report for all the openings.
fn merged(list: &[&Value]) -> Option<Value> {
    let mut mesh = (*list.first()?).clone();
    for key in [
        "projectedPoints",
        "subdivisions",
        "simplifiedPoints",
        "refinedContours",
        "unrefinedContours",
        "emittedRefinedContours",
        "emittedFallbackContours",
    ] {
        mesh[key] = total(list, key);
    }
    let values = |key: &'static str| list.iter().map(move |item| n(item, key));
    mesh["minSegmentLength"] = json!(values("minSegmentLength").fold(f64::INFINITY, f64::min));
    mesh["maxSegmentLength"] = json!(values("maxSegmentLength").fold(f64::NEG_INFINITY, f64::max));
    mesh["testedChordError"] = json!(values("testedChordError").fold(f64::NEG_INFINITY, f64::max));
    for key in ["selection", "geometry"] {
        let records: Vec<_> = list.iter().map(|item| &item[key]).collect();
        let Some(first) = records[0].as_object() else {
            continue;
        };
        for property in first.iter().filter(|(_, v)| v.is_number()).map(|(k, _)| k) {
            // Every opening reads the same triangles.
            mesh[key][property] = if property == "sourceTriangles" {
                let most = records
                    .iter()
                    .filter_map(|item| item[property].as_u64())
                    .max();
                json!(most)
            } else {
                total(&records, property)
            };
        }
    }
    Some(mesh)
}

/// The cells of one pocket, and the selection that holds it.
#[derive(Clone)]
struct View {
    cells: Rc<Cells>,
    selection: Shared,
}

#[derive(Clone)]
struct Pocket {
    id: usize,
    levels: Rc<Levels>,
    planning: Rc<Value>,
    bounds: Vec<[Point; 2]>,
    index: usize,
    /// Selected cavities, counted from zero.
    members: Vec<usize>,
    done: usize,
    loops: usize,
    first_layer: usize,
    generation: usize,
    scanned: Option<f64>,
    z: f64,
    view: Option<View>,
}

/// distinctPocketContours: pockets that share no material. In the order of the
/// pockets each one ends before the next. In the order of the layers all the
/// higher levels come before a deeper one.
struct Pockets<'a> {
    job: &'a Job<'a>,
    scene: &'a Scene,
    pending: Vec<Pocket>,
    grouped: bool,
    by_pocket: bool,
    /// The mesh itself may split a pocket on the way down.
    projected: bool,
    next_index: usize,
    next_id: usize,
}

impl<'a> Pockets<'a> {
    fn new(job: &'a Job, scene: &'a Scene, groups: Option<Vec<Vec<usize>>>) -> Plan<Self> {
        let p = job.p;
        let cad = p["areaMode"] == "cad-pocket";
        let by_pocket = p["contourOrder"] == "cavity";
        let list = if groups.is_some() {
            cavity::selected(&scene.planning)?
        } else {
            Vec::new()
        };
        let pocket = |members: Vec<usize>, floor| {
            Ok::<_, String>(Pocket {
                id: 0,
                levels: Rc::new(Levels::new(job, floor)?),
                planning: Rc::new(Value::Null),
                bounds: Vec::new(),
                index: 1,
                members,
                done: 0,
                loops: 0,
                first_layer: 0,
                generation: 0,
                scanned: None,
                z: 0.,
                view: None,
            })
        };
        let grouped = groups.is_some();
        let mut pending = Vec::new();
        for members in groups.into_iter().flatten() {
            let rows: Vec<_> = members.iter().map(|&i| list[i]).collect();
            let mut next = pocket(members, cad.then(|| n(rows[0], "planeZ")))?;
            let corner = |row: &Value, key: &str| {
                serde_json::from_value::<Point>(row["bounds"][key].clone()).map_err(|_| OUTSIDE)
            };
            for row in &rows {
                next.bounds.push([corner(row, "min")?, corner(row, "max")?]);
            }
            let mut planning = scene.planning.clone();
            planning["areaCavities"] = json!(rows);
            next.planning = Rc::new(planning);
            next.index = next.members[0] + 1;
            next.id = pending.len();
            pending.push(next);
        }
        if !grouped {
            let mut next = pocket(Vec::new(), None)?;
            next.planning = Rc::new(scene.planning.clone());
            next.view = Some(View {
                cells: Rc::new(scene.cells.clone().ok_or(OUTSIDE)?),
                selection: scene.selection.clone().ok_or(OUTSIDE)?,
            });
            pending.push(next);
        }
        Ok(Self {
            job,
            scene,
            grouped,
            by_pocket,
            projected: by_pocket && job.model["dxf"].is_null() && !cad,
            next_index: if grouped { list.len() + 1 } else { 2 },
            next_id: pending.len(),
            pending,
        })
    }

    fn next(&self, position: Option<Pose>) -> usize {
        let (mut chosen, mut best, mut highest) = (0, f64::INFINITY, f64::NEG_INFINITY);
        for (i, pocket) in self.pending.iter().enumerate() {
            // The parts of a shared upper layer end before another pocket.
            let z = if self.by_pocket {
                pocket.generation as f64
            } else {
                pocket.levels.z(self.job, pocket.done + 1)
            };
            if z < highest {
                continue;
            }
            let mut distance = 0.;
            if let Some(at) = position {
                distance = f64::INFINITY;
                for [min, max] in &pocket.bounds {
                    let side = |i: usize| (min[i] - at[i]).max(0.).max(at[i] - max[i]);
                    let (dx, dy) = (side(0), side(1));
                    distance = distance.min(dx * dx + dy * dy);
                }
            }
            if z > highest || distance < best {
                (chosen, best, highest) = (i, distance, z);
            }
        }
        chosen
    }

    /// contourPocketWindow: the distance field and the audit stay around the
    /// pocket, over the same grid of the stock.
    fn window(&self, pocket: &Pocket) -> Plan<View> {
        let whole = self.scene.cells.as_ref().ok_or(OUTSIDE)?;
        let mut selection = Selection::new(self.job, &pocket.planning)?;
        let h = whole.h;
        let least = |i: usize| {
            pocket
                .bounds
                .iter()
                .fold(f64::INFINITY, |a, b| a.min(b[0][i]))
        };
        let most = |i: usize| {
            pocket
                .bounds
                .iter()
                .fold(f64::NEG_INFINITY, |a, b| a.max(b[1][i]))
        };
        let place = [0, 1].map(|i| (least(i) / h).floor() as usize);
        let end = |i: usize, count: usize| count.min((most(i) / h).ceil() as usize) - place[i];
        let (nx, ny) = (end(0, whole.nx), end(1, whole.ny));
        let diagonal = h * std::f64::consts::SQRT_2 / 2.;
        let mut raw = vec![false; nx * ny];
        for y in 0..ny {
            check(self.job.cancelled)?;
            for x in 0..nx {
                if whole.raw[(place[1] + y) * whole.nx + place[0] + x] {
                    let at = |i: usize, k: usize| ((place[i] + k) as f64 + 0.5) * h;
                    let distance = selection.query([at(0, x), at(1, y)])?.0;
                    raw[y * nx + x] = distance >= diagonal + 1e-9;
                }
            }
        }
        let cells = Cells {
            h,
            nx,
            ny,
            low: place.map(|v| v as f64 * h),
            window: Some(place),
            outside: false,
            raw,
        };
        Ok(View {
            cells: Rc::new(cells),
            selection: Shared::new(selection, false),
        })
    }

    fn run(mut self, mut leads: Option<&mut PocketLeads>) -> Plan<Draft> {
        let job = self.job;
        let cad = job.p["areaMode"] == "cad-pocket";
        let drawing = !job.model["dxf"].is_null();
        let deepest = |least: f64, pocket: &Pocket| least.min(pocket.levels.target);
        let target = self.pending.iter().fold(f64::INFINITY, deepest);
        let mut rows = Rows::default();
        let mut depths: BTreeMap<i64, (f64, usize)> = BTreeMap::new();
        let (mut sequence, mut cavities) = (Vec::new(), Vec::new());
        let mut first: Option<(Value, Option<Value>, cover::Coverage)> = None;
        let (mut passes, mut offsets, mut joined) = (0, 0, 0);
        let (mut distance, mut before) = (0., 0.);
        let mut current: Option<usize> = None;
        while !self.pending.is_empty() {
            check(job.cancelled)?;
            let position = rows.end();
            let held = current.filter(|_| self.by_pocket);
            let held = held.and_then(|id| self.pending.iter().position(|p| p.id == id));
            let place = held.unwrap_or_else(|| self.next(position));
            current = Some(self.pending[place].id);
            let z = {
                let pocket = &self.pending[place];
                pocket.levels.z(job, pocket.done + 1)
            };
            let view = match &self.pending[place].view {
                Some(view) => view.clone(),
                None => self.window(&self.pending[place])?,
            };
            self.pending[place].view = Some(view.clone());
            let pocket = &self.pending[place];
            let scan = self.projected
                && pocket.scanned != Some(z)
                && !(pocket.done > 0 && view.cells.outside);
            let parts = if scan {
                regions::split(job, &view.cells, z)?
            } else {
                None
            };
            if let Some(parts) = parts.as_ref().filter(|parts| !parts.is_empty()) {
                let parent = self.pending.remove(place);
                // The parts ask the same selection, which now counts them all.
                let selection = Shared {
                    selection: view.selection.selection.clone(),
                    fresh: false,
                };
                if view.selection.fresh {
                    selection.selection.borrow_mut().restart();
                }
                for (i, (cells, bounds)) in parts.iter().enumerate() {
                    let mut child = parent.clone();
                    child.id = self.next_id;
                    self.next_id += 1;
                    if i > 0 {
                        child.index = self.next_index;
                        self.next_index += 1;
                        child.loops = 0;
                        child.first_layer = parent.done;
                    }
                    child.bounds = vec![*bounds];
                    child.view = Some(View {
                        cells: Rc::new(cells.clone()),
                        selection: selection.clone(),
                    });
                    child.generation += 1;
                    child.scanned = Some(z);
                    self.pending.push(child);
                }
                current = None;
                continue;
            }
            // Below a finished floor nothing is left to descend for.
            let below = parts.is_some() && pocket.done > 0;
            let mut pass = None;
            if !below {
                let mut selection = view.selection.take();
                let turn = Turn {
                    planning: &pocket.planning,
                    cells: Some(&view.cells),
                    selection: Some(&mut selection),
                    start: position,
                    cut: Some(z),
                    allow_empty: !drawing
                        && (pocket.done > 0 || pocket.generation > 0 || !self.grouped),
                    pocket: pocket.index,
                    first: rows.paths.len(),
                };
                pass = run(job, turn, leads.as_deref_mut()).map_err(named(pocket.index))?;
            }
            if pass.is_none() && cad {
                return Err(named(pocket.index)(NO_FLOOR.into()));
            }
            let pocket = &mut self.pending[place];
            if let Some(mut pass) = pass {
                let size = pass.rows.len();
                // A batch never starts with a cut from another one.
                pass.links[0] = Value::Null;
                match &mut first {
                    Some((_, _, coverage)) => coverage.add(&pass.coverage),
                    None => first = Some((pass.json(job), pass.mesh.take(), pass.coverage)),
                }
                sequence.push(json!({"index":pocket.index,"z":z,
                    "firstPath":rows.paths.len(),"paths":size}));
                let key = ((z - job.origin.position[2]) * 1000.).round() as i64;
                depths.entry(key).or_insert((z, 0)).1 += size;
                passes = passes.max(pass.passes);
                offsets = offsets.max(pass.offsets);
                joined += pass.joined;
                distance += pass.distance;
                before += pass.before;
                rows.add(&mut pass);
                pocket.loops += size;
                pocket.done += 1;
                pocket.z = z;
                if pocket.done < pocket.levels.count {
                    continue;
                }
            }
            if pocket.loops > 0 {
                let members: Vec<_> = pocket.members.iter().map(|i| i + 1).collect();
                cavities.push(json!({"index":pocket.index,"indices":members,"z":pocket.z,
                    "loops":pocket.loops,"layers":pocket.done-pocket.first_layer}));
            }
            self.pending.remove(place);
            current = None;
        }
        let (mut contours, mesh, coverage) = first.ok_or(NO_LAYER)?;
        let zs: Vec<_> = depths.values().rev().map(|(z, _)| z).collect();
        let layer = |(z, paths): &(f64, usize)| json!({"z":z,"paths":paths});
        contours["z"] = json!(zs.last());
        contours["zs"] = json!(zs);
        contours["layers"] = depths.values().rev().map(layer).collect();
        contours["targetZ"] = json!(job.origin.position[2] + target / 1000.);
        contours["cavities"] = json!(cavities);
        contours["sequence"] = json!(sequence);
        contours["passes"] = json!(passes);
        contours["offsetPasses"] = json!(offsets);
        contours["coverage"] = coverage.json();
        contours["optimization"] = json!({"orderedContours":rows.paths.len(),
            "arcs":count(&rows.arcs),"rapidXYBefore":before,
            "rapidXYAfter":(travel(&rows.paths, None)-distance).max(0.),
            "directLinks":joined,"directDistance":distance});
        Ok(rows.draft(contours, mesh))
    }
}
