//! Conventional closed contours on a verified three-sided floor.
//! Two main layers, no fixture, rest machining, open edge entry or fine pass.
//! Fail closed whenever any stage would need a different branch.
use super::corridor::{Budget, Corridor};
use super::selection::Selection;
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::atan2;
use std::f64::consts::{PI, SQRT_2, TAU};

#[path = "floor_arcs.rs"]
mod arcs;
#[path = "floor_corners.rs"]
mod corners;
#[path = "floor_refine.rs"]
mod refine;
#[path = "floor_stock.rs"]
mod stock;

type XY = [f64; 2];
fn xy(p: Point) -> XY {
    [p[0], p[1]]
}
fn at([x, y]: XY, z: f64) -> Point {
    [x, y, z]
}
fn sub(a: XY, b: XY) -> XY {
    [a[0] - b[0], a[1] - b[1]]
}
fn mix(a: XY, b: XY, t: f64) -> XY {
    std::array::from_fn(|i| a[i] + t * (b[i] - a[i]))
}
fn dot(a: XY, b: XY) -> f64 {
    a[0] * b[0] + a[1] * b[1]
}
fn cross(a: XY, b: XY) -> f64 {
    a[0] * b[1] - a[1] * b[0]
}
fn dist(a: XY, b: XY) -> f64 {
    length(sub(a, b))
}
fn gap(p: XY, a: XY, b: XY) -> f64 {
    let u = sub(b, a);
    let v = sub(p, a);
    let q = dot(u, u);
    let t = if q > 0. {
        (dot(v, u) / q).clamp(0., 1.)
    } else {
        0.
    };
    length([v[0] - t * u[0], v[1] - t * u[1]])
}

#[derive(Default)]
struct Stats {
    projected: usize,
    divisions: usize,
    simplified: usize,
    error: f64,
    corners: usize,
    max_deviation: f64,
    reduced: usize,
    factor: f64,
    lift_distance: f64,
    lifts: usize,
}

struct Level<'a> {
    g: &'a Grid,
    sel: &'a Selection,
    shape: Corridor,
    budget: &'a mut Budget,
    stats: &'a mut Stats,
    origin: &'a Origin,
    cancelled: &'a dyn Fn() -> bool,
    z: f64,
    r: f64,
    allowance: f64,
    orbit: f64,
    load: f64,
    tol: f64,
    feed: f64,
    stock: stock::Stock<'a>,
    #[cfg(feature = "geometry-review")]
    trace: Vec<Vec<f64>>,
}

