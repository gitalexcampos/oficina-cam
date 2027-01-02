//! generateContours2D: the offsets of one selection at one height, their order,
//! the arcs, the cuts that complete the coverage and the links between them.
use super::boundary::{Cells, Field, Selection, Solid};
use super::cover::{self, Coverage};
use super::order::{check_steps, travel, visit, Group};
use super::*;
use crate::machining::cavity;
use crate::machining::leads::pocket::{Layer, PocketLeads, Window};
use crate::machining::refine::{refine, Level, Stats};
use crate::machining::surface::arc::{self, Arc};
use oficina_parity::kernels::PocketField;
use std::f64::consts::SQRT_2;

const OPEN: &str = "Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.";
const UNPROVED: &str = "Não foi possível certificar um contorno na área selecionada. Reduza a malha de apoio ou selecione outra região.";
const NO_ROOM: &str =
    "A fresa não cabe na área nessa altura. Confira o diâmetro, a face e a altura do acabamento.";

/// Rows with their arcs and the offset that each one came from.
#[derive(Default)]
pub(super) struct Work {
    pub rows: Vec<Vec<Pose>>,
    pub arcs: Vec<Vec<Arc>>,
    pub passes: Vec<usize>,
}

/// contourLinks: cuts from the end of a row to the next one.
pub(super) struct Links {
    pub links: Vec<Value>,
    pub count: usize,
    pub distance: f64,
}

/// `room` answers for the height of the rows, which may belong to different
/// pockets.
pub(super) fn links(
    job: &Job,
    rows: &[Vec<Pose>],
    room: &mut dyn FnMut(f64, Point, Point) -> Plan<f64>,
) -> Plan<Links> {
    let (p, allowance) = (job.p, n(job.p, "allowance"));
    let mut found = Links {
        links: vec![Value::Null; rows.len()],
        count: 0,
        distance: 0.,
    };
    for i in 1..rows.len() {
        let from = snapped(&job.origin, rows[i - 1][rows[i - 1].len() - 1]);
        let to = snapped(&job.origin, rows[i][0]);
        if (from[2] - to[2]).abs() > 1e-9 {
            continue;
        }
        let clear = room(from[2], [from[0], from[1]], [to[0], to[1]])?;
        if clear < job.radius(from[2]) + allowance + 0.002 {
            continue;
        }
        found.links[i] = json!({"kind":"planar-contour","from":from,"to":to,
            "diameter":p["diameter"],"allowance":p["allowance"]});
        found.count += 1;
        found.distance += length(to[0] - from[0], to[1] - from[1]);
    }
    Ok(found)
}

/// What changes from one pass to the next.
pub(super) struct Turn<'a> {
    pub planning: &'a Value,
    /// Absent for the whole blank, which this operation refuses.
    pub cells: Option<&'a Cells>,
    pub selection: Option<&'a mut Selection>,
    pub start: Option<Pose>,
    /// The height of a layer. Without it the operation chooses one.
    pub cut: Option<f64>,
    pub allow_empty: bool,
    pub pocket: usize,
    /// Place of the first row of this pass in the operation.
    pub first: usize,
}

/// The result of one pass, before any other joins it.
pub(super) struct Pass {
    pub rows: Vec<Vec<Pose>>,
    pub arcs: Vec<Vec<Arc>>,
    pub links: Vec<Value>,
    pub z: f64,
    pub source: Value,
    pub passes: usize,
    pub offsets: usize,
    pub h: f64,
    pub margin: f64,
    pub indices: Vec<usize>,
    pub residual: Vec<usize>,
    pub coverage: Coverage,
    pub before: f64,
    pub after: f64,
    pub joined: usize,
    pub distance: f64,
    pub mesh: Option<Value>,
}

impl Pass {
    /// `contours` of the report, without layers.
    pub fn json(&self, job: &Job) -> Value {
        json!({"z":self.z,"heightSource":self.source,"wallClearance":job.clearance(),
            "passes":self.passes,"offsetPasses":self.offsets,"automaticPasses":true,
            "loops":self.rows.len(),"resolution":self.h,"approximationMargin":self.margin,
            "passIndices":self.indices,"residualPathIndices":self.residual,
            "coverage":self.coverage.json(),"optimization":{"orderedContours":self.rows.len(),
            "arcs":count(&self.arcs),"rapidXYBefore":self.before,"rapidXYAfter":self.after,
            "directLinks":self.joined,"directDistance":self.distance}})
    }
}

pub(super) fn count(arcs: &[Vec<Arc>]) -> usize {
    arcs.iter().map(Vec::len).sum()
}

