//! Flat or ball tool with a complete shank and holder. This layer
//! consumes an existing safety result and never infers contact from the view.
mod outline;
mod paint;

use egui::{Painter, Pos2, Stroke};
use oficina_parity::render::guides::Frame;
use outline::{Projection, Segment};
use std::f64::consts::SQRT_2;

/// The host registers the same regular sans-serif face as the viewport.
pub const FACE: &str = "Viewport regular";
type Point = [f64; 2];
type Palette = [u32; 3];

const CUTTER: Palette = [0x126141, 0x66e7a1, 0xbdfadc];
const SHANK: Palette = [0x314d52, 0x96bdb9, 0xe4f8f6];
const HOLDER: Palette = [0x165450, 0x54be9d, 0xc6f5e6];
const NEAR: Palette = [0x8d400b, 0xffab36, 0xffe3a6];
const COLLISION: Palette = [0x8e1723, 0xff4856, 0xffc0be];

#[derive(Clone, Copy, Debug)]
pub struct MountedTool {
    pub ball: bool,
    /// Cutter, shank, holder. Each row is [low Z, high Z, radius] from tip in mm.
    pub components: [[f64; 3]; 3],
    /// A confirmed collision takes precedence over a proximity warning.
    pub shank_collision: bool,
}

struct Gradient {
    ends: [f64; 4],
    stops: Vec<(f64, u32)>,
}

struct Coat {
    outline: Vec<Segment>,
    gradient: Gradient,
    stroke: Stroke,
    cap: bool,
    shank: bool,
    holder: bool,
}

fn metal_stops([shade, base, light]: Palette) -> Vec<(f64, u32)> {
    vec![
        (0., shade),
        (0.16, base),
        (0.32, light),
        (0.51, base),
        (0.91, shade),
        (1., base),
    ]
}

fn cap_finish([shade, base, light]: Palette, above: bool) -> (Vec<(f64, u32)>, Stroke) {
    let first = if above { light } else { base };
    let middle = if above { base } else { shade };
    (
        vec![(0., first), (0.58, middle), (1., shade)],
        Stroke::new(0.85, paint::color(first)),
    )
}

pub struct ToolLayer {
    tip: Point,
    angle: f64,
    coats: Vec<Coat>,
    ink: u32,
    above: bool,
    shank_collision: bool,
}

// Mirrors the scale and compensated summation of Math.hypot for the six
// projected components in src/simulation/simulation-tool-view.js:181.
fn scale(values: [f64; 6]) -> f64 {
    let largest = values.into_iter().map(f64::abs).fold(0., f64::max);
    if largest == 0. {
        return 0.;
    }
    let mut sum = 0.;
    let mut error = 0.;
    for value in values {
        let ratio = value / largest;
        let next = ratio * ratio - error;
        let total = sum + next;
        error = (total - sum) - next;
        sum = total;
    }
    sum.sqrt() * largest / SQRT_2
}

