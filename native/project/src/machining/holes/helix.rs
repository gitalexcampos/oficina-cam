//! Authored XYZ helices from src/cam/helix.js. Keep the polyline and
//! half-turn boundaries. No arc fitting or postprocessing here.
use super::*;
use crate::imports::trig;
const INVALID: &str = "Hélice inválida. Confira o raio, o passo e a tolerância.";

#[derive(Default)]
pub(super) struct Paths {
    paths: Vec<Vec<[f64; 3]>>,
    arcs: Vec<Vec<Value>>,
    feeds: Vec<Vec<f64>>,
    count: usize,
}

impl Paths {
    pub fn finish(&mut self, row: Row) -> Result<()> {
        self.count += row.points.len();
        check(self.count <= POINTS, BUDGET)?;
        self.paths.push(row.points);
        self.arcs.push(row.arcs);
        self.feeds.push(row.feeds);
        Ok(())
    }

    pub fn result(self, holes: usize) -> Value {
        json!({"paths":self.paths,"pathArcs":self.arcs,"pathSegmentFeeds":self.feeds,
            "holeMilling":{"holes":holes,"passes":self.paths.len()}})
    }
}

#[derive(Default)]
pub(super) struct Row {
    pub points: Vec<[f64; 3]>,
    arcs: Vec<Value>,
    feeds: Vec<f64>,
}

fn divisions(sweep: f64, radius: f64, tolerance: f64) -> f64 {
    (sweep * (radius / (8. * (tolerance - 3f64.sqrt() * 0.0005))).sqrt())
        .ceil()
        .max(4.)
}

pub(super) fn feed(p: &Value, radius: f64, pitch: f64, external: bool) -> Result<f64> {
    let length = tool_math::hypot(TAU * radius, pitch);
    let mut value = n(p, "feed");
    if !external {
        value = value * length / tool_math::hypot(TAU * (radius + n(p, "diameter") / 2.), pitch);
    }
    if pitch != 0. {
        value = value.min(n(p, "plunge") * length / pitch);
    }
    check(value >= 0.001, SPEED)?;
    Ok((value * 1000. + 1e-9).floor() / 1000.)
}

impl Row {
    pub fn line(&mut self, point: [f64; 3], speed: f64) -> Result<()> {
        self.points.push(point);
        self.feeds.push(speed);
        check(self.points.len() <= POINTS, BUDGET)
    }

    pub fn arc(
        &mut self,
        ctx: &Context,
        p: &Value,
        center: XY,
        radius: f64,
        start_angle: f64,
        sweep: f64,
        clockwise: bool,
        z0: f64,
        z1: f64,
        speed: f64,
    ) -> Result<()> {
        self.sample_arc(
            ctx.cancelled,
            p,
            center,
            radius,
            start_angle,
            sweep,
            clockwise,
            z0,
            z1,
            speed,
        )
    }

    fn sample_arc(
        &mut self,
        cancelled: &dyn Fn() -> bool,
        p: &Value,
        center: XY,
        radius: f64,
        start_angle: f64,
        sweep: f64,
        clockwise: bool,
        z0: f64,
        z1: f64,
        speed: f64,
    ) -> Result<()> {
        let tolerance = n(p, "meshTolerance").min(0.003);
        check(
            valid(radius, 0.001, 1e6)
                && sweep > 0.
                && tolerance >= 0.001
                && [start_angle, sweep, z0, z1, center[0], center[1]]
                    .into_iter()
                    .all(f64::is_finite),
            INVALID,
        )?;
        let halves = (sweep / PI - 1e-12).ceil().max(1.);
        let count = divisions(PI.min(sweep), radius, tolerance);
        check(self.points.len() as f64 + count * halves <= 2e6, INVALID)?;
        let at = |angle, z| {
            let (s, c) = trig(angle);
            [center[0] + radius * c, center[1] + radius * s, z]
        };
        let first = at(start_angle, z0);
        if let Some(prev) = self.points.last() {
            let delta = [prev[0] - first[0], prev[1] - first[1], prev[2] - first[2]];
            let scale = delta[0].abs().max(delta[1].abs()).max(delta[2].abs());
            if scale > 0. {
                let mut sum = 0.;
                let mut compensation = 0.;
                for d in delta {
                    let v = d / scale;
                    let part = v * v - compensation;
                    let next = sum + part;
                    compensation = (next - sum) - part;
                    sum = next;
                }
                check(sum.sqrt() * scale <= 0.001, INVALID)?;
            }
        } else {
            self.line(first, speed)?;
        }
        for i in 0..halves as usize {
            check(!cancelled(), "cancelled")?;
            let a = i as f64 * PI;
            let b = if i + 1 == halves as usize {
                sweep
            } else {
                (i + 1) as f64 * PI
            };
            let angle = start_angle + if clockwise { -a } else { a };
            let span = b - a;
            let start = self.points.len() - 1;
            let from = z0 + (z1 - z0) * (a / sweep);
            let to = if b == sweep {
                z1
            } else {
                z0 + (z1 - z0) * (b / sweep)
            };
            let steps = divisions(span, radius, tolerance) as usize;
            for j in 1..=steps {
                if j % 1024 == 0 {
                    check(!cancelled(), "cancelled")?;
                }
                let t = j as f64 / steps as f64;
                let phase = angle + (if clockwise { -1. } else { 1. }) * span * t;
                let z = if j == steps {
                    to
                } else {
                    from + (to - from) * t
                };
                self.line(at(phase, z), speed)?;
            }
            self.arcs.push(
                json!({"kind":"helix","start":start,"center":center,"radius":radius,
                "clockwise":clockwise,"startAngle":angle,"sweep":span,"tolerance":tolerance,
                "zStart":from,"zEnd":to,"end":self.points.len()-1}),
            );
        }
        Ok(())
    }
}

pub(in crate::machining) fn circular_helix(
    center: XY,
    radius: f64,
    turns: usize,
    clockwise: bool,
    z0: f64,
    z1: f64,
    cancelled: &dyn Fn() -> bool,
) -> Result<(Vec<[f64; 3]>, Vec<Value>)> {
    helix_from(0., center, radius, turns, clockwise, [z0, z1], cancelled)
}

/// The same helix from any angle of the circle.
pub(in crate::machining) fn helix_from(
    start_angle: f64,
    center: XY,
    radius: f64,
    turns: usize,
    clockwise: bool,
    [z0, z1]: [f64; 2],
    cancelled: &dyn Fn() -> bool,
) -> Result<(Vec<[f64; 3]>, Vec<Value>)> {
    let mut row = Row::default();
    row.sample_arc(
        cancelled,
        &json!({"meshTolerance":0.003}),
        center,
        radius,
        start_angle,
        turns as f64 * TAU,
        clockwise,
        z0,
        z1,
        0.,
    )?;
    Ok((row.points, row.arcs))
}
