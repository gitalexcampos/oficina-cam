//! pocket-leads.js: entries and exits of the 2D contours of a pocket. The
//! order of the passes, of the cavities and of the depths never changes, and
//! the residual coverage is the one already proved.
use super::motion::transition;
use super::options::{Leads, Side, Spot};
use super::selection::{choose, distance, markers, seam, Access, Binding, Bound};
use super::*;
use crate::machining::js_sort;
use crate::machining::region::Region;
use std::collections::{HashMap, HashSet};
use std::f64::consts::{PI, SQRT_2};

mod strokes;
use strokes::{flat, groups, nearest, Above, Clear, Group, Groups, Stroke};
pub(in crate::machining) use strokes::{Boundary, Layer, Window};

const REPEATED: &str = "Escolha apenas uma posição obrigatória de cada tipo por cavidade.";

/// A position inside one opening, and if the cutter fits there.
#[derive(Clone)]
struct Candidate {
    source: usize,
    required: bool,
    point: Point,
    contact: Pose,
    valid: bool,
    /// The stroke nearest to a picked edge.
    segment: Option<[Pose; 2]>,
}

/// A picked position, with its anchor on the edge that it was taken from.
struct Reference {
    spot: Spot,
    anchor: Option<Point>,
    /// Heights where it was used, and the openings that hold it.
    used: HashSet<u64>,
    owners: HashSet<usize>,
    considered: bool,
}

impl Reference {
    fn edge(&self) -> bool {
        matches!(self.spot.kind.as_str(), "edge" | "vertex")
    }
}

/// Moves added to one end of an opening.
struct Extra {
    index: usize,
    contact: Pose,
    ramp: usize,
    count: usize,
    matched: bool,
}

/// createPocketLeadPlan. One for the whole operation, never shared.
pub(in crate::machining) struct PocketLeads<'a> {
    p: &'a Value,
    pub leads: Leads,
    /// Entries and exits.
    references: [Vec<Reference>; 2],
    edge_tolerance: f64,
    allowance: f64,
    step: f64,
    marks: Vec<Value>,
    /// Points at the plunge feed, by row of the whole operation.
    ramps: HashMap<usize, usize>,
    above: HashMap<usize, Above>,
    owners: Vec<Vec<f64>>,
    added: usize,
}

impl<'a> PocketLeads<'a> {
    /// `union` is every selected opening, when there is more than one. It ties
    /// a picked edge to the original contour before any window is clipped.
    pub fn new(p: &'a Value, leads: Leads, mut union: Option<&mut dyn Boundary>) -> Plan<Self> {
        let value = |key: &str| p[key].as_f64().unwrap_or(f64::NAN);
        let mesh = p["meshTolerance"].as_f64().unwrap_or(0.1);
        let edge_tolerance = 0.02 + mesh.min(0.1);
        let mut references = [Vec::new(), Vec::new()];
        for (list, spots) in references.iter_mut().zip([&leads.entries, &leads.exits]) {
            for spot in spots {
                let mut reference = Reference {
                    spot: spot.clone(),
                    anchor: None,
                    used: HashSet::new(),
                    owners: HashSet::new(),
                    considered: false,
                };
                if let (Some(union), true) = (&mut union, reference.edge()) {
                    let (d, nearest) = union.query(spot.point)?;
                    if d.abs() <= edge_tolerance {
                        reference.anchor = nearest;
                    }
                }
                list.push(reference);
            }
        }
        Ok(Self {
            p,
            leads,
            references,
            edge_tolerance,
            allowance: value("allowance"),
            step: value("step"),
            marks: Vec::new(),
            ramps: HashMap::new(),
            above: HashMap::new(),
            owners: Vec::new(),
            added: 0,
        })
    }

    fn guard(&self, data: &Layer) -> f64 {
        data.cut_radius + self.allowance + 0.002
    }

