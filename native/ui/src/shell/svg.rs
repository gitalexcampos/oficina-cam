//! SVG path data drawn with the painter. The subset covers the icons of the
//! original interface: M L H V C S Q A Z, absolute and relative.
use egui::{pos2, vec2, Color32, Mesh, Painter, Pos2, Rect, Shape, Stroke, Vec2};
use std::{cell::RefCell, collections::HashMap, rc::Rc};

type Cache = HashMap<&'static str, Rc<Drawing>>;

thread_local! {
    static CACHE: RefCell<Cache> = RefCell::default();
}

struct Drawing {
    lines: Vec<(Vec<Pos2>, bool)>,
    // Ear clipping of each outline, as indices into that outline.
    fills: Vec<Vec<u32>>,
}

/// The view box is fitted and centred like preserveAspectRatio="xMidYMid meet".
/// The width of the stroke is in view box units.
pub fn paint(
    p: &Painter,
    rect: Rect,
    view: Vec2,
    path: &'static str,
    stroke: Stroke,
    fill: Color32,
) {
    let scale = (rect.width() / view.x).min(rect.height() / view.y);
    let corner = rect.center() - view * scale * 0.5;
    let drawing = CACHE.with_borrow_mut(|cache| {
        cache
            .entry(path)
            .or_insert_with(|| Rc::new(Drawing::new(path)))
            .clone()
    });
    let stroke = Stroke::new(stroke.width * scale, stroke.color);
    for ((points, closed), fills) in drawing.lines.iter().zip(&drawing.fills) {
        let points: Vec<_> = points
            .iter()
            .map(|p| corner + p.to_vec2() * scale)
            .collect();
        if fill.a() > 0 && !fills.is_empty() {
            let mut mesh = Mesh::default();
            for point in &points {
                mesh.colored_vertex(*point, fill);
            }
            mesh.indices.clone_from(fills);
            p.add(Shape::mesh(mesh));
        }
        if stroke.width > 0. {
            p.add(if *closed {
                Shape::closed_line(points, stroke)
            } else {
                Shape::line(points, stroke)
            });
        }
    }
}

struct Reader<'a> {
    text: &'a [u8],
    at: usize,
}

impl Reader<'_> {
    fn skip(&mut self) {
        while self.at < self.text.len() && matches!(self.text[self.at], b' ' | b',' | b'\n') {
            self.at += 1;
        }
    }

    fn command(&mut self) -> Option<u8> {
        self.skip();
        let c = *self.text.get(self.at)?;
        c.is_ascii_alphabetic().then(|| {
            self.at += 1;
            c
        })
    }

    fn more(&mut self) -> bool {
        self.skip();
        self.text
            .get(self.at)
            .is_some_and(|c| !c.is_ascii_alphabetic())
    }

    fn number(&mut self) -> f32 {
        self.skip();
        let start = self.at;
        let mut dot = false;
        while let Some(&c) = self.text.get(self.at) {
            let sign = matches!(c, b'-' | b'+') && self.at == start;
            let point = c == b'.' && !dot;
            dot |= point;
            if !(sign || point || c.is_ascii_digit()) {
                break;
            }
            self.at += 1;
        }
        let text = std::str::from_utf8(&self.text[start..self.at]).unwrap_or_default();
        text.parse().unwrap_or_default()
    }

    // An arc flag is one digit and may touch the next number, as in "0 01-2".
    fn flag(&mut self) -> bool {
        self.skip();
        let set = self.text.get(self.at) == Some(&b'1');
        self.at += 1;
        set
    }

    fn pair(&mut self) -> Vec2 {
        vec2(self.number(), self.number())
    }
}

impl Drawing {
    fn new(path: &str) -> Self {
        let lines = outlines(path);
        let fills = lines.iter().map(|(points, _)| ears(points)).collect();
        Self { lines, fills }
    }
}

