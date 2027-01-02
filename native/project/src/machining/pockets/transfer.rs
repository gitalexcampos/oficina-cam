//! Heights between the rows of a 2D contour: local-links.js, and then
//! contour-transfer-proof.js, which also shortens the change of layer. Without
//! fixtures, refused before this point. A lead that moves an end keeps the
//! plain heights.
use super::*;
use crate::machining::leads::options::Leads;
use crate::machining::surface::arc::Arc;
use crate::machining::surface::links;

/// Radial uncertainty of the certificates, as in local-links.js.
const GUARD: f64 = 0.004;
/// Radial reserve for the centre and the ends of a written arc.
const ARC_GUARD: f64 = 0.006;

/// Horizontal cut, with its radius already reduced by the guard.
#[derive(Clone, Copy)]
struct Cut {
    a: Pose,
    d: Point,
    q: f64,
    r: f64,
    low: Point,
    high: Point,
}

/// A rectangle is cleared when one position of the cutter encloses it, or when
/// both of its halves are. Anything unresolved keeps the whole blank.
struct Removal {
    cuts: Vec<Cut>,
    budget: i64,
    radius: f64,
    flute: f64,
    top: f64,
    low: Point,
    high: Point,
}

/// Straight sweep or, with `approach`, its corridor at the cutting feed.
struct Query {
    a: Point,
    d: Point,
    b: Point,
    low: Point,
    high: Point,
    pad: f64,
    approach: Option<f64>,
}

impl Removal {
    /// `error` is the distance between the cut and its chord.
    fn cut(&mut self, a: Pose, b: Pose, error: f64) {
        let r = self.radius - GUARD - error;
        if r <= 0. || a[2] != b[2] || a[2] + self.flute < self.top || a[2] >= self.top {
            return;
        }
        if self.cuts.len() >= 100_000 {
            self.budget = -1;
            return;
        }
        let d = [b[0] - a[0], b[1] - a[1]];
        self.cuts.push(Cut {
            a,
            d,
            q: d[0] * d[0] + d[1] * d[1],
            r,
            low: std::array::from_fn(|i| a[i].min(b[i]) - r),
            high: std::array::from_fn(|i| a[i].max(b[i]) + r),
        });
    }

    fn upper(&mut self, a: Pose, b: Pose, r: f64, approach: Option<f64>) -> f64 {
        let pad = r + GUARD;
        let query = Query {
            a: [a[0], a[1]],
            d: [b[0] - a[0], b[1] - a[1]],
            b: [b[0], b[1]],
            low: std::array::from_fn(|i| a[i].min(b[i])),
            high: std::array::from_fn(|i| a[i].max(b[i])),
            pad,
            approach,
        };
        let low: Point = std::array::from_fn(|i| query.low[i] - pad);
        let high: Point = std::array::from_fn(|i| query.high[i] + pad);
        if (0..2).any(|i| low[i] < self.low[i] || high[i] > self.high[i]) {
            return f64::INFINITY;
        }
        let cuts = std::mem::take(&mut self.cuts);
        let height = self.cell(&query, low, high, &cuts);
        self.cuts = cuts;
        height
    }

