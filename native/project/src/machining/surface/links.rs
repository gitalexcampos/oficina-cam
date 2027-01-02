//! local-links.js::applyLocalLinks for the fixed grid and the scallop. The
//! heights hold only together with the connections returned beside them: a
//! direct link or a turn is a cut, and the next rows count on it. Nothing
//! here releases simulation of a sequence or program output.
use super::arc::Arc;
use super::loops::Scene;
use super::*;
use crate::machining::{area, region};
use oficina_parity::cam::local_links::{self, Blank, Cutter, Move, Replay, Turn};
use oficina_parity::SweepReader;

/// Optional facet checks of the direct links and turns of one operation.
const CHECKS: u64 = 5_000_000;
const DILATION: f64 = 0.00102;
/// The chord deviation with which an arc lowers the stock.
const CUT_SAGITTA: f64 = 0.02;

/// Both oracles of a link: the real cutter and, for arcs, the expanded one.
struct Surface<'a> {
    model: &'a Value,
    p: &'a Value,
    cancelled: &'a dyn Fn() -> bool,
    plain: Option<SweepReader>,
    wide: Option<SweepReader>,
    visits: u64,
}

impl Surface<'_> {
    fn reader(&self, p: &Value) -> Checked<SweepReader> {
        let source = triangles(self.model)?
            .iter()
            .map(triangle)
            .collect::<Checked<Vec<_>>>()?;
        let kind = kind(p)?;
        let order = region::surface_order(&source);
        check(self.cancelled)?;
        let base = -size(self.model)?[2];
        let guard = number(&p["allowance"]) + 0.004;
        SweepReader::for_cutter(&source, order, kind, raster::profile(p), base, guard)
            .ok_or_else(|| OUTSIDE.into())
    }

    fn clear(&mut self, a: Point, b: Point, sagitta: f64) -> Checked<bool> {
        check(self.cancelled)?;
        if self.visits > CHECKS {
            return Ok(false);
        }
        if sagitta == 0. {
            if self.plain.is_none() {
                self.plain = Some(self.reader(self.p)?);
            }
            return self.query(a, b, false);
        }
        if sagitta > DILATION {
            return Ok(false);
        }
        if self.wide.is_none() {
            let mut p = self.p.clone();
            p["diameter"] = json!(number(&p["diameter"]) + 2. * DILATION);
            p["flute"] = json!(number(&p["flute"]) + DILATION);
            p["allowance"] = json!(number(&p["allowance"]) - 0.002);
            self.wide = Some(self.reader(&p)?);
        }
        let drop = if self.p["tool"] == "flat" {
            0.
        } else {
            DILATION
        };
        let [a, b] = [a, b].map(|[x, y, z]| [x, y, z - drop]);
        self.query(a, b, true)
    }

    fn query(&mut self, a: Point, b: Point, wide: bool) -> Checked<bool> {
        let reader = if wide { &self.wide } else { &self.plain };
        let (violation, visits) = reader
            .as_ref()
            .and_then(|r| r.violation(a, b))
            .ok_or(OUTSIDE)?;
        self.visits += u64::from(visits);
        Ok(violation <= 1e-8)
    }
}

fn kind(p: &Value) -> Checked<u32> {
    match p["tool"].as_str() {
        Some("flat") => Ok(0),
        Some("ball") => Ok(1),
        Some("tapered-ball") => Ok(2),
        _ => Err(OUTSIDE.into()),
    }
}

