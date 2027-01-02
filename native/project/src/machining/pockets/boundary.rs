//! What the centre of the cutter may not cross in one pass: the boundary of
//! the selection and the mesh above the cutting height. The smaller distance
//! decides, and a tie keeps the selection, as in contours-2d.js.
use super::*;
use crate::machining::leads::pocket::Boundary;
use crate::machining::refine::Level;
use crate::machining::region::{Mesh, Region, Stop};
use crate::machining::{area, cavity, cutter, planar};
use oficina_parity::kernels::Projection;

const PRIMITIVES: u64 = 250_000_000;
const WORK: &str =
    "Geometria adaptativa atingiu o limite de cálculo. Aumente a tolerância ou reduza a região.";
const FACES: &str =
    "Geometria adaptativa excede 200 mil faces ativas. Reduza a complexidade do STL.";
const CAVITIES: &str =
    "Consultas das cavidades excedem o limite geométrico. Aumente a tolerância ou reduza a região.";

/// The blank around the part, for the outside of a silhouette.
struct Blank {
    low: Point,
    size: Point,
    /// From the model to the frame of the chains.
    shift: Point,
}

impl Blank {
    fn room(&self, [x, y]: Point) -> (f64, Point) {
        let [x0, y0] = self.low;
        let [x1, y1] = [x0 + self.size[0], y0 + self.size[1]];
        let sides = [
            (x - x0, [x0, y]),
            (x1 - x, [x1, y]),
            (y - y0, [x, y0]),
            (y1 - y, [x, y1]),
        ];
        let least = |a: (f64, Point), b| if a.0 <= side(&b) { a } else { b };
        sides.into_iter().reduce(least).unwrap_or_default()
    }

    fn local(&self, [x, y]: Point) -> Point {
        [x + self.shift[0], y + self.shift[1]]
    }
}

fn side(hit: &(f64, Point)) -> f64 {
    hit.0
}

/// createSelectionGeometry, or the selection of buildOutsideContourArea, with
/// the questions already asked of it.
pub(super) struct Selection {
    regions: Vec<Region>,
    blank: Option<Blank>,
    cavity: bool,
    triangles: usize,
    queries: u64,
    segments: u64,
}

impl Selection {
    pub fn new(job: &Job, planning: &Value) -> Plan<Self> {
        let chosen = area::select(job.model, planning, job.cancelled)?.ok_or(OUTSIDE)?;
        Ok(Self {
            regions: chosen.into_regions(),
            blank: None,
            cavity: area::mode(planning) == "cavity",
            triangles: job.mesh.len(),
            queries: 0,
            segments: 0,
        })
    }

    /// The same questions as on a selection just built.
    pub fn restart(&mut self) {
        (self.queries, self.segments) = (0, 0);
        self.regions.iter_mut().for_each(Region::restart);
    }

    /// Lowest and highest corner of the boundary.
    pub fn bounds(&self) -> [Point; 2] {
        let mut bounds = [[f64::INFINITY; 2], [f64::NEG_INFINITY; 2]];
        for p in self.regions.iter().flat_map(|r| &r.edges).flatten() {
            for i in 0..2 {
                bounds[0][i] = bounds[0][i].min(p[i]);
                bounds[1][i] = bounds[1][i].max(p[i]);
            }
        }
        bounds
    }

    fn spent(&self) -> Plan<()> {
        let total: u64 = self.regions.iter().map(Region::checks).sum();
        if self.regions.len() > 1 && total > 150_000_000 {
            return Err(CAVITIES.into());
        }
        Ok(())
    }

    fn chain(&mut self, at: Point) -> Plan<(f64, Point)> {
        self.queries += 1;
        let mut best: Option<(f64, Point)> = None;
        for region in &mut self.regions {
            let hit = region.query(at)?;
            if best.is_none_or(|old| hit.0 > old.0) {
                best = Some(hit);
            }
        }
        self.spent()?;
        best.ok_or_else(|| OUTSIDE.into())
    }