    fn cell(&mut self, query: &Query, low: Point, high: Point, cuts: &[Cut]) -> f64 {
        let gap = |i: usize| (query.low[i] - high[i]).max(low[i] - query.high[i]).max(0.);
        let (gx, gy) = (gap(0), gap(1));
        if gx * gx + gy * gy > query.pad * query.pad {
            return f64::NEG_INFINITY;
        }
        let [x, y] = [(low[0] + high[0]) / 2., (low[1] + high[1]) / 2.];
        let diagonal = length(high[0] - low[0], high[1] - low[1]) / 2.;
        if let Some(z) = query.approach {
            let [dx, dy] = query.d;
            let span = dx * dx + dy * dy;
            let (u, v) = (x - query.a[0], y - query.a[1]);
            let along = u * dx + v * dy;
            let k = if span != 0. {
                (along / span).clamp(0., 1.)
            } else {
                0.
            };
            if length(u - k * dx, v - k * dy) > self.radius + diagonal {
                return f64::NEG_INFINITY;
            }
            // Past the end plane the capsule is exactly the plunge disk.
            if along - span >= diagonal * span.sqrt()
                || length(x - query.b[0], y - query.b[1]) + diagonal <= self.radius
            {
                return z;
            }
        }
        let mut near = vec![];
        for s in cuts {
            self.budget -= 1;
            if self.budget < 0 {
                return f64::INFINITY;
            }
            if query.approach.is_some_and(|z| s.a[2] > z)
                || (0..2).any(|i| s.low[i] > high[i] || s.high[i] < low[i])
            {
                continue;
            }
            let (u, v) = (x - s.a[0], y - s.a[1]);
            let k = if s.q != 0. {
                ((u * s.d[0] + v * s.d[1]) / s.q).clamp(0., 1.)
            } else {
                0.
            };
            let (ex, ey) = (u - k * s.d[0], v - k * s.d[1]);
            let d2 = ex * ex + ey * ey;
            if s.r > diagonal && d2 <= (s.r - diagonal) * (s.r - diagonal) {
                return s.a[2];
            }
            if d2 <= (s.r + diagonal) * (s.r + diagonal) {
                near.push(*s);
            }
        }
        if near.is_empty() || diagonal <= GUARD {
            return self.top;
        }
        let axis = usize::from(high[0] - low[0] < high[1] - low[1]);
        let middle = [x, y][axis];
        let (mut first, mut second) = (high, low);
        first[axis] = middle;
        second[axis] = middle;
        let height = self.cell(query, low, first, &near);
        if height >= self.top {
            return height;
        }
        height.max(self.cell(query, second, high, &near))
    }
}

/// A return at the cutting feed to the entry of the next layer.
struct Return {
    i: usize,
    span: f64,
    z: f64,
}

struct Proof<'a> {
    scope: &'a Job<'a>,
    paths: &'a [Vec<Pose>],
    /// Changes of layer inside one pocket. `None`: a single sequence.
    starts: Option<Vec<usize>>,
    stock: Removal,
    layered: bool,
    heights: Vec<[f64; 2]>,
    returns: Vec<Return>,
    clearance: f64,
    tolerance: f64,
    reach: f64,
}

/// engine.js::pathEntryHeight and pathRetractHeight.
fn usable(paths: &[Vec<Pose>], i: usize, heights: [f64; 2], safe: f64) -> [f64; 2] {
    let (before, first) = (paths[i - 1][paths[i - 1].len() - 1][2], paths[i][0][2]);
    let [entry, retract] = heights;
    let entry = if entry >= first && entry <= safe {
        entry
    } else {
        safe
    };
    let low = before.max(first).max(entry);
    let retract = if retract >= low && retract <= safe {
        retract
    } else {
        safe
    };
    [entry, retract]
}

