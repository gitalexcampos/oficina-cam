//! findCylindricalSTEPHoles. Derive geometry from the current STEP loops only.
//! These are candidates for manual review, including openings of unknown depth.
use super::*;
use crate::machining::indexed::hypot;
use step::Reader;
use wires::Ring;

const TOL: f64 = 1e-5;

fn same_z(a: f64, b: f64) -> bool {
    (a - b).abs() <= TOL
}
fn same_xy(a: Point, b: Point) -> bool {
    hypot(a[0] - b[0], a[1] - b[1]) <= TOL
}

struct Wall<'a> {
    face: &'a str,
    top: f64,
    bottom: f64,
    upper: Vec<&'a str>,
    lower: Vec<&'a str>,
}

fn wall<'a>(
    reader: &Reader<'a>,
    face: &'a str,
    bounds: &[&'a str],
    center: Point,
    radius: f64,
    cancelled: &dyn Fn() -> bool,
) -> Option<Wall<'a>> {
    let mut arcs = Vec::new();
    let mut seams = Vec::new();
    for id in bounds {
        let bound = reader.records.get(id)?;
        let curves = part21::loop_edges(&reader.records, bound.args.get(1)?)?;
        if curves.is_empty() {
            return None;
        }
        for (id, reverse) in curves {
            if cancelled() {
                return None;
            }
            let edge = reader.segment(id, reverse, false)?;
            let a = edge.points[0];
            if let Some(c) = edge.circle {
                if !same_xy(c.origin, center) || (c.radius - radius).abs() > TOL {
                    return None;
                }
                arcs.push((id, a[2]));
            } else {
                let b = edge.points[1];
                if !same_xy(a, b) || same_z(a[2], b[2]) {
                    return None;
                }
                seams.extend([a[2], b[2]]);
            }
        }
    }
    let top = arcs.iter().map(|a| a.1).reduce(f64::max)?;
    let bottom = arcs.iter().map(|a| a.1).reduce(f64::min)?;
    let on_end = |z| same_z(z, top) || same_z(z, bottom);
    if arcs.len() < 2
        || top - bottom <= TOL
        || !seams.into_iter().all(on_end)
        || !arcs.iter().all(|a| on_end(a.1))
    {
        return None;
    }
    let at = |z| {
        arcs.iter()
            .filter(|a| same_z(a.1, z))
            .map(|a| a.0)
            .collect()
    };
    Some(Wall {
        face,
        top,
        bottom,
        upper: at(top),
        lower: at(bottom),
    })
}

struct Rim<'a, 'r> {
    face: &'a str,
    ring: &'r Ring<'a>,
    up: bool,
    opening: bool,
    disk: bool,
    z: f64,
}

#[derive(Default)]
struct Index<'a, 'r> {
    rims: Vec<Rim<'a, 'r>>,
    walls: Vec<Wall<'a>>,
    planes: HashMap<&'a str, Vec<usize>>,
    owners: HashMap<&'a str, Vec<usize>>,
    unresolved: HashSet<&'a str>,
}

impl<'a, 'r> Index<'a, 'r> {
    fn inspect(
        &mut self,
        reader: &Reader<'a>,
        rings: &'r HashMap<&'a str, Ring<'a>>,
        id: &'a str,
        cancelled: &dyn Fn() -> bool,
    ) -> Option<()> {
        let records = &reader.records;
        let args = &records.get(id)?.args;
        let forward = match *args.get(3)? {
            ".T." => true,
            ".F." => false,
            _ => return None,
        };
        let surface = records.get(args.get(2)?)?;
        if !matches!(surface.tag, "PLANE" | "CYLINDRICAL_SURFACE") {
            return None;
        }
        let (center, up) = reader.horizontal(surface.args.get(1)?)?;
        let bounds: Vec<_> = part21::refs(args.get(1)?).collect();
        if surface.tag == "PLANE" {
            for key in &bounds {
                let Some(bound) = records.get(key) else {
                    continue;
                };
                let Some(ring) = bound.args.get(1).and_then(|k| rings.get(k)) else {
                    continue;
                };
                let z = ring.profile["z"].as_f64()?;
                if !same_z(z, center[2]) || !matches!(bound.tag, "FACE_BOUND" | "FACE_OUTER_BOUND")
                {
                    continue;
                }
                for edge in &ring.edges {
                    self.planes.entry(edge).or_default().push(self.rims.len());
                }
                self.rims.push(Rim {
                    face: id,
                    ring,
                    up: up == forward,
                    opening: bound.tag == "FACE_BOUND",
                    disk: bounds.len() == 1 && bound.tag == "FACE_OUTER_BOUND",
                    z,
                });
            }
        } else if !forward {
            let Some(radius) = surface.args.get(2).and_then(|s| reader.radius(s)) else {
                // A missing radius cannot prove a wall. Discarding the face
                // outright could turn two owners into a unique one (B21).
                for key in bounds {
                    if let Some(ring) = records.get(key).and_then(|r| r.args.get(1)) {
                        if let Some(edges) = part21::loop_edges(records, ring) {
                            self.unresolved.extend(edges.into_iter().map(|(id, _)| id));
                        }
                    }
                }
                return None;
            };
            let w = wall(reader, id, &bounds, center, radius, cancelled)?;
            for edge in w.upper.iter().copied().collect::<HashSet<_>>() {
                self.owners.entry(edge).or_default().push(self.walls.len());
            }
            self.walls.push(w);
        }
        Some(())
    }