impl Level<'_> {
    fn round(&self, q: XY) -> XY {
        xy(self
            .origin
            .from_work(self.origin.to_work(at(q, self.z)).map(round3)))
    }

    fn point(&mut self, q: XY) -> Checked<(f64, XY)> {
        let hit = self.shape.query(q, None, self.budget, self.cancelled)?;
        #[cfg(feature = "geometry-review")]
        self.trace.push(q.to_vec());
        Ok(hit)
    }

    fn segment(&mut self, a: XY, b: XY) -> Checked<f64> {
        let hit = self.shape.query(a, Some(b), self.budget, self.cancelled)?.0;
        #[cfg(feature = "geometry-review")]
        self.trace.push(vec![a[0], a[1], b[0], b[1]]);
        Ok(hit)
    }

    fn safe(&mut self, a: XY, b: XY, extra: f64) -> Checked<bool> {
        let need = self.r + self.allowance + 0.004 + extra;
        if self.segment(a, b)? < need || self.shape.margin(a)?.min(self.shape.margin(b)?) < need {
            return Ok(false);
        }
        #[cfg(feature = "geometry-review")]
        self.trace.push(vec![a[0], a[1], b[0], b[1], extra]);
        self.sel
            .safe(self.g, a, b, self.r, self.allowance, extra, self.cancelled)
    }

    fn certify(&mut self, row: &[XY], extra: f64, round: bool) -> Checked<()> {
        for w in row.windows(2) {
            let q = |p| if round { self.round(p) } else { p };
            if !self.safe(q(w[0]), q(w[1]), extra)? {
                return Err(OUTSIDE.into());
            }
        }
        Ok(())
    }

    fn clearance(&mut self, p: XY) -> Checked<f64> {
        Ok(self
            .point(p)?
            .0
            .min(self.sel.room(self.g, p)?)
            .min(self.shape.margin(p)?))
    }

    fn gain(&mut self, p: XY) -> Checked<bool> {
        if self.stock.cleared(p) {
            return Ok(false);
        }
        Ok(self.point(p)?.0 > 1e-8)
    }

    fn witness(&mut self, row: &[XY]) -> Checked<()> {
        for (i, &b) in row.iter().enumerate() {
            let a = row[i.saturating_sub(1)];
            let parts = (dist(a, b) / self.g.h.min(self.r / 2.)).ceil().max(1.);
            if parts > 4096. {
                return Err(OUTSIDE.into());
            }
            for j in usize::from(i != 0)..=parts as usize {
                check(self.cancelled)?;
                let p = mix(a, b, j as f64 / parts);
                if self.gain(p)? {
                    return Ok(());
                }
                let (d, near) = self.point(p)?;
                if d > 0.
                    && self.gain(std::array::from_fn(|i| {
                        p[i] + (near[i] - p[i]) * (self.r - 0.004) / d
                    }))?
                {
                    return Ok(());
                }
                for k in 0..8 {
                    let (s, c) = trig(k as f64 * PI / 4.);
                    if self.gain([p[0] + (self.r - 0.004) * c, p[1] + (self.r - 0.004) * s])? {
                        return Ok(());
                    }
                }
            }
        }
        Err(OUTSIDE.into())
    }

    fn pilot(&mut self, seed: XY, top: f64, angle: f64) -> Checked<Vec<Point>> {
        let min = self.r + self.orbit + self.allowance + 0.008;
        if self.clearance(seed)? < min {
            return Err(OUTSIDE.into());
        }
        let steps = (PI / (1. - self.tol * 0.5 / self.orbit).max(-1.).acos())
            .ceil()
            .max(32.);
        let turns = ((top - self.z) / (TAU * self.orbit * (angle * PI / 180.).tan()))
            .ceil()
            .max(1.);
        if !((turns + 1.) * steps <= 4096. && top > self.z) {
            return Err(OUTSIDE.into());
        }
        let segments = (steps * turns) as usize;
        let mut row = Vec::new();
        for i in 0..=segments + steps as usize {
            check(self.cancelled)?;
            let (s, c) = trig(-((i % steps as usize) as f64) * TAU / steps);
            let z = if i <= segments {
                top + (self.z - top) * i as f64 / segments as f64
            } else {
                self.z
            };
            row.push([seed[0] + self.orbit * c, seed[1] + self.orbit * s, z]);
        }
        self.stock.disk(
            seed,
            self.r + self.orbit * trig(PI / steps).1 - 0.004 - 0.025,
        )?;
        Ok(row)
    }

    fn entry(&mut self, row: &mut Vec<XY>, anchor: XY) -> Checked<()> {
        let unique = row.len() - 1;
        let count = unique.min(100);
        let mut best = f64::INFINITY;
        let mut choice = None;
        let max = (2. * self.r).max(3. * self.load + self.g.h * SQRT_2);
        for i in 0..count {
            let n = i * unique / count;
            let d = dist(row[n], anchor);
            if d <= max && d < best && self.safe(anchor, row[n], 0.)? {
                choice = Some(n);
                best = d;
            }
        }
        row.pop();
        row.rotate_left(choice.ok_or(OUTSIDE)?);
        row.push(row[0]);
        if best > 1e-9 {
            row.insert(0, anchor);
        } else {
            row[0] = anchor;
        }
        Ok(())
    }
}

#[derive(Default)]
struct Cut {
    points: Vec<XY>,
    feeds: Vec<f64>,
    lifts: Vec<Value>,
    arcs: Vec<Value>,
}

impl Level<'_> {
    fn finish(&mut self, points: Vec<XY>, out: &mut Cut) -> Checked<()> {
        let points = self.stock.compact(&points, self.r)?;
        let (row, feeds) = self.corners(&points)?;
        let mut blocked = vec![false; row.len()];
        let base = out.points.len().saturating_sub(1);
        for (i, w) in row.windows(2).enumerate() {
            let a = self.round(w[0]);
            let b = self.round(w[1]);
            let d = dist(a, b);
            if d >= 0.001 && self.safe(a, b, 0.)? && self.stock.air(a, b, self.r)? {
                blocked[i + 1] = true;
                self.stats.lifts += 1;
                self.stats.lift_distance += d;
                out.lifts.push(
                    json!({"start":base+i,"end":base+i+1,"from":at(a,self.z),"to":at(b,self.z),
                    "z":self.z+0.3,"diameter":2.*self.r,"allowance":self.allowance}),
                );
            }
        }
        self.arcs(&row, &feeds, &blocked, base, &mut out.arcs)?;
        for i in 1..row.len() {
            if blocked[i] {
                continue;
            }
            if feeds[i] < self.feed - 1e-9 {
                self.stats.reduced += 1;
                self.stats.factor = self.stats.factor.min(feeds[i] / self.feed);
            }
            self.stock
                .sweep(row[i - 1], row[i], self.r - 0.004 - 0.025)?;
        }
        let skip = usize::from(!out.points.is_empty());
        out.points.extend_from_slice(&row[skip..]);
        out.feeds.extend_from_slice(&feeds[skip..]);
        Ok(())
    }
}

