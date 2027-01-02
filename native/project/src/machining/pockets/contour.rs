//! Fixed mesh, convex rectangular DXF pocket. No fixture, projected arc
//! or non-flat profile is accepted by this branch. All lattice checks precede delivery.
use super::*;
use crate::machining::cavity;
use crate::machining::leads::options::Leads;
use crate::machining::leads::pocket::{Layer, PocketLeads, Window};
use std::f64::consts::SQRT_2;

fn depth(scope: &Pocket) -> Plan<Vec<f64>> {
    let p = scope.p;
    let oz = scope.origin.position[2];
    let start = ((n(&scope.limits, "stockTop") - oz) * 1000. - 1e-8).ceil();
    let target = ((scope.lower - oz) * 1000. - 1e-8).ceil();
    let multi = p["contourMultiLayer"] == true;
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
    Ok((1..=count as usize)
        .map(|i| oz + target.max(start - i as f64 * step) / 1000.)
        .collect())
}

struct Grid {
    h: f64,
    nx: usize,
    ny: usize,
    mask: Vec<bool>,
    field: Vec<f64>,
    max: f64,
}
fn grid(scope: &Pocket) -> Plan<Grid> {
    let p = scope.p;
    let [w, d, _] = scope.size;
    let mx = field(p, "marginX", field(p, "margin", 0.));
    let my = field(p, "marginY", field(p, "margin", 0.));
    let mut h = n(p, "resolution")
        .max(0.02)
        .max(((w + 2. * mx) * (d + 2. * my) / 155000.).sqrt());
    while (((w + 2. * mx) / h).ceil() + 4.) * (((d + 2. * my) / h).ceil() + 4.) > 155000. {
        h *= 1.025;
    }
    let nx = (w / h).ceil() as usize;
    let ny = (d / h).ceil() as usize;
    let mut mask = vec![false; nx * ny];
    let mut lo = [nx, ny];
    let mut hi = [0, 0];
    for y in 0..ny {
        check(scope.cancelled)?;
        for x in 0..nx {
            if scope.room([(x as f64 + 0.5) * h, (y as f64 + 0.5) * h]) >= h * SQRT_2 / 2. + 1e-9 {
                mask[y * nx + x] = true;
                lo[0] = lo[0].min(x);
                lo[1] = lo[1].min(y);
                hi[0] = hi[0].max(x);
                hi[1] = hi[1].max(y);
            }
        }
    }
    let mut field = vec![0.; (nx + 2) * (ny + 2)];
    let mut max = 0_f64;
    // For a filled rectangular mask the nearest excluded grid node is always
    // on the same row or column. The outer zero frame is part of the field.
    if lo[0] < nx {
        for y in lo[1]..=hi[1] {
            for x in lo[0]..=hi[0] {
                if !mask[y * nx + x] {
                    return Err(OUTSIDE.into());
                }
                let steps = 1 + (x - lo[0]).min(hi[0] - x).min(y - lo[1]).min(hi[1] - y);
                let distance = steps as f64 * h;
                field[(y + 1) * (nx + 2) + x + 1] = distance;
                max = max.max(distance);
            }
        }
    }
    Ok(Grid {
        h,
        nx,
        ny,
        mask,
        field,
        max,
    })
}