    fn identify(&self, rim: &Rim<'a, '_>) -> Option<StepHole> {
        if !rim.opening || !rim.up {
            return None;
        }
        let mut seen = HashSet::new();
        let mut walls = Vec::new();
        for id in &rim.ring.edges {
            if self.unresolved.contains(id) {
                return None;
            }
            let &[owner] = self.owners.get(id)?.as_slice() else {
                return None;
            };
            if seen.insert(owner) {
                walls.push(&self.walls[owner]);
            }
        }
        let bottom = walls.first()?.bottom;
        let upper: HashSet<_> = rim.ring.edges.iter().copied().collect();
        for w in &walls {
            if !same_z(w.top, rim.z)
                || !same_z(w.bottom, bottom)
                || !w.upper.iter().all(|id| upper.contains(id))
            {
                return None;
            }
        }
        let first = walls.iter().find_map(|w| w.lower.first())?;
        let lower: HashSet<_> = walls.iter().flat_map(|w| w.lower.iter().copied()).collect();
        let mut ends = self
            .planes
            .get(first)
            .into_iter()
            .flatten()
            .map(|&i| &self.rims[i])
            .filter(|r| {
                same_z(r.z, bottom)
                    && r.ring.edges.len() == lower.len()
                    && r.ring.edges.iter().all(|id| lower.contains(id))
            });
        let (kind, end) = match (ends.next(), ends.next()) {
            (Some(r), None) if r.opening && !r.up => (Some("through"), Some(r)),
            (Some(r), None) if r.disk && r.up => (Some("blind"), Some(r)),
            _ => (None, None),
        };
        let mut profile = rim.ring.profile.clone();
        profile["drilling"] = json!({"type":kind, "entryZ":rim.z, "bottomZ":kind.map(|_| bottom)});
        let mut faces = Vec::new();
        if let Some(end) = end {
            faces.push(rim.face.to_owned());
            faces.extend(walls.iter().map(|w| w.face.to_owned()));
            faces.push(end.face.to_owned());
        }
        Some(StepHole { profile, faces })
    }
}

pub struct StepHole {
    pub profile: Value,
    pub faces: Vec<String>,
}

fn detect(reader: &Reader<'_>, cancelled: &dyn Fn() -> bool) -> Check<Vec<StepHole>> {
    let rings = wires::circles(reader, cancelled)?;
    let mut index = Index::default();
    for id in part21::ordered(&reader.records, "ADVANCED_FACE") {
        if cancelled() {
            return Err("cancelled".into());
        }
        // Unrecognized faces cannot prove a wall or the depth of an opening.
        index.inspect(reader, &rings, id, cancelled);
    }
    let mut holes = Vec::new();
    for rim in &index.rims {
        if cancelled() {
            return Err("cancelled".into());
        }
        if let Some(hole) = index.identify(rim) {
            holes.push(hole);
        }
    }
    Ok(holes)
}

