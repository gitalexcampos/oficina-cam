//! adaptive-3d-load.js::openStrips. The rectangular envelope applies only
//! when the clipped model is empty at every scheduled height.
use super::*;

#[path = "contact.rs"]
mod contact;
#[path = "transfer.rs"]
mod transfer;

type XY = [f64; 2];

#[derive(Clone, Copy)]
struct Segment {
    a: XY,
    d: XY,
    q: f64,
}

impl Segment {
    fn new(a: XY, b: XY) -> Self {
        let d = [b[0] - a[0], b[1] - a[1]];
        Self {
            a,
            d,
            q: d[0] * d[0] + d[1] * d[1],
        }
    }
    fn at(&self, t: f64) -> XY {
        [self.a[0] + t * self.d[0], self.a[1] + t * self.d[1]]
    }
    fn delta(&self, p: XY) -> XY {
        let [x, y] = [p[0] - self.a[0], p[1] - self.a[1]];
        let t = if self.q > 0. {
            ((x * self.d[0] + y * self.d[1]) / self.q).clamp(0., 1.)
        } else {
            0.
        };
        [x - self.d[0] * t, y - self.d[1] * t]
    }
}

struct Bounds {
    lo: XY,
    hi: XY,
}

impl Bounds {
    fn air(&self, p: XY, margin: f64) -> bool {
        let gap = |i: usize| (self.lo[i] - p[i]).max(p[i] - self.hi[i]).max(0.);
        length([gap(0), gap(1)]) > margin
    }

    fn strips(&self, radius: f64, pitch: f64, origin: &Origin) -> Checked<Vec<XY>> {
        let along = usize::from(self.hi[0] - self.lo[0] < self.hi[1] - self.lo[1]);
        let across = 1 - along;
        let width = self.hi[across] - self.lo[across];
        let count = (width / pitch).ceil();
        if count > 20000. {
            return Err(adaptive::BUDGET.into());
        }
        let mut points = Vec::new();
        for i in 1..=count as usize {
            let offset = self.lo[across] - radius + width * i as f64 / count + 0.003;
            for j in 0..2 {
                let end = (i + j) % 2 == 0;
                let x = if end {
                    self.hi[along] + radius + 0.05
                } else {
                    self.lo[along] - radius - 0.05
                };
                let mut point = [offset; 2];
                point[along] = x;
                for (v, o) in point.iter_mut().zip(origin.position) {
                    let t = (*v - o) * 1000.;
                    let low = t.floor();
                    let rounded = if t - low >= 0.5 { low + 1. } else { low };
                    *v = o + rounded / 1000.;
                }
                points.push(point);
            }
        }
        if points.is_empty() || !self.air(points[0], radius + 0.046) {
            return Err(OUTSIDE.into());
        }
        Ok(points)
    }
}

pub(super) struct OpenLevels {
    pub(super) h: f64,
    pub(super) pad: f64,
    pub(super) target: f64,
    pub(super) layers: Vec<(f64, bool)>,
}