pub(in super::super) fn run(
    model: &Value,
    p: &Value,
    origin: &Origin,
    schedule: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let g = Grid::new(model, p, cancelled)?;
    let sel = Selection::new(&g, model, p, cancelled)?;
    let faces = triangles(model)?;
    let limits = &schedule["limits"];
    let levels = schedule["levels"].as_array().ok_or(OUTSIDE)?;
    let [w, d, depth] = size(model)?;
    let r = number(&p["diameter"]) / 2.;
    let allowance = number(&p["allowance"]);
    let orbit = number(&p["adaptiveHelixDiameter"]) / 2.;
    let load = number(&p["adaptiveLoad"]);
    let tol = field(p, "meshTolerance", 0.1);
    let feed = number(&p["feed"]);
    let top = number(&limits["stockTop"]);
    let safe = number(&p["safe"]);
    let plunge = number(&p["plunge"]);
    let target = number(&schedule["levels"][1]["z"]);
    let above = limits["assumesClearedAbove"] == true;
    let [mx, my] = margins(p);
    if levels.len() != 2
        || faces.len() > 256
        || !(above || mx > 0. && my > 0.)
        || sel.bounds[1][0] >= w
        || sel.bounds[1][1] >= d
        || number(&p["flute"]) < number(&p["top"]) - target + 0.004
        || p["tool"] != "flat"
        || p["meshMode"] != "adaptive"
        || p["areaMode"] != "faces"
        || p["adaptiveEngagement"] == true
        || p["adaptiveFineStep"] != 0
        || p["restMachining"] == true
        || p.get("leads").is_some()
        || p.get("cadFaces").is_some()
        || p.get("assemblyIds").is_some()
        || model.get("dxf").is_some()
        || number(&p["shankDiameter"]) > 2. * r
        || !(r >= 0.05 && r / g.h <= 16. && g.h >= 0.02)
        || !(plunge > 0.
            && feed > plunge
            && safe > top + 0.5
            && orbit > 0.
            && tol >= 0.005
            && load > 0.)
        || target < sel.bottom + allowance + 0.002 - 1e-9
    {
        return Err(OUTSIDE.into());
    }
    let mut heights = g.initial(model, p, limits, cancelled)?;
    let volume = |heights: &[f64]| {
        let mut total = 0.;
        for (k, &value) in heights.iter().enumerate() {
            if g.selected[k] != 0 {
                let floor = target.max(g.model[k] + allowance + 0.002);
                total += (value - floor).max(0.) * g.h * g.h;
            }
        }
        total
    };
    let initial = volume(&heights);
    let mut stats = Stats {
        factor: 1.,
        ..Default::default()
    };
    let mut budget = Budget::default();
    let mut paths: Paths = Vec::new();
    let mut entries = Vec::new();
    let mut retracts = Vec::new();
    let mut ramps = Vec::new();
    let mut feeds = Vec::new();
    let mut arcs = Vec::new();
    let mut lifts = Vec::new();
    let mut layers = Vec::new();
    #[cfg(feature = "geometry-review")]
    let mut traces = Vec::new();
    let mut previous = None;
    let diag = g.h * SQRT_2 / 2.;
    let threshold = r + allowance + diag + 0.004;
    let min = r + allowance + 2. * diag + 0.006;
    let oz = origin.position[2];
    let round_up = |v: f64| oz + ((v - oz) * 1000. - 1e-8).ceil() / 1000.;
    let mut shortest = f64::INFINITY;
    let mut longest = 0_f64;
    for item in levels {
        check(cancelled)?;
        let z = number(&item["z"]);
        let shape = Corridor::new(
            faces,
            sel.bounds,
            sel.bottom,
            z - allowance - 0.002,
            &mut budget,
            cancelled,
        )?;
        let stock = stock::Stock::new(&g, &mut heights, z, cancelled);
        let mut level = Level {
            g: &g,
            sel: &sel,
            shape,
            budget: &mut budget,
            stats: &mut stats,
            origin,
            cancelled,
            z,
            r,
            allowance,
            orbit,
            load,
            tol,
            feed,
            stock,
            #[cfg(feature = "geometry-review")]
            trace: Vec::new(),
        };
        let mask: Vec<_> = g
            .selected
            .iter()
            .enumerate()
            .map(|(k, &v)| v & u8::from(g.model[k] + allowance + 0.002 <= z + 1e-8))
            .collect();
        let distances = rectangle_field(&mask, g.nx, g.ny, g.h, cancelled)?;
        let mut peak = 0.;
        let mut seed = [0.; 2];
        for (i, &v) in distances.iter().enumerate() {
            if v >= threshold && v > peak {
                peak = v;
                seed = g.center(i);
            }
        }
        let start = peak - orbit * 0.75;
        if !(start > min + 0.001 && start - load <= min + 0.001) {
            return Err(OUTSIDE.into());
        }
        let component = |q| g.index(q).is_some_and(|k| distances[k] >= threshold);
        let mut cut = Cut::default();
        let begin = paths.len();
        for (index, offset) in [start, min].into_iter().enumerate() {
            let raw = front::trace(&g, &distances, offset, cancelled)?;
            if raw.len() > 2048 || !component(raw[0]) {
                return Err(OUTSIDE.into());
            }
            let mut row = level.smooth(&raw)?;
            if level.refined(&raw, offset - min + r + allowance + tol * 0.5 + 0.004)? {
                return Err(OUTSIDE.into());
            }
            level.certify(&row, 0., false)?;
            level.witness(&row)?;
            let anchor = if index == 0 {
                // Only a strictly descending pair is supported. Older anchors
                // are all above this layer and cannot replace a pilot.
                let n = row.len() - 1;
                for i in 0..n.min(100) {
                    if level.stock.clear(row[i * n / n.min(100)], r + 0.004)? {
                        return Err(OUTSIDE.into());
                    }
                }
                if level.clearance(seed)? < r + orbit + allowance + 0.008
                    || !row
                        .iter()
                        .any(|&q| dist(q, seed) <= (2. * r).max(3. * load + 2. * diag))
                {
                    return Err(OUTSIDE.into());
                }
                let mut entry = top;
                let mut retract = safe;
                if let Some((prior, prior_z)) = previous {
                    if prior != seed || prior_z <= z + 1e-8 {
                        return Err(OUTSIDE.into());
                    }
                    entry = top.min(z.max(prior_z + 0.004));
                    let old = *paths.last().and_then(|v| v.last()).ok_or(OUTSIDE)?;
                    let first = [seed[0] + orbit, seed[1]];
                    let highest = level.stock.highest(xy(old), first, r + 0.004)?;
                    retract = round_up(old[2].max(entry + 0.5).max(highest + 0.5));
                    if !retract.is_finite() || retract >= safe - 0.001 {
                        return Err(OUTSIDE.into());
                    }
                }
                let pilot = level.pilot(seed, entry, number(&p["adaptiveRampAngle"]))?;
                let anchor = xy(*pilot.last().ok_or(OUTSIDE)?);
                let steps = (PI / (1. - tol * 0.5 / orbit).max(-1.).acos())
                    .ceil()
                    .max(32.) as usize;
                ramps.extend([pilot.len() - steps - 1, 0]);
                entries.extend([entry + 0.5, z + 0.5]);
                retracts.extend([retract, safe]);
                feeds.push(vec![plunge; pilot.len()]);
                paths.push(pilot);
                previous = Some((seed, z));
                anchor
            } else {
                let q = *cut.points.last().ok_or(OUTSIDE)?;
                if !component(q) {
                    return Err(OUTSIDE.into());
                }
                q
            };
            level.entry(&mut row, anchor)?;
            level.finish(row, &mut cut)?;
        }
        for pair in cut.points.windows(2) {
            let span = dist(pair[0], pair[1]);
            if span > 1e-8 {
                shortest = shortest.min(span);
                longest = longest.max(span);
            }
        }
        paths.push(cut.points.into_iter().map(|p| at(p, z)).collect());
        feeds.push(cut.feeds);
        arcs.extend([vec![], cut.arcs]);
        lifts.extend([vec![], cut.lifts]);
        #[cfg(feature = "geometry-review")]
        traces.push(level.trace);
        layers.push(
            json!({"z":z,"kind":"main","pathStart":begin,"pathEnd":paths.len(),"pathCount":2,
            "loops":2,"entries":1,"removedVolume":level.stock.removed}),
        );
    }
    check(cancelled)?;
    let residual = volume(&heights);
    let (nx, ny, cells) = raster::model_cells(model, g.h, cancelled)?;
    let mut raw = Vec::new();
    for y in 0..ny {
        check(cancelled)?;
        for x in 0..nx {
            let k = g
                .index([(x as f64 + 0.5) * g.h, (y as f64 + 0.5) * g.h])
                .ok_or(OUTSIDE)?;
            raw.push(g.selected[k]);
        }
    }
    let geometry = json!({"kind":"triangle-projection-bvh","sourceTriangles":faces.len(),"levelsBuilt":levels.len(),
        "levelCacheHits":0,"queries":budget.queries,"segmentQueries":budget.segments,"primitiveChecks":budget.checks,
        "indexNodes":budget.nodes,"indexLeaves":budget.leaves,"activePrimitives":budget.active});
    let mesh = json!({"mode":"adaptive","tolerance":tol,"method":"exact-boundary-contours","coarseResolution":g.h,
        "projectedPoints":stats.projected,"subdivisions":stats.divisions,"simplifiedPoints":stats.simplified,
        "refinedContours":0,"unrefinedContours":4,"emittedRefinedContours":0,"emittedFallbackContours":4,
        "minSegmentLength":shortest,"maxSegmentLength":longest,"testedChordError":stats.error,"geometry":geometry,
        "limitations":["coarse-region-discovery","selection-grid"]});
    let links = json!({"localRetracts":1,"fullRetracts":0,"connectedContours":2,"orderedContours":4,
        "savedVerticalDistance":2.*(safe-retracts[2]),"microLifts":stats.lifts,"microLiftDistance":stats.lift_distance,
        "microTransferLifts":0});
    let corners = json!({"smoothedCorners":stats.corners,"blockedCorners":0,"reducedSegments":stats.reduced,
        "minimumFeedFactor":stats.factor,"maxDeviation":stats.max_deviation});
    let adaptive = json!({"strategy":"contour","links":links,"corners":corners,"mainLayers":layers.len(),"fineLayers":0,
        "levels":layers,"loops":4,"entries":2,"resolution":g.h,"initialVolume":initial,"residualVolume":residual,
        "residualPercent":if initial>0.{100.*residual/initial}else{0.},"stepover":load,"target":target,"unreachableContours":0,"mesh":mesh});
    let mut result = json!({"paths":paths,"pathFeeds":[plunge,feed,plunge,feed],"pathEntryHeights":entries,
        "pathRetractHeights":retracts,"pathContinuations":[false,true,false,true],"pathRampEnds":ramps,
        "pathArcs":arcs,"pathMicroLifts":lifts,"pathSegmentFeeds":feeds,"p":p,"modelSize":size(model)?,
        "origin":crate::machining::origin_json(origin),"limits":limits,"orientation":[0,0,0],
        "area":{"mode":"faces","h":g.h,"nx":nx,"ny":ny,"mask":raw,"rawMask":raw,"selected":2},
        "adaptive3d":adaptive});
    #[cfg(feature = "geometry-review")]
    {
        result["trace"] = json!(traces);
    }
    if above {
        result["stockEnvelope"] = json!({"cells":cells,"nx":nx,"ny":ny,"h":g.h,"z":depth});
    }
    Ok(result)
}

