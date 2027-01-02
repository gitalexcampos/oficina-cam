//! adaptive-open-slot.js, 2d/open-ends.js and adaptive-open-coverage.js.
//! The conventional fast path requires a complete rectangular pair of
//! horizontal triangles. A naked edge must never be counted as an opening.
use super::*;

struct Slot {
    axis: usize,
    low: [f64; 2],
    high: [f64; 2],
    ends: Vec<(f64, f64)>,
    floor: f64,
}

fn verify(model: &Value, p: &Value, cancelled: &dyn Fn() -> bool) -> Checked<Slot> {
    let dims = size(model)?;
    if p["areaMode"] != "faces"
        || p["adaptiveEngagement"] == true
        || p["restMachining"] == true
        || p.get("cadFaces").is_some()
        || p["cylinderTrace"] == true
        || number(&p["adaptiveFineStep"]) != 0.
    {
        return Err(OUTSIDE.into());
    }
    let bad = "Clique em Selecionar faces e escolha uma região da peça.";
    let mesh = triangles(model)?;
    let faces = p["areaFaces"]
        .as_array()
        .filter(|a| !a.is_empty())
        .ok_or(bad)?;
    let mut ids = Vec::new();
    let mut region = Vec::new();
    for face in faces {
        let id = face
            .as_f64()
            .filter(|v| v.fract() == 0. && *v >= 0. && *v < mesh.len() as f64)
            .ok_or(bad)? as usize;
        if !ids.contains(&id) {
            ids.push(id);
            region.push(triangle(&mesh[id])?);
        }
        if ids.len() > 2 {
            return Err(OUTSIDE.into());
        }
    }
    let ([low, high], floor) = super::scallop::rectangle(&region)?;
    if floor >= 0. || floor < -dims[2] || (0..2).any(|i| low[i] < 0. || high[i] > dims[i]) {
        return Err(OUTSIDE.into());
    }
    let margin = margins(p);
    let axis = (0..2)
        .find(|&i| {
            margin[i] == 0.
                && (low[i] == 0. || high[i] == dims[i])
                && low[1 - i] > 1e-7
                && high[1 - i] < dims[1 - i] - 1e-7
        })
        .ok_or(OUTSIDE)?;
    let across = 1 - axis;
    let mut ends = Vec::new();
    for (edge, sign, coord) in [(0., -1., low[axis]), (dims[axis], 1., high[axis])] {
        if coord != edge {
            continue;
        }
        let (mut count, mut base, mut wall) = (0, 0., 0.);
        for (id, item) in mesh.iter().enumerate() {
            check(cancelled)?;
            let tri = triangle(item)?;
            if tri.iter().any(|v| {
                v[0] < 0.
                    || v[1] < 0.
                    || v[0] > dims[0]
                    || v[1] > dims[1]
                    || v[2] > 0.
                    || v[2] < -dims[2]
            }) {
                return Err(OUTSIDE.into());
            }
            // A higher triangle must be wholly beyond a bank or the closed end.
            // Thus the original projection cannot intersect any capsule retained below.
            if tri.iter().any(|v| v[2] > floor + 1e-9)
                && !(0..2).any(|k| {
                    (k != axis || low[k] > 0.) && tri.iter().all(|v| v[k] <= low[k])
                        || (k != axis || high[k] < dims[k]) && tri.iter().all(|v| v[k] >= high[k])
                })
            {
                return Err(OUTSIDE.into());
            }
            for i in 0..3 {
                let (a, b, c) = (tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]);
                if a[axis] != edge || b[axis] != edge || a[2] != floor || b[2] != floor {
                    continue;
                }
                let (u, v) = (a[across], b[across]);
                if u == v || u.max(v) <= low[across] || u.min(v) >= high[across] {
                    continue;
                }
                if u.min(v) != low[across] || u.max(v) != high[across] {
                    return Err(OUTSIDE.into());
                }
                count += 1;
                if ids.contains(&id) && sign * (c[axis] - edge) < -1e-7 && c[2] == floor {
                    base = (v - u).signum();
                }
                if c[axis] == edge && c[2] < floor - 1e-7 {
                    wall = (v - u).signum();
                }
            }
        }
        if count != 2 || base == 0. || base != -wall {
            return Err(OUTSIDE.into());
        }
        ends.push((edge, sign));
    }
    if ends.is_empty() {
        return Err(OUTSIDE.into());
    }
    Ok(Slot {
        axis,
        low,
        high,
        ends,
        floor,
    })
}