fn read_part<T>(
    source: &Value,
    original: &Value,
    model: &Value,
    collect: impl FnOnce(&Reader<'_>) -> T,
) -> Check<T> {
    let align = "Não foi possível alinhar as arestas CAD à peça.";
    let rows = model["triangles"].as_array().ok_or(align)?;
    let size = serde_json::from_value(model["size"].clone()).map_err(|_| align)?;
    let item = json!({"rotation":model["orientation"]});
    step::read_source(&source["step"], original, &item, rows, size, collect)
}

/// P17. Same body and model checks for analytic references as for a hole.
pub(in crate::machining) fn origin_mark(
    source: &Value,
    original: &Value,
    model: &Value,
    saved: &Value,
) -> Check<()> {
    read_part(source, original, model, |reader| {
        reader.origin_body(original)?;
        reader.origin_mark(saved)
    })?.ok_or_else(|| UNSUPPORTED.into())
}

/// P17. Retain only current-source top openings after the identity checks.
pub(in crate::machining) fn origin_rims(
    source: &Value,
    original: &Value,
    model: &Value,
) -> Check<Vec<Value>> {
    read_part(source, original, model, |reader| {
        reader.origin_body(original).ok_or(UNSUPPORTED)?;
        let holes = detect(reader, &|| false)?;
        Ok(holes.into_iter()
            .map(|h| h.profile)
            .filter(|p| p["z"].as_f64().is_some_and(|v| v.abs() < 1e-5))
            .collect())
    })?
}

/// modelContourLines and the circular fallback of chamferPickTargets. Both
/// pools use the same topology and transform, never saved wire coordinates.
pub(in crate::machining) fn chamfer_targets(
    source: &Value,
    original: &Value,
    model: &Value,
) -> Check<(Vec<Value>, Vec<Value>)> {
    read_part(source, original, model, |reader| {
        let lines = reader.horizontal_lines();
        let circles = wires::profiles(reader).into_iter()
            .filter(|p| p["circle"].is_object()).collect();
        (lines, circles)
    })
}

/// stepProfilesForModel for manual picks. A circular profile may have no
/// cylindrical wall or depth. It must never stand in for stepHolesForModel.
pub(in crate::machining) fn step_profiles_for_model(
    source: &Value,
    original: &Value,
    model: &Value,
) -> Check<Vec<Value>> {
    read_part(source, original, model, wires::profiles)
}

/// assemblyCAD(layout, model).profiles(ids, drilling). The placement, source IDs
/// and triangle ranges all come from the same layout. Keep the stock frame.
pub(in crate::machining) fn assembly_step_profiles(
    layout: &Value,
    ids: &[Value],
    drilling: bool,
    cancelled: &dyn Fn() -> bool,
) -> Check<Vec<Value>> {
    let stopped = std::cell::Cell::new(false);
    let stop = || {
        stopped.set(stopped.get() || cancelled());
        stopped.get()
    };
    if stop() {
        return Err("cancelled".into());
    }
    let geometry = placed(layout, &Value::Null)?;
    let scene = Scene {
        layout,
        previous: layout,
        geometry: &geometry,
        replaced: None,
        legacy: false,
    };
    let parts = geometry["parts"].as_array().ok_or(BAD)?;
    let mut profiles = Vec::new();
    for key in ids {
        if stop() {
            return Err("cancelled".into());
        }
        let Some(id) = key.as_str() else { continue };
        if !parts.iter().any(|p| p["id"] == id && p["step"] == true) {
            continue;
        }
        let view = edges::view(&scene, id)?;
        let local_profiles = step::read_source(
            &view.source["source"]["step"],
            &view.source["model"],
            view.item,
            view.rows,
            view.size,
            |reader| -> Check<Vec<Value>> {
                if !drilling {
                    return Ok(wires::profiles(reader));
                }
                Ok(detect(reader, &stop)?
                    .into_iter()
                    .map(|h| h.profile)
                    .collect())
            },
        )??;
        for mut profile in local_profiles {
            if stop() {
                return Err("cancelled".into());
            }
            // Tag the copied profile only. Source-local face references
            // are not assembly face identifiers.
            let local = profile["matchKey"]
                .as_str()
                .ok_or("assembly.cadUnavailable")?;
            profile["matchKey"] = json!(format!("{id}:{local}"));
            profiles.push(profile);
        }
    }
    if stop() {
        return Err("cancelled".into());
    }
    Ok(profiles)
}

/// Single-part inspection. No inferred profile, saved selection or mesh fallback.
pub fn step_holes_for_model(
    source: &Value,
    original: &Value,
    model: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Check<Vec<StepHole>> {
    let stopped = std::cell::Cell::new(false);
    let check = || {
        stopped.set(stopped.get() || cancelled());
        stopped.get()
    };
    if check() {
        return Err("cancelled".into());
    }
    if source["step"].is_null() {
        return Ok(Vec::new());
    }
    let result = read_part(source, original, model, |reader| detect(reader, &check))??;
    if check() {
        return Err("cancelled".into());
    }
    Ok(result)
}
