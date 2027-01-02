//! profileSafeContours of profile-2d.js: the tool centre at one distance from a
//! boundary, sampled on a grid and then refined on the exact geometry.
use super::*;
use crate::machining::cavity::{self, Cavities};
use crate::machining::refine::{refine, Level, Stats};
use crate::machining::region::{Region, Stop};
use oficina_parity::kernels::{PlanarIndex, Projection, Sample};

const PRIMITIVES: u64 = 250_000_000;
const MESH_BUDGET: &str =
    "Geometria adaptativa atingiu o limite de cálculo. Aumente a tolerância ou reduza a região.";
const FACES: &str =
    "Geometria adaptativa excede 200 mil faces ativas. Reduza a complexidade do STL.";
const OPEN: &str = "Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.";
const NO_ROOM: &str = "A fresa, o sobremetal e a largura adicional não cabem por dentro da silhueta. Reduza a largura ou escolha uma fresa menor.";
const CAVITIES: &str =
    "Consultas das cavidades excedem o limite geométrico. Aumente a tolerância ou reduza a região.";

enum Shape {
    /// One chain, or several whose largest signed distance counts.
    Chains(Vec<Region>),
    /// The whole mesh seen from above. It has no inside.
    Mesh {
        projection: Projection,
        /// Active faces, nodes and leaves.
        built: [f64; 3],
        checks: u64,
    },
}

/// One boundary, with the questions already asked of it.
pub(super) struct Field<'a> {
    shape: Shape,
    triangles: usize,
    queries: u64,
    segments: u64,
    cancelled: Stop<'a>,
    /// Lowest and highest corner.
    pub bounds: [Point; 2],
}

impl<'a> Field<'a> {
    fn new(shape: Shape, triangles: usize, bounds: [Point; 2], cancelled: Stop<'a>) -> Self {
        Self {
            shape,
            triangles,
            queries: 0,
            segments: 0,
            cancelled,
            bounds,
        }
    }

    /// profileContourQuery, for a closed ring which repeats its first point.
    pub(super) fn ring(ring: &[Point], outside: bool, cancelled: Stop<'a>) -> Plan<Self> {
        let seed = pocket::seed(ring, &[])?;
        let open = &ring[..ring.len() - 1];
        let region = cavity::closed_contour(open, seed, outside, cancelled)?;
        let mut bounds = [[f64::INFINITY; 2], [f64::NEG_INFINITY; 2]];
        for p in open {
            for k in 0..2 {
                bounds[0][k] = bounds[0][k].min(p[k]);
                bounds[1][k] = bounds[1][k].max(p[k]);
            }
        }
        Ok(Self::new(Shape::Chains(vec![region]), 0, bounds, cancelled))
    }

    /// createCavityGeometry for saved openings of this model.
    pub(super) fn cavities(model: &Value, rows: &[&Value], cancelled: Stop<'a>) -> Plan<Self> {
        let Cavities { regions, .. } = cavity::geometry(model, rows, true, cancelled)?;
        let (size, count) = facts(model)?;
        let bounds = [[0., 0.], [size[0], size[1]]];
        Ok(Self::new(Shape::Chains(regions), count, bounds, cancelled))
    }

    /// createAdaptiveGeometry, at one height without allowance.
    pub(super) fn mesh(model: &Value, height: f64, cancelled: Stop<'a>) -> Plan<Self> {
        let (size, count) = facts(model)?;
        let projection =
            Projection::new(&crate::machining::area::mesh(model)?, height - 0.002).ok_or(FACES)?;
        let [faces, nodes, leaves, _] = projection.result();
        let shape = Shape::Mesh {
            projection,
            built: [faces, nodes, leaves],
            checks: 0,
        };
        let bounds = [[0., 0.], [size[0], size[1]]];
        Ok(Self::new(shape, count, bounds, cancelled))
    }

    fn pause(&self) -> Plan<()> {
        if (self.queries + self.segments) % 256 == 0 {
            check(self.cancelled)?;
        }
        Ok(())
    }