fn replay(model: &Value, p: &Value, origin: &Origin, limits: &Value) -> Checked<Replay> {
    let [radius, tip, tangent, join, slope] = raster::profile(p);
    let flute = number(&p["flute"]);
    let cutter = Cutter {
        kind: kind(p)?,
        radius,
        tip,
        tangent,
        join,
        slope,
        flute,
        reach: p["reach"].as_f64().unwrap_or(flute),
    };
    let mut margin = margins(p);
    if p["operation"] == "face" && area::mode(p) == "stock" {
        // Facing may cover stock wider than the setup. The strip is uncut.
        margin[0] += field(p, "faceMarginX", 0.);
        margin[1] += field(p, "faceMarginY", 0.);
    }
    let dims = size(model)?;
    let mut top = number(&p["top"]).max(number(&limits["stockTop"]));
    if limits["assumesClearedAbove"] == true && model["dxf"].is_null() {
        for item in triangles(model)? {
            for q in triangle(item)? {
                top = top.max(q[2] + number(&p["allowance"]));
            }
        }
    }
    let blank = Blank {
        low: margin.map(|m| -m),
        size: std::array::from_fn(|i| dims[i] + 2. * margin[i]),
        top,
        safe: number(&p["safe"]),
        zero: origin.position[2],
    };
    let mounted = (p["operation"] == "scallop")
        .then(|| ["shankDiameter", "holderDiameter"].map(|key| field(p, key, 0.) / 2.));
    Replay::new(&cutter, &blank, mounted).ok_or_else(|| OUTSIDE.into())
}

fn cut_row(grid: &mut Replay, row: &[Point], arcs: &[Arc], origin: &Origin) {
    grid.cut(row[0], row[0]);
    cut_moves(grid, row, arcs, origin);
}

// Disks on the arc itself. The interior of a chord is never counted as cut.
fn cut_moves(grid: &mut Replay, points: &[Point], arcs: &[Arc], origin: &Origin) {
    let at = |k: usize| arcs.iter().find(|arc| arc.start == k);
    let mut k = 1;
    while k < points.len() {
        if let Some(arc) = at(k - 1) {
            for q in arc.samples(origin, CUT_SAGITTA) {
                grid.cut(q, q);
            }
            k = arc.end;
        } else {
            grid.cut(points[k - 1], points[k]);
        }
        k += 1;
    }
}

