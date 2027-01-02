//! Proposes separating normals and covered intervals in floating point. It
//! decides nothing: rough_proof.rs checks each one or refuses the request.
use super::plan::Tool;
use super::proof::{Evidence, Normal, Span, NORMAL, PARTS, WEIGHT};
use super::*;

const INF: f64 = f64::INFINITY;
/// Beyond the contact tolerance of the reference, in millimetres.
const RIM: f64 = 2e-9;

fn up(v: f64) -> f64 {
    (v * NORMAL as f64 + 2.).ceil() / NORMAL as f64
}

fn dot(a: Point, b: Point) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// Support of the cutter: a round tip and its outer rim.
struct Shape {
    tool: Tool,
    sphere: Option<f64>,
    rim: [f64; 2],
}

impl Shape {
    fn new(q: &Request, profile: [f64; 5]) -> Self {
        let tool = Tool::new(q.kind, profile);
        let (sphere, rim) = match q.kind {
            Kind::Flat => (None, [tool.radius + RIM, 0.]),
            Kind::Ball => (Some(tool.tip), [tool.radius + RIM, tool.radius]),
            Kind::Taper => (Some(tool.tip), [up(tool.radius) + RIM, q.flute]),
        };
        Self { tool, sphere, rim }
    }

    /// Value and gradient of the support over the normal.
    fn support(&self, [x, y, z]: Point) -> (f64, Point) {
        let m = (x * x + y * y).sqrt();
        let l = (m * m + z * z).sqrt();
        let mut best = (-INF, [0.; 3]);
        if let Some(r) = self.sphere {
            let g = if l > 0. {
                [r * x / l, r * y / l, r * (z / l - 1.)]
            } else {
                [0.; 3]
            };
            best = (r * (l - z), g);
        }
        let [r, h] = self.rim;
        let v = r * m - h * z;
        if v > best.0 {
            let g = if m > 0. {
                [r * x / m, r * y / m, -h]
            } else {
                [0., 0., -h]
            };
            best = (v, g);
        }
        best
    }
}

/// One face against the hull of some positions. Negative values separate them.
struct Pair<'a> {
    shape: &'a Shape,
    face: [Point; 3],
    hull: &'a [Point],
    guard: f64,
}

impl Pair<'_> {
    fn value(&self, n: Point) -> (f64, Point) {
        let [x, y, z] = n;
        let far = |points: &[Point], n: Point| {
            let mut best = (-INF, points[0]);
            for &q in points {
                let v = dot(n, q);
                if v > best.0 {
                    best = (v, q);
                }
            }
            best
        };
        let (v, a) = far(&self.face, [-x, -y, z]);
        let (e, b) = far(self.hull, [x, y, -z]);
        let (f, d) = self.shape.support(n);
        let g = [
            b[0] - a[0] + d[0],
            b[1] - a[1] + d[1],
            a[2] - b[2] + d[2] + self.guard,
        ];
        (v + e + f + self.guard * z, g)
    }

    /// Ellipsoid search over the box of normals, after the usual guesses.
    fn search(&self, seeds: &[Point]) -> Point {
        let mut best = ([0., 0., 1.], INF);
        let mut keep = |n: Point, v: f64| {
            let k = n[0].abs().max(n[1].abs()).max(n[2]);
            if k > 0. && v / k < best.1 {
                best = (n.map(|c| c / k), v / k);
            }
            best
        };
        for &n in seeds {
            let found = keep(n, self.value(n).0);
            if found.1 < 0. {
                return found.0;
            }
        }
        let mut c: Point = [0., 0., 0.5];
        let mut p = [[3., 0., 0.], [0., 3., 0.], [0., 0., 3.]];
        for _ in 0..1500 {
            let d = if c[2] < 0. {
                [0., 0., -1.]
            } else if c[2] > 1. {
                [0., 0., 1.]
            } else if c[0].abs() > 1. {
                [c[0].signum(), 0., 0.]
            } else if c[1].abs() > 1. {
                [0., c[1].signum(), 0.]
            } else {
                let (v, d) = self.value(c);
                let found = keep(c, v);
                if found.1 < -1e-9 {
                    return found.0;
                }
                d
            };
            let pd = p.map(|r| dot(r, d));
            let size = dot(d, pd).sqrt();
            if !(size > 1e-18) {
                break;
            }
            let u = pd.map(|x| x / size);
            for i in 0..3 {
                c[i] -= u[i] / 4.;
                for k in 0..3 {
                    p[i][k] = 9. / 8. * (p[i][k] - 0.5 * u[i] * u[k]);
                }
            }
        }
        best.0
    }

    /// Integer normal with a rising part. A horizontal one is tilted as far
    /// as the lateral clearance allows.
    fn normal(&self, last: &mut Point) -> Normal {
        let [a, b, c] = self.face;
        let e = [b, c].map(|q| -> Point { std::array::from_fn(|i| q[i] - a[i]) });
        let n = [
            e[0][1] * e[1][2] - e[0][2] * e[1][1],
            e[0][2] * e[1][0] - e[0][0] * e[1][2],
            e[0][0] * e[1][1] - e[0][1] * e[1][0],
        ];
        let size = n.iter().fold(0_f64, |m, v| m.max(v.abs()));
        let size = if n[2] < 0. { -size } else { size };
        let n = [-n[0] / size, -n[1] / size, n[2] / size];
        let w = self.search(&[[0., 0., 1.], n, [-n[0], -n[1], n[2]], *last]);
        *last = w;
        let scale = NORMAL as f64;
        let whole = |n: Point| -> Normal {
            let v = n.map(|c| (c * scale).round() as i128);
            [v[0], v[1], v[2].max(1)]
        };
        if w[2] * scale >= 1. {
            return whole(w);
        }
        let mut z = 2_f64.powi(-10);
        while z > 2_f64.powi(-40) && self.value([w[0], w[1], z]).0 > -1e-12 {
            z /= 2.;
        }
        whole([w[0], w[1], z])
    }
}