fn covered(slot: &Slot, row: &[Point], reach: f64, allowance: f64, z: f64) -> bool {
    let (axis, cross) = (slot.axis, 1 - slot.axis);
    for &(edge, _) in &slot.ends {
        let mut gaps = vec![[slot.low[cross] + allowance, slot.high[cross] - allowance]];
        for pair in row.windows(2) {
            let (a, b) = (pair[0], pair[1]);
            if a[2] != z || b[2] != z {
                continue;
            }
            let (x, y, u, v) = (a[axis] - edge, a[cross], b[axis] - edge, b[cross]);
            if x.min(u) > reach || x.max(u) < -reach {
                continue;
            }
            let (mut left, mut right) = (f64::INFINITY, f64::NEG_INFINITY);
            for (offset, center) in [(x, y), (u, v)] {
                if offset.abs() <= reach {
                    let half = (reach * reach - offset * offset).sqrt();
                    left = left.min(center - half);
                    right = right.max(center + half);
                }
            }
            let (dx, dy) = (u - x, v - y);
            if dx != 0. {
                let scale = reach / length([dx, dy]);
                for s in [-scale, scale] {
                    let t = (dy * s - x) / dx;
                    if !(0.0..=1.).contains(&t) {
                        continue;
                    }
                    let hit = y + dx * s + dy * t;
                    left = left.min(hit);
                    right = right.max(hit);
                }
            }
            if left >= right {
                continue;
            }
            for i in (0..gaps.len()).rev() {
                let [lo, hi] = gaps[i];
                if right <= lo {
                    continue;
                }
                if left >= hi {
                    break;
                }
                match (left > lo + 1e-9, right < hi - 1e-9) {
                    (true, true) => {
                        gaps[i][1] = left;
                        gaps.insert(i + 1, [right, hi]);
                    }
                    (true, false) => gaps[i][1] = left,
                    (false, true) => gaps[i][0] = right,
                    (false, false) => {
                        gaps.remove(i);
                    }
                }
            }
            if gaps.is_empty() {
                break;
            }
        }
        if !gaps.is_empty() {
            return false;
        }
    }
    true
}

impl Slot {
    fn row(
        &self,
        p: &Value,
        origin: &Origin,
        z: f64,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Vec<Point>> {
        let (axis, cross) = (self.axis, 1 - self.axis);
        let radius = number(&p["diameter"]) / 2.;
        let allowance = number(&p["allowance"]);
        let guard = radius + allowance + 0.004;
        let inset = guard + 0.001;
        let step = number(&p["adaptiveLoad"]);
        let pitch = (step * 1000.).floor();
        let left = self.low[cross] + inset;
        let right = self.high[cross] - inset;
        let span = self.high[axis] - self.low[axis];
        if right <= left || span < 2. * inset || pitch <= 0. {
            return Err(OUTSIDE.into());
        }
        let (edge, sign) = self.ends[0];
        let point = |x, v| {
            let q = if axis == 0 { [x, v, z] } else { [v, x, z] };
            origin.from_work(origin.to_work(q).map(round3))
        };
        let first = point(edge + sign * (radius + 0.01), left);
        let far = edge - sign * (span + if self.ends.len() == 2 { 0.01 } else { -inset });
        let start = first[axis];
        let finish = point(far, left)[axis];
        let ticks = (sign * (start - finish) * 1000.).round();
        let count = (ticks / pitch).ceil();
        if !(1.0..=20000.).contains(&count) {
            return Err(OUTSIDE.into());
        }
        let mut row = vec![first];
        let mut v = left;
        for i in 1..=count as usize {
            check(cancelled)?;
            let x = start - sign * (i as f64 * pitch).min(ticks) / 1000.;
            let a = point(x, v);
            if (a[axis] - row.last().unwrap()[axis]).abs() > step + 1e-8 {
                return Err(OUTSIDE.into());
            }
            v = if v == left { right } else { left };
            row.push(a);
            row.push(point(x, v));
        }
        row.push(point(start, v));
        v = if v == left { right } else { left };
        row.push(point(start, v));
        row.push(point(finish, v));
        let pad = radius + number(&p["adaptiveHelixDiameter"]) + 0.05f64.max(radius * 0.05) + 0.001;
        let (mut low, mut high) = (self.low, self.high);
        for &(edge, sign) in &self.ends {
            if sign < 0. {
                low[axis] = edge + sign * (pad + guard);
            } else {
                high[axis] = edge + sign * (pad + guard);
            }
        }
        if row.iter().any(|q| {
            (q[2] - z).abs() > 1e-8
                || (0..2).any(|i| (q[i] - low[i]).min(high[i] - q[i]) < guard - 1e-9)
        }) || !covered(
            self,
            &row,
            radius + field(p, "meshTolerance", 0.1),
            allowance,
            z,
        ) {
            return Err(OUTSIDE.into());
        }
        Ok(row)
    }
}

/// The stock part of conventional.rs: cells of one blank, each lowered only
/// by a sweep that covers it entirely and read by every capsule touching it.
struct Stock {
    start: [f64; 2],
    count: [usize; 2],
    h: f64,
    diagonal: f64,
    cells: Vec<f64>,
}

impl Stock {
    fn new(dims: Point, margin: [f64; 2], h: f64, top: f64) -> Self {
        // A selection keeps one cell of padding around the blank.
        let start = margin.map(|m| -((m + h) / h).ceil() * h);
        let count: [usize; 2] =
            std::array::from_fn(|i| ((dims[i] + margin[i] + h - start[i]) / h).ceil() as usize + 1);
        let mut cells = vec![f64::NEG_INFINITY; count[0] * count[1]];
        for j in 1..count[1] - 1 {
            for i in 1..count[0] - 1 {
                let low = [start[0] + i as f64 * h, start[1] + j as f64 * h];
                if (0..2).all(|k| low[k] + h > -margin[k] && low[k] < dims[k] + margin[k]) {
                    cells[j * count[0] + i] = top;
                }
            }
        }
        Self {
            start,
            count,
            h,
            diagonal: h * std::f64::consts::SQRT_2 / 2.,
            cells,
        }
    }

