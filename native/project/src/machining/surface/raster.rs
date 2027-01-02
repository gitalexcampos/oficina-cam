//! engine.js::heightGrid and generateUnrestricted. Scalar fixed-resolution
//! path for stock surfaces. Preserve scan order, clipping and point limits.
use super::*;
use crate::imports::trig;
use crate::machining::area::{self, Area};
use crate::machining::holes::slope_for_angle;

#[path = "order.rs"]
mod order;

pub(super) fn profile(p: &Value) -> [f64; 5] {
    let r = number(&p["diameter"]) / 2.;
    if p["tool"] != "tapered-ball" {
        return [r, r, 0., 0., 0.];
    }
    let angle = number(&p["taperAngle"]);
    let (sin, cos) = trig(angle * std::f64::consts::PI / 180.);
    let tangent = r * cos;
    let join = r * (1. - sin);
    // The tangent of the system differs from the one of V8 in the last bit.
    let slope = slope_for_angle(2. * angle);
    [
        tangent + (number(&p["flute"]) - join) * slope,
        r,
        tangent,
        join,
        slope,
    ]
}

fn clip(poly: &[Point], axis: usize, k: f64, above: bool) -> Vec<Point> {
    let mut out = Vec::new();
    let inside = |v| if above { v >= k } else { v <= k };
    for (i, a) in poly.iter().enumerate() {
        let b = poly[(i + 1) % poly.len()];
        if inside(a[axis]) {
            out.push(*a);
        }
        if inside(a[axis]) != inside(b[axis]) {
            let t = (k - a[axis]) / (b[axis] - a[axis]);
            out.push(std::array::from_fn(|j| a[j] + t * (b[j] - a[j])));
        }
    }
    out
}

struct Grid {
    h: f64,
    nx: usize,
    ny: usize,
    z: f64,
    cells: Vec<f64>,
    queries: usize,
}

impl Grid {
    fn new(model: &Value, h: f64, cancelled: &dyn Fn() -> bool) -> Checked<Self> {
        let [w, d, z] = size(model)?;
        let nx = (w / h).ceil() as usize;
        let ny = (d / h).ceil() as usize;
        if nx.saturating_mul(ny) > 180000 || nx == 0 || ny == 0 {
            return Err("Malha muito grande. Aumente a resolução (mm).".into());
        }
        let mut cells = vec![-z; nx * ny];
        let mut work = 0;
        for t in triangles(model)? {
            check(cancelled)?;
            let tri = triangle(t)?;
            let range = |axis: usize, n: usize| {
                let [a, b, c] = tri.map(|q| q[axis]);
                let lo = (a.min(b).min(c) / h).floor() as usize;
                let hi = (((a.max(b).max(c) / h).floor() + 1.) as usize).min(n);
                lo..hi.max(lo)
            };
            let (xs, ys) = (range(0, nx), range(1, ny));
            if xs.is_empty() || ys.is_empty() {
                continue;
            }
            work += xs.len() * ys.len();
            if work > 18000000 {
                return Err("STL muito complexo para esta resolução.".into());
            }
            if tri.iter().all(|v| v[2] == -z) {
                continue;
            }
            for y in ys {
                check(cancelled)?;
                for x in xs.clone() {
                    let a = clip(&tri, 0, x as f64 * h, true);
                    let b = clip(&a, 0, (x + 1) as f64 * h, false);
                    let c = clip(&b, 1, y as f64 * h, true);
                    let k = y * nx + x;
                    for q in clip(&c, 1, (y + 1) as f64 * h, false) {
                        cells[k] = cells[k].max(q[2]);
                    }
                }
            }
        }
        Ok(Self {
            h,
            nx,
            ny,
            z,
            cells,
            queries: 0,
        })
    }