/// The checks that open every pass: tool, area and the body of the cutter.
pub(super) fn open<'a>(job: &Job, cells: Option<&'a Cells>) -> Plan<&'a Cells> {
    if !matches!(
        job.p["tool"].as_str(),
        Some("flat" | "bull" | "tapered-flat")
    ) {
        return Err("Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.".into());
    }
    let cells =
        cells.ok_or("Selecione uma face, uma cavidade ou a silhueta para gerar Desbaste 2D.")?;
    job.check_body()?;
    Ok(cells)
}

// Cells where the centre may pass, with an empty border around them.
fn padded(job: &Job, cells: &Cells, z: f64) -> Vec<bool> {
    let Cells { nx, ny, .. } = *cells;
    let [left, front] = cells.place();
    let allowance = n(job.p, "allowance");
    let free = cells.outside || !job.model["dxf"].is_null();
    let mut mask = vec![false; (nx + 2) * (ny + 2)];
    for y in 0..ny {
        for x in 0..nx {
            let below =
                || job.grid.cells[(front + y) * job.grid.nx + left + x] + allowance <= z + 1e-8;
            mask[(y + 1) * (nx + 2) + x + 1] = cells.raw[y * nx + x] && (free || below());
        }
    }
    mask
}

struct Offsets {
    groups: Vec<Group>,
    count: usize,
    stats: Stats,
    /// Refined contours and grid contours kept as they were found.
    refined: usize,
    fallback: usize,
    /// Those of the first offset.
    first: usize,
}

/// The distances of one pass, all of them from the boundary.
struct Room {
    /// From the boundary to the centre of the cutter.
    guard: f64,
    /// Radius and allowance only.
    radius: f64,
    tolerance: f64,
    exact: bool,
}

fn offsets(
    job: &Job,
    cells: &Cells,
    z: f64,
    room: &Room,
    boundary: &mut Field,
    pocket: &mut PocketField,
) -> Plan<Offsets> {
    let (h, step) = (cells.h, n(job.p, "step"));
    // Two diagonals cover the samples of the field, the size of a cell and the
    // rounding of the program.
    let start = room.radius + margin(h);
    let maximum = pocket.maximum();
    let total = ((maximum - start).max(0.) / step).ceil();
    check_steps(total, true)?;
    let mut found = Offsets {
        groups: Vec::new(),
        count: 0,
        stats: Stats::default(),
        refined: 0,
        fallback: 0,
        first: 0,
    };
    let mut previous = f64::NEG_INFINITY;
    let mut pass = 0;
    while start + pass as f64 * step < maximum {
        check(job.cancelled)?;
        let offset = pass as f64 * step;
        let level = start + offset;
        check_steps(pass as f64 + 1., level > previous)?;
        previous = level;
        let mut rest = pocket.level(level).ok_or(OPEN)?;
        let mut loops: Vec<Vec<Point>> = Vec::new();
        while let Some((&size, tail)) = rest.split_first() {
            let (row, next) = tail.split_at(2 * size as usize);
            let place = |q: &[f64]| [q[0] + cells.low[0], q[1] + cells.low[1]];
            loops.push(row.chunks_exact(2).map(place).collect());
            rest = next;
        }
        if loops.is_empty() {
            break;
        }
        found.count += 1;
        let mut rows = Vec::with_capacity(loops.len());
        for mut ring in loops {
            if room.exact {
                let target = room.radius + room.tolerance * 0.5 + 0.004 + offset;
                let travel = (4. * h).max(2. * room.tolerance);
                let limits = [target, room.tolerance, travel];
                let fine = refine(&ring, true, boundary, limits, &mut found.stats)?;
                let fine = match fine {
                    Some(fine) if fine.len() > 3 && boundary.holds(&fine, room.guard)? => {
                        Some(fine)
                    }
                    _ => None,
                };
                if let Some(fine) = fine {
                    found.refined += 1;
                    ring = fine;
                } else {
                    found.fallback += 1;
                    if !boundary.holds(&ring, room.guard)? {
                        return Err(UNPROVED.into());
                    }
                }
            }
            if pass == 0 {
                found.first = found.fallback;
            }
            rows.push(ring.iter().map(|q| [q[0], q[1], z]).collect());
        }
        found.groups.push(Group { offset, pass, rows });
        pass += 1;
    }
    Ok(found)
}

fn margin(h: f64) -> f64 {
    SQRT_2 * h + 0.003
}

