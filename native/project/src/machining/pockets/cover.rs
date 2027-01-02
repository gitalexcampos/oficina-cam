//! contourResidual and contourInsertResidual: what the offsets leave under the
//! real flat of the cutter, and the short cuts that remove it. A cell counts
//! only when one sweep holds the whole of it, with the rounding of the program.
use super::boundary::{Cells, Field};
use super::pass::{links, Work};
use super::walls::{missing, Chain};
use super::*;
use crate::machining::refine::Level;
use oficina_parity::kernels::PocketField;

const CELLS: &str = "A verificação de cobertura excede 1,5 milhão de células. Reduza a região ou use uma fresa maior.";
const LEFT: &str = "Não foi possível completar a cobertura do acabamento nessa região. Reduza a malha de apoio ou revise a seleção.";

/// Largest distance from a fitted arc to the chords that stand for it here.
const SAGITTA: f64 = 0.005;
/// The same one with the rounding of the samples.
const ERODED: f64 = 0.00501;

#[derive(Clone, Copy, Default)]
pub(super) struct Coverage {
    pub h: f64,
    pub cells: usize,
    pub checked: usize,
    pub walls: usize,
    pub residual: usize,
}

impl Coverage {
    /// Only the counters. The resolution stays the one of the first layer.
    pub fn add(&mut self, other: &Self) {
        self.cells += other.cells;
        self.checked += other.checked;
        self.walls += other.walls;
        self.residual += other.residual;
    }

    pub fn json(&self) -> Value {
        json!({"method":"whole-cell-swept-cutter","resolution":self.h,"cells":self.cells,
            "checkedCells":self.checked,"wallSegments":self.walls,
            "residualPaths":self.residual,"remainingCells":0})
    }
}

fn flat(q: Pose) -> Point {
    [q[0], q[1]]
}

/// The places of the cells as the program writes them.
struct Places {
    xs: Vec<f64>,
    ys: Vec<f64>,
    z: f64,
}

impl Places {
    fn at(&self, x: usize, y: usize) -> Pose {
        [self.xs[x], self.ys[y], self.z]
    }
}

/// New strokes, each one from end to end, before they have an order.
pub(super) fn residual(
    job: &Job,
    work: &Work,
    cells: &Cells,
    z: f64,
    boundary: &mut Field,
    pocket: &mut PocketField,
    walls: &[Chain],
) -> Plan<(Vec<[Pose; 2]>, Coverage)> {
    let p = job.p;
    let radius = job.radius(z);
    // The shoulder of a bull mill may be wider, but only its flat clears.
    let foot = match &job.cutter {
        Some(cutter) if p["tool"] == "bull" => cutter.flat,
        _ => n(p, "diameter") / 2.,
    };
    let h = cells.h.min(foot / 3.);
    let [x0, y0] = cells.low;
    let side = |count: usize| (count as f64 * cells.h / h).ceil();
    let (nx, ny) = (side(cells.nx), side(cells.ny));
    if nx * ny > 1_500_000. {
        return Err(CELLS.into());
    }
    let (nx, ny) = (nx as usize, ny as usize);
    let margin = foot - h * std::f64::consts::SQRT_2 / 2. - 0.004;
    let selection: Vec<_> = cells.raw.iter().map(|&v| u8::from(v)).collect();
    pocket
        .cover(&selection, nx, ny, [x0, y0], h)
        .ok_or(OUTSIDE)?;
    let snap = |q: Pose| snapped(&job.origin, q);
    let places = Places {
        xs: (0..nx)
            .map(|x| snap([x0 + (x as f64 + 0.5) * h, y0, z])[0])
            .collect(),
        ys: (0..ny)
            .map(|y| snap([x0, y0 + (y as f64 + 0.5) * h, z])[1])
            .collect(),
        z: snap([x0, y0, z])[2],
    };
    let paint = |pocket: &mut PocketField, a: Pose, b: Pose, sagitta: f64| {
        let r = margin - sagitta;
        if r > 0. {
            pocket.paint(flat(a), flat(b), r);
        }
    };
    for (row, arcs) in work.rows.iter().zip(&work.arcs) {
        check(job.cancelled)?;
        let first = snap(row[0]);
        paint(pocket, first, first, 0.);
        let mut i = 1;
        let mut arcs = arcs.iter().peekable();
        while i < row.len() {
            if let Some(arc) = arcs.next_if(|arc| arc.start == i - 1) {
                for ab in arc.samples(&job.origin, SAGITTA).windows(2) {
                    paint(pocket, ab[0], ab[1], ERODED);
                }
                i = arc.end;
            } else {
                paint(pocket, snap(row[i - 1]), snap(row[i]), 0.);
            }
            i += 1;
        }
    }
    let guard = radius + n(p, "allowance") + 0.003;
    let mut strokes = Vec::new();
    let mut checked = 0;
    for y in 0..ny {
        check(job.cancelled)?;
        let mut open: Option<[Pose; 2]> = None;
        for j in 0..nx {
            // Neighbouring strokes start near the end of the last one.
            let x = if y % 2 == 1 { nx - 1 - j } else { j };
            if pocket.cells()[y * nx + x] != 0 {
                continue;
            }
            let at = places.at(x, y);
            checked += 1;
            if Level::query(boundary, flat(at))?.0 < guard {
                continue;
            }
            if let Some(stroke) = open {
                if Level::clearance(boundary, flat(stroke[1]), flat(at))? < guard {
                    strokes.push(stroke);
                    paint(pocket, stroke[0], stroke[1], 0.);
                    open = None;
                }
            }
            open = Some([open.map_or(at, |stroke| stroke[0]), at]);
        }
        if let Some(stroke) = open {
            strokes.push(stroke);
            paint(pocket, stroke[0], stroke[1], 0.);
        }
    }
    // The certificate is read again, whatever the order of the scan was.
    for y in 0..ny {
        check(job.cancelled)?;
        for x in 0..nx {
            if pocket.cells()[y * nx + x] == 0
                && Level::query(boundary, flat(places.at(x, y)))?.0 >= guard
            {
                return Err(LEFT.into());
            }
        }
    }
    let count = walls.iter().map(|wall| wall.len() - 1).sum();
    if count > 0 {
        let rim = work.rows.iter().zip(&work.passes);
        let rim: Vec<_> = rim
            .filter(|(_, &pass)| pass == 0)
            .map(|(row, _)| row.as_slice())
            .collect();
        if missing(walls, &rim, field(p, "meshTolerance", 0.1)) > 0 {
            return Err(LEFT.into());
        }
    }
    let coverage = Coverage {
        h,
        cells: nx * ny,
        checked,
        walls: count,
        residual: strokes.len(),
    };
    Ok((strokes, coverage))
}