    fn height(&mut self, x: f64, y: f64, p: &Value, tool: [f64; 5], extra: f64) -> Checked<f64> {
        let [r, tip, tangent, join, slope] = tool;
        let h = self.h;
        let range = |v: f64, n: usize| {
            let lo = ((v - r - extra) / h).floor() as usize;
            let hi = ((((v + r + extra) / h).floor() + 1.) as usize).min(n);
            lo..hi
        };
        let mut best = -self.z;
        for j in range(y, self.ny) {
            for i in range(x, self.nx) {
                self.queries += 1;
                if self.queries > 50000000 {
                    return Err(
                        "Cálculo muito grande. Aumente resolução/passo ou reduza modelo.".into(),
                    );
                }
                let gap = |k: usize, v: f64| (k as f64 * h - v).max(0.).max(v - (k + 1) as f64 * h);
                let dist = (length([gap(i, x), gap(j, y)]) - extra).max(0.);
                if dist <= r {
                    let offset = if p["tool"] == "flat" {
                        0.
                    } else if p["tool"] == "tapered-ball" && dist > tangent {
                        join + (dist - tangent) / slope
                    } else {
                        tip - (tip * tip - dist * dist).max(0.).sqrt()
                    };
                    best = best.max(self.cells[j * self.nx + i] - offset);
                }
            }
        }
        Ok(best + number(&p["allowance"]) + 0.002)
    }
}

fn band(row: Vec<Point>, limits: &Value, paths: &mut Paths) {
    if limits["enabled"] != true {
        paths.push(row);
        return;
    }
    let (lower, upper) = (number(&limits["bottom"]), number(&limits["top"]));
    let mut part = Vec::new();
    let same = |a: &Point, b: &Point| (0..3).all(|i| (a[i] - b[i]).abs() < 1e-10);
    let mut flush = |part: &mut Vec<Point>| {
        if part.len() > 1 {
            paths.push(std::mem::take(part));
        }
        part.clear();
    };
    for segment in row.windows(2) {
        let (a, b) = (segment[0], segment[1]);
        let dz = b[2] - a[2];
        let (mut lo, mut hi) = (0., 1.);
        if dz.abs() < 1e-14 {
            if a[2] < lower || a[2] > upper {
                flush(&mut part);
                continue;
            }
        } else {
            let (u, v) = ((lower - a[2]) / dz, (upper - a[2]) / dz);
            lo = u.min(v).max(0.);
            hi = u.max(v).min(1.);
        }
        if hi - lo <= 1e-12 {
            flush(&mut part);
            continue;
        }
        let at = |t: f64| {
            std::array::from_fn(|k| {
                let v = a[k] + t * (b[k] - a[k]);
                if k == 2 {
                    v.min(upper).max(lower)
                } else {
                    v
                }
            })
        };
        let (start, end) = (at(lo), at(hi));
        if !part.last().is_some_and(|q| same(q, &start)) {
            flush(&mut part);
            part.push(start);
        }
        if !part.last().is_some_and(|q| same(q, &end)) {
            part.push(end);
        }
        if hi < 1. - 1e-12 {
            flush(&mut part);
        }
    }
    flush(&mut part);
}

pub(in crate::machining) fn compact(paths: &mut Paths, origin: &Origin) -> usize {
    let mut removed = 0;
    for row in paths {
        if row.len() < 3 {
            continue;
        }
        let mut points: Vec<Point> = Vec::new();
        for q in std::mem::take(row) {
            let c = origin.to_work(q).map(|v| (round3(v) * 1000.).round());
            while points.len() >= 2 {
                let a = points[points.len() - 2];
                let b = points[points.len() - 1];
                let u: Point = std::array::from_fn(|i| b[i] - a[i]);
                let v: Point = std::array::from_fn(|i| c[i] - b[i]);
                if u[0] * v[1] != u[1] * v[0]
                    || u[0] * v[2] != u[2] * v[0]
                    || u[1] * v[2] != u[2] * v[1]
                    || (0..3).fold(0., |s, i| s + u[i] * v[i]) < 0.
                {
                    break;
                }
                points.pop();
                row.pop();
                removed += 1;
            }
            points.push(c);
            row.push(q);
        }
    }
    removed
}

struct Frame {
    along: [f64; 2],
    cross: [f64; 2],
    lo: [f64; 2],
    hi: [f64; 2],
}

impl Frame {
    fn bounds(&self) -> [f64; 4] {
        let (mut u, mut v) = (
            [f64::INFINITY, f64::NEG_INFINITY],
            [f64::INFINITY, f64::NEG_INFINITY],
        );
        for x in [self.lo[0], self.hi[0]] {
            for y in [self.lo[1], self.hi[1]] {
                for (axis, b) in [(self.along, &mut u), (self.cross, &mut v)] {
                    let d = x * axis[0] + y * axis[1];
                    b[0] = b[0].min(d);
                    b[1] = b[1].max(d);
                }
            }
        }
        [u[0], u[1], v[0], v[1]]
    }

