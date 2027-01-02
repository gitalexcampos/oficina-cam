//! The closed contours that profile-2d.js may follow: silhouette and faces of
//! the mesh, saved CAD and cavity rings, and drawings.
use super::offset::{Field, Offset};
use super::*;
use crate::machining::indexed::angle::{acos, atan2};
use crate::machining::refine::Stats;
use crate::machining::region::{key, Edge, Stop};
use crate::machining::{area as region_area, cavity};

pub(super) const OFFSET: &str = "Informe um offset positivo de até 2000 mm.";
const CIRCLE: &str = "O offset eliminou o perfil circular.";
const DRAWING: &str = "Selecione um perfil fechado do DXF.";

/// Twice the sum of profileArea, halved. Positive when counterclockwise.
pub(super) fn area(ring: &[Point]) -> f64 {
    ring.windows(2)
        .fold(0., |sum, p| sum + p[0][0] * p[1][1] - p[1][0] * p[0][1])
        / 2.
}

/// profileOuterLoops: no ring inside another, each one counterclockwise.
pub(super) fn outer(rings: Vec<Vec<Point>>) -> Vec<Vec<Point>> {
    let mut rows: Vec<_> = rings
        .into_iter()
        .map(|ring| (area(&ring), ring))
        .filter(|(area, ring)| ring.len() > 3 && area.abs() > 1e-10)
        .collect();
    rows.sort_by(|(a, _), (b, _)| b.abs().total_cmp(&a.abs()));
    let mut out: Vec<Vec<Point>> = Vec::new();
    for (area, mut ring) in rows {
        if out.iter().any(|other| pocket::contains(ring[0], other)) {
            continue;
        }
        if area <= 0. {
            ring.reverse();
        }
        out.push(ring);
    }
    out
}

/// Position on the grid of `epsilon`, where both zeros are equal.
fn place(p: Point, epsilon: f64) -> [u64; 2] {
    p.map(|v| key(rounded(v / epsilon)))
}

/// Math.round. Ties go towards positive infinity.
pub(super) fn rounded(v: f64) -> f64 {
    let floor = v.floor();
    if v - floor >= 0.5 {
        floor + 1.
    } else {
        floor
    }
}

type Key = [u64; 2];

struct Side {
    line: Edge,
    from: Key,
    to: Key,
}

/// Edges that survive without their exact reverse, in order of insertion.
fn distinct<'a>(edges: impl Iterator<Item = &'a Edge>, epsilon: f64) -> Vec<Side> {
    let mut places: HashMap<[Key; 2], usize> = HashMap::new();
    let mut rows: Vec<Option<Side>> = Vec::new();
    for &line in edges {
        let [from, to] = line.map(|p| place(p, epsilon));
        if from == to {
            continue;
        }
        if let Some(i) = places.remove(&[to, from]) {
            rows[i] = None;
            continue;
        }
        let i = *places.entry([from, to]).or_insert(rows.len());
        let side = Some(Side { line, from, to });
        if i == rows.len() {
            rows.push(side);
        } else {
            rows[i] = side;
        }
    }
    rows.into_iter().flatten().collect()
}

#[derive(Default)]
struct Joint {
    incoming: Vec<usize>,
    outgoing: Vec<usize>,
    entering: usize,
    leaving: usize,
}

impl Joint {
    fn dangling(&self) -> bool {
        self.entering == 0 || self.leaving == 0
    }
}

/// Seams of the projected union can expose an edge without area. Only such
/// branches leave. Anything else that stays open is refused later.
fn prune(sides: &[Side], joints: &mut HashMap<Key, Joint>) -> Vec<bool> {
    let mut active = vec![true; sides.len()];
    let mut queue: Vec<Key> = joints
        .iter()
        .filter(|(_, joint)| joint.dangling())
        .map(|(&k, _)| k)
        .collect();
    while let Some(k) = queue.pop() {
        let Some(joint) = joints.get(&k).filter(|joint| joint.dangling()) else {
            continue;
        };
        let touching: Vec<_> = joint
            .outgoing
            .iter()
            .chain(&joint.incoming)
            .copied()
            .collect();
        for i in touching {
            if !std::mem::replace(&mut active[i], false) {
                continue;
            }
            let ends = [sides[i].from, sides[i].to];
            if let Some(from) = joints.get_mut(&ends[0]) {
                from.leaving -= 1;
            }
            if let Some(to) = joints.get_mut(&ends[1]) {
                to.entering -= 1;
            }
            queue.extend(ends);
        }
    }
    active
}