    fn chain_clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        self.segments += 1;
        let mut best = -1_f64;
        for region in &mut self.regions {
            best = best.max(region.clearance(a, b)?);
        }
        self.spent()?;
        Ok(best)
    }

    pub fn query(&mut self, at: Point) -> Plan<(f64, Point)> {
        let Some(blank) = &self.blank else {
            return self.chain(at);
        };
        let (edge, local, shift) = (blank.room(at), blank.local(at), blank.shift);
        let (distance, near) = self.chain(local)?;
        Ok(if edge.0 <= distance {
            edge
        } else {
            (distance, [near[0] - shift[0], near[1] - shift[1]])
        })
    }

    pub fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        let Some(blank) = &self.blank else {
            return self.chain_clearance(a, b);
        };
        let edge = blank.room(a).0.min(blank.room(b).0);
        let (a, b) = (blank.local(a), blank.local(b));
        Ok(edge.min(self.chain_clearance(a, b)?))
    }

    /// The `selection` of the mesh report.
    fn json(&self) -> Value {
        let edges: usize = self.regions.iter().map(|r| r.edges.len()).sum();
        let checks: u64 = self.regions.iter().map(Region::checks).sum();
        let source: usize = self.regions.iter().map(|r| r.source).sum();
        let mut report = json!({"kind":"cavity-chain","sourceTriangles":self.triangles,
            "boundarySegments":edges,"loops":source,"queries":self.queries,
            "segmentQueries":self.segments,"boundaryChecks":checks});
        if self.regions.len() > 1 {
            report["kind"] = json!("cavity-chains");
            report["cavities"] = json!(self.regions.len());
        }
        if self.cavity || self.blank.is_some() {
            return report;
        }
        let [triangles, sides, candidates, covered] = self.regions[0].counts;
        json!({"kind":"projected-triangle-union","sourceTriangles":source,
            "projectedTriangles":triangles,"projectedEdges":sides,
            "internalEdges":sides-candidates,"candidateEdges":candidates,
            "edgeCoverageChecks":covered,"boundarySegments":edges,"queries":self.queries,
            "segmentQueries":self.segments,"cellQueries":0,"boundaryChecks":checks})
    }
}

/// createAdaptiveGeometry at the only height of one pass.
pub(super) struct Solid {
    projection: Projection,
    triangles: usize,
    /// Active faces, nodes and leaves.
    built: [f64; 3],
    queries: u64,
    segments: u64,
    checks: u64,
}

impl Solid {
    /// The face at the cutting height itself is allowed, so the axial guard of
    /// the roughing oracle is cancelled by the caller of the original.
    pub fn new(mesh: &Mesh, z: f64, allowance: f64) -> Plan<Self> {
        let projection = Projection::new(mesh, z + 0.002 - allowance - 0.002).ok_or(FACES)?;
        let [faces, nodes, leaves, _] = projection.result();
        Ok(Self {
            projection,
            triangles: mesh.len(),
            built: [faces, nodes, leaves],
            queries: 0,
            segments: 0,
            checks: 0,
        })
    }

    fn charge(&mut self, [distance, x, y, count]: [f64; 4]) -> Plan<(f64, Option<Point>)> {
        self.checks += count as u64;
        if self.checks > PRIMITIVES || distance.is_nan() {
            return Err(WORK.into());
        }
        Ok((distance, (distance < f64::INFINITY).then_some([x, y])))
    }

    pub fn query(&mut self, [x, y]: Point) -> Plan<(f64, Option<Point>)> {
        self.queries += 1;
        let left = PRIMITIVES.saturating_sub(self.checks) as u32;
        let hit = self.projection.point(x, y, left);
        self.charge(hit)
    }

    pub fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        self.segments += 1;
        let left = PRIMITIVES.saturating_sub(self.checks) as u32;
        let hit = self.projection.segment(a, b, left, 0.);
        Ok(self.charge(hit)?.0)
    }

    fn json(&self) -> Value {
        let [faces, nodes, leaves] = self.built.map(|n| n as u64);
        json!({"kind":"triangle-projection-bvh","sourceTriangles":self.triangles,
            "levelsBuilt":1,"levelCacheHits":0,"queries":self.queries,
            "segmentQueries":self.segments,"primitiveChecks":self.checks,"indexNodes":nodes,
            "indexLeaves":leaves,"activePrimitives":faces})
    }
}

/// Both of them. The outside of a silhouette already protects the whole part.
pub(super) struct Field<'a> {
    pub selection: &'a mut Selection,
    pub solid: Option<Solid>,
    pub cancelled: Stop<'a>,
}

