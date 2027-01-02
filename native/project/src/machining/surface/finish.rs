//! Generalization of command_support/xy/plan.rs for STL regions. The native
//! mesh sections and cutter/holder sweeps use independent Rust readers.
use super::*;
use crate::machining::indexed::angle::atan2;
use oficina_parity::{MeshSections, SweepReader};
#[path = "rows.rs"]
mod rows;
use rows::Plane;

const LIMIT: &str = "Resolução por tolerância excedeu o limite geométrico. Aumente a tolerância ou o passo lateral.";
const NONE: &str = "Nenhum contorno pôde ser certificado. Confira a fresa, a seleção e as alturas.";

type Triangle = [Point; 3];
type Region = [[f64; 2]; 2];

struct Facet {
    vertices: Vec<Point>,
    direction: Point,
}

pub(super) fn region(p: &Value, dims: Point) -> Checked<Region> {
    let bad = "Região XY inválida. Selecione dois cantos novamente.";
    let [a, b]: Region = serde_json::from_value(p["zRegion"].clone()).map_err(|_| bad)?;
    let lo: [f64; 2] = std::array::from_fn(|i| a[i].min(b[i]));
    let hi: [f64; 2] = std::array::from_fn(|i| a[i].max(b[i]));
    if (0..2).any(|i| lo[i] < 0. || hi[i] > dims[i]) {
        return Err(bad.into());
    }
    if (0..2).any(|i| hi[i] - lo[i] < 0.001) {
        return Err("Selecione dois cantos opostos da região XY.".into());
    }
    Ok([lo, hi])
}

fn mix(a: Point, b: Point, t: f64) -> Point {
    std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t)
}

fn distance(a: Point, b: Point) -> f64 {
    length([a[0] - b[0], a[1] - b[1]])
}

fn clip(input: &[Point], axis: usize, value: f64, sign: f64) -> Vec<Point> {
    let mut out = Vec::new();
    for (i, &a) in input.iter().enumerate() {
        let b = input[(i + 1) % input.len()];
        let (u, v) = (sign * (a[axis] - value), sign * (b[axis] - value));
        if u >= 0. {
            out.push(a);
        }
        if (u < 0.) != (v < 0.) {
            out.push(mix(a, b, u / (u - v)));
        }
    }
    out
}

fn select(
    source: &[Triangle],
    p: &Value,
    limits: &Value,
    rect: Region,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<Facet>> {
    let scallop = p["operation"] == "scallop";
    let min = field(p, "zSlopeMin", if scallop { 0. } else { 45. });
    let max = field(p, "zSlopeMax", if scallop { 45. } else { 90. });
    let (floor, ceiling) = (
        number(&limits["bottom"]),
        number(&limits["top"]) + number(&p["diameter"]) / 2.,
    );
    let mut result = Vec::new();
    for &[a, b, c] in source {
        check(cancelled)?;
        if a[2].max(b[2]).max(c[2]) < floor - 1e-7 || a[2].min(b[2]).min(c[2]) > ceiling + 1e-7 {
            continue;
        }
        let u: Point = std::array::from_fn(|i| b[i] - a[i]);
        let v: Point = std::array::from_fn(|i| c[i] - a[i]);
        let cross = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0],
        ];
        let norm = length(cross);
        if norm < 1e-13 {
            continue;
        }
        let steep = length([cross[0], cross[1]]);
        let slope = atan2(steep, cross[2].abs()) * 180. / std::f64::consts::PI;
        if slope < min - 1e-7 || slope > max + 1e-7 {
            continue;
        }
        let mut vertices = vec![a, b, c];
        for axis in 0..2 {
            vertices = clip(&vertices, axis, rect[0][axis], 1.);
            vertices = clip(&vertices, axis, rect[1][axis], -1.);
        }
        if vertices.len() < 3 {
            continue;
        }
        let direction = cross.map(|x| x / norm * (if cross[2] < 0. { -1. } else { 1. }));
        result.push(Facet {
            vertices,
            direction,
        });
    }
    Ok(result)
}