// A comparison digest only. No reusable cutter paths leave the harness.
#[cfg(feature = "geometry-review")]
fn digest(v: &Value, hash: &mut Sha256) -> Checked<()> {
    match v {
        Value::Null => return Err(OUTSIDE.into()),
        Value::Bool(b) => hash.update(if *b { b"t" } else { b"f" }),
        Value::Number(n) => {
            let value = n.as_f64().ok_or(OUTSIDE)?;
            hash.update(b"n");
            hash.update(if value == 0. { 0_f64 } else { value }.to_le_bytes());
        }
        Value::String(s) => {
            hash.update(b"s");
            hash.update(s.as_bytes());
            hash.update([0]);
        }
        Value::Array(list) => {
            hash.update(b"[");
            for item in list {
                digest(item, hash)?;
            }
            hash.update(b"]");
        }
        Value::Object(obj) => {
            hash.update(b"{");
            let mut keys: Vec<_> = obj.keys().collect();
            keys.sort();
            for k in keys {
                hash.update(k.as_bytes());
                hash.update([0]);
                digest(&obj[k], hash)?;
            }
            hash.update(b"}");
        }
    }
    Ok(())
}

#[cfg(feature = "geometry-review")]
pub(in super::super) fn inspect(
    model: &Value,
    p: &Value,
    origin: &Origin,
    schedule: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let result = run(model, p, origin, schedule, cancelled)?;
    let mut report = json!({});
    for (k, v) in result.as_object().ok_or(OUTSIDE)? {
        let mut h = Sha256::new();
        digest(v, &mut h)?;
        report[k] = json!(format!("{:x}", h.finalize()));
    }
    report["stats"] = result["adaptive3d"].clone();
    check(cancelled)?;
    Ok(report)
}