/// Loops of the selected cavities, for the walls of the adaptive mesh.
pub(super) fn cavities(planning: &Value) -> Plan<Vec<Vec<Vec<Point>>>> {
    if planning["areaMode"] != "cavity" {
        return Ok(Vec::new());
    }
    let read = |data: &Value| serde_json::from_value(data["loops"].clone());
    let list = cavity::selected(planning)?.into_iter().map(read);
    list.collect::<Result<_, _>>().map_err(|_| OUTSIDE.into())
}

// A stretch of the wall that no offset follows replaces the first offset.
fn restore(
    planning: &Value,
    cells: &Cells,
    z: f64,
    room: &Room,
    boundary: &mut Field,
    found: &mut Offsets,
) -> Plan<(Vec<walls::Chain>, bool)> {
    let (guard, tolerance) = (room.guard, room.tolerance);
    let mut list = walls::offsets(&cavities(planning)?, guard, tolerance)?;
    let first = found.groups.first().map_or(&[][..], |group| &group.rows);
    let original: Vec<_> = first.iter().map(Vec::as_slice).collect();
    if list.is_empty() || walls::missing(&list, &original, tolerance) == 0 {
        return Ok((list, false));
    }
    let belongs = |[x, y]: Point| {
        if cells.window.is_none() {
            return true;
        }
        let i = ((x - cells.low[0]) / cells.h).floor();
        let j = ((y - cells.low[1]) / cells.h).floor();
        let inside = i >= 0. && i < cells.nx as f64 && j >= 0. && j < cells.ny as f64;
        inside && cells.raw[j as usize * cells.nx + i as usize]
    };
    list = walls::clip(&list, boundary, guard, tolerance, &belongs)?;
    if walls::missing(&list, &original, tolerance) == 0 {
        return Ok((list, false));
    }
    let Some(loops) = walls::closed(&list, boundary, guard, tolerance)? else {
        return Ok((list, false));
    };
    found.fallback -= found.first;
    found.refined = found.refined + loops.len() + found.first - original.len();
    let lift = |ring: &Vec<Point>| ring.iter().map(|q| [q[0], q[1], z]).collect();
    let group = Group {
        offset: 0.,
        pass: 0,
        rows: loops.iter().map(lift).collect(),
    };
    if found.groups.is_empty() {
        found.groups.push(group);
    } else {
        found.groups[0] = group;
    }
    found.count = found.count.max(1);
    Ok((list, true))
}

/// fitMach3Arcs for every row. A failed proof keeps the accepted polyline, and
/// the rows after it.
fn arcs(
    job: &Job,
    rows: &[Vec<Pose>],
    tolerance: f64,
    guard: f64,
    skip: &dyn Fn(usize) -> bool,
    boundary: &mut Field,
) -> Plan<Vec<Vec<Arc>>> {
    const SAGITTA: f64 = 0.00101;
    let mut accept = |samples: &[Pose]| {
        for ab in samples.windows(2) {
            let [a, b] = [ab[0], ab[1]].map(|q| [q[0], q[1]]);
            if Level::clearance(boundary, a, b)? < guard + SAGITTA {
                return Ok(false);
            }
        }
        Ok(true)
    };
    let mut enabled = true;
    let mut list = Vec::with_capacity(rows.len());
    for (i, row) in rows.iter().enumerate() {
        let mut arcs = Vec::new();
        if enabled && !skip(i) {
            match arc::fitted(row, &job.origin, tolerance, &mut accept) {
                Ok(found) => arcs = found,
                Err(_) => enabled = false,
            }
            check(job.cancelled)?;
        }
        list.push(arcs);
    }
    Ok(list)
}