    /// Matches in model coordinates. The order of the clicks never ties an
    /// entry to an exit.
    fn locate(
        &self,
        reference: &Reference,
        groups: &mut [Group],
        paths: &[Vec<Pose>],
        data: &Layer,
        boundary: &mut dyn Boundary,
    ) -> Plan<Option<Stroke>> {
        let Window {
            h, x0, y0, nx, ny, ..
        } = data.window;
        let (point, edge, guard) = (reference.spot.point, reference.edge(), self.guard(data));
        let pad = h * 2. + self.edge_tolerance;
        let limit = if edge {
            SQRT_2 * (guard + pad)
        } else {
            guard + self.step + pad
        };
        let (x, y) = (point[0] - x0, point[1] - y0);
        let within = |v: f64, n: usize| v >= -limit && v <= n as f64 * h + limit;
        if !within(x, nx) || !within(y, ny) {
            return Ok(None);
        }
        let (wall, near) = boundary.query(point)?;
        if if edge {
            wall.abs() > self.edge_tolerance
        } else {
            wall < guard
        } {
            return Ok(None);
        }
        let mut best: Option<Stroke> = None;
        let mut second = f64::INFINITY;
        for (id, group) in groups.iter_mut().enumerate() {
            let Some(found) = nearest(group, id, paths, point, limit + 1e-7) else {
                continue;
            };
            // The same tolerance can touch both sides of a thin divider. The
            // ray of the compensation has to enter this opening.
            let start = if edge {
                let anchor = reference.anchor.or(near).unwrap_or(point);
                std::array::from_fn(|i| anchor[i] + (found.point[i] - anchor[i]) * 1e-5)
            } else {
                point
            };
            if !(boundary.clearance(start, flat(found.point))? > 0.) {
                continue;
            }
            match &best {
                Some(least) if found.distance >= least.distance => {
                    second = second.min(found.distance);
                }
                _ => {
                    second = best.map_or(f64::INFINITY, |best| best.distance);
                    best = Some(found);
                }
            }
        }
        Ok(best
            .filter(|best| best.distance <= limit)
            .map(|best| Stroke {
                edge,
                ambiguous: second - best.distance < 1e-7,
                ..best
            }))
    }

    /// Moves the seam of a closed stroke to a picked edge. This comes before
    /// the arcs are fitted and the coverage is replayed.
    pub fn prepare(
        &self,
        paths: &mut [Vec<Pose>],
        data: &Layer,
        boundary: &mut dyn Boundary,
    ) -> Plan<()> {
        let entries = &self.references[0];
        if paths.is_empty() || !entries.iter().any(Reference::edge) {
            return Ok(());
        }
        let mut list = groups(paths, data, None).rows;
        let mut seen = HashSet::new();
        for reference in entries {
            let found = self.locate(reference, &mut list, paths, data, boundary)?;
            let Some(best) = found.filter(|best| !best.ambiguous) else {
                continue;
            };
            if !seen.insert(best.group) || !best.edge || best.index != list[best.group].rows[0] {
                continue;
            }
            let row = &paths[best.index];
            if row.len() < 4 || distance(row[0], row[row.len() - 1]) > 1e-7 {
                continue;
            }
            let binding = Binding {
                entry: Some(Bound::new(&reference.spot, true)),
                exit: None,
            };
            let moved = seam(row, &binding, false)?;
            let mut clear = Clear {
                boundary: &mut *boundary,
                round: data.round,
                guard: self.guard(data),
            };
            if clear.check(moved[0], moved[1])? && clear.check(moved[0], moved[moved.len() - 2])? {
                paths[best.index] = moved;
            }
        }
        Ok(())
    }

