//! SVG path commands in the mapped millimetre frame.
use super::*;

pub(super) fn tokens(text: &str, commands: bool) -> Result<Vec<&str>> {
    let mut result = Vec::new();
    let mut s = text;
    loop {
        s = s.trim_start_matches(|c: char| c.is_whitespace() || c == ',');
        if s.is_empty() {
            break;
        }
        let mut n = 0;
        let b = s.as_bytes();
        if commands && b[0].is_ascii_alphabetic() {
            n += 1
        } else {
            if matches!(b[0], b'+' | b'-') {
                n += 1
            }
            while b.get(n).is_some_and(u8::is_ascii_digit) {
                n += 1
            }
            if b.get(n) == Some(&b'.') {
                n += 1;
                while b.get(n).is_some_and(u8::is_ascii_digit) {
                    n += 1
                }
            }
            if matches!(b.get(n), Some(b'e' | b'E')) {
                n += 1;
                if matches!(b.get(n), Some(b'+' | b'-')) {
                    n += 1
                }
                while b.get(n).is_some_and(u8::is_ascii_digit) {
                    n += 1
                }
            }
            if n == 0 || !number(&s[..n])?.is_finite() {
                return Err(BAD);
            }
        }
        result.push(&s[..n]);
        s = &s[n..];
        if result.len() > 300000 {
            return Err(SegmentLimit);
        }
    }
    Ok(result)
}

fn midpoint(a: Point, b: Point) -> Point {
    [(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.]
}

struct Input<'a> {
    tokens: Vec<&'a str>,
    at: usize,
}
impl Input<'_> {
    fn num(&mut self) -> Result<f64> {
        let x = number(self.tokens.get(self.at).ok_or(BAD)?)?;
        self.at += 1;
        Ok(x)
    }
    fn point(&mut self, offset: Point) -> Result<Point> {
        Ok([self.num()? + offset[0], self.num()? + offset[1]])
    }
    fn flag(&mut self) -> Result<bool> {
        let s = self.tokens.get_mut(self.at).ok_or(BAD)?;
        if !s.starts_with(['0', '1']) {
            return Err(BAD);
        }
        let flag = s.starts_with('1');
        if s.len() == 1 {
            self.at += 1
        } else {
            *s = &s[1..]
        }
        Ok(flag)
    }
}

#[derive(Default)]
pub(super) struct Shape {
    pub edges: Vec<Edge>,
    pub approx: bool,
    pub closed: bool,
}
impl Shape {
    fn line(&mut self, a: Point, b: Point, approx: bool) -> Result<()> {
        if a != b {
            if self.edges.len() >= LIMIT {
                return Err(SegmentLimit);
            }
            self.edges.push(Edge {
                approx,
                ..Edge::endpoints(a, b)
            });
        }
        Ok(())
    }
    fn bezier(&mut self, a: Point, b: Point, c: Point, d: Point, level: usize) -> Result<()> {
        self.approx = true;
        if curves::gap(b, a, d).max(curves::gap(c, a, d)) <= ARC_TOL {
            return self.line(a, d, true);
        }
        if level > 24 {
            return Err(BAD);
        }
        let (ab, bc, cd) = (midpoint(a, b), midpoint(b, c), midpoint(c, d));
        let (l, r) = (midpoint(ab, bc), midpoint(bc, cd));
        let mid = midpoint(l, r);
        self.bezier(a, ab, l, mid, level + 1)?;
        self.bezier(mid, r, cd, d, level + 1)
    }
    fn arc(
        &mut self,
        input: &mut Input,
        p: Point,
        offset: Point,
        frame: Frame,
        circular: bool,
    ) -> Result<Point> {
        let (mut rx, mut ry, angle) = (input.num()?, input.num()?, input.num()?);
        let (large, sweep) = (input.flag()?, input.flag()?);
        let end = input.point(offset)?;
        if p == end {
            return Ok(end);
        }
        if rx < 0. || ry < 0. {
            return Err(BAD);
        }
        let (start, finish) = (frame.apply(p), frame.apply(end));
        if rx == 0. || ry == 0. {
            self.line(start, finish, false)?;
            return Ok(end);
        }
        let (sin, cos) = trig(angle * PI / 180.);
        let (dx, dy) = ((p[0] - end[0]) / 2., (p[1] - end[1]) / 2.);
        let (x, y) = (cos * dx + sin * dy, -sin * dx + cos * dy);
        let scale = distance([x / rx, y / ry], [0.; 2]).max(1.);
        rx *= scale;
        ry *= scale;
        let (u, v) = (x / rx, y / ry);
        let n = u * u + v * v;
        let k = if large == sweep { -1. } else { 1. } * ((1. - n) / n).max(0.).sqrt();
        let (cx, cy) = (k * rx * v, -k * ry * u);
        let mid = midpoint(p, end);
        let center = frame.apply([mid[0] + cos * cx - sin * cy, mid[1] + sin * cx + cos * cy]);
        let (ux, uy, vx, vy) = ((x - cx) / rx, (y - cy) / ry, (-x - cx) / rx, (-y - cy) / ry);
        let t = uy.atan2(ux);
        let mut s = (ux * vy - uy * vx).atan2(ux * vx + uy * vy);
        if sweep && s < 0. {
            s += TAU
        }
        if !sweep && s > 0. {
            s -= TAU
        }
        let [a, b, c, d, ..] = frame.m;
        let u = [rx * (a * cos + c * sin), rx * (b * cos + d * sin)];
        let v = [ry * (-a * sin + c * cos), ry * (-b * sin + d * cos)];
        let (ru, rv) = (distance(u, [0.; 2]), distance(v, [0.; 2]));
        if circular
            && (ru - rv).abs() < 1e-9
            && (u[0] * v[0] + u[1] * v[1]).abs() < 1e-10 * ru * rv
            && ru > 0.
        {
            let arc = Arc {
                c: center,
                r: ru,
                t: (start[1] - center[1]).atan2(start[0] - center[0]),
                s: s * (a * d - b * c).signum(),
                full: false,
            };
            self.edges.push(Edge {
                arc: Some(arc),
                ..Edge::endpoints(start, finish)
            });
            return Ok(end);
        }
        self.approx = true;
        let angle = (PI / 2.).min(4. * (ARC_TOL / (2. * (ru + rv))).min(1.).sqrt().asin());
        let steps = (s.abs() / angle).ceil().max(1.) as usize;
        if steps > LIMIT {
            return Err(SegmentLimit);
        }
        let mut prev = start;
        for i in 1..=steps {
            let (sin, cos) = trig(t + s * i as f64 / steps as f64);
            let q = if i == steps {
                finish
            } else {
                std::array::from_fn(|j| center[j] + u[j] * cos + v[j] * sin)
            };
            self.line(prev, q, true)?;
            prev = q;
        }
        Ok(end)
    }
}