impl Field<'_> {
    fn pause(&self) -> Plan<()> {
        let asked = self.selection.queries + self.selection.segments;
        if asked % 256 == 0 {
            check(self.cancelled)?;
        }
        Ok(())
    }

    /// `selection` and `geometry` of the mesh report.
    pub fn json(&self) -> [Value; 2] {
        let triangles = self.selection.triangles;
        let filled = || json!({"kind":"filled-silhouette-protection","sourceTriangles":triangles});
        let solid = self.solid.as_ref().map_or_else(filled, Solid::json);
        [self.selection.json(), solid]
    }

    /// Every move of the row keeps the distance.
    pub fn holds(&mut self, row: &[Point], room: f64) -> Plan<bool> {
        for ab in row.windows(2) {
            if Level::clearance(self, ab[0], ab[1])? < room {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

impl Level for Field<'_> {
    fn query(&mut self, p: Point) -> Plan<(f64, Option<Point>)> {
        self.pause()?;
        let (distance, near) = self.selection.query(p)?;
        if let Some(solid) = &mut self.solid {
            let hit = solid.query(p)?;
            if hit.0 < distance {
                return Ok(hit);
            }
        }
        Ok((distance, Some(near)))
    }

    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        self.pause()?;
        let mut room = self.selection.clearance(a, b)?;
        if let Some(solid) = &mut self.solid {
            room = room.min(solid.clearance(a, b)?);
        }
        Ok(room)
    }
}

impl Boundary for Field<'_> {
    fn query(&mut self, at: Point) -> Plan<(f64, Option<Point>)> {
        Level::query(self, at)
    }

    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        Level::clearance(self, a, b)
    }
}

/// Cells of a selection in the stock grid. A window keeps only those of one
/// pocket, and its place in the grid.
#[derive(Clone)]
pub(super) struct Cells {
    pub h: f64,
    pub nx: usize,
    pub ny: usize,
    pub low: Point,
    pub window: Option<[usize; 2]>,
    pub outside: bool,
    pub raw: Vec<bool>,
}

impl Cells {
    pub fn place(&self) -> [usize; 2] {
        self.window.unwrap_or_default()
    }

    pub fn json(&self, triangles: usize) -> Value {
        let cells: Vec<_> = self.raw.iter().map(|&v| u8::from(v)).collect();
        json!({"mode":"silhouette","silhouetteSide":"outside","h":self.h,"nx":self.nx,"ny":self.ny,
            "x0":self.low[0],"y0":self.low[1],"mask":cells,"rawMask":cells,"selected":triangles})
    }
}

/// buildOutsideContourArea: the blank minus the filled outer outlines.
pub(super) fn outside(job: &Job, h: f64) -> Plan<(Cells, Selection)> {
    let p = job.p;
    let [mx, my] = job.margins();
    let [w, d, depth] = job.size;
    let low = [-mx, -my];
    let size = [w + 2. * mx, d + 2. * my];
    let pad = (2. * cutter::planar_radius(p, job.cutter.as_ref(), None)).max(1.);
    let shift = [mx + pad, my + pad];
    let [wide, high] = size.map(|v| v + 2. * pad);
    let mut loops = vec![vec![[0., 0.], [wide, 0.], [wide, high], [0., high]]];
    for mut ring in planar::rings(job.model, p, "silhouette", job.cancelled)? {
        ring.pop();
        loops.push(
            ring.iter()
                .map(|q| [q[0] + shift[0], q[1] + shift[1]])
                .collect(),
        );
    }
    let frame = json!({"size":[wide, high, depth]});
    let chain = json!({"planeZ":0,"seed":[pad/4.,pad/4.],"loops":loops,
        "bounds":{"min":[0.,0.],"max":[wide,high]}});
    let mut selection = Selection {
        regions: cavity::geometry(&frame, &[&chain], true, job.cancelled)?.regions,
        blank: Some(Blank { low, size, shift }),
        cavity: false,
        triangles: job.mesh.len(),
        queries: 0,
        segments: 0,
    };
    let [nx, ny] = size.map(|v| (v / h).ceil());
    if !h.is_finite() || h < 0.02 || nx * ny > 170_000. {
        return Err("A área externa excede a malha de apoio. Aumente a malha em mm.".into());
    }
    let (nx, ny) = (nx as usize, ny as usize);
    let diagonal = h * std::f64::consts::SQRT_2 / 2.;
    let mut raw = Vec::with_capacity(nx * ny);
    for y in 0..ny {
        check(job.cancelled)?;
        for x in 0..nx {
            let at = [low[0] + (x as f64 + 0.5) * h, low[1] + (y as f64 + 0.5) * h];
            raw.push(selection.query(at)?.0 >= diagonal + 1e-9);
        }
    }
    if !raw.contains(&true) {
        return Err("Não há espaço externo entre a silhueta e o bloco. Aumente as margens X/Y do bloco ou reduza a malha de apoio.".into());
    }
    let cells = Cells {
        h,
        nx,
        ny,
        low,
        window: None,
        outside: true,
        raw,
    };
    Ok((cells, selection))
}