// Marching squares in source scan order. A convex rectangle has at most
// two crossings per cell and one closed component per offset.
fn isoline(grid: &Grid, z: f64, level: f64) -> Plan<Vec<Pose>> {
    use std::collections::HashMap;
    let nx = grid.nx + 2;
    let mut vertices = HashMap::new();
    let mut edges: HashMap<usize, Vec<usize>> = HashMap::new();
    let mut segments = vec![];
    for y in 0..grid.ny + 1 {
        for x in 0..grid.nx + 1 {
            let i = y * nx + x;
            let indexes = [i, i + 1, i + nx + 1, i + nx];
            let keys = [2 * i, 2 * (i + 1) + 1, 2 * (i + nx), 2 * i + 1];
            let mut hits = vec![];
            for e in 0..4 {
                let a = indexes[e];
                let b = indexes[(e + 1) % 4];
                let v = grid.field[a];
                let w = grid.field[b];
                if (v >= level) == (w >= level) {
                    continue;
                }
                let t = (level - v) / (w - v);
                let coord =
                    |u: usize, v: usize| (u as f64 + t * (v as f64 - u as f64) - 0.5) * grid.h;
                vertices.entry(keys[e]).or_insert([
                    coord(a % nx, b % nx),
                    coord(a / nx, b / nx),
                    z,
                ]);
                hits.push(keys[e]);
            }
            if hits.is_empty() {
                continue;
            }
            if hits.len() != 2 {
                return Err(OUTSIDE.into());
            }
            for key in &hits {
                edges.entry(*key).or_default().push(segments.len());
            }
            segments.push([hits[0], hits[1]]);
        }
    }
    if segments.is_empty() {
        return Ok(vec![]);
    }
    let start = segments[0][0];
    let mut current = start;
    let mut row = vec![vertices[&start]];
    let mut used = vec![false; segments.len()];
    loop {
        let k = edges[&current]
            .iter()
            .copied()
            .find(|&k| !used[k])
            .ok_or(OUTSIDE)?;
        used[k] = true;
        let [a, b] = segments[k];
        current = if a == current { b } else { a };
        row.push(vertices[&current]);
        if current == start {
            break;
        }
    }
    if used.contains(&false) || row.len() <= 3 {
        return Err(OUTSIDE.into());
    }
    Ok(row)
}

// fitMach3Arcs always starts from four consecutive chords. Refuse a row
// when a circle through the three test vertices might meet its tolerance.
fn verify_linear(row: &[Pose], origin: &Origin) -> Plan<()> {
    let work: Vec<_> = row
        .iter()
        .map(|&v| origin.to_work(v).map(rounded))
        .collect();
    for batch in work.windows(5) {
        let [a, b, c] = [batch[0], batch[2], batch[4]];
        let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
        let (vx, vy) = (c[0] - a[0], c[1] - a[1]);
        let cross = ux * vy - uy * vx;
        if length(vx, vy) < 0.002 || cross.abs() < 1e-10 * (length(ux, uy) * length(vx, vy)).max(1.)
        {
            continue;
        }
        let (u, v) = (ux * ux + uy * uy, vx * vx + vy * vy);
        let cx = a[0] + (u * vy - v * uy) / (2. * cross);
        let cy = a[1] + (ux * v - vx * u) / (2. * cross);
        let cx = a[0] + to_fixed(cx - a[0], 1e6);
        let cy = a[1] + to_fixed(cy - a[1], 1e6);
        let r = length(a[0] - cx, a[1] - cy);
        if !(0.05..=1e6).contains(&r) || (length(c[0] - cx, c[1] - cy) - r).abs() > 0.000002 {
            continue;
        }
        // The most distant deviation can occur inside a chord. Use the
        // perpendicular projection and both endpoints as in arcCandidate.
        if batch.windows(2).all(|pair| {
            let (p, q) = (pair[0], pair[1]);
            let (x, y) = (p[0] - cx, p[1] - cy);
            let (dx, dy) = (q[0] - p[0], q[1] - p[1]);
            let den = dx * dx + dy * dy;
            let t = if den > 0. {
                (-(x * dx + y * dy) / den).clamp(0., 1.)
            } else {
                0.
            };
            let low = length(x + t * dx, y + t * dy);
            let high = length(x, y).max(length(q[0] - cx, q[1] - cy));
            (r - low).abs().max((high - r).abs()) + 0.000002 <= 0.02
        }) {
            return Err(OUTSIDE.into());
        }
    }
    Ok(())
}
fn travel(rows: &[Vec<Pose>], mut position: Option<Pose>) -> f64 {
    let mut total = 0.;
    for row in rows {
        if let Some(v) = position {
            total += length(row[0][0] - v[0], row[0][1] - v[1]);
        }
        position = row.last().copied();
    }
    total
}
fn seam(row: &mut Vec<Pose>, position: Pose) {
    let last = row.len() - 1;
    let mut chosen = 0;
    let mut best = f64::INFINITY;
    for (i, v) in row[..last].iter().enumerate() {
        let distance = length(v[0] - position[0], v[1] - position[1]);
        if distance < best - 1e-9 {
            chosen = i;
            best = distance;
        }
    }
    row[..last].rotate_left(chosen);
    row[last] = row[0];
}