impl Proof<'_> {
    fn ceil(&self, z: f64) -> f64 {
        let oz = self.scope.origin.position[2];
        oz + ((z - oz) * 1000. - 1e-8).ceil() / 1000.
    }

    // An unknown body is harmless only above all possible stock.
    fn body_clear(&mut self, a: Pose, b: Pose, z: f64) -> bool {
        let p = self.scope.p;
        let bodies = [
            (n(p, "flute"), n(p, "shankDiameter")),
            (self.reach, n(p, "holderDiameter")),
        ];
        bodies.iter().all(|&(offset, diameter)| {
            z + offset >= self.stock.top + self.clearance
                || diameter.is_finite()
                    && diameter > 0.
                    && self.stock.upper(a, b, diameter / 2., None) + self.clearance <= z + offset
        })
    }

    fn approach(&mut self, i: usize, a: Pose, b: Pose) {
        let p = self.scope.p;
        let top = self.stock.top;
        let depth = n(p, "depth");
        if p["contourMultiLayer"] != true
            || !self.layered
            || !depth.is_finite()
            || !(a[2] > b[2] && a[2] < top && a[2] - b[2] <= depth + 1e-8)
            || n(p, "flute") + b[2] < top + self.clearance
            || self.starts.as_ref().is_some_and(|list| !list.contains(&i))
        {
            return;
        }
        let span = length(b[0] - a[0], b[1] - a[1]);
        let landing = [b[0], b[1], a[2]];
        if !self.body_clear(a, landing, a[2]) || !self.body_clear(b, b, b[2]) {
            return;
        }
        if span > 0. {
            let radius = self.stock.radius;
            let rim = (self.tolerance / 2.).min(radius / 50.);
            // A size pass has no allowance to absorb the skim at the rim.
            if n(p, "allowance") <= rim + GUARD {
                return;
            }
            if self.stock.upper(b, b, radius - rim, None) > a[2]
                || self.stock.upper(a, landing, radius, Some(a[2])) > a[2]
            {
                return;
            }
        }
        self.returns.push(Return { i, span, z: a[2] });
    }

    fn transfer(&mut self, i: usize, a: Pose, b: Pose) -> bool {
        let old = usable(self.paths, i, self.heights[i], n(self.scope.p, "safe"));
        if old != self.heights[i] {
            return false;
        }
        self.approach(i, a, b);
        let (top, radius) = (self.stock.top, self.stock.radius);
        let floor = self.stock.upper(b, b, radius, None);
        let crossing = self.stock.upper(a, b, radius, None);
        if !floor.is_finite() || !crossing.is_finite() {
            return false;
        }
        let [old_entry, old_z] = old;
        // Keep the present air gap over intact stock.
        if crossing >= top && (floor >= top || old_z < top + self.clearance) {
            return false;
        }
        let (before, first) = (&self.paths[i - 1], self.paths[i][0]);
        let end = before[before.len() - 1];
        let entry = if floor >= top {
            old_entry
        } else {
            self.ceil(floor.max(b[2]).max(first[2]) + self.clearance)
        };
        let z = if crossing >= top {
            old_z
        } else {
            entry.max(self.ceil(crossing.max(a[2]).max(end[2]) + self.clearance))
        };
        if entry > old_entry
            || z > old_z
            || entry >= old_entry - 0.0005 && z >= old_z - 0.0005
            || !self.body_clear(a, a, a[2])
            || !self.body_clear(a, b, z)
            || !self.body_clear(b, b, b[2])
        {
            return false;
        }
        self.heights[i] = [entry, z];
        true
    }
}

fn starts(contours: &Value) -> Option<Vec<usize>> {
    let list = contours["sequence"].as_array()?;
    let same = |pair: &&[Value]| pair[0]["index"] == pair[1]["index"];
    let first = |pair: &[Value]| pair[1]["firstPath"].as_u64().map(|i| i as usize);
    Some(list.windows(2).filter(same).filter_map(first).collect())
}

/// `None`: nothing to change, or a proof past its budget.
fn prove<'a>(
    scope: &'a Job<'a>,
    contours: &Value,
    (paths, arcs): (&'a [Vec<Pose>], &[Vec<Arc>]),
    heights: &[[f64; 2]],
    direct: &[bool],
) -> Plan<Option<Proof<'a>>> {
    let p = scope.p;
    if paths.len() < 2 {
        return Ok(None);
    }
    let end = (0..paths.len()).rev().find(|&i| !direct[i]).unwrap_or(0);
    let [mx, my] = scope.margins();
    let top = n(p, "top").max(n(&scope.limits, "stockTop"));
    let radius = n(p, "diameter") / 2.;
    let flute = n(p, "flute");
    let reach = p["reach"].as_f64().unwrap_or(flute);
    let tolerance = field(p, "meshTolerance", n(p, "resolution"));
    let [w, d, _] = scope.size;
    let known = [top, radius, flute, reach, tolerance, w, d, mx, my];
    if end == 0
        || !known.iter().all(|v| v.is_finite())
        || radius <= GUARD
        || tolerance <= 0.
        || flute <= 0.
        || reach < flute
    {
        return Ok(None);
    }
    let mut proof = Proof {
        scope,
        paths,
        starts: starts(contours),
        stock: Removal {
            cuts: vec![],
            budget: 12_000_000,
            radius,
            flute,
            top,
            low: [-mx, -my],
            high: [w + mx, d + my],
        },
        layered: !contours["layers"].is_null(),
        heights: heights.to_vec(),
        returns: vec![],
        clearance: tolerance + GUARD,
        tolerance,
        reach,
    };
    let mut changed = false;
    let mut last = None;
    for (i, row) in paths.iter().enumerate().take(end + 1) {
        check(scope.cancelled)?;
        let first = snapped(&scope.origin, row[0]);
        if let Some(from) = last {
            if direct[i] {
                proof.stock.cut(from, first, 0.);
            } else {
                changed |= proof.transfer(i, from, first);
                if proof.stock.budget < 0 {
                    return Ok(None);
                }
            }
        }
        if i == end {
            break;
        }
        proof.stock.cut(first, first, 0.);
        let mut from = first;
        let mut turns = arcs.get(i).into_iter().flatten().peekable();
        for (j, &q) in row.iter().enumerate().skip(1) {
            let to = snapped(&scope.origin, q);
            // Nothing between an arc and its chords counts as cleared.
            let turn = turns.peek().filter(|arc| j > arc.start);
            let error = turn.map_or(0., |arc| arc.deviation + ARC_GUARD);
            proof.stock.cut(from, to, error);
            turns.next_if(|arc| arc.end == j);
            if proof.stock.budget < 0 {
                return Ok(None);
            }
            from = to;
        }
        last = Some(from);
    }
    Ok((changed || !proof.returns.is_empty()).then_some(proof))
}