    fn interval(&self, v: f64) -> Option<[f64; 2]> {
        let (mut lo, mut hi) = (f64::NEG_INFINITY, f64::INFINITY);
        for axis in 0..2 {
            let offset = self.cross[axis] * v;
            let slope = self.along[axis];
            let a = (self.lo[axis] - offset) / slope;
            let b = (self.hi[axis] - offset) / slope;
            lo = lo.max(a.min(b));
            hi = hi.min(a.max(b));
        }
        (lo.is_finite() && hi.is_finite() && hi > lo + 1e-9).then_some([lo, hi])
    }
}

// surface-resolution.js checks the row budget before requesting the first
// contact. This identifies two refusals only. An in-budget request needs the
// whole certificate of rough.rs and must never use Grid.
pub(super) fn rough_refusal(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> &'static str {
    const RANGE: &str = "Quantidade de faixas ou alturas fora do intervalo numérico. Verifique o passo lateral e a camada.";
    const BUDGET: &str = "Percurso excede 350 mil pontos. Aumente o passo lateral ou a camada.";
    const SAFE: f64 = 9_007_199_254_740_991.;
    if p["operation"] != "rough"
        || p["areaMode"] != "stock"
        || !matches!(p["tool"].as_str(), Some("flat" | "ball" | "tapered-ball"))
    {
        return OUTSIDE;
    }
    let Ok(dims) = size(model) else {
        return OUTSIDE;
    };
    let along_x = (p["direction"] == "x") != matches!(origin.axis_x, "y+" | "y-");
    let cross = usize::from(along_x);
    let rows = ((dims[cross] + 2. * margins(p)[cross]) / number(&p["step"])).ceil();
    let levels =
        ((number(&limits["stockTop"]) - number(&limits["bottom"])) / number(&p["depth"])).ceil();
    let pairs = (rows + 1.) * levels;
    let reason = if !(0.0..=SAFE).contains(&rows)
        || !(1.0..=SAFE).contains(&levels)
        || !(1.0..=SAFE).contains(&pairs)
    {
        RANGE
    } else if pairs > 175_000. {
        BUDGET
    } else {
        return OUTSIDE;
    };
    let Ok(faces) = triangles(model) else {
        return OUTSIDE;
    };
    for face in faces {
        if cancelled() {
            return "cancelled";
        }
        if triangle(face).is_err() {
            return OUTSIDE;
        }
    }
    reason
}

/// parallel-frame.js. Directions of the passes and across them, in model XY.
/// Roughing keeps the two directions of its `direction` field.
pub(super) fn scan(p: &Value, origin: &Origin) -> [[f64; 2]; 2] {
    let angle = if p["operation"] == "rough" || p.get("parallelAngle").is_none() {
        if p["direction"] == "y" {
            90.
        } else {
            0.
        }
    } else {
        ((number(&p["parallelAngle"]) % 360.) + 360.) % 360.
    };
    let quadrant = (angle / 90.).round();
    let (s, c) = if (angle - quadrant * 90.).abs() < 1e-12 {
        [(0., 1.), (1., 0.), (0., -1.), (-1., 0.), (0., 1.)][quadrant as usize]
    } else {
        trig(angle * std::f64::consts::PI / 180.)
    };
    let [x, y, _] = origin.axes;
    [
        [c * x[0] + s * y[0], c * x[1] + s * y[1]],
        [-s * x[0] + c * y[0], -s * x[1] + c * y[1]],
    ]
}