/// profileSilhouetteLoops. Edges have the material on their left. At a shared
/// point the sharpest left turn keeps each outline apart.
pub(in crate::machining) fn silhouettes(
    model: &Value,
    p: &Value,
    mode: &str,
    cancelled: Stop,
) -> Plan<Vec<Vec<Point>>> {
    let mut choice = p.clone();
    choice["areaMode"] = json!(mode);
    let boundary = region_area::select(model, &choice, cancelled)?.ok_or(INVALID)?;
    let size = finite::<3>(&model["size"], INVALID)?;
    let epsilon = 1e-7_f64.max(size[0].max(size[1]).max(size[2]) * 1e-9);
    let sides = distinct(boundary.edges(), epsilon);
    let mut joints: HashMap<Key, Joint> = HashMap::new();
    for (i, side) in sides.iter().enumerate() {
        let from = joints.entry(side.from).or_default();
        from.outgoing.push(i);
        from.leaving += 1;
        let to = joints.entry(side.to).or_default();
        to.incoming.push(i);
        to.entering += 1;
    }
    let mut free = prune(&sides, &mut joints);
    let mut loops = Vec::new();
    for first in 0..sides.len() {
        if !free[first] {
            continue;
        }
        check(cancelled)?;
        let mut ring = vec![sides[first].line[0]];
        let mut i = first;
        loop {
            free[i] = false;
            let side = &sides[i];
            if side.to == sides[first].from {
                ring.push(ring[0]);
                break;
            }
            ring.push(side.line[1]);
            let [a, b] = side.line;
            let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
            let turn = |j: usize| {
                let [c, d] = sides[j].line;
                let (ux, uy) = (d[0] - c[0], d[1] - c[1]);
                atan2(dx * uy - dy * ux, dx * ux + dy * uy)
            };
            let mut next: Option<(f64, usize)> = None;
            for &j in joints
                .get(&side.to)
                .map_or(&[][..], |joint| &joint.outgoing)
            {
                if free[j] && next.is_none_or(|(best, _)| turn(j) > best) {
                    next = Some((turn(j), j));
                }
            }
            let Some((_, j)) = next else {
                return Err(
                    "A silhueta externa contém uma cadeia aberta. Confira a integridade do STL."
                        .into(),
                );
            };
            i = j;
        }
        if area(&ring) > epsilon * epsilon {
            loops.push(ring);
        }
    }
    let loops = outer(loops);
    if loops.is_empty() {
        return Err("Não foi possível encontrar uma silhueta externa fechada no STL.".into());
    }
    Ok(loops)
}

/// profileInteriorGeometry: each outline filled, as a cavity of its own.
pub(super) fn interior<'a>(
    model: &Value,
    loops: &[Vec<Point>],
    cancelled: Stop<'a>,
) -> Plan<Field<'a>> {
    let size = finite::<3>(&model["size"], INVALID)?;
    let most = size[0].max(size[1]).max(size[2]) * 1e-5;
    let seed = |ring: &[Point]| {
        ring.windows(2).find_map(|ab| {
            let (a, b) = (ab[0], ab[1]);
            let length = distance(a, b);
            let mut inset = most.min(length / 4.);
            while length != 0. && inset >= 1e-12 {
                let q = [
                    (a[0] + b[0]) / 2. - (b[1] - a[1]) / length * inset,
                    (a[1] + b[1]) / 2. + (b[0] - a[0]) / length * inset,
                ];
                if pocket::contains(q, ring) {
                    return Some(q);
                }
                inset /= 10.;
            }
            None
        })
    };
    let mut rows = Vec::new();
    for ring in loops {
        let open = &ring[..ring.len() - 1];
        let seed =
            seed(ring).ok_or("A silhueta não tem uma região interna válida para o Contorno 2D.")?;
        let [x0, x1, y0, y1] = crate::machining::region::extent(open);
        rows.push(
            json!({"loops":[open],"bounds":{"min":[x0,y0],"max":[x1,y1]},
            "seed":seed,"planeZ":0}),
        );
    }
    Field::cavities(model, &rows.iter().collect::<Vec<_>>(), cancelled)
}

/// profileClose: a saved ring, closed and counterclockwise.
fn close(points: Vec<Point>) -> Plan<Vec<Point>> {
    let mut ring = points;
    if !(3..=160000).contains(&ring.len()) || !ring.iter().flatten().all(|v| v.is_finite()) {
        return Err("Contorno inválido.".into());
    }
    if distance(ring[0], ring[ring.len() - 1]) > 1e-8 {
        ring.push(ring[0]);
    }
    let area = area(&ring);
    if area.abs() < 1e-8 {
        return Err("O contorno projetado não tem área.".into());
    }
    if area <= 0. {
        ring.reverse();
    }
    Ok(ring)
}

fn saved(points: &Value) -> Plan<Vec<Point>> {
    let rows = serde_json::from_value(points.clone()).map_err(|_| "Contorno inválido.")?;
    close(rows)
}

#[derive(Clone, Copy)]
pub(super) struct Circle {
    pub center: Point,
    pub radius: f64,
}

impl Circle {
    fn read(v: &Value) -> Plan<Self> {
        Ok(Self {
            center: finite::<2>(&v["center"], CIRCLE)?,
            radius: v["radius"].as_f64().ok_or(CIRCLE)?,
        })
    }