// engine.js::pathDirectLink. The plan already built both ends from the rows.
fn links_of(scope: &Job, paths: &[Vec<Pose>], plan: &Value) -> Vec<bool> {
    let limits = &scope.limits;
    let inside = |z: f64| {
        limits["enabled"] != true || z >= n(limits, "bottom") - 1e-9 && z <= n(limits, "top") + 1e-9
    };
    let valid = |i: usize| {
        let before = &paths[i - 1];
        let a = snapped(&scope.origin, before[before.len() - 1]);
        let b = snapped(&scope.origin, paths[i][0]);
        !plan["pathDirectLinks"][i].is_null() && (a[2] - b[2]).abs() < 1e-9 && inside(a[2])
    };
    (0..paths.len()).map(|i| i > 0 && valid(i)).collect()
}

pub(super) fn finish(scope: &Job, mut plan: Value, arcs: &[Vec<Arc>]) -> Plan<Value> {
    let p = scope.p;
    let origin = &scope.origin;
    let paths: Vec<Vec<Pose>> =
        serde_json::from_value(plan["paths"].clone()).map_err(|_| OUTSIDE)?;
    let direct = links_of(scope, &paths, &plan);
    let local = links::planar(
        scope.model,
        p,
        origin,
        &scope.limits,
        (&paths, arcs),
        &direct,
        scope.cancelled,
    )?;
    links::record(&mut plan, &local);
    if Leads::of(p)?.is_some_and(|leads| !leads.automatic()) {
        return Ok(plan);
    }
    let points: usize = paths.iter().map(Vec::len).sum();
    if scope.limits["assumesClearedAbove"] == true || paths.len() > 10_000 || points > 100_000 {
        return Ok(plan);
    }
    let Some(proof) = prove(scope, &plan["contours"], (&paths, arcs), &local, &direct)? else {
        return Ok(plan);
    };
    check(scope.cancelled)?;
    let original = links::duration(p, origin, (&paths, arcs), &local, &direct)?;
    let mut seconds = original;
    let mut best = None;
    let mut heights = local.clone();
    if proof.heights != local {
        let trial = links::duration(p, origin, (&paths, arcs), &proof.heights, &direct)?;
        if trial < seconds - 1e-6 {
            seconds = trial;
            heights = proof.heights;
            best = Some((paths.clone(), heights.clone(), json!([])));
        }
    }
    if !proof.returns.is_empty() {
        let mut rows = paths.clone();
        for back in &proof.returns {
            let before = &paths[back.i - 1];
            let z = before[before.len() - 1][2];
            if back.span > 0. {
                let [x, y, _] = paths[back.i][0];
                rows[back.i - 1].push([x, y, z]);
            }
            heights[back.i] = [z; 2];
        }
        let trial = links::duration(p, origin, (&rows, arcs), &heights, &direct)?;
        if trial < seconds - 1e-6 {
            seconds = trial;
            let list = proof.returns.iter();
            let list: Value = list
                .map(|r| json!({"i":r.i,"span":r.span,"z":r.z}))
                .collect();
            best = Some((rows, heights, list));
        }
    }
    if let Some((rows, heights, returns)) = best {
        plan["paths"] = json!(rows);
        links::record(&mut plan, &heights);
        let stats = &mut plan["contours"]["optimization"];
        stats["levelReturns"] = returns;
        stats["transferSecondsSaved"] = json!(original - seconds);
    }
    Ok(plan)
}