    /// Adds the ends of every opening of a layer. `first` is the place of its
    /// first row in the operation. The pairs are a row and the points that it
    /// gained in front, by which a caller has to shift its arcs.
    pub fn layer(
        &mut self,
        paths: &mut [Vec<Pose>],
        first: usize,
        data: &Layer,
        boundary: &mut dyn Boundary,
    ) -> Plan<Vec<(usize, usize)>> {
        let Groups {
            rows: mut list,
            labels,
        } = groups(paths, data, self.above.get(&data.pocket));
        let (z, guard) = (data.z, self.guard(data));
        // A shallower neighbour may end while the deeper one goes on. After a
        // split the two children owe nothing to each other.
        let mut children: HashMap<usize, usize> = HashMap::new();
        for parent in list.iter().filter_map(|group| group.parent) {
            *children.entry(parent).or_default() += 1;
        }
        for group in &mut list {
            group.owner = match group.parent.filter(|parent| children[parent] == 1) {
                Some(parent) => parent,
                None => {
                    self.owners.push(Vec::new());
                    self.owners.len() - 1
                }
            };
            self.owners[group.owner].push(z);
        }
        if self.references.iter().any(|list| !list.is_empty()) {
            let above = Above {
                window: data.window,
                labels,
                owners: list.iter().map(|group| group.owner).collect(),
            };
            self.above.insert(data.pocket, above);
        }
        for role in 0..2 {
            for source in 0..self.references[role].len() {
                let reference = &self.references[role][source];
                let Some(best) = self.locate(reference, &mut list, paths, data, boundary)? else {
                    continue;
                };
                let point = reference.spot.point;
                let contact = if best.edge {
                    best.point
                } else {
                    [point[0], point[1], z]
                };
                let mut clear = Clear {
                    boundary: &mut *boundary,
                    round: data.round,
                    guard,
                };
                let valid = !best.ambiguous && clear.check(contact, contact)?;
                let required = reference.spot.required;
                let group = &mut list[best.group];
                if !group.candidates[role].is_empty() && required {
                    return Err(REPEATED.into());
                }
                group.candidates[role].push(Candidate {
                    source,
                    required,
                    point,
                    contact,
                    valid,
                    segment: best.edge.then_some(best.segment),
                });
                let owner = group.owner;
                let reference = &mut self.references[role][source];
                reference.considered = true;
                reference.owners.insert(owner);
            }
        }
        let mut gained = Vec::new();
        for group in &mut list {
            let mut clear = Clear {
                boundary: &mut *boundary,
                round: data.round,
                guard,
            };
            let start = self.access(paths, group, 0, &mut clear)?;
            let end = self.access(paths, group, 1, &mut clear)?;
            if start.ramp > 0 {
                self.ramps.insert(first + start.index, start.ramp);
            }
            self.added += start.count + end.count;
            gained.push((start.index, start.count));
            if self.added > 1_500_000 {
                return Err(INVALID.into());
            }
            let bound = |candidate: &Option<Candidate>| {
                let row = candidate.as_ref()?;
                let mut bound = Bound::at(row.point, row.required);
                bound.valid = row.valid;
                Some(bound)
            };
            let [entry, exit] = [0, 1].map(|role| bound(&group.chosen[role]));
            let met = [start.matched, end.matched];
            let pair = markers(&Binding { entry, exit }, [start.contact, end.contact], met)?;
            for (role, chosen) in group.chosen.iter().enumerate() {
                let Some(candidate) = chosen.as_ref().filter(|row| row.valid && met[role]) else {
                    continue;
                };
                let reference = &mut self.references[role][candidate.source];
                if !reference.used.insert(z.to_bits()) {
                    return Err(REQUIRED.into());
                }
            }
            self.marks.extend(pair);
        }
        Ok(gained)
    }

    /// A preference that does not fit never hides a later one that does. A
    /// failed attempt has not changed any stroke yet.
    fn access(
        &self,
        paths: &mut [Vec<Pose>],
        group: &mut Group,
        role: usize,
        clear: &mut Clear,
    ) -> Plan<Extra> {
        let candidates = std::mem::take(&mut group.candidates[role]);
        for candidate in candidates.iter().filter(|candidate| candidate.valid) {
            if let Some(found) = self.attempt(paths, group, role, clear, Some(candidate))? {
                group.chosen[role] = Some(candidate.clone());
                return Ok(found);
            }
        }
        if let Some(candidate) = candidates.into_iter().next() {
            if candidate.required {
                return Err(REQUIRED.into());
            }
            group.chosen[role] = Some(candidate);
        }
        self.attempt(paths, group, role, clear, None)?
            .ok_or_else(|| UNSAFE.into())
    }