/// Weights of the point of a face closest to hold the tip at p.
fn highest(tool: &Tool, sphere: Option<f64>, f: &[Point; 3], p: Point) -> [f64; 2] {
    let r = tool.radius - 1e-6;
    let side = |k: usize| -> Point { std::array::from_fn(|i| f[k][i] - f[0][i]) };
    let e = [side(1), side(2)];
    let mut best = (-INF, [0.; 2]);
    let mut at = |u: f64, v: f64| {
        let q: Point = std::array::from_fn(|i| f[0][i] + u * e[0][i] + v * e[1][i]);
        let d = length([q[0] - p[0], q[1] - p[1]]);
        let h = if d > tool.radius {
            -INF
        } else {
            q[2] - tool.offset(d)
        };
        if h > best.0 {
            best = (h, [u, v]);
        }
        h
    };
    let det = e[0][0] * e[1][1] - e[0][1] * e[1][0];
    if det.abs() > 1e-12 {
        let gx = (e[0][2] * e[1][1] - e[1][2] * e[0][1]) / det;
        let gy = (e[0][0] * e[1][2] - e[1][0] * e[0][2]) / det;
        let g = length([gx, gy]);
        let round = sphere.map(|t| t * g / (1. + g * g).sqrt());
        for k in [Some(r), round].into_iter().flatten() {
            let k = if g > 0. { k.min(r) / g } else { 0. };
            let x = p[0] + gx * k - f[0][0];
            let y = p[1] + gy * k - f[0][1];
            let u = (x * e[1][1] - y * e[1][0]) / det;
            let v = (e[0][0] * y - e[0][1] * x) / det;
            if u >= 0. && v >= 0. && u + v <= 1. {
                at(u, v);
            }
        }
    }
    for k in 0..3 {
        let (a, b) = (f[k], f[(k + 1) % 3]);
        let (x, y) = (b[0] - a[0], b[1] - a[1]);
        let (vx, vy) = (a[0] - p[0], a[1] - p[1]);
        let (aa, bb) = (x * x + y * y, vx * x + vy * y);
        let d = bb * bb - aa * (vx * vx + vy * vy - r * r);
        if aa < 1e-24 || d < 0. {
            continue;
        }
        let d = d.sqrt();
        let (mut lo, mut hi) = (((-bb - d) / aa).max(0.), ((-bb + d) / aa).min(1.));
        if lo > hi {
            continue;
        }
        let mut along = |s: f64| match k {
            0 => at(s, 0.),
            1 => at(1. - s, s),
            _ => at(0., 1. - s),
        };
        along(lo);
        along(hi);
        for _ in 0..45 {
            let (m, n) = (lo + (hi - lo) / 3., hi - (hi - lo) / 3.);
            if along(m) < along(n) {
                lo = m;
            } else {
                hi = n;
            }
        }
    }
    best.1
}

