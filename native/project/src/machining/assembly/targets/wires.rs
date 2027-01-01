//! Horizontal STEP wires from step-profiles.js. EDGE_LOOP order and the input
//! order of any remaining EDGE_CURVEs determine the seam of each profile.
use super::*;
use std::f64::consts::TAU;
use step::{Circle, Reader, Segment};

fn quantized(values: impl IntoIterator<Item = f64>) -> String {
    values
        .into_iter()
        .map(|v| {
            let n = v * 1000.;
            let lo = n.floor();
            // Math.round breaks ties towards positive infinity.
            let q = if n - lo >= 0.5 { lo + 1. } else { lo };
            if q == 0. {
                "0".to_owned()
            } else {
                q.to_string()
            }
        })
        .collect::<Vec<_>>()
        .join(",")
}
fn circle_id(c: &Circle) -> String {
    quantized(c.center.into_iter().chain(c.normal.map(f64::abs)))
}
fn edge_id(s: &Segment) -> String {
    if let Some(c) = &s.circle {
        let base = quantized(c.center.into_iter().chain([c.radius]));
        return format!("A:{base}:{}", quantized(c.middle));
    }
    let mut ends = [quantized(s.a), quantized(s.b)];
    ends.sort_unstable();
    format!("L:{}:{}", ends[0], ends[1])
}
fn circular<'a>(segs: &'a [Segment<'_>]) -> Option<&'a Circle> {
    let head = segs.first()?.circle.as_ref()?;
    let id = circle_id(head);
    let mut span = 0.;
    for e in segs {
        let c = e.circle.as_ref()?;
        if circle_id(c) != id || (c.radius - head.radius).abs() >= 1e-7 {
            return None;
        }
        span += c.span;
    }
    ((span - TAU).abs() < 1e-6).then_some(head)
}
fn planar(points: &[Point]) -> bool {
    points.iter().all(|q| (q[2] - points[0][2]).abs() < 1e-5)
}
#[derive(Default)]
struct Profiles<'a> {
    list: Vec<Value>,
    seen: HashSet<String>,
    used: HashSet<&'a str>,
}
impl<'a> Profiles<'a> {
    fn add(
        &mut self,
        edges: &[Segment<'a>],
        role: &str,
        size: Point,
        capture: impl FnOnce(&Value),
    ) {
        if edges.is_empty() || self.list.len() >= 2000 {
            return;
        }
        let mut vertices = HashSet::new();
        let mut count = 0;
        for (i, e) in edges.iter().enumerate() {
            if e.end != edges[(i + 1) % edges.len()].start || !vertices.insert(e.start) {
                return;
            }
            count += e.points.len() - 1;
        }
        if !(3..=12000).contains(&count) {
            return;
        }
        let circle = circular(edges);
        let key = if let Some(c) = circle {
            format!("circle:{role}:{}", circle_id(c))
        } else {
            let mut names = edges.iter().map(edge_id).collect::<Vec<_>>();
            names.sort_unstable();
            format!("wire:{}", names.join("/"))
        };
        if key.len() > 48000 {
            return;
        }
        let points: Vec<_> = edges
            .iter()
            .flat_map(|e| e.points[..e.points.len() - 1].iter().copied())
            .collect();
        if !planar(&points) || points.iter().any(|&q| !edges::inside(q, size)) {
            return;
        }
        self.used.extend(edges.iter().map(|e| e.id));
        let descriptor = if let Some(c) = circle {
            format!("{key}:{}", quantized([c.radius]))
        } else {
            key.clone()
        };
        let xy = points.iter().map(|q| [q[0], q[1]]).collect::<Vec<_>>();
        let mut profile = json!({"matchKey":key,"z":points[0][2],"points":xy});
        if let Some(c) = circle {
            profile["circle"] = json!({"center":[c.origin[0],c.origin[1]],"radius":c.radius});
            // A coincident loop can have different owners. Capture it before
            // deduplication, while the original curve IDs are still known.
            capture(&profile);
        }
        if self.seen.insert(descriptor) {
            self.list.push(profile);
        }
    }
}
fn roles<'a>(records: &part21::Table<'a>) -> HashMap<&'a str, &'static str> {
    let mut roles = HashMap::new();
    for face in records.values().filter(|r| r.tag == "ADVANCED_FACE") {
        let Some(plane) = face.args.get(2).and_then(|s| records.get(s)) else {
            continue;
        };
        if plane.tag != "PLANE" {
            continue;
        }
        let Some(bounds) = face.args.get(1) else {
            continue;
        };
        for id in part21::refs(bounds) {
            let Some(bound) = records.get(id) else {
                continue;
            };
            let role = match bound.tag {
                "FACE_BOUND" => "hole",
                "FACE_OUTER_BOUND" => "rim",
                _ => continue,
            };
            let Some(&id) = bound.args.get(1) else {
                continue;
            };
            let old = roles.entry(id).or_insert(role);
            if *old != role {
                *old = "hole+rim";
            }
        }
    }
    roles
}