    fn attempt(
        &self,
        paths: &mut [Vec<Pose>],
        group: &Group,
        role: usize,
        clear: &mut Clear,
        candidate: Option<&Candidate>,
    ) -> Plan<Option<Extra>> {
        let incoming = role == 0;
        let rows = &group.rows;
        let index = if incoming {
            rows[0]
        } else {
            rows[rows.len() - 1]
        };
        let row = &paths[index];
        let end = if incoming { row[0] } else { row[row.len() - 1] };
        let shape = self.leads.shape(incoming);
        let shaped = shape.active();
        let options = self.contacts(end, shaped, incoming, candidate);
        let access: Vec<_> = options
            .iter()
            .map(|_| {
                let at = candidate.map(|candidate| candidate.point);
                Access {
                    entry: at.filter(|_| incoming),
                    exit: at.filter(|_| !incoming),
                    reverse: false,
                }
            })
            .collect();
        let bound = candidate.map(|candidate| Bound::at(candidate.point, candidate.required));
        let mut binding = Binding::default();
        *(if incoming {
            &mut binding.entry
        } else {
            &mut binding.exit
        }) = bound;
        let sides = match shape.side {
            Some(side) => vec![side],
            None => vec![Side::Left, Side::Right],
        };
        let safe = self.p["safe"].as_f64().unwrap_or(f64::NAN);
        let mut found: Vec<Option<(Vec<Pose>, usize)>> = vec![None; options.len()];
        let mut verify = |i: usize| {
            let (contact, via) = options[i];
            if let Some(via) = via {
                if !clear.check(contact, via)? {
                    return Ok(false);
                }
            }
            let route = if !shaped && candidate.is_none() {
                Some(vec![end])
            } else {
                connector(via.unwrap_or(contact), end, group, paths, clear)?
            };
            let Some(mut route) = route else {
                return Ok(false);
            };
            if via.is_some() {
                route.insert(0, contact);
            }
            if !incoming {
                route.reverse();
            }
            let tangent = if route.len() > 1 { &route } else { row };
            for &side in &sides {
                let mut free = |a: Pose, b: Pose| clear.check(a, b);
                let shape = match transition(&self.leads, safe, tangent, incoming, side, &mut free)
                {
                    Ok(shape) => shape,
                    Err(refused) if refused == UNSAFE => continue,
                    Err(refused) => return Err(refused),
                };
                let mut ramp = 0;
                let extra = if incoming {
                    let mut extra = Vec::new();
                    if let Some(shape) = shape {
                        ramp = shape.len() - 1;
                        extra.extend_from_slice(&shape[..ramp]);
                    }
                    extra.extend_from_slice(&route[..route.len() - 1]);
                    extra
                } else {
                    let mut extra = route[1..].to_vec();
                    if let Some(shape) = shape {
                        extra.extend_from_slice(&shape[1..]);
                    }
                    extra
                };
                found[i] = Some((extra, ramp));
                return Ok(true);
            }
            Ok(false)
        };
        let chosen = match choose(&binding, &access, false, 0.001, &mut verify) {
            Ok(chosen) => chosen,
            Err(refused) => {
                let preferred = candidate.is_some_and(|candidate| !candidate.required);
                if preferred && refused == UNSAFE {
                    return Ok(None);
                }
                return Err(refused);
            }
        };
        let (mut extra, ramp) = found[chosen.index].take().ok_or(UNSAFE)?;
        let count = extra.len();
        if incoming {
            extra.extend_from_slice(&paths[index]);
            paths[index] = extra;
        } else {
            paths[index].extend(extra);
        }
        Ok(Some(Extra {
            index,
            contact: options[chosen.index].0,
            ramp,
            count,
            matched: candidate.is_some() && chosen.met[role],
        }))
    }