// The rounded difference used below is not a total order for every mesh, and
// slice::sort_by may panic then. This stable merge never does.
fn sort(ids: &mut [u32], after: impl Fn(u32, u32) -> bool) {
    let mut width = 1;
    while width < ids.len() {
        for part in ids.chunks_mut(2 * width) {
            if part.len() <= width {
                continue;
            }
            let (left, right) = part.split_at(width);
            let mut merged = Vec::with_capacity(part.len());
            let (mut i, mut j) = (0, 0);
            while i < left.len() && j < right.len() {
                if after(left[i], right[j]) {
                    merged.push(right[j]);
                    j += 1;
                } else {
                    merged.push(left[i]);
                    i += 1;
                }
            }
            merged.extend_from_slice(&left[i..]);
            merged.extend_from_slice(&right[j..]);
            part.copy_from_slice(&merged);
        }
        width *= 2;
    }
}

// parallel-kernel.js::orderSurfaceIds, including stable order at ties.
pub(super) fn order(ids: &mut [u32], triangles: &[Triangle]) {
    if ids.len() <= 8 {
        return;
    }
    let mut lo = [f64::INFINITY; 2];
    let mut hi = [f64::NEG_INFINITY; 2];
    for &id in ids.iter() {
        for v in triangles[id as usize] {
            for i in 0..2 {
                lo[i] = lo[i].min(v[i]);
                hi[i] = hi[i].max(v[i]);
            }
        }
    }
    let axis = usize::from(hi[0] - lo[0] < hi[1] - lo[1]);
    let extent = |id: u32| {
        let [a, b, c] = triangles[id as usize].map(|p| p[axis]);
        [a.min(b).min(c), a.max(b).max(c)]
    };
    sort(ids, |u, v| {
        let [a, b] = extent(u);
        let [c, d] = extent(v);
        a + b - c - d > 0.
    });
    let (left, right) = ids.split_at_mut(ids.len() / 2);
    order(left, triangles);
    order(right, triangles);
}

struct Certificate<'a> {
    facets: &'a [Facet],
    rect: Region,
    offset: Point,
    radius: f64,
    max_gap: f64,
    tolerance: f64,
    readers: Vec<(SweepReader, f64, u64)>,
    examined: usize,
}

impl Certificate<'_> {
    fn snap(&self, [x, y, _]: Point, z: f64) -> Point {
        let [ox, oy, _] = self.offset;
        [round3(x - ox) + ox, round3(y - oy) + oy, z]
    }

    fn clearance(&self, a: Point, b: Point) -> f64 {
        let [lo, hi] = self.rect;
        let gap = |p: Point| {
            (p[0] - lo[0])
                .min(hi[0] - p[0])
                .min(p[1] - lo[1])
                .min(hi[1] - p[1])
        };
        gap(a).min(gap(b))
    }

    fn clear(&mut self, a: Point, b: Point) -> Checked<bool> {
        if self.clearance(a, b) < self.radius + 1e-7 {
            return Ok(false);
        }
        for (reader, offset, visits) in &mut self.readers {
            let at = |[x, y, z]: Point| [x, y, z + *offset];
            let (violation, count) = reader.violation(at(a), at(b)).ok_or(LIMIT)?;
            *visits += u64::from(count);
            if *visits > 15_000_000 || !violation.is_finite() {
                return Err(LIMIT.into());
            }
            if violation > 0. {
                return Ok(false);
            }
        }
        Ok(true)
    }

    fn visit(&mut self, plane: &mut Plane, span: Span, depth: usize) -> Checked<()> {
        self.examined += 1;
        if self.examined > 600_000 {
            return Err("Contorno 3D em Z: a região excedeu o limite de verificação. Divida a seleção ou aumente o passo.".into());
        }
        let Span {
            centers: [a, b],
            contacts: [c, d],
            from,
            to,
            index,
            side,
        } = span;
        let length = distance(a, b);
        if length < 0.001 {
            return Ok(());
        }
        if self.clearance(mix(c, a, 0.002), mix(d, b, 0.002)) >= 0. && self.clear(a, b)? {
            plane.edges.push([a, b]);
            if from {
                plane.ends.push((index, side, c, a));
            }
            if to {
                plane.ends.push((index, side, d, b));
            }
            return Ok(());
        }
        let middle = self.snap(mix(a, b, 0.5), a[2]);
        if depth < 14
            && length > 0.018_f64.max(self.tolerance / 2.)
            && (self.clear(a, a)? || self.clear(b, b)? || self.clear(middle, middle)?)
        {
            let contact = mix(c, d, 0.5);
            self.visit(
                plane,
                Span {
                    centers: [a, middle],
                    contacts: [c, contact],
                    to: false,
                    ..span
                },
                depth + 1,
            )?;
            self.visit(
                plane,
                Span {
                    centers: [middle, b],
                    contacts: [contact, d],
                    from: false,
                    ..span
                },
                depth + 1,
            )?;
        } else {
            plane.discarded += 1;
        }
        Ok(())
    }
}