fn loops<'a>(
    reader: &Reader<'a>,
    cancelled: &dyn Fn() -> bool,
    mut capture: impl FnMut(&'a str, &[Segment<'a>], &Value),
) -> Check<Profiles<'a>> {
    let records = &reader.records;
    let roles = roles(records);
    let mut profiles = Profiles::default();
    for id in part21::ordered(records, "EDGE_LOOP") {
        if cancelled() {
            return Err("cancelled".into());
        }
        let Some(loop_edges) = part21::loop_edges(records, id) else {
            continue;
        };
        let segments = loop_edges
            .into_iter()
            .map(|(e, reverse)| reader.segment(e, reverse, false));
        if let Some(edges) = segments.collect::<Option<Vec<_>>>() {
            profiles.add(
                &edges,
                roles.get(id).copied().unwrap_or("unclassified"),
                reader.size,
                |profile| capture(id, &edges, profile),
            );
        }
    }
    Ok(profiles)
}

pub(super) struct Ring<'a> {
    pub profile: Value,
    pub edges: Vec<&'a str>,
}
pub(super) fn circles<'a>(
    reader: &Reader<'a>,
    cancelled: &dyn Fn() -> bool,
) -> Check<HashMap<&'a str, Ring<'a>>> {
    let mut rings = HashMap::new();
    loops(reader, cancelled, |id, edges, profile| {
        rings.insert(
            id,
            Ring {
                profile: profile.clone(),
                edges: edges.iter().map(|e| e.id).collect(),
            },
        );
    })?;
    Ok(rings)
}

pub(super) fn profiles(reader: &Reader<'_>) -> Vec<Value> {
    let records = &reader.records;
    let mut profiles = loops(reader, &|| false, |_, _, _| {}).expect("no cancellation");
    // A wire may span several faces. Count the edges of known wires too:
    // any branch invalidates an inferred loop, even at a shared endpoint.
    let mut edges = Vec::new();
    let mut incident: HashMap<&str, Vec<usize>> = HashMap::new();
    for id in part21::ordered(records, "EDGE_CURVE") {
        let Some(e) = reader.segment(id, false, false) else {
            continue;
        };
        if !planar(&e.points) {
            continue;
        }
        if e.start == e.end {
            if e.circle.is_some() && !profiles.used.contains(id) {
                profiles.add(&[e], "unclassified", reader.size, |_| {});
            }
            continue;
        }
        for end in [e.start, e.end] {
            incident.entry(end).or_default().push(edges.len());
        }
        edges.push(Some(e));
    }
    for i in 0..edges.len() {
        let Some(initial) = edges[i].as_ref() else {
            continue;
        };
        let first = initial.start;
        let mut vertex = first;
        let mut next = i;
        let mut chain = Vec::new();
        while chain.len() < 2000 {
            let Some(mut e) = edges[next].take() else {
                break;
            };
            if profiles.used.contains(e.id) {
                break;
            }
            if e.start != vertex {
                std::mem::swap(&mut e.start, &mut e.end);
                e.points.reverse();
            }
            if incident[vertex].len() != 2 {
                break;
            }
            vertex = e.end;
            chain.push(e);
            if vertex == first {
                profiles.add(&chain, "unclassified", reader.size, |_| {});
                break;
            }
            let Some(&index) = incident[vertex].iter().find(|&&index| index != next) else {
                break;
            };
            next = index;
        }
    }
    profiles.list
}
