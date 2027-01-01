//! src/cam/3d/z-contour.js::generateZContour for V-XY's pinned setup only.
//! No STEP patches, leads, allowances, fixtures, stock changes or NC generation.
#[path = "rows.rs"]
mod rows;
use super::geometry::{bounds, Facet, Region, Surface, Triangle};
use oficina_parity::{render::guides::Point, MeshSections, SweepReader};
use rows::Plane;

const RADIUS: f64 = 2.;
const SAFETY: f64 = 0.008;
const TOLERANCE: f64 = 0.15;
const LIMIT: &str = "Resolução por tolerância excedeu o limite geométrico. Aumente a tolerância ou o passo lateral.";
const NONE: &str = "Nenhum contorno pôde ser certificado. Confira a fresa, a seleção e as alturas.";
type Checked<T> = Result<T, &'static str>;

pub(super) struct ResultXY {
    pub paths: Vec<Vec<Point>>,
    pub rejected: usize,
}

struct Certificate<'a> {
    facets: &'a [Facet],
    rect: Region,
    cutter: SweepReader,
    holder: SweepReader,
    visits: [u32; 2],
    examined: usize,
}

fn distance(a: Point, b: Point) -> f64 {
    (a[0] - b[0]).hypot(a[1] - b[1])
}

fn mix(a: Point, b: Point, t: f64) -> Point {
    std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t)
}

fn snap([x, y, _]: Point, z: f64) -> Point {
    // ES toFixed(3) rounds the original binary number, including exact ties.
    let mm = |v: f64| {
        let n = (v.abs() * 1000.).floor();
        let up = v.abs().mul_add(1000., -n) >= 0.5;
        ((n + f64::from(u8::from(up))) / 1000.).copysign(v)
    };
    [mm(x), mm(y), z]
}

// parallel-kernel.js::orderSurfaceIds, including stable order at ties.
fn order(ids: &mut [u32], triangles: &[Triangle]) {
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
    ids.sort_by(|&u, &v| {
        let [a, b] = extent(u);
        let [c, d] = extent(v);
        (a + b - c - d).partial_cmp(&0.).expect("finite sample")
    });
    let (left, right) = ids.split_at_mut(ids.len() / 2);
    order(left, triangles);
    order(right, triangles);
}

impl Certificate<'_> {
    fn clearance(&self, a: Point, b: Point) -> f64 {
        let [lo, hi] = self.rect;
        let margin = |p: Point| {
            (p[0] - lo[0])
                .min(hi[0] - p[0])
                .min(p[1] - lo[1])
                .min(hi[1] - p[1])
        };
        margin(a).min(margin(b))
    }

    fn clear(&mut self, a: Point, b: Point) -> Checked<bool> {
        if self.clearance(a, b) < RADIUS + 1e-7 {
            return Ok(false);
        }
        // Shank Ø4 matches the tool; holder Ø28 starts at reach 40 mm.
        for (i, (reader, offset)) in [(&self.cutter, 0.), (&self.holder, 40.)]
            .into_iter()
            .enumerate()
        {
            let raise = |[x, y, z]: Point| [x, y, z + offset];
            let (violation, checks) = reader.violation(raise(a), raise(b)).ok_or(LIMIT)?;
            self.visits[i] += checks;
            if self.visits[i] > 15_000_000 || !violation.is_finite() {
                return Err(LIMIT);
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
            return Err("Contorno 3D em Z: a região excedeu o limite de verificação. Divida a seleção ou aumente o passo.");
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
        let middle = snap(mix(a, b, 0.5), a[2]);
        if depth < 14
            && length > 0.018_f64.max(TOLERANCE / 2.)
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
    surface: &Surface,
    region: Region,
    facets: &[Facet],
    preclear: bool,
) -> Checked<ResultXY> {
    if !preclear {
        return Err("Na aba Geometria, marque a opção Região já desbastada para acabamento antes de calcular.");
    }
    if facets.is_empty() {
        return Err(
            "A região selecionada não contém paredes no intervalo de inclinação e alturas.",
        );
    }
    let mut data = Vec::new();
    for facet in facets {
        data.push(facet.vertices.len() as f64);
        data.extend(facet.direction);
        data.extend(facet.vertices.iter().flatten());
    }
    let mut sections =
        MeshSections::new(data, facets.len(), RADIUS, RADIUS + SAFETY).ok_or(NONE)?;
    let mut ids: Vec<_> = (0..surface.triangles.len() as u32).collect();
    order(&mut ids, &surface.triangles);
    let oracle = |ball, radius| {
        SweepReader::new(
            &surface.triangles,
            ids.clone(),
            ball,
            radius,
            -surface.size[2],
            0.004,
        )
        .ok_or(NONE)
    };
    let mut proof = Certificate {
        facets,
        rect: bounds(region),
        cutter: oracle(true, RADIUS)?,
        holder: oracle(false, (28. + 0.004) / 2.)?,
        visits: [0; 2],
        examined: 0,
    };
    let bottom = (-surface.size[2] * 1000. - 1e-8).ceil() as i32;
    let mut level = 0;
    let mut paths = Vec::new();
    let mut rejected = 0;
    loop {
        let z = f64::from(level) / 1000.;
        let mut plane = Plane::default();
        let mut uncovered = std::collections::BTreeMap::<usize, usize>::new();
        for line in sections.plane(z).ok_or(NONE)? {
            let index = line[0] as usize;
            let at = |n: usize| [line[n], line[n + 1], line[n + 2]];
            let span = Span {
                index,
                side: line[1],
                centers: [snap(at(2), z), snap(at(5), z)],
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
        paths.extend(plane.rows());
        if level == bottom {
            break;
        }
        level = (level - 400).max(bottom);
    }
    if paths.is_empty() {
        return Err(NONE);
    }
    Ok(ResultXY { paths, rejected })
}