    /// The `geometry` of the mesh report.
    pub(super) fn report(&self) -> Value {
        let (triangles, queries, segments) = (self.triangles, self.queries, self.segments);
        let regions = match &self.shape {
            Shape::Chains(regions) => regions,
            Shape::Mesh { built, checks, .. } => {
                let [faces, nodes, leaves] = built.map(|n| n as u64);
                return json!({"kind":"triangle-projection-bvh","sourceTriangles":triangles,
                    "levelsBuilt":1,"levelCacheHits":0,"queries":queries,"segmentQueries":segments,
                    "primitiveChecks":checks,"indexNodes":nodes,"indexLeaves":leaves,
                    "activePrimitives":faces});
            }
        };
        let edges: usize = regions.iter().map(|r| r.edges.len()).sum();
        let loops: usize = regions.iter().map(|r| r.source).sum();
        let checks: u64 = regions.iter().map(Region::checks).sum();
        let mut report = json!({"kind":"filled-outer-silhouette","sourceTriangles":triangles,
            "boundarySegments":edges,"loops":loops,"queries":queries,"segmentQueries":segments,
            "boundaryChecks":checks});
        if regions.len() > 1 {
            report["cavities"] = json!(regions.len());
        }
        report
    }

    fn sample(&mut self, [nx, ny]: [usize; 2], h: f64, origin: Point) -> Plan<Vec<f64>> {
        if let Shape::Chains(regions) = &mut self.shape {
            if let [region] = regions.as_mut_slice() {
                let stop = self.cancelled;
                if let Some(field) = region.sample(Sample::Offset, [nx, ny], h, origin, stop)? {
                    self.queries += (nx * ny) as u64;
                    return Ok(field);
                }
            }
        }
        let mut field = Vec::with_capacity(nx * ny);
        for y in 0..ny {
            for x in 0..nx {
                let at = [origin[0] + x as f64 * h, origin[1] + y as f64 * h];
                field.push(self.query(at)?.0);
            }
        }
        Ok(field)
    }
}

/// The size in XY and the number of triangles.
fn facts(model: &Value) -> Plan<(Pose, usize)> {
    let count = model["triangles"].as_array().map_or(0, Vec::len);
    Ok((finite::<3>(&model["size"], INVALID)?, count))
}

fn spent(regions: &[Region]) -> Plan<()> {
    let total: u64 = regions.iter().map(Region::checks).sum();
    if regions.len() > 1 && total > 150_000_000 {
        return Err(CAVITIES.into());
    }
    Ok(())
}

fn charge(checks: &mut u64, [distance, .., count]: [f64; 4]) -> Plan<f64> {
    *checks += count as u64;
    if *checks > PRIMITIVES || distance.is_nan() {
        return Err(MESH_BUDGET.into());
    }
    Ok(distance)
}

impl Level for Field<'_> {
    fn query(&mut self, p: Point) -> Plan<(f64, Option<Point>)> {
        self.pause()?;
        self.queries += 1;
        match &mut self.shape {
            Shape::Mesh {
                projection, checks, ..
            } => {
                let hit = projection.point(p[0], p[1], (PRIMITIVES - *checks) as u32);
                let distance = charge(checks, hit)?;
                let nearest = (distance < f64::INFINITY).then_some([hit[1], hit[2]]);
                Ok((distance, nearest))
            }
            Shape::Chains(regions) => {
                let mut best: Option<(f64, Point)> = None;
                for region in regions.iter_mut() {
                    let hit = region.query(p)?;
                    if best.is_none_or(|old| hit.0 > old.0) {
                        best = Some(hit);
                    }
                }
                spent(regions)?;
                let (distance, nearest) = best.ok_or(INVALID)?;
                Ok((distance, Some(nearest)))
            }
        }
    }

    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        self.pause()?;
        self.segments += 1;
        match &mut self.shape {
            Shape::Mesh {
                projection, checks, ..
            } => {
                let hit = projection.segment(a, b, (PRIMITIVES - *checks) as u32, 0.);
                charge(checks, hit)
            }
            Shape::Chains(regions) => {
                let mut best = -1_f64;
                for region in regions.iter_mut() {
                    best = best.max(region.clearance(a, b)?);
                }
                spent(regions)?;
                Ok(best)
            }
        }
    }
}