    /// profileCirclePoints. With `quadrants` the four of them share one count.
    pub(super) fn points(&self, quadrants: bool) -> Plan<Vec<Point>> {
        if !quadrants {
            return pocket::circle(self.center, self.radius);
        }
        let Self { center, radius } = *self;
        if !(radius > 0.001 && radius <= 12000.) {
            return Err(CIRCLE.into());
        }
        let samples = (PI / acos((1. - 0.001 / radius).max(-1.))).ceil().max(48.);
        let count = 4 * (samples / 4.).ceil() as usize;
        let mut points: Vec<Point> = (0..count)
            .map(|i| {
                let (s, c) = crate::imports::trig(i as f64 * 2. * PI / count as f64);
                [center[0] + radius * c, center[1] + radius * s]
            })
            .collect();
        points.push(points[0]);
        Ok(points)
    }
}

/// One selected contour, before and after the offset of the operation.
pub(super) struct Profile {
    pub original: Vec<Point>,
    pub ring: Vec<Point>,
    pub circle: Option<Circle>,
    /// The circle as the selection has it, for the report.
    pub record: Value,
    /// Height of a CAD edge.
    pub z: Option<f64>,
}

impl Profile {
    fn new(original: Vec<Point>, record: Value, z: Option<f64>) -> Plan<Self> {
        let circle = if active(&record) {
            Some(Circle::read(&record)?)
        } else {
            None
        };
        Ok(Self {
            ring: original.clone(),
            original,
            circle,
            record,
            z,
        })
    }
}

fn drawing(input: &Value, cancelled: Stop) -> Plan<Vec<Profile>> {
    let d = &input["model"]["dxf"];
    let ids = input["p"]["dxfProfileIds"]
        .as_array()
        .filter(|ids| !ids.is_empty() && !d.is_null())
        .ok_or(DRAWING)?;
    let paths = drawing_paths(d).map_err(|_| DRAWING)?;
    let mut rows = Vec::new();
    for id in ids {
        check(cancelled)?;
        let path = paths
            .iter()
            .find(|path| Some(path.id as u64) == id.as_u64() && path.kind == "closed")
            .ok_or("O perfil DXF está aberto ou ramificado.")?;
        rows.push(if let Some(c) = &path.circle {
            let record = json!({"center":c.center,"radius":c.radius});
            Profile::new(pocket::circle(c.center, c.radius)?, record, Some(0.))?
        } else {
            let ring = close(path.chains[0].clone())?;
            Field::ring(&ring, false, cancelled)?;
            Profile::new(ring, Value::Null, Some(0.))?
        });
    }
    Ok(rows)
}

/// selectedCADProfiles.
pub(super) fn cad_profiles(p: &Value) -> Vec<&Value> {
    match &p["cadProfiles"] {
        Value::Null if active(&p["cadProfile"]) => vec![&p["cadProfile"]],
        rows => rows.as_array().into_iter().flatten().collect(),
    }
}

/// resolveProfileGeometry.
pub(super) fn resolve(input: &Value, cancelled: Stop) -> Plan<Vec<Profile>> {
    let (model, p) = (&input["model"], &input["p"]);
    let plain = |ring| Profile::new(ring, Value::Null, None);
    let mut rows: Vec<Profile> = match p["areaMode"].as_str().unwrap_or("silhouette") {
        "dxf-profile" => drawing(input, cancelled)?,
        "cad-profile" => {
            let list = cad_profiles(p);
            if list.is_empty() {
                return Err("Selecione novamente um perfil CAD fechado.".into());
            }
            let read = |item: &&Value| {
                let record = &item["circle"];
                let ring = if active(record) {
                    Circle::read(record)?.points(false)?
                } else {
                    saved(&item["points"])?
                };
                Profile::new(ring, record.clone(), item["z"].as_f64())
            };
            list.iter().map(read).collect::<Plan<_>>()?
        }
        "cavity" => {
            let list = cavity::selected(p)?;
            if list.is_empty() {
                return Err(SELECT_CAVITY.into());
            }
            list.iter()
                .map(|cavity| plain(saved(&cavity["loops"][0])?))
                .collect::<Plan<_>>()?
        }
        mode => silhouettes(model, p, mode, cancelled)?
            .into_iter()
            .map(plain)
            .collect::<Plan<_>>()?,
    };
    if p["profileOffsetEnabled"] != true {
        return Ok(rows);
    }
    let distance = p["profileOffset"]
        .as_f64()
        .filter(|&x| x > 0. && x <= 2000.)
        .ok_or(OFFSET)?;
    let inside = p["silhouetteSide"] == "inside";
    for row in &mut rows {
        if let Some(circle) = &mut row.circle {
            circle.radius += if inside { -distance } else { distance };
            row.ring = circle.points(false)?;
            row.record = json!({"center":circle.center,"radius":circle.radius});
            continue;
        }
        let offset = Offset {
            inside,
            distance,
            tolerance: value(p, "meshTolerance", 0.05).min(0.05),
            resolution: num(&p["resolution"])?,
            diameter: num(&p["diameter"])?,
            exact: true,
            single: true,
        };
        let mut field = Field::ring(&row.original, !inside, cancelled)?;
        let mut rings = offset.contours(&mut field, &mut Stats::default())?;
        row.ring = rings.swap_remove(0);
        Field::ring(&row.ring, !inside, cancelled)?;
    }
    Ok(rows)
}