pub(super) fn calculate(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<(Paths, Option<Area>)> {
    if p["meshMode"] == "adaptive" {
        return Err(rough_refusal(model, p, origin, limits, cancelled).into());
    }
    if p["parallelMultiLayer"] == true
        || !matches!(p["tool"].as_str(), Some("flat" | "ball" | "tapered-ball"))
    {
        return Err(OUTSIDE.into());
    }
    let tool = profile(p);
    let options = area::Options {
        cutter: tool[0],
        ..Default::default()
    };
    let area = area::build(model, p, &options, cancelled)?.map(|built| built.area);
    let [w, d, _] = size(model)?;
    let rough = p["operation"] == "rough";
    let [mx, my] = margins(p);
    let (step, depth, h) = (
        number(&p["step"]),
        number(&p["depth"]),
        number(&p["resolution"]),
    );
    let ds = step.min(h);
    let mut grid = Grid::new(model, h, cancelled)?;
    let [along, cross] = scan(p, origin);
    let frame = Frame {
        along,
        cross,
        lo: [-mx, -my],
        hi: [w + mx, d + my],
    };
    let along_x = frame.along[0] != 0.;
    let oblique = along_x && frame.along[1] != 0.;
    let [along, across, ma, mc] = if along_x {
        [w, d, mx, my]
    } else {
        [d, w, my, mx]
    };
    let [u0, u1, v0, v1] = frame.bounds();
    let (width, height) = if oblique {
        (u1 - u0, v1 - v0)
    } else {
        (along + 2. * ma, across + 2. * mc)
    };
    let rows = (height / step).ceil();
    let cols = (width / ds).ceil();
    let (top, bottom) = (number(&limits["stockTop"]), number(&limits["bottom"]));
    let levels = if rough {
        ((top - bottom) / depth).ceil()
    } else {
        1.
    };
    if (rows + 1.) * (cols + 1.) * levels > 350000. {
        return Err("Percurso excede 350 mil pontos. Aumente passo ou profundidade.".into());
    }
    let mut surfaces = Vec::new();
    for row in 0..=rows as usize {
        check(cancelled)?;
        let cross = (if oblique { v0 } else { -mc }) + height * row as f64 / rows.max(1.);
        let Some([lo, hi]) = (if oblique {
            frame.interval(cross)
        } else {
            Some([-ma, along + ma])
        }) else {
            continue;
        };
        if hi - lo < 1e-9 {
            continue;
        }
        let count = ((hi - lo) / ds).ceil().max(1.);
        let mut line = Vec::new();
        for col in 0..=count as usize {
            if col % 128 == 0 {
                check(cancelled)?;
            }
            let u = lo + (hi - lo) * col as f64 / count;
            let [x, y] = if oblique {
                std::array::from_fn(|i| u * frame.along[i] + cross * frame.cross[i])
            } else if along_x {
                [u, cross]
            } else {
                [cross, u]
            };
            line.push([x, y, grid.height(x, y, p, tool, ds)?]);
        }
        if row % 2 == 1 {
            line.reverse();
        }
        surfaces.push(line);
    }
    let mut paths = Vec::new();
    for level in 1..=levels as usize {
        let z = bottom.max(top - level as f64 * depth);
        for row in &surfaces {
            check(cancelled)?;
            let points = row
                .iter()
                .map(|&[x, y, v]| [x, y, if rough { z.max(v) } else { v }])
                .collect();
            band(points, limits, &mut paths);
        }
    }
    if paths.is_empty() {
        return Err("Nenhum percurso dentro dos limites de usinagem. Ajuste as alturas, a ferramenta ou o sobremetal.".into());
    }
    if paths.iter().map(Vec::len).sum::<usize>() > 350000 {
        return Err(
            "Percurso excede 350 mil pontos após limitar alturas. Aumente passo ou profundidade."
                .into(),
        );
    }
    if let Some(area) = &area {
        paths = area.restrict(&paths, false, cancelled)?;
    }
    if !rough {
        order::arrange(&mut paths, cancelled)?;
    }
    data["motionOptimization"] = json!({"linearPointsRemoved":compact(&mut paths,origin)});
    if limits["assumesClearedAbove"] == true {
        data["stockEnvelope"] =
            json!({"cells":grid.cells,"nx":grid.nx,"ny":grid.ny,"h":h,"z":grid.z});
    }
    Ok((paths, area))
}

// Only the unmodified heightGrid cells, without a cutter or motion query.
pub(in crate::machining) fn model_cells(
    model: &Value,
    h: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<(usize, usize, Vec<f64>)> {
    let grid = Grid::new(model, h, cancelled)?;
    Ok((grid.nx, grid.ny, grid.cells))
}

pub(super) fn unobstructed(
    model: &Value,
    h: f64,
    cutoff: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<bool> {
    let grid = Grid::new(model, h, cancelled)?;
    Ok(grid.cells.iter().all(|z| *z <= cutoff + 1e-9))
}