    /// Where the lead may touch the cut, and a point to go through first.
    fn contacts(
        &self,
        end: Pose,
        shaped: bool,
        incoming: bool,
        candidate: Option<&Candidate>,
    ) -> Vec<(Pose, Option<Pose>)> {
        let Some(candidate) = candidate else {
            let mut list = vec![(end, None)];
            if shaped {
                // A seam in a corner often leaves no room for the whole lead.
                let diameter = self.p["diameter"].as_f64().unwrap_or(f64::NAN);
                let span = 0.05_f64.max((self.step / 2.).min(diameter / 4.));
                for k in 0..8 {
                    let (sin, cos) = crate::imports::trig(PI * f64::from(k) / 4.);
                    list.push(([end[0] + span * cos, end[1] + span * sin, end[2]], None));
                }
            }
            return list;
        };
        let contact = candidate.contact;
        let mut list = Vec::new();
        // A wall contact may be open along the tangent even when the straight
        // chord would put the lead inside the wall.
        if let Some(segment) = candidate.segment {
            let via = segment[usize::from(incoming)];
            if shaped && distance(contact, end) > 0.001 && distance(via, contact) > 0.001 {
                list.push((contact, Some(via)));
            }
        }
        list.push((contact, None));
        list
    }

    fn annotate(&self, result: &mut Value, count: usize) -> Plan<()> {
        result["leadMarkers"] = json!(self.marks);
        if self.ramps.is_empty() {
            return Ok(());
        }
        let ends: Vec<_> = (0..count)
            .map(|i| self.ramps.get(&i).copied().unwrap_or(0))
            .collect();
        let plunge = &self.p["plunge"];
        let feeds: Vec<_> = ends
            .iter()
            .map(|&n| {
                if n == 0 {
                    return Value::Null;
                }
                let mut row = vec![Value::Null];
                row.extend(std::iter::repeat_n(plunge.clone(), n));
                Value::Array(row)
            })
            .collect();
        result["pathRampEnds"] = json!(ends);
        result["pathSegmentFeeds"] = Value::Array(feeds);
        Ok(())
    }

    /// A required point has to serve its own opening at every depth.
    pub fn finish(&mut self, result: &mut Value, count: usize) -> Plan<()> {
        for (role, list) in ["entry", "exit"].into_iter().zip(&self.references) {
            for reference in list {
                let used = &reference.used;
                let missing = reference.owners.iter().any(|&owner| {
                    let mut levels = self.owners[owner].iter();
                    levels.any(|z| !used.contains(&z.to_bits()))
                });
                if reference.spot.required {
                    if used.is_empty() || missing {
                        return Err(REQUIRED.into());
                    }
                } else if !reference.considered || !used.is_empty() && missing {
                    // An unused alternative beside one that serves is fine. A
                    // point outside every opening still needs a warning.
                    let requested = reference.spot.point;
                    self.marks.push(
                        json!({"role":role,"requested":requested,"actual":null,"matched":false}),
                    );
                }
            }
        }
        self.annotate(result, count)
    }
}

/// A direct approach at the cutting feed or, around an island, a few existing
/// places of the cutter on the way. Every segment is checked.
fn connector(
    a: Pose,
    b: Pose,
    group: &Group,
    paths: &[Vec<Pose>],
    clear: &mut Clear,
) -> Plan<Option<Vec<Pose>>> {
    if !clear.check(a, a)? {
        return Ok(None);
    }
    if distance(a, b) < 1e-8 {
        return Ok(Some(vec![b]));
    }
    if clear.check(a, b)? {
        return Ok(Some(vec![a, b]));
    }
    let points: Vec<Pose> = group
        .rows
        .iter()
        .flat_map(|&i| &paths[i])
        .copied()
        .collect();
    let samples: Vec<Pose> = points
        .iter()
        .copied()
        .step_by(points.len().div_ceil(48).max(1))
        .collect();
    let mut order: Vec<u32> = (0..samples.len() as u32).collect();
    js_sort::sort(&mut order, |u, v| {
        let [u, v] = [u, v].map(|i| samples[i as usize]);
        distance(a, u) + distance(b, u) - distance(a, v) - distance(b, v)
    });
    let (mut starts, mut ends) = (Vec::new(), Vec::new());
    for i in order {
        let q = samples[i as usize];
        let (start, end) = (clear.check(a, q)?, clear.check(q, b)?);
        if start && end {
            return Ok(Some(vec![a, q, b]));
        }
        if start {
            starts.push(q);
        }
        if end {
            ends.push(q);
        }
    }
    for &u in &starts {
        for &v in &ends {
            if clear.check(u, v)? {
                return Ok(Some(vec![a, u, v, b]));
            }
        }
    }
    Ok(None)
}