/// Rows already joined by a certified link, and the strokes that fit there.
struct Run {
    rows: std::ops::Range<usize>,
    strokes: Vec<[Pose; 2]>,
}

/// Puts each stroke after the group of rows nearest to it, and returns the
/// places of the strokes in the new order.
pub(super) fn insert(
    job: &Job,
    work: &mut Work,
    strokes: Vec<[Pose; 2]>,
    boundary: &mut Field,
    pass: usize,
    pocket: &mut PocketField,
) -> Plan<Vec<usize>> {
    let mut room = |_, a, b| Level::clearance(boundary, a, b);
    let joined = links(job, &work.rows, &mut room)?.links;
    let mut runs: Vec<Run> = Vec::new();
    for (i, link) in joined.iter().enumerate() {
        match runs.last_mut() {
            Some(run) if !link.is_null() => run.rows.end = i + 1,
            _ => runs.push(Run {
                rows: i..i + 1,
                strokes: Vec::new(),
            }),
        }
    }
    let mut apart = Vec::new();
    if !strokes.is_empty() {
        let mut table = Vec::new();
        let mut owners = Vec::new();
        for (id, run) in runs.iter().enumerate() {
            for ab in work.rows[run.rows.clone()]
                .iter()
                .flat_map(|row| row.windows(2))
            {
                table.push([ab[0][0], ab[0][1], ab[1][0], ab[1][1]]);
                owners.push(id);
            }
        }
        if !table.is_empty() {
            pocket.segments(&table).ok_or(OUTSIDE)?;
        }
        for stroke in strokes {
            check(job.cancelled)?;
            let from = stroke[0];
            let guard = job.radius(from[2]) + n(job.p, "allowance") + 0.003;
            let (mut owner, mut best, mut start) = (None, f64::INFINITY, 0);
            while let Some(i) = (start < table.len())
                .then(|| pocket.candidate(from[0], from[1], start, best))
                .flatten()
            {
                let [ax, ay, bx, by] = table[i];
                let z = work.rows[runs[owners[i]].rows.start][0][2];
                let (dx, dy) = (bx - ax, by - ay);
                let q = dx * dx + dy * dy;
                let t = if q == 0. {
                    0.
                } else {
                    (((from[0] - ax) * dx + (from[1] - ay) * dy) / q).clamp(0., 1.)
                };
                let at = snapped(&job.origin, [ax + t * dx, ay + t * dy, z]);
                let distance = length(at[0] - from[0], at[1] - from[1]);
                if distance < best && Level::clearance(boundary, flat(from), flat(at))? >= guard {
                    (best, owner) = (distance, Some(owners[i]));
                }
                start = i + 1;
            }
            match owner {
                Some(id) => runs[id].strokes.push(stroke),
                None => apart.push(stroke),
            }
        }
    }
    if !apart.is_empty() {
        runs.push(Run {
            rows: 0..0,
            strokes: apart,
        });
    }
    let mut old = std::mem::take(work);
    let mut places = Vec::new();
    for mut run in runs {
        for i in run.rows {
            work.rows.push(std::mem::take(&mut old.rows[i]));
            work.arcs.push(std::mem::take(&mut old.arcs[i]));
            work.passes.push(old.passes[i]);
        }
        while !run.strokes.is_empty() {
            let (mut chosen, mut reverse, mut best) = (0, false, f64::INFINITY);
            if let Some(at) = work.rows.last().and_then(|row| row.last()) {
                for (i, stroke) in run.strokes.iter().enumerate() {
                    for (end, q) in stroke.iter().enumerate() {
                        let distance = length(q[0] - at[0], q[1] - at[1]);
                        if distance < best {
                            (best, chosen, reverse) = (distance, i, end == 1);
                        }
                    }
                }
            }
            let mut stroke = run.strokes.remove(chosen);
            if reverse {
                stroke.reverse();
            }
            places.push(work.rows.len());
            work.rows.push(stroke.to_vec());
            work.arcs.push(Vec::new());
            work.passes.push(pass);
        }
    }
    Ok(places)
}