fn outlines(path: &str) -> Vec<(Vec<Pos2>, bool)> {
    let mut reader = Reader {
        text: path.as_bytes(),
        at: 0,
    };
    let mut lines: Vec<(Vec<Pos2>, bool)> = Vec::new();
    let mut now = Pos2::ZERO;
    let mut start = Pos2::ZERO;
    let mut control = None;
    while let Some(command) = reader.command() {
        if matches!(command, b'Z' | b'z') {
            if let Some(line) = lines.last_mut() {
                line.1 = true;
            }
            now = start;
            control = None;
            continue;
        }
        let relative = command.is_ascii_lowercase();
        let mut kind = command.to_ascii_uppercase();
        while reader.more() {
            let base = if relative { now.to_vec2() } else { Vec2::ZERO };
            if kind == b'M' {
                now = (reader.pair() + base).to_pos2();
                start = now;
                lines.push((vec![now], false));
                // Further pairs of a move are lines.
                kind = b'L';
                control = None;
                continue;
            }
            if lines.last().is_none_or(|(_, closed)| *closed) {
                lines.push((vec![now], false));
            }
            let line = &mut lines.last_mut().unwrap().0;
            let mut next = None;
            match kind {
                b'L' => now = (reader.pair() + base).to_pos2(),
                b'H' => now.x = reader.number() + base.x,
                b'V' => now.y = reader.number() + base.y,
                b'C' | b'S' => {
                    let a = if kind == b'C' {
                        (reader.pair() + base).to_pos2()
                    } else {
                        control.map_or(now, |c: Pos2| now + (now - c))
                    };
                    let b = (reader.pair() + base).to_pos2();
                    let end = (reader.pair() + base).to_pos2();
                    cubic(line, [now, a, b, end]);
                    next = Some(b);
                    now = end;
                }
                b'Q' | b'T' => {
                    let c = if kind == b'Q' {
                        (reader.pair() + base).to_pos2()
                    } else {
                        control.map_or(now, |c: Pos2| now + (now - c))
                    };
                    let end = (reader.pair() + base).to_pos2();
                    cubic(
                        line,
                        [
                            now,
                            now + (c - now) * (2. / 3.),
                            end + (c - end) * (2. / 3.),
                            end,
                        ],
                    );
                    next = Some(c);
                    now = end;
                }
                b'A' => {
                    let radius = reader.pair();
                    let turn = reader.number().to_radians();
                    let flags = [reader.flag(), reader.flag()];
                    let end = (reader.pair() + base).to_pos2();
                    arc(line, now, end, radius, turn, flags);
                    now = end;
                }
                _ => return lines,
            }
            control = next;
            if line.last() != Some(&now) {
                line.push(now);
            }
        }
    }
    lines
}

fn cubic(line: &mut Vec<Pos2>, [a, b, c, d]: [Pos2; 4]) {
    const STEPS: usize = 10;
    for i in 1..STEPS {
        let t = i as f32 / STEPS as f32;
        let u = 1. - t;
        let at = a.to_vec2() * (u * u * u)
            + b.to_vec2() * (3. * u * u * t)
            + c.to_vec2() * (3. * u * t * t)
            + d.to_vec2() * (t * t * t);
        line.push(at.to_pos2());
    }
}