    fn visit(&mut self, a: Point, b: Point, radius: f64, mut each: impl FnMut(f64, &mut f64)) {
        let range = |k: usize| {
            let low = ((a[k].min(b[k]) - radius - self.start[k]) / self.h).floor() as usize;
            let high = (((a[k].max(b[k]) + radius - self.start[k]) / self.h).ceil() + 1.) as usize;
            low..high.min(self.count[k])
        };
        let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
        let q = dx * dx + dy * dy;
        let (columns, rows) = (range(0), range(1));
        for j in rows {
            let v = self.start[1] + (j as f64 + 0.5) * self.h - a[1];
            for i in columns.clone() {
                let u = self.start[0] + (i as f64 + 0.5) * self.h - a[0];
                let t = if q > 0. {
                    ((u * dx + v * dy) / q).clamp(0., 1.)
                } else {
                    0.
                };
                let distance = length([u - t * dx, v - t * dy]);
                each(distance, &mut self.cells[j * self.count[0] + i]);
            }
        }
    }

    fn cut(&mut self, a: Point, b: Point, radius: f64, z: f64) {
        let diagonal = self.diagonal;
        self.visit(a, b, radius, |distance, cell| {
            if distance + diagonal <= radius {
                *cell = cell.min(z);
            }
        });
    }

    fn highest(&mut self, a: Point, b: Point, radius: f64) -> f64 {
        let reach = radius + self.diagonal;
        let mut top = f64::NEG_INFINITY;
        self.visit(a, b, radius, |distance, cell| {
            if distance <= reach {
                top = top.max(*cell);
            }
        });
        top
    }
}

pub(super) fn calculate(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    (target, h): (f64, f64),
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    let slot = verify(model, p, cancelled)?;
    if limits["assumesClearedAbove"] == true
        || target < slot.floor + number(&p["allowance"]) + 0.002 - 1e-9
        || number(&p["flute"]) < number(&p["top"]) - target + 0.004
    {
        return Err(OUTSIDE.into());
    }
    let oz = origin.position[2];
    let mut upper = number(&limits["stockTop"]);
    let mut paths = Vec::new();
    let mut entries: Vec<f64> = Vec::new();
    let mut retracts = Vec::new();
    let safe = number(&p["safe"]);
    let radius = number(&p["diameter"]) / 2.;
    // adaptive-3d.js credits a smaller disk, which leaves room for the arcs.
    let swept = (radius - 0.004 - if radius >= 0.05 { 0.025 } else { 0. }).max(0.);
    let mut stock = Stock::new(size(model)?, margins(p), h, number(&p["top"]));
    let mut last: Option<Point> = None;
    let mut count = 0;
    while upper > target + 1e-8 {
        check(cancelled)?;
        let z = oz + ((target.max(upper - number(&p["depth"])) - oz) * 1000. - 1e-8).ceil() / 1000.;
        if z >= upper - 1e-8 {
            return Err("Camada principal menor que a precisão de 0,001 mm do programa.".into());
        }
        let row = slot.row(p, origin, z, cancelled)?;
        count += row.len();
        if count > 350000 {
            return Err(OUTSIDE.into());
        }
        let entry = row[0][2].max(safe.min(z + 0.5));
        let mut retract = safe;
        if let Some(from) = last.filter(|_| entry < safe) {
            let highest = stock.highest(from, row[0], radius + 0.004);
            let needed = from[2].max(entry).max(highest + 0.5);
            let needed = oz + ((needed - oz) * 1000. - 1e-8).ceil() / 1000.;
            if needed.is_finite() && needed < safe - 0.001 {
                retract = needed;
            }
        }
        for w in row.windows(2) {
            stock.cut(w[0], w[1], swept, z);
        }
        last = row.last().copied();
        entries.push(entry);
        retracts.push(retract);
        paths.push(row);
        upper = z;
    }
    data["pathEntryHeights"] = json!(entries);
    data["pathRetractHeights"] = json!(retracts);
    data["pathFeeds"] = json!(vec![number(&p["feed"]); paths.len()]);
    data["pathRampEnds"] = json!(vec![0; paths.len()]);
    Ok(paths)
}