struct Coverage {
    nx: usize,
    ny: usize,
    h: f64,
    paint_radius: f64,
    covered: Vec<bool>,
}
impl Coverage {
    fn paint(&mut self, a: Pose, b: Pose) {
        let r = self.paint_radius;
        if r <= 0. {
            return;
        }
        let low = |i: usize| ((a[i].min(b[i]) - r) / self.h - 0.5).ceil().max(0.) as usize;
        let high = |i: usize| ((a[i].max(b[i]) + r) / self.h - 0.5).floor() as usize;
        let dx = b[0] - a[0];
        let dy = b[1] - a[1];
        let q = dx * dx + dy * dy;
        for y in low(1)..=high(1).min(self.ny - 1) {
            for x in low(0)..=high(0).min(self.nx - 1) {
                let px = (x as f64 + 0.5) * self.h;
                let py = (y as f64 + 0.5) * self.h;
                let t = if q == 0. {
                    0.
                } else {
                    (((px - a[0]) * dx + (py - a[1]) * dy) / q).clamp(0., 1.)
                };
                if length(px - a[0] - t * dx, py - a[1] - t * dy) <= r {
                    self.covered[y * self.nx + x] = true;
                }
            }
        }
    }
}

fn residual(
    scope: &Pocket,
    grid: &Grid,
    rows: &[Vec<Pose>],
    z: f64,
    guard: f64,
) -> Plan<(Vec<Vec<Pose>>, usize, usize)> {
    let radius = n(scope.p, "diameter") / 2.;
    let h = grid.h.min(radius / 3.);
    let nx = (grid.nx as f64 * grid.h / h).ceil();
    let ny = (grid.ny as f64 * grid.h / h).ceil();
    if nx * ny > 1500000. {
        return Err("A verificação de cobertura excede 1,5 milhão de células. Reduza a região ou use uma fresa maior.".into());
    }
    let (nx, ny) = (nx as usize, ny as usize);
    let mut coverage = Coverage {
        nx,
        ny,
        h,
        paint_radius: radius - h * SQRT_2 / 2. - 0.004,
        covered: vec![false; nx * ny],
    };
    let point = |x: usize, y: usize| {
        snapped(
            &scope.origin,
            [(x as f64 + 0.5) * h, (y as f64 + 0.5) * h, z],
        )
    };
    let selected = |x: usize, y: usize| {
        let k = |i: usize, m: usize| (((i as f64 + 0.5) * h / grid.h).floor() as usize).min(m - 1);
        grid.mask[k(y, grid.ny) * grid.nx + k(x, grid.nx)]
    };
    for row in rows {
        for segment in row.windows(2) {
            coverage.paint(
                snapped(&scope.origin, segment[0]),
                snapped(&scope.origin, segment[1]),
            );
        }
    }
    let mut checked = 0;
    let mut strokes = vec![];
    for y in 0..ny {
        check(scope.cancelled)?;
        let mut first = None;
        let mut last = [0.; 3];
        for j in 0..nx {
            let x = if y % 2 == 1 { nx - 1 - j } else { j };
            if coverage.covered[y * nx + x] || !selected(x, y) {
                continue;
            }
            checked += 1;
            let q = point(x, y);
            if scope.room([q[0], q[1]]) < guard {
                continue;
            }
            first.get_or_insert(q);
            last = q;
        }
        if let Some(start) = first {
            // The clearance inset of the admitted rectangle is convex.
            strokes.push(vec![start, last]);
            coverage.paint(start, last);
        }
    }
    for y in 0..ny {
        for x in 0..nx {
            if coverage.covered[y * nx + x] || !selected(x, y) {
                continue;
            }
            let q = point(x, y);
            if scope.room([q[0], q[1]]) >= guard {
                return Err(concat!(
                    "Não foi possível completar a cobertura do acabamento nessa região. ",
                    "Reduza a malha de apoio ou revise a seleção."
                )
                .into());
            }
        }
    }
    Ok((strokes, checked, nx * ny))
}