#[derive(Clone, Copy)]
struct Span {
    centers: [Point; 2],
    contacts: [Point; 2],
    index: usize,
    side: f64,
    from: bool,
    to: bool,
}

pub(super) fn calculate(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    if p["zPrecleared"] != true {
        return Err(PRECLEAR.into());
    }
    let scallop = p["operation"] == "scallop";
    if p["tool"] != "ball"
        || model["cadFaceRanges"]
            .as_array()
            .is_some_and(|a| !a.is_empty())
    {
        return Err(OUTSIDE.into());
    }
    if p["areaMode"] == "faces"
        && (!scallop || p["areaFaces"].as_array().is_none_or(|v| v.is_empty()))
    {
        return Err(
            "Selecione faces STEP identificadas ou delimite a região de acabamento.".into(),
        );
    }
    if p["areaMode"] != "stock" {
        return Err(OUTSIDE.into());
    }
    if p.get("zRegion").is_none() {
        return Err(if scallop {
            "Selecione uma cavidade, faces ou uma região XY para a Crista Constante."
        } else {
            "Selecione uma cavidade ou delimite a região XY do Contorno 3D em Z."
        }
        .into());
    }
    let dims = size(model)?;
    let rect = region(p, dims)?;
    let source = triangles(model)?
        .iter()
        .map(triangle)
        .collect::<Checked<Vec<_>>>()?;
    let facets = select(&source, p, limits, rect, cancelled)?;
    if facets.is_empty() {
        return Err(if scallop {
            "A seleção não contém superfícies na faixa de inclinação e alturas da Crista Constante."
        } else {
            "A região selecionada não contém paredes no intervalo de inclinação e alturas."
        }
        .into());
    }
    let radius = number(&p["diameter"]) / 2.;
    let cad = field(model, "cadTessellationToleranceMM", 0.);
    if !cad.is_finite() || cad < 0. {
        return Err(OUTSIDE.into());
    }
    let tolerance = number(&p["meshTolerance"]);
    let safety = 0.008 + 2. * cad;
    if !scallop && safety > tolerance {
        return Err("A tolerância é menor que a margem da malha STEP. Aumente a tolerância ou refine a malha de origem.".into());
    }
    let shell = number(&p["allowance"]) + cad;
    let mut ids: Vec<_> = (0..source.len() as u32).collect();
    order(&mut ids, &source);
    let mut readers = Vec::new();
    let mut add = |ball, radius, guard, height| -> Checked<()> {
        let reader =
            SweepReader::new(&source, ids.clone(), ball, radius, -dims[2], guard).ok_or(NONE)?;
        readers.push((reader, height, 0));
        Ok(())
    };
    add(
        true,
        (number(&p["diameter"]) + 2. * shell) / 2.,
        0.004,
        -shell,
    )?;
    let shank = field(p, "shankDiameter", 0.);
    let holder = field(p, "holderDiameter", 0.);
    if ![shank, holder].iter().all(|v| v.is_finite() && *v >= 0.) {
        return Err(OUTSIDE.into());
    }
    if shank > 2. * radius {
        add(
            false,
            (shank + 0.004) / 2.,
            cad + 0.004,
            number(&p["flute"]),
        )?;
    }
    if holder > 0. {
        add(
            false,
            (holder + 0.004) / 2.,
            cad + 0.004,
            p["reach"].as_f64().unwrap_or(number(&p["flute"])),
        )?;
    }
    let mut proof = Certificate {
        facets: &facets,
        rect,
        offset: origin.position,
        radius,
        max_gap: (2. * (tolerance - safety - 0.002)).max(0.),
        tolerance,
        readers,
        examined: 0,
    };
    if scallop {
        let mut bounds = [[f64::INFINITY; 2], [f64::NEG_INFINITY; 2]];
        for v in facets.iter().flat_map(|f| &f.vertices) {
            for i in 0..2 {
                bounds[0][i] = bounds[0][i].min(v[i]);
                bounds[1][i] = bounds[1][i].max(v[i]);
            }
        }
        return super::scallop::calculate(
            &source,
            p,
            origin,
            limits,
            rect,
            bounds,
            &mut proof.readers,
            cancelled,
        );
    }
    let oz = origin.position[2];
    let top = ((number(&limits["top"]) - oz) * 1000. + 1e-8).floor();
    let bottom = ((number(&limits["bottom"]) - oz) * 1000. - 1e-8).ceil();
    let step = (number(&p["depth"]) * 1000. + 1e-8).floor();
    if (top - bottom) / step > 4000. {
        return Err("Contorno 3D em Z: reduza a faixa ou aumente o passo vertical.".into());
    }
    let mut input = Vec::new();
    for f in &facets {
        input.push(f.vertices.len() as f64);
        input.extend(f.direction);
        input.extend(f.vertices.iter().flatten());
    }
    let mut sections = MeshSections::new(
        input,
        facets.len(),
        radius,
        radius + number(&p["allowance"]) + safety,
    )
    .ok_or(NONE)?;
    let mut level = top;
    let mut paths = Vec::new();
    let mut layers = Vec::new();
    let mut rejected = 0;
    loop {
        check(cancelled)?;
        let z = oz + level / 1000.;
        let mut plane = Plane::default();
        let mut uncovered = std::collections::BTreeMap::<usize, usize>::new();
        for line in sections.plane(z).ok_or(NONE)? {
            check(cancelled)?;
            let index = line[0] as usize;
            let at = |n: usize| [line[n], line[n + 1], line[n + 2]];
            let span = Span {
                index,
                side: line[1],
                centers: [proof.snap(at(2), z), proof.snap(at(5), z)],
                contacts: [at(8), at(11)],
                from: true,
                to: true,
            };
            let before = plane.discarded;
            proof.visit(&mut plane, span, 0)?;
            let missed = plane.discarded - before;
            uncovered
                .entry(index)
                .and_modify(|v| *v = (*v).min(missed))
                .or_insert(missed);
        }
        rejected += uncovered.values().sum::<usize>();
        plane.join(&mut proof)?;

        let rows = plane.rows();
        if !rows.is_empty() {
            layers.push(z);
            paths.extend(rows);
        }
        if level == bottom {
            break;
        }
        let next = (level - step).max(bottom);
        if next == level {
            return Err(OUTSIDE.into());
        }
        level = next;
    }
    if paths.is_empty() {
        return Err(NONE.into());
    }
    data["zContour"] = json!({"layers":layers,"facets":facets.len(),"rejected":rejected,"safety":safety,
        "stepdown":step/1000.,"cadPatches":0,"undercuts":0,"checkedShank":shank>0.,"checkedHolder":holder>0.});
    Ok(paths)
}

#[cfg(test)]
mod tests {
    use super::sort;

    #[test]
    fn the_merge_equals_the_stable_sort_and_bears_a_bad_order() {
        let mut state = 7u32;
        for size in [0, 1, 2, 9, 64, 257] {
            let keys: Vec<u32> = (0..size)
                .map(|_| {
                    state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
                    (state >> 16) % 23
                })
                .collect();
            let mut ids: Vec<u32> = (0..size).collect();
            let mut expected = ids.clone();
            expected.sort_by_key(|&i| keys[i as usize]);
            sort(&mut ids, |a, b| keys[a as usize] > keys[b as usize]);
            assert_eq!(ids, expected);
            sort(&mut ids, |a, b| (a ^ b) % 3 != 0);
            ids.sort_unstable();
            assert!(ids.iter().copied().eq(0..size));
        }
    }
}