impl ToolLayer {
    /// Caller excludes incomplete and nonstandard profiles and
    /// passes the current tip in model coordinates, including a paused move.
    pub fn project(
        frame: &Frame,
        position: [f64; 3],
        tool: MountedTool,
        asin: fn(f64) -> f64,
    ) -> Result<Self, &'static str> {
        let mut previous = 0.;
        for [low, high, radius] in tool.components {
            if ![low, high, radius].into_iter().all(f64::is_finite)
                || low != previous
                || high <= low
                || radius <= 0.
            {
                return Err("expected a complete tool with three contiguous components");
            }
            previous = high;
        }
        if tool.ball && tool.components[0][1] < tool.components[0][2] {
            return Err("ball tip exceeds flute length");
        }
        let [x, y, z] = position;
        let [tx, ty, tz] = frame.project(position);
        let [a, b, c] = frame.project([x, y, z + 1.]);
        let (dx, dy, depth) = (a - tx, b - ty, c - tz);
        let px = frame.project([x + 1., y, z]);
        let py = frame.project([x, y + 1., z]);
        let s = scale([dx, dy, px[0] - tx, px[1] - ty, py[0] - tx, py[1] - ty]);
        if ![tx, ty, s, depth].into_iter().all(f64::is_finite) || s <= 0. {
            return Err("invalid mounted tool projection");
        }
        let up = dx.hypot(dy).max(s * 1e-10);
        let angle = if up > s * 1e-9 { dx.atan2(-dy) } else { 0. };
        let projection = Projection {
            scale: s,
            up,
            tilt: depth.abs() * s,
            above: depth >= 0.,
        };
        let shank = if tool.shank_collision {
            COLLISION
        } else {
            SHANK
        };
        let mut coats = Vec::new();
        for i in 0..3 {
            let index = if projection.above { i } else { 2 - i };
            let dimensions = tool.components[index];
            let ball = tool.ball && index == 0;
            let palette = [CUTTER, shank, HOLDER][index];
            let r = dimensions[2] * s;
            coats.push(Coat {
                outline: projection.outline(dimensions, ball, asin),
                gradient: Gradient {
                    ends: [-r, 0., r, 0.],
                    stops: metal_stops(palette),
                },
                stroke: Stroke::new(1., egui::Color32::from_rgba_unmultiplied(16, 35, 45, 201)),
                cap: false,
                shank: index == 1,
                holder: index == 2,
            });
            if let Some(cap @ Segment::Ellipse { y, rx, ry, .. }) = projection.cap(dimensions, ball)
            {
                let (stops, stroke) = cap_finish(palette, projection.above);
                coats.push(Coat {
                    outline: vec![cap],
                    gradient: Gradient {
                        ends: [-rx, y - ry, rx, y + ry],
                        stops,
                    },
                    stroke,
                    cap: true,
                    shank: index == 1,
                    holder: index == 2,
                });
            }
        }
        Ok(Self {
            tip: [tx, ty],
            angle,
            coats,
            above: projection.above,
            shank_collision: tool.shank_collision,
            ink: if tool.shank_collision {
                COLLISION[1]
            } else {
                CUTTER[1]
            },
        })
    }

    /// Update the shank finish and tip caption without changing the projection.
    /// A confirmed collision keeps its original red finish and caption.
    pub fn set_near(&mut self, near: bool) {
        if self.shank_collision {
            return;
        }
        let palette = if near { NEAR } else { SHANK };
        for coat in self.coats.iter_mut().filter(|coat| coat.shank) {
            if coat.cap {
                let (stops, stroke) = cap_finish(palette, self.above);
                coat.gradient.stops = stops;
                coat.stroke = stroke;
            } else {
                coat.gradient.stops = metal_stops(palette);
            }
        }
        self.ink = if near { NEAR[1] } else { CUTTER[1] };
    }

    /// Commands in Canvas order before tessellation. Header: tip X/Y, rotation.
    /// 1 line(x,y), 2 ellipse(x,y,rx,ry,start,end,ccw), 3 gradient(x0,y0,x1,y1),
    /// 4 stop(t,r,g,b). Coordinates are local to the tip. Label omitted.
    pub fn trace(&self) -> Vec<f64> {
        let mut out = vec![self.tip[0], self.tip[1], self.angle];
        for coat in &self.coats {
            if !coat.cap {
                coat.gradient.trace(&mut out);
            }
            for command in &coat.outline {
                command.trace(&mut out);
            }
            if coat.cap {
                coat.gradient.trace(&mut out);
            }
        }
        out
    }

    /// Paint into the clipped viewport before its limit planes and axes.
    pub fn paint(&self, p: &Painter, base: Pos2, label: &str) {
        self.paint_holder(p, base, label, false);
    }

    /// Only the holder body has a translucent fill. The cutter, shank,
    /// collision finish, silhouettes and tip caption remain independent.
    pub fn paint_holder(&self, p: &Painter, base: Pos2, label: &str, transparent: bool) -> bool {
        let mut used = false;
        let tip = base + egui::vec2(self.tip[0] as f32, self.tip[1] as f32);
        for coat in &self.coats {
            let translucent = transparent && coat.holder;
            coat.paint(p, tip, self.angle, translucent);
            used |= translucent && !coat.cap;
        }
        paint::label(p, tip, label, paint::color(self.ink));
        used
    }
}

impl Gradient {
    fn trace(&self, out: &mut Vec<f64>) {
        out.push(3.);
        out.extend(self.ends);
        for &(t, rgb) in &self.stops {
            let [_, r, g, b] = rgb.to_be_bytes();
            out.extend([4., t, r as f64, g as f64, b as f64]);
        }
    }
}