pub(super) fn read(text: &str, frame: Frame, circular: bool) -> Result<Vec<Shape>> {
    let mut input = Input {
        tokens: tokens(text, true)?,
        at: 0,
    };
    let mut paths = Vec::new();
    let mut shape = Shape::default();
    let mut start = None;
    let mut p = [0.; 2];
    let mut control = [0.; 2];
    let mut command = b' ';
    let mut last = b' ';
    let map = |x| frame.apply(x);
    while input.at < input.tokens.len() {
        let next = input.tokens[input.at].as_bytes()[0];
        if next.is_ascii_alphabetic() {
            input.at += 1;
            command = next;
        }
        let op = command.to_ascii_uppercase();
        let offset = if op == command { [0.; 2] } else { p };
        if start.is_none() && op != b'M' {
            return Err(BAD);
        }
        match op {
            b'M' => {
                if !shape.edges.is_empty() {
                    paths.push(std::mem::take(&mut shape))
                }
                p = input.point(offset)?;
                start = Some(p);
                command = if command == op { b'L' } else { b'l' };
            }
            b'Z' => {
                let q = start.ok_or(BAD)?;
                shape.line(map(p), map(q), false)?;
                shape.closed = true;
                if !shape.edges.is_empty() {
                    paths.push(std::mem::take(&mut shape))
                }
                p = q;
                command = b' ';
            }
            b'L' | b'H' | b'V' => {
                let q = match op {
                    b'H' => [input.num()? + offset[0], p[1]],
                    b'V' => [p[0], input.num()? + offset[1]],
                    _ => input.point(offset)?,
                };
                shape.line(map(p), map(q), false)?;
                p = q;
            }
            b'A' => p = shape.arc(&mut input, p, offset, frame, circular)?,
            b'C' | b'S' | b'Q' | b'T' => {
                let cubic = matches!(op, b'C' | b'S');
                let reflect = matches!((op, last), (b'S', b'C' | b'S') | (b'T', b'Q' | b'T'));
                let mut b = if matches!(op, b'C' | b'Q') {
                    input.point(offset)?
                } else if reflect {
                    std::array::from_fn(|i| 2. * p[i] - control[i])
                } else {
                    p
                };
                let mut c = if cubic { input.point(offset)? } else { b };
                let q = input.point(offset)?;
                control = c;
                if !cubic {
                    b = std::array::from_fn(|i| (p[i] + 2. * b[i]) / 3.);
                    c = std::array::from_fn(|i| (q[i] + 2. * c[i]) / 3.);
                }
                shape.bezier(map(p), map(b), map(c), map(q), 0)?;
                p = q;
            }
            _ => return Err(BAD),
        }
        last = op;
    }
    if !shape.edges.is_empty() {
        paths.push(shape)
    }
    Ok(paths)
}