impl OpenLevels {
    pub(super) fn run(
        &self,
        model: &Value,
        p: &Value,
        origin: &Origin,
        limits: &Value,
        data: &mut Value,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Paths> {
        if !(p["areaMode"].is_null() || p["areaMode"] == "stock")
            || p.get("adaptiveStrategy").is_some()
            || p["adaptiveMotion"] == "hybrid"
            || p["adaptiveHybrid"] == true
            || limits["assumesClearedAbove"] == true
        {
            return Err(OUTSIDE.into());
        }
        let [w, d, depth] = size(model)?;
        let [mx, my] = margins(p);
        let bounds = Bounds {
            lo: [-mx, -my],
            hi: [w + mx, d + my],
        };
        let (radius, radial) = (number(&p["diameter"]) / 2., number(&p["adaptiveLoad"]));
        let tiles = |i: usize| ((bounds.hi[i] - bounds.lo[i]) * 8. / radius).ceil() + 20.;
        if tiles(0) * tiles(1) > 6000000. || radial < 0.002 {
            return Err(adaptive::BUDGET.into());
        }
        let allowance = number(&p["allowance"]);
        let cutoff = self.target - allowance - 0.002;
        let top = number(&p["top"]);
        if top != number(&limits["stockTop"]) || -depth > cutoff + 1e-9 {
            return Err(OUTSIDE.into());
        }
        // Clearance is an exact consequence of the empty clipped section.
        // Check the source vertices, including out-of-grid triangles, and
        // the clipped height grid independently before accepting any step.
        for t in triangles(model)? {
            check(cancelled)?;
            if triangle(t)?.iter().any(|q| q[2] > cutoff + 1e-9) {
                return Err(OUTSIDE.into());
            }
        }
        if !raster::unobstructed(model, self.h, cutoff, cancelled)? {
            return Err(OUTSIDE.into());
        }
        let mut rejected = 0;
        let mut envelope = None;
        for factor in [0.94, 0.8] {
            let row = bounds.strips(radius, radial * factor, origin)?;
            if let Some(lines) = contact::verify(&bounds, &row, radius, radial, cancelled)? {
                envelope = Some((row, lines));
                break;
            }
            rejected += 1;
        }
        let (row, lines) = envelope.ok_or(OUTSIDE)?;
        let count = self.layers.iter().filter(|(_, main)| *main).count();
        if count * row.len() > 350000 || (rejected > 0 && count > 1) {
            return Err(OUTSIDE.into());
        }
        let mut grid =
            transfer::Transfer::new(&bounds, self.h, self.pad, &lines, radius, top, cancelled)?;
        let (safe, oz) = (number(&p["safe"]), origin.position[2]);
        let up = |v: f64| oz + ((v - oz) * 1000. - 1e-8).ceil() / 1000.;
        let continuous = p["adaptiveMotion"] == "continuous";
        let floor = if continuous {
            up(top.max(allowance) + 0.5)
        } else {
            f64::NEG_INFINITY
        };
        let mut paths = Vec::new();
        let mut levels = Vec::new();
        let mut entries = Vec::new();
        let mut retracts = Vec::new();
        let mut prior: Option<f64> = None;
        let mut verified = 0.;
        // All main layers start with identical stock and identical edges.
        // Reusing the same certified axes proves the upper stock is clear.
        // Fine layers inherit a complete ledger from the deeper sweep.
        for &(z, main) in &self.layers {
            check(cancelled)?;
            let start = paths.len();
            let mut removed = 0.;
            if main {
                let entry = z.max(safe.min((z + 0.5).max(floor)));
                let mut retract = safe;
                if let Some(old) = prior {
                    if entry < safe {
                        let highest = grid.highest(row[row.len() - 1], row[0], radius);
                        let required = up(old.max(entry).max(highest + 0.5).max(if continuous {
                            top + 0.5
                        } else {
                            f64::NEG_INFINITY
                        }));
                        if required.is_finite() && required < safe - 0.001 {
                            retract = required;
                        }
                    }
                }
                entries.push(entry);
                retracts.push(retract);
                prior = Some(z);
                for line in &lines {
                    verified += length(line.d);
                }
                removed = grid.sweep(&lines, radius, z, cancelled)?;
                paths.push(row.iter().map(|&[x, y]| [x, y, z]).collect());
            }
            levels.push(json!({"z":z,"kind":if main{"main"}else{"fine"},"removedVolume":removed,
                "loops":usize::from(main),"entries":0,"unresolved":0,"reachableArea":grid.area,
                "remainingArea":0,"remainingBeyondTolerance":0,"pathStart":start,"pathEnd":paths.len(),
                "pathCount":paths.len()-start}));
        }
        let feed = number(&p["feed"]);
        data["pathControl"] = json!(if continuous { "continuous" } else { "exact" });
        data["pathEntryHeights"] = json!(entries);
        data["pathRetractHeights"] = json!(retracts);
        data["pathContinuations"] = json!(vec![false; count]);
        data["pathSegmentFeeds"] = json!(vec![vec![feed; row.len()]; count]);
        data["pathFeeds"] = json!(vec![feed; count]);
        data["pathRampEnds"] = json!(vec![0; count]);
        data["adaptive3d"] = json!({"strategy":"engagement","experimental":true,"spirals":count,"cuts":count*lines.len(),
            "verifiedLinks":0,"rejected":rejected,"verifiedLength":verified,"mainLayers":count,"fineLayers":0,
            "levels":levels,"loops":count,"entries":0,"resolution":self.h,"stepover":radial,
            "target":self.target,"unreachableContours":0});
        Ok(paths)
    }
}