/// `None`: an empty layer, where the caller allows it.
pub(super) fn run(job: &Job, turn: Turn, leads: Option<&mut PocketLeads>) -> Plan<Option<Pass>> {
    let Turn {
        planning,
        start,
        pocket: id,
        ..
    } = turn;
    let p = job.p;
    check(job.cancelled)?;
    let cells = open(job, turn.cells)?;
    let (z, source) = height::pass(job, planning, turn.cut)?;
    let (radius, allowance) = (job.radius(z), n(p, "allowance"));
    job.check_walls(z)?;
    let tolerance = field(p, "meshTolerance", 0.1);
    let adaptive = p["meshMode"] == "adaptive";
    let selection = turn.selection.ok_or(OUTSIDE)?;
    let solid = if cells.outside {
        None
    } else {
        Some(Solid::new(&job.mesh, z, allowance)?)
    };
    let mut boundary = Field {
        selection,
        solid,
        cancelled: job.cancelled,
    };
    let mask = padded(job, cells, z);
    let bytes: Vec<_> = mask.iter().map(|&v| u8::from(v)).collect();
    let mut pocket =
        PocketField::new(&bytes, cells.nx + 2, cells.ny + 2, cells.h).ok_or(OUTSIDE)?;
    let room = Room {
        guard: radius + allowance + 0.003,
        radius: radius + allowance,
        tolerance,
        exact: adaptive || cells.outside,
    };
    let mut found = offsets(job, cells, z, &room, &mut boundary, &mut pocket)?;
    let (walls, restored) = if adaptive {
        restore(planning, cells, z, &room, &mut boundary, &mut found)?
    } else {
        (Vec::new(), false)
    };
    let Offsets {
        groups,
        count: offset_count,
        stats,
        refined,
        fallback,
        ..
    } = found;
    let before = travel(groups.iter().flat_map(|group| &group.rows), start);
    let reverse = leads.as_ref().is_some_and(|leads| leads.leads.reverse);
    let (mut rows, passes) = visit(groups, start, 2. * cells.h, reverse, job.cancelled)?;
    if !rows.is_empty() {
        job.check_edges(planning, z, boundary.selection)?;
    }
    let round = |q: Pose| snapped(&job.origin, q);
    let layer = Layer {
        window: Window {
            h: cells.h,
            x0: cells.low[0],
            y0: cells.low[1],
            nx: cells.nx,
            ny: cells.ny,
            grid: cells.place().map(|v| v as i64),
        },
        mask: &mask,
        z,
        pocket: id,
        cut_radius: radius,
        round: &round,
    };
    if let Some(leads) = &leads {
        leads.prepare(&mut rows, &layer, &mut boundary)?;
    }
    let limit = if adaptive { tolerance } else { 0.08 };
    let skip = |i: usize| restored && passes[i] == 0;
    let arcs = arcs(job, &rows, limit, room.guard, &skip, &mut boundary)?;
    let mut work = Work { rows, arcs, passes };
    let (strokes, coverage) =
        cover::residual(job, &work, cells, z, &mut boundary, &mut pocket, &walls)?;
    let added = !strokes.is_empty();
    let residual = cover::insert(
        job,
        &mut work,
        strokes,
        &mut boundary,
        offset_count,
        &mut pocket,
    )?;
    if work.rows.is_empty() {
        return if turn.allow_empty {
            Ok(None)
        } else {
            Err(NO_ROOM.into())
        };
    }
    if let Some(leads) = leads {
        let gained = leads.layer(&mut work.rows, turn.first, &layer, &mut boundary)?;
        for (row, count) in gained {
            for arc in &mut work.arcs[row] {
                arc.start += count;
                arc.end += count;
            }
        }
    }
    let mut clear = |_, a, b| Level::clearance(&mut boundary, a, b);
    let Links {
        links,
        count: joined,
        distance,
    } = links(job, &work.rows, &mut clear)?;
    let mesh = adaptive.then(|| {
        let mut mesh = json!({"mode":"adaptive","tolerance":tolerance,
            "method":"exact-selection-contours","coarseResolution":cells.h,
            "emittedRefinedContours":refined,"emittedFallbackContours":fallback,
            "limitations":["coarse-region-discovery"]});
        if let Value::Object(stats) = stats.json() {
            stats.into_iter().for_each(|(key, value)| mesh[key] = value);
        }
        let [shortest, longest] = spans(&work.rows);
        mesh["minSegmentLength"] = json!(shortest);
        mesh["maxSegmentLength"] = json!(longest);
        let [selection, geometry] = boundary.json();
        mesh["selection"] = selection;
        mesh["geometry"] = geometry;
        mesh
    });
    let after = (travel(&work.rows, start) - distance).max(0.);
    Ok(Some(Pass {
        rows: work.rows,
        arcs: work.arcs,
        links,
        z,
        source,
        passes: offset_count + usize::from(added),
        offsets: offset_count,
        h: cells.h,
        margin: margin(cells.h),
        indices: work.passes,
        residual,
        coverage,
        before,
        after,
        joined,
        distance,
        mesh,
    }))
}

/// Shortest and longest move of the final rows, zero without any.
fn spans(rows: &[Vec<Pose>]) -> [f64; 2] {
    let (mut shortest, mut longest) = (f64::INFINITY, 0_f64);
    for ab in rows.iter().flat_map(|row| row.windows(2)) {
        let size = length(ab[1][0] - ab[0][0], ab[1][1] - ab[0][1]);
        if size > 1e-8 {
            shortest = shortest.min(size);
            longest = longest.max(size);
        }
    }
    [if shortest.is_finite() { shortest } else { 0. }, longest]
}