fn touch(shape: &Shape, f: &[Point; 3], p: Point, slack: f64) -> Option<[i128; 2]> {
    let tool = &shape.tool;
    let [u, v] = highest(tool, shape.sphere, f, p);
    let q: Point =
        std::array::from_fn(|i| f[0][i] + u * (f[1][i] - f[0][i]) + v * (f[2][i] - f[0][i]));
    let d = length([q[0] - p[0], q[1] - p[1]]);
    if d > tool.radius || q[2] - tool.offset(d) + slack - 1e-7 < p[2] {
        return None;
    }
    let mut k = [u, v].map(|w| (w * WEIGHT as f64).round() as i128);
    if k[0] + k[1] > WEIGHT {
        k[1] = WEIGHT - k[0];
    }
    Some(k)
}

/// Halves the move until each part has one witness. Without one, the list
/// stays incomplete and the proof refuses it.
fn cover(
    shape: &Shape,
    faces: &[[Point; 3]],
    [a, b]: [Point; 2],
    level: f64,
    [guard, tolerance]: [f64; 2],
    work: &Work,
) -> Checked<Vec<Span>> {
    let at = |t: i128| -> Point {
        std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t as f64 / PARTS as f64)
    };
    let slack = guard + tolerance;
    let mut stack = vec![(0, PARTS)];
    let mut out = Vec::new();
    while let Some((x, y)) = stack.pop() {
        work.tick()?;
        let (p, q) = (at(x), at(y));
        // The proof compares the height asked for, without rounding.
        if p[2].max(q[2]) <= level + tolerance - 1e-7 {
            out.push(Span {
                end: y,
                face: None,
                at: [[0; 2]; 2],
            });
            continue;
        }
        let found = faces.iter().enumerate().find_map(|(i, f)| {
            let ends = [touch(shape, f, p, slack)?, touch(shape, f, q, slack)?];
            Some((i, ends))
        });
        if let Some((i, ends)) = found {
            out.push(Span {
                end: y,
                face: Some(i),
                at: ends,
            });
        } else if y - x < 2 {
            return Ok(out);
        } else {
            let m = (x + y) / 2;
            stack.push((m, y));
            stack.push((x, m));
        }
    }
    Ok(out)
}

pub(super) fn collect(
    q: &Request,
    profile: [f64; 5],
    rows: &Paths,
    heights: &[[f64; 2]],
    work: &Work,
) -> Checked<Evidence> {
    let shape = Shape::new(q, profile);
    let guard = q.allowance + 0.004;
    let shift = |p: Point| -> Point { std::array::from_fn(|i| p[i] - q.origin[i]) };
    let faces: Vec<[Point; 3]> = q.faces.iter().map(|f| f.map(shift)).collect();
    let base = -q.size[2] - q.origin[2] + guard;
    let mut last = vec![[0., 0., 1.]; faces.len()];
    let mut normals = |hull: &[Point], out: &mut Vec<Normal>| -> Checked<()> {
        for (face, last) in faces.iter().zip(&mut last) {
            work.tick()?;
            let pair = Pair {
                shape: &shape,
                face: *face,
                hull,
                guard,
            };
            out.push(pair.normal(last));
        }
        Ok(())
    };
    let mut out = Evidence {
        cut: Vec::new(),
        link: Vec::new(),
        cover: Vec::new(),
    };
    let per = q.layout()[0] as usize + 1;
    for (i, row) in rows.iter().enumerate() {
        let level = (q.level(i / per + 1) - q.origin[2]).max(base);
        for ab in row.windows(2) {
            let ends = [ab[0], ab[1]].map(|p| shift(q.rounded(p)));
            normals(&ends, &mut out.cut)?;
            let limits = [guard, q.tolerance];
            out.cover
                .push(cover(&shape, &faces, ends, level, limits, work)?);
        }
    }
    for (ab, pair) in rows.windows(2).zip(&heights[1..]) {
        let (a, b) = (&ab[0], &ab[1]);
        let [a, b] = [a[a.len() - 1], b[0]].map(|p| shift(q.rounded(p)));
        // The G0 may move either axis first.
        let hull = [[a, a], [a, b], [b, a], [b, b]];
        let hull = hull.map(|[x, y]| [x[0], y[1], pair[1] - q.origin[2]]);
        normals(&hull, &mut out.link)?;
    }
    Ok(out)
}
