//! Ring construction and exact Canvas path commands (simulation-tool-view.js
//! lines 12-35 and 56-88). Tessellation happens only when painting.
use super::Point;
use std::f64::consts::{FRAC_PI_2, PI, TAU};

#[derive(Clone, Copy)]
struct Ring {
    z: f64,
    r: f64,
}

#[derive(Clone, Copy)]
pub(super) enum Segment {
    Line(Point),
    Ellipse {
        y: f64,
        rx: f64,
        ry: f64,
        start: f64,
        end: f64,
    },
}

impl Segment {
    pub(super) fn trace(&self, out: &mut Vec<f64>) {
        match *self {
            Self::Line([x, y]) => out.extend([1., x, y]),
            Self::Ellipse {
                y,
                rx,
                ry,
                start,
                end,
            } => {
                let ccw = if end < start { 1. } else { 0. };
                out.extend([2., 0., y, rx, ry, start, end, ccw]);
            }
        }
    }

    pub(super) fn append(&self, points: &mut Vec<Point>) {
        match *self {
            Self::Line(p) => points.push(p),
            Self::Ellipse {
                y,
                rx,
                ry,
                start,
                end,
            } => {
                // Bound chord error to 0.03 logical pixels at fixture scale.
                let step = (0.24 / rx.max(ry)).sqrt().min(PI / 12.);
                let n = ((end - start).abs() / step).ceil().clamp(1., 4096.) as usize;
                for i in 0..=n {
                    let angle = start + (end - start) * i as f64 / n as f64;
                    points.push([rx * angle.cos(), y + ry * angle.sin()]);
                }
            }
        }
    }
}

pub(super) struct Projection {
    pub scale: f64,
    pub up: f64,
    pub tilt: f64,
    pub above: bool,
}

fn rings([low, high, radius]: [f64; 3], ball: bool) -> Vec<Ring> {
    let mut rings = Vec::new();
    if ball {
        for i in 0..=16 {
            let z = radius * (1. - (FRAC_PI_2 * i as f64 / 16.).cos());
            if i == 0 || z < high - 1e-9 {
                let r = (2. * radius * z - z * z).max(0.).sqrt();
                rings.push(Ring { z, r });
            }
        }
    } else {
        rings.push(Ring { z: low, r: radius });
    }
    rings.push(Ring { z: high, r: radius });
    rings
}

impl Projection {
    pub(super) fn outline(
        &self,
        dimensions: [f64; 3],
        ball: bool,
        asin: fn(f64) -> f64,
    ) -> Vec<Segment> {
        let rings = rings(dimensions, ball);
        let mut path = Vec::new();
        let (s, up, tilt) = (self.scale, self.up, self.tilt);
        if tilt < 1e-9 {
            for p in &rings {
                path.push(Segment::Line([p.r * s, -p.z * up]));
            }
            for p in rings.iter().rev() {
                path.push(Segment::Line([-p.r * s, -p.z * up]));
            }
            return path;
        }
        let tangent =
            |lo: Ring, hi: Ring| asin((tilt * (hi.r - lo.r) / (up * (hi.z - lo.z))).clamp(-1., 1.));
        let mut start = FRAC_PI_2;
        for (i, &p) in rings.iter().enumerate() {
            let end = rings
                .get(i + 1)
                .map_or(-FRAC_PI_2, |&next| tangent(p, next));
            if end == FRAC_PI_2 {
                continue;
            }
            let (y, rx, ry) = (-p.z * up, p.r * s, p.r * tilt);
            if p.r > 0. && end < start {
                path.push(Segment::Ellipse {
                    y,
                    rx,
                    ry,
                    start,
                    end,
                });
            } else {
                path.push(Segment::Line([rx * end.cos(), y + ry * end.sin()]));
            }
            start = end;
        }
        start = -FRAC_PI_2;
        for (i, &p) in rings.iter().enumerate().rev() {
            if start == FRAC_PI_2 {
                break;
            }
            let end = if i == 0 {
                FRAC_PI_2
            } else {
                tangent(rings[i - 1], p)
            };
            let (y, rx, ry) = (-p.z * up, p.r * s, p.r * tilt);
            if p.r > 0. && end > start {
                path.push(Segment::Ellipse {
                    y,
                    rx,
                    ry,
                    start: -PI - start,
                    end: -PI - end,
                });
            } else {
                path.push(Segment::Line([-rx * end.cos(), y + ry * end.sin()]));
            }
            start = end;
        }
        path
    }

    pub(super) fn cap(&self, [low, high, r]: [f64; 3], ball: bool) -> Option<Segment> {
        let ry = self.tilt * r;
        if ry <= 0.2 || (ball && !self.above) {
            return None;
        }
        let z = if self.above { high } else { low };
        Some(Segment::Ellipse {
            y: -z * self.up,
            rx: self.scale * r,
            ry,
            start: 0.,
            end: TAU,
        })
    }
}