// SVG 1.1, appendix F.6.5: endpoint to centre parameterization.
fn arc(
    line: &mut Vec<Pos2>,
    from: Pos2,
    to: Pos2,
    radius: Vec2,
    turn: f32,
    [large, sweep]: [bool; 2],
) {
    let (mut rx, mut ry) = (radius.x.abs(), radius.y.abs());
    if rx == 0. || ry == 0. || from == to {
        return;
    }
    let (sin, cos) = turn.sin_cos();
    let half = (from - to) * 0.5;
    let p = vec2(cos * half.x + sin * half.y, cos * half.y - sin * half.x);
    let excess = (p.x / rx).powi(2) + (p.y / ry).powi(2);
    if excess > 1. {
        rx *= excess.sqrt();
        ry *= excess.sqrt();
    }
    let below = (rx * p.y).powi(2) + (ry * p.x).powi(2);
    let factor = (((rx * ry).powi(2) - below) / below).max(0.).sqrt();
    let factor = if large == sweep { -factor } else { factor };
    let c = vec2(factor * rx * p.y / ry, -factor * ry * p.x / rx);
    let middle = (from.to_vec2() + to.to_vec2()) * 0.5;
    let centre = middle + vec2(cos * c.x - sin * c.y, sin * c.x + cos * c.y);
    let first = ((p.y - c.y) / ry).atan2((p.x - c.x) / rx);
    let last = ((-p.y - c.y) / ry).atan2((-p.x - c.x) / rx);
    let full = std::f32::consts::TAU;
    let mut span = last - first;
    if sweep && span < 0. {
        span += full;
    } else if !sweep && span > 0. {
        span -= full;
    }
    let steps = (span.abs() / (full / 28.)).ceil().max(1.) as usize;
    for i in 1..steps {
        let (s, c) = (first + span * i as f32 / steps as f32).sin_cos();
        let x = pos2(cos * rx * c - sin * ry * s, sin * rx * c + cos * ry * s);
        line.push(x + centre);
    }
}

fn cross(a: Pos2, b: Pos2, c: Pos2) -> f32 {
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

fn ears(points: &[Pos2]) -> Vec<u32> {
    let mut left: Vec<usize> = (0..points.len()).collect();
    if left.len() > 1 && points[0].distance(points[left.len() - 1]) < 1e-4 {
        left.pop();
    }
    let area: f32 = (0..left.len())
        .map(|i| {
            let (a, b) = (points[left[i]], points[left[(i + 1) % left.len()]]);
            a.x * b.y - b.x * a.y
        })
        .sum();
    let mut out = Vec::new();
    while left.len() > 2 {
        let n = left.len();
        let ear = (0..n).find(|&i| {
            let [a, b, c] = [left[(i + n - 1) % n], left[i], left[(i + 1) % n]];
            let [p, q, r] = [points[a], points[b], points[c]];
            cross(p, q, r) * area > 0.
                && left.iter().all(|&j| {
                    let t = points[j];
                    [a, b, c].contains(&j)
                        || cross(p, q, t) * area <= 0.
                        || cross(q, r, t) * area <= 0.
                        || cross(r, p, t) * area <= 0.
                })
        });
        // A self-crossing or flat remainder has no ear. Keep what was found.
        let Some(i) = ear else { break };
        out.extend([left[(i + n - 1) % n], left[i], left[(i + 1) % n]].map(|v| v as u32));
        left.remove(i);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_compact_arcs_and_relative_curves() {
        let circle = outlines("M12 8.8a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4z");
        assert_eq!(circle.len(), 1);
        assert!(circle[0].1);
        for point in &circle[0].0 {
            assert!(
                (point.distance(pos2(12., 12.)) - 3.2).abs() < 1e-2,
                "{point:?}"
            );
        }
        let joined = outlines("M0 0a2 2 0 012 2h-1.5.5");
        assert_eq!(joined[0].0.last(), Some(&pos2(1., 2.)));
        let waves = outlines("M3 22q6-18 12-3t14-8");
        assert_eq!(waves[0].0.last(), Some(&pos2(29., 11.)));
    }

    #[test]
    fn fills_a_concave_outline_once() {
        let shape = outlines("M0 0H10V10H6V4H0z");
        let triangles = ears(&shape[0].0);
        let area: f32 = triangles
            .chunks(3)
            .map(|t| {
                let [a, b, c] = [0, 1, 2].map(|i| shape[0].0[t[i] as usize]);
                cross(a, b, c).abs() / 2.
            })
            .sum();
        assert!((area - 64.).abs() < 1e-3, "{area}");
    }
}