/// One compensation of a boundary.
pub(super) struct Offset {
    pub inside: bool,
    /// From the boundary to the tool centre.
    pub distance: f64,
    pub tolerance: f64,
    pub resolution: f64,
    pub diameter: f64,
    /// Aims at the distance itself, without the margin of a tool.
    pub exact: bool,
    /// The contour may neither vanish nor split.
    pub single: bool,
}

impl Offset {
    pub(super) fn contours(&self, field: &mut Field, stats: &mut Stats) -> Plan<Vec<Vec<Point>>> {
        let target = if self.exact {
            self.distance
        } else {
            self.distance + 0.004 + self.tolerance / 2.
        };
        let pad = target + 2_f64.max(self.resolution * 3.);
        let [min, max] = field.bounds;
        let origin = min.map(|v| v - pad);
        let [width, height] = [0, 1].map(|k| max[k] - min[k] + 2. * pad);
        let count = |h: f64| [width, height].map(|v| (v / h).ceil() + 1.);
        let mut h = 0.02_f64
            .max(self.resolution.min(self.diameter / 6.))
            .max((width * height / 65000.).sqrt());
        if !h.is_finite() {
            return Err(UNSUPPORTED.into());
        }
        while count(h)[0] * count(h)[1] > 70000. {
            h *= 1.025;
        }
        let [nx, ny] = count(h).map(|n| n as usize);
        let samples = field.sample([nx, ny], h, origin)?;
        let mut index = PlanarIndex::default();
        index
            .field(nx * ny)
            .ok_or(INVALID)?
            .copy_from_slice(&samples);
        let data = index.offsets(nx, ny, h, target).ok_or(OPEN)?;
        let mut raw = Vec::new();
        let mut rest = data;
        while let Some((&size, tail)) = rest.split_first() {
            let (row, next) = tail.split_at(2 * size as usize);
            let place = |p: &[f64]| [p[0] + origin[0] + h / 2., p[1] + origin[1] + h / 2.];
            raw.push(row.chunks_exact(2).map(place).collect::<Vec<_>>());
            rest = next;
        }
        if self.single && raw.len() != 1 {
            return Err("O contorno ficou vazio ou se dividiu em mais de um perfil.".into());
        }
        let loops = outline::outer(raw);
        if loops.is_empty() {
            return Err(if self.inside {
                NO_ROOM
            } else {
                "Não foi possível compensar a silhueta externa com esta fresa."
            }
            .into());
        }
        loops
            .iter()
            .map(|ring| self.refined(ring, h, target, field, stats))
            .collect()
    }

    fn refined(
        &self,
        ring: &[Point],
        h: f64,
        target: f64,
        field: &mut Field,
        stats: &mut Stats,
    ) -> Plan<Vec<Point>> {
        let refused = || {
            let side = if self.inside { "interna" } else { "externa" };
            format!("Não foi possível certificar a compensação {side}. Reduza a malha de apoio ou revise a silhueta.")
        };
        let least = if self.exact {
            self.distance - self.tolerance / 2.
        } else {
            self.distance + 0.002
        };
        let travel = (h * 4.).max(target * 2.);
        let limits = [target, self.tolerance, travel];
        let mut row = refine(ring, true, field, limits, stats)?.ok_or_else(refused)?;
        for ab in row.windows(2) {
            if field.clearance(ab[0], ab[1])? < least {
                return Err(refused());
            }
        }
        if outline::area(&row) <= 0. {
            row.reverse();
        }
        Ok(row)
    }
}
