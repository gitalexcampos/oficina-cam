//! Homogeneous knot insertion and chord approximation from dxf-curves.js.
use super::*;

type Homogeneous = [f64; 3];
fn project([x, y, w]: Homogeneous) -> Point {
    [x / w, y / w]
}
pub(super) fn gap(p: Point, a: Point, b: Point) -> f64 {
    let [x, y] = [b[0] - a[0], b[1] - a[1]];
    let n = x * x + y * y;
    let t = if n == 0. {
        0.
    } else {
        (((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n).clamp(0., 1.)
    };
    distance([p[0] - a[0], p[1] - a[1]], [t * x, t * y])
}

fn insert(points: &mut Vec<Homogeneous>, knots: &mut Vec<f64>, degree: usize, value: f64) {
    let mut span = degree;
    while span < points.len() - 1 && knots[span + 1] <= value {
        span += 1
    }
    let mut next = Vec::with_capacity(points.len() + 1);
    for i in 0..=points.len() {
        if i <= span - degree {
            next.push(points[i])
        } else if i > span {
            next.push(points[i - 1])
        } else {
            let width = knots[i + degree] - knots[i];
            let t = if width > 0. {
                (value - knots[i]) / width
            } else {
                0.
            };
            next.push(std::array::from_fn(|k| {
                points[i - 1][k] * (1. - t) + points[i][k] * t
            }));
        }
    }
    knots.insert(knots.partition_point(|&x| x <= value), value);
    *points = next;
}

fn flatten(points: &[Homogeneous], tol: f64, out: &mut Vec<Point>, level: usize) -> Result<()> {
    let a = project(points[0]);
    let b = project(points[points.len() - 1]);
    if points.iter().all(|&p| gap(project(p), a, b) <= tol) {
        if out.len() >= LIMIT {
            return Err(SegmentLimit);
        }
        out.push(b);
        return Ok(());
    }
    if level > 40 {
        return Err(SegmentLimit);
    }
    let mut left = vec![points[0]];
    let mut right = vec![points[points.len() - 1]];
    let mut row = points.to_owned();
    while row.len() > 1 {
        row = row
            .windows(2)
            .map(|p| std::array::from_fn(|k| (p[0][k] + p[1][k]) / 2.))
            .collect();
        left.push(row[0]);
        right.push(row[row.len() - 1]);
    }
    right.reverse();
    flatten(&left, tol, out, level + 1)?;
    flatten(&right, tol, out, level + 1)
}

pub(super) fn spline(
    points: &[Point],
    degree: f64,
    mut knots: Vec<f64>,
    weights: &[f64],
    tol: f64,
) -> Result<Vec<Point>> {
    if !(1.0..=12.).contains(&degree) || degree.fract() != 0. {
        return Err(BAD);
    }
    let degree = degree as usize;
    let n = points.len();
    if n <= degree
        || n > LIMIT
        || knots.len() != n + degree + 1
        || knots.windows(2).any(|w| w[1] < w[0])
        || !weights.is_empty() && weights.len() != n
        || weights.iter().any(|&w| w <= 0.)
    {
        return Err(BAD);
    }
    let (start, end) = (knots[degree], knots[n]);
    if end <= start {
        return Err(BAD);
    }
    let mut curve = points
        .iter()
        .enumerate()
        .map(|(i, p)| {
            let w = weights.get(i).copied().unwrap_or(1.);
            [p[0] * w, p[1] * w, w]
        })
        .collect::<Vec<_>>();
    let mut inside = knots[degree..=n].to_vec();
    inside.dedup();
    if inside.len() * degree > LIMIT {
        return Err(SegmentLimit);
    }
    for &value in &inside {
        let count = knots.iter().filter(|&&x| x == value).count();
        for _ in count..degree {
            insert(&mut curve, &mut knots, degree, value)
        }
    }
    let mut out = Vec::new();
    for &value in &inside[..inside.len() - 1] {
        let first = knots
            .iter()
            .rposition(|&x| x == value)
            .and_then(|i| i.checked_sub(degree))
            .ok_or(BAD)?;
        let piece = curve.get(first..=first + degree).ok_or(BAD)?;
        let from = project(piece[0]);
        match out.last() {
            None => out.push(from),
            Some(&p) if distance(p, from) > tol => return Err(BAD),
            _ => {}
        }
        flatten(piece, tol, &mut out, 0)?;
    }
    Ok(out)
}

#[derive(Clone, Copy)]
pub(super) struct Ellipse {
    pub c: Point,
    pub u: Point,
    pub v: Point,
    pub t: f64,
    pub s: f64,
}
impl Ellipse {
    pub fn arc(self) -> Option<Arc> {
        let Self { c, u, v, t, s } = self;
        let ru = distance(u, [0.; 2]);
        let rv = distance(v, [0.; 2]);
        if (ru - rv).abs() > 1e-12 * ru || (u[0] * v[0] + u[1] * v[1]).abs() > 1e-12 * ru * rv {
            return None;
        }
        let sign = if u[0] * v[1] - u[1] * v[0] < 0. {
            -1.
        } else {
            1.
        };
        Some(Arc {
            c,
            r: ru,
            t: u[1].atan2(u[0]) + sign * t,
            s: sign * s,
            full: s.abs() == TAU,
        })
    }
    pub fn samples(self, tol: f64) -> Result<Vec<Point>> {
        let Self { c, u, v, t, s } = self;
        let reach = distance(u, [0.; 2]) + distance(v, [0.; 2]);
        if !reach.is_finite() || reach <= 0. || !t.is_finite() || !(s.abs() > 0. && s.abs() <= TAU)
        {
            return Err(BAD);
        }
        let mut n = (s.abs() / (PI / 8.).min((8. * tol / reach).sqrt()))
            .ceil()
            .max(1.);
        if s.abs() == TAU {
            n = 4. * (n / 4.).ceil()
        }
        if n > LIMIT as f64 {
            return Err(SegmentLimit);
        }
        let mut points = (0..=n as usize)
            .map(|i| {
                let angle = t + s * i as f64 / n;
                let (sin, cos) = trig(angle);
                std::array::from_fn(|j| c[j] + u[j] * cos + v[j] * sin)
            })
            .collect::<Vec<_>>();
        if s.abs() == TAU {
            points[n as usize] = points[0]
        }
        Ok(points)
    }
}

#[derive(Clone, Copy)]
pub(super) struct Frame {
    pub m: [f64; 6],
    pub z: f64,
    pub sz: f64,
}
impl Frame {
    pub fn linear(self, [x, y]: Point) -> Point {
        let [a, b, c, d, ..] = self.m;
        [a * x + c * y, b * x + d * y]
    }
    pub fn apply(self, p: Point) -> Point {
        let [x, y] = self.linear(p);
        [x + self.m[4], y + self.m[5]]
    }
    pub fn compose(self, child: Frame) -> Frame {
        let [a, b, c, d, x, y] = child.m;
        let [i, j] = self.linear([a, b]);
        let [k, l] = self.linear([c, d]);
        let [u, v] = self.apply([x, y]);
        Frame {
            m: [i, j, k, l, u, v],
            z: self.z + child.z * self.sz,
            sz: self.sz * child.sz,
        }
    }
    pub fn transform(self, mut edge: Edge) -> std::result::Result<Edge, Ellipse> {
        edge.a = self.apply(edge.a);
        edge.b = self.apply(edge.b);
        if let Some(arc) = &mut edge.arc {
            let [a, b, c, d, ..] = self.m;
            let sx = distance([a, b], [0.; 2]);
            let sy = distance([c, d], [0.; 2]);
            arc.c = self.apply(arc.c);
            if (sx - sy).abs() > 1e-12 * sx.max(sy) || (a * c + b * d).abs() > 1e-12 * sx * sy {
                return Err(Ellipse {
                    c: arc.c,
                    u: [a * arc.r, b * arc.r],
                    v: [c * arc.r, d * arc.r],
                    t: arc.t,
                    s: arc.s,
                });
            }
            let sign = if a * d - b * c < 0. { -1. } else { 1. };
            arc.r *= sx;
            arc.t = b.atan2(a) + sign * arc.t;
            arc.s *= sign;
        }
        Ok(edge)
    }
}