pub(super) fn plan(scope: &Pocket) -> Plan<Value> {
    let p = scope.p;
    let levels = depth(scope)?;
    // planar-wall-clearance.js. The holder is refused before this point.
    let shank = &p["shankDiameter"];
    let valid = shank.as_f64().is_some_and(|v| v > 0. && v <= 2000.);
    if !shank.is_null() && shank != "" && !valid {
        return Err(concat!(
            "Diâmetro da haste: informe um número maior que zero e até 2000 mm, ",
            "ou deixe em branco."
        )
        .into());
    }
    let diameter = n(p, "diameter");
    let flute = n(p, "flute");
    let allowance = n(p, "allowance");
    if scope.ring.len() != 4
        || p["meshMode"] == "adaptive"
        || n(p, "top") - scope.lower > flute + 1e-9
    {
        return Err(OUTSIDE.into());
    }
    for i in 0..4 {
        let a = scope.ring[i];
        let b = scope.ring[(i + 1) % 4];
        if (a[0] == b[0]) == (a[1] == b[1]) {
            return Err(OUTSIDE.into());
        }
    }
    let grid = grid(scope)?;
    let h = grid.h;
    let extra = SQRT_2 * h + 0.003;
    let start = diameter / 2. + allowance + extra;
    let step = n(p, "step");
    let guard = diameter / 2. + allowance + 0.003;
    let count = ((grid.max - start).max(0.) / step).ceil();
    if count > 1500000. {
        return Err(
            "A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.".into(),
        );
    }
    if count * grid.field.len() as f64 * levels.len() as f64 > 20_000_000. {
        return Err(OUTSIDE.into());
    }
    let mut paths: Vec<Vec<Pose>> = vec![];
    let mut direct = vec![];
    let mut pass_indices = vec![];
    let mut residual_indices = vec![];
    let mut layers = vec![];
    let mut cells = 0;
    let mut checked = 0;
    let mut last = json!({});
    let round = |q: Pose| snapped(&scope.origin, q);
    let leads = Leads::of(p)?;
    // The full clearance of the selection decides every move of a lead.
    let mut opening = match leads {
        Some(_) => cavity::geometry(scope.model, &[scope.cavity], true, scope.cancelled)?.regions,
        None => Vec::new(),
    };
    let mut ends = leads
        .map(|leads| PocketLeads::new(p, leads, None))
        .transpose()?;
    let window = Window {
        h,
        nx: grid.nx,
        ny: grid.ny,
        ..Window::default()
    };
    let mut padded = vec![false; grid.field.len()];
    for (cell, &distance) in padded.iter_mut().zip(&grid.field) {
        *cell = distance > 0.;
    }
    for &z in &levels {
        let mut rows = vec![];
        let position = paths.last().and_then(|row| row.last()).copied();
        let mut previous = f64::NEG_INFINITY;
        for pass in 0..=count as usize {
            check(scope.cancelled)?;
            let level = start + pass as f64 * step;
            if level >= grid.max {
                break;
            }
            if level <= previous {
                return Err(
                    "A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento."
                        .into(),
                );
            }
            previous = level;
            let row = isoline(&grid, z, level)?;
            if row.is_empty() {
                break;
            }
            rows.push(row);
            pass_indices.push(pass);
        }
        let before = travel(&rows, position);
        let mut prev = position;
        for row in &mut rows {
            if let Some(v) = prev {
                seam(row, v);
            }
            if ends.as_ref().is_some_and(|ends| ends.leads.reverse) {
                row.reverse();
            }
            prev = row.last().copied();
        }
        let layer = Layer {
            window,
            mask: &padded,
            z,
            pocket: 0,
            cut_radius: diameter / 2.,
            round: &round,
        };
        if let Some(ends) = &ends {
            ends.prepare(&mut rows, &layer, &mut opening)?;
        }
        for row in &rows {
            verify_linear(row, &scope.origin)?;
        }
        let offsets = rows.len();
        let (mut strokes, q, total) = residual(scope, &grid, &rows, z, guard)?;
        checked += q;
        cells += total;
        let remaining = strokes.len();
        while !strokes.is_empty() {
            let (mut choice, mut reverse, mut best) = (0, false, f64::INFINITY);
            if let Some(v) = rows.last().and_then(|r| r.last()) {
                for (i, row) in strokes.iter().enumerate() {
                    for (k, p) in row.iter().enumerate() {
                        let d = length(p[0] - v[0], p[1] - v[1]);
                        if d < best {
                            best = d;
                            choice = i;
                            reverse = k == 1;
                        }
                    }
                }
            }
            let mut stroke = strokes.remove(choice);
            if reverse {
                stroke.reverse();
            }
            residual_indices.push(paths.len() + rows.len());
            pass_indices.push(offsets);
            rows.push(stroke);
        }
        if rows.is_empty() {
            return Err("A fresa não cabe na área nessa altura. Confira o diâmetro, a face e a altura do acabamento.".into());
        }
        if let Some(ends) = &mut ends {
            ends.layer(&mut rows, paths.len(), &layer, &mut opening)?;
        }
        direct.push(Value::Null);
        let (mut distance, mut joined) = (0., 0);
        for pair in rows.windows(2) {
            let a = snapped(&scope.origin, *pair[0].last().unwrap());
            let b = snapped(&scope.origin, pair[1][0]);
            let room = scope.room([a[0], a[1]]).min(scope.room([b[0], b[1]]));
            if (a[2] - b[2]).abs() > 1e-9 || room < guard - 0.001 {
                direct.push(Value::Null);
                continue;
            }
            joined += 1;
            distance += length(b[0] - a[0], b[1] - a[1]);
            direct.push(json!({"kind":"planar-contour","from":a,"to":b,"diameter":diameter,"allowance":allowance}));
        }
        let after = (travel(&rows, position) - distance).max(0.);
        last = json!({"z":z,"passes":offsets+usize::from(remaining>0),"offsetPasses":offsets,
            "optimization":{"orderedContours":rows.len(),"arcs":0,"rapidXYBefore":before,"rapidXYAfter":after,
            "directLinks":joined,"directDistance":distance}});
        layers.push(json!({"z":z,"paths":rows.len()}));
        paths.extend(rows);
    }
    last["coverage"] = json!({"method":"whole-cell-swept-cutter","resolution":h.min(diameter/2./3.),
        "cells":cells,"checkedCells":checked,"wallSegments":0,"residualPaths":residual_indices.len(),"remainingCells":0});
    last["layers"] = json!(layers);
    last["zs"] = json!(levels);
    last["targetZ"] = json!(levels.last());
    last["loops"] = json!(paths.len());
    last["heightSource"] = json!({"mode":"lower"});
    last["passIndices"] = json!(pass_indices);
    last["residualPathIndices"] = json!(residual_indices);
    last["automaticPasses"] = json!(true);
    last["resolution"] = json!(h);
    last["approximationMargin"] = json!(extra);
    let mut result = json!({"paths":paths,"pathArcs":vec![json!([]);paths.len()],"pathDirectLinks":direct,"contours":last,
        "p":p,"origin":super::super::origin_json(&scope.origin),"limits":scope.limits,"modelSize":scope.size,
        "orientation":scope.model["orientation"]});
    if let Some(mut ends) = ends {
        ends.finish(&mut result, paths.len())?;
    }
    Ok(result)
}