/// Parallel and roughing rows of raster.rs, without fixture.
pub(super) fn apply(
    model: &Value,
    scene: &Scene,
    paths: &Paths,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<()> {
    let &Scene {
        p, origin, limits, ..
    } = scene;
    let parallel = p["operation"] == "parallel";
    // The turns divide their arcs by it, and JavaScript would coerce a text.
    if parallel && !(p["meshTolerance"].is_null() || p["meshTolerance"].is_number()) {
        return Err(OUTSIDE.into());
    }
    let mut surface = Surface {
        model,
        p,
        cancelled,
        plain: None,
        wide: None,
        visits: 0,
    };
    let step = number(&p["step"]);
    let near = |a: Point, b: Point| {
        let (u, v) = (scene.scan(a), scene.scan(b));
        let (along, across) = ((v[0] - u[0]).abs(), (v[1] - u[1]).abs());
        let inside = limits["enabled"] != true
            || a[2].min(b[2]) >= number(&limits["bottom"]) - 1e-9
                && a[2].max(b[2]) <= number(&limits["top"]) + 1e-9;
        across >= 0.0005
            && across <= step + 0.002
            && along <= step * 2. + 0.002
            && length([b[0] - a[0], b[1] - a[1]]) <= step * 2. + 0.004
            && inside
    };
    let mut grid = replay(model, p, origin, limits)?;
    let mut heights = vec![[number(&p["safe"]); 2]; paths.len()];
    let mut direct = vec![Value::Null; paths.len()];
    let mut smooth = vec![Value::Null; paths.len()];
    let mut last = None;
    for (i, source) in paths.iter().enumerate() {
        check(cancelled)?;
        let row: Vec<_> = source.iter().map(|&q| scene.rounded(q)).collect();
        if let Some(from) = last {
            let to = row[0];
            let before = &paths[i - 1];
            heights[i] = grid.plan(from, to, [before[before.len() - 1][2], source[0][2]]);
            let held = match scene.area {
                Some(area) if parallel && near(from, to) => area.holds(from, to, cancelled)?,
                _ => true,
            };
            if parallel && near(from, to) && held && surface.clear(from, to, 0.)? {
                direct[i] = json!({"from":from,"to":to});
                let turn = scene.turn([before, source], [from, to], &mut |a, b, sagitta| {
                    surface.clear(a, b, sagitta)
                })?;
                if let Some(turn) = turn {
                    cut_moves(&mut grid, &turn.points, &turn.arcs, origin);
                    smooth[i] = scene.json(&turn, [from, to]);
                } else {
                    grid.cut(from, to);
                }
            }
        }
        cut_row(&mut grid, &row, &[], origin);
        last = row.last().copied();
    }
    record(data, &heights);
    if parallel {
        data["pathDirectLinks"] = json!(direct);
        data["pathSmoothLinks"] = json!(smooth);
    }
    Ok(())
}

/// The arcs of a row. A planner without arcs gives an empty list.
fn turns(arcs: &[Vec<Arc>], row: usize) -> &[Arc] {
    arcs.get(row).map_or(&[], Vec::as_slice)
}

/// Facing and 2D contours. `direct` marks the links already certified on the
/// boundary: each is a cut, and its own heights are still the ones returned.
pub(in crate::machining) fn planar(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    (paths, arcs): (&Paths, &[Vec<Arc>]),
    direct: &[bool],
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<[f64; 2]>> {
    let rounded = |q: Point| origin.from_work(origin.to_work(q).map(round3));
    let mut grid = replay(model, p, origin, limits)?;
    let mut heights = vec![[number(&p["safe"]); 2]; paths.len()];
    let mut last = None;
    for (i, source) in paths.iter().enumerate() {
        check(cancelled)?;
        let row: Vec<_> = source.iter().map(|&q| rounded(q)).collect();
        if let Some(from) = last {
            let before = &paths[i - 1];
            heights[i] = grid.plan(from, row[0], [before[before.len() - 1][2], source[0][2]]);
            if direct.get(i) == Some(&true) {
                grid.cut(from, row[0]);
            }
        }
        cut_row(&mut grid, &row, turns(arcs, i), origin);
        last = row.last().copied();
    }
    Ok(heights)
}

/// Estimated time of an operation on the machine of a new project.
pub(in crate::machining) fn duration(
    p: &Value,
    origin: &Origin,
    rows: (&Paths, &[Vec<Arc>]),
    heights: &[[f64; 2]],
    direct: &[bool],
) -> Checked<f64> {
    local_links::seconds(&moves(p, origin, rows, heights, direct)).ok_or_else(|| OUTSIDE.into())
}

pub(in crate::machining) fn record(data: &mut Value, heights: &[[f64; 2]]) {
    data["pathEntryHeights"] = heights.iter().map(|v| v[0]).collect();
    data["pathRetractHeights"] = heights.iter().map(|v| v[1]).collect();
}

/// The heights of a scallop replace the safe plane only when they also shorten
/// the estimated time, as engine.js decides after the planner.
pub(super) fn scallop(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    paths: &Paths,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<()> {
    if paths.len() < 2 {
        return Ok(());
    }
    let safe = number(&p["safe"]);
    let rounded = |q: Point| origin.from_work(origin.to_work(q).map(round3));
    let mut grid = replay(model, p, origin, limits)?;
    let mut heights = vec![[safe; 2]; paths.len()];
    let mut last = None;
    for (i, source) in paths.iter().enumerate() {
        check(cancelled)?;
        let row: Vec<_> = source.iter().map(|&q| rounded(q)).collect();
        if let Some(from) = last {
            let before = &paths[i - 1];
            heights[i] = grid.plan(from, row[0], [before[before.len() - 1][2], source[0][2]]);
        }
        cut_row(&mut grid, &row, &[], origin);
        last = row.last().copied();
    }
    if !heights.iter().flatten().any(|&z| z < safe - 0.0005) {
        return Ok(());
    }
    check(cancelled)?;
    let level = vec![[safe; 2]; paths.len()];
    let time = |heights| duration(p, origin, (paths, &[]), heights, &[]);
    if time(&heights)? < time(&level)? {
        record(data, &heights);
    }
    Ok(())
}

/// The tool on its way through the program, at the rounded points.
struct Track<'a> {
    origin: &'a Origin,
    exact: bool,
    at: Point,
    moves: Vec<Move>,
}

impl Track<'_> {
    fn go(&mut self, to: Point, rate: Option<f64>) {
        let to = self.origin.from_work(self.origin.to_work(to).map(round3));
        let delta: Point = std::array::from_fn(|i| to[i] - self.at[i]);
        let norm = length(delta);
        if norm > 1e-9 {
            let along = |axis: Point| (0..3).fold(0., |s, i| s + axis[i] * delta[i]) / norm;
            let tangent = self.origin.axes.map(along);
            self.moves.push(Move {
                rapid: rate.is_none(),
                exact: self.exact,
                feed: rate.unwrap_or(3000.),
                length: norm,
                tangent,
                turn: None,
            });
        }
        self.at = to;
    }

    /// One command, made of the chords of its samples.
    fn turn(&mut self, arc: &Arc, feed: f64) {
        let count = arc.count(0.001);
        let size = arc.radius * arc.sweep / count as f64;
        for i in 1..=count {
            if size > 1e-9 {
                self.moves.push(Move {
                    rapid: false,
                    exact: self.exact,
                    feed,
                    length: size,
                    tangent: arc.tangent(i - 1, count),
                    turn: Some(Turn {
                        radius: arc.radius,
                        end: arc.tangent(i, count),
                        first: i == 1,
                    }),
                });
            }
        }
        self.at = self.origin.from_work(arc.last);
    }

    /// The cut after the first point of a row.
    fn cut(&mut self, row: &[Point], arcs: &[Arc], feed: f64) {
        let mut k = 1;
        while k < row.len() {
            if let Some(arc) = arcs.iter().find(|arc| arc.start == k - 1) {
                self.turn(arc, feed);
                k = arc.end;
            } else {
                self.go(row[k], Some(feed));
            }
            k += 1;
        }
    }
}

// simulation.js::simulationOperationSegments for rows without feeds of their
// own.
fn moves(
    p: &Value,
    origin: &Origin,
    (paths, arcs): (&Paths, &[Vec<Arc>]),
    heights: &[[f64; 2]],
    direct: &[bool],
) -> Vec<Move> {
    let safe = number(&p["safe"]);
    let feed = |key: &str| round3(number(&p[key])).max(0.001);
    let (cut, plunge) = (feed("feed"), feed("plunge"));
    let [x, y, _] = paths[0][0];
    let mut track = Track {
        origin,
        exact: p["pathControl"] == "exact",
        at: origin.from_work(origin.to_work([x, y, safe]).map(round3)),
        moves: Vec::new(),
    };
    for (i, row) in paths.iter().enumerate() {
        let first = row[0];
        if direct.get(i) == Some(&true) {
            track.go(first, Some(cut));
            track.cut(row, turns(arcs, i), cut);
            continue;
        }
        let mut entry = heights[i][0];
        if !(entry >= first[2] && entry <= safe) {
            entry = safe;
        }
        let mut retract = safe;
        if i > 0 {
            let before = paths[i - 1][paths[i - 1].len() - 1];
            let value = heights[i][1];
            if value >= before[2].max(first[2]).max(entry) && value <= safe {
                retract = value;
            }
        }
        let [x, y, _] = track.at;
        track.go([x, y, retract], None);
        track.go([first[0], first[1], retract], None);
        track.go([first[0], first[1], entry], None);
        track.go(first, Some(plunge));
        track.cut(row, turns(arcs, i), cut);
    }
    let [x, y, _] = track.at;
    track.go([x, y, safe], None);
    track.moves
}
