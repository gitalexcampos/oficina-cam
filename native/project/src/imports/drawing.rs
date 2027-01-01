//! Serialized DXF and vector contract. CAD chains retain the segment IDs of
//! dxf.js. Joining a gap never uses the looser arc approximation tolerance.
use super::{
    json,
    ImportError::{self, *},
    Value,
};
use std::f64::consts::{PI, TAU};
mod angles;
pub(crate) use angles::trig;
mod curves;
mod parse;
mod paths;
mod svg;
pub(super) use parse::read;
pub use paths::{drawing_paths, validate_drawing_selection, Circle, Path};
pub(crate) use paths::drawing_segment;
pub use svg::import_svg;

type Point = [f64; 2];
type Result<T> = std::result::Result<T, ImportError>;
const EPS: f64 = 1e-7;
const ARC_TOL: f64 = 0.002;
const LIMIT: usize = 40_000;
const BAD: ImportError = InvalidDrawing;
const UNITS: [(&str, f64); 25] = [
    ("", 0.),
    ("in", 25.4),
    ("ft", 304.8),
    ("mi", 1609344.),
    ("mm", 1.),
    ("cm", 10.),
    ("m", 1000.),
    ("km", 1e6),
    ("uin", 0.0000254),
    ("mil", 0.0254),
    ("yd", 914.4),
    ("angstrom", 1e-7),
    ("nm", 1e-6),
    ("um", 0.001),
    ("dm", 100.),
    ("dam", 10000.),
    ("hm", 100000.),
    ("gm", 1e12),
    ("au", 149597870700000.),
    ("ly", 9.4607304725808e18),
    ("pc", 3.08567758149137e19),
    ("usft", 1200000. / 3937.),
    ("usin", 100000. / 3937.),
    ("usyd", 3600000. / 3937.),
    ("usmi", 6336000000. / 3937.),
];
fn factor(unit: &str) -> Result<f64> {
    UNITS[1..]
        .iter()
        .find(|(k, _)| k == &unit)
        .map(|(_, n)| *n)
        .ok_or(Unit)
}
fn point(p: &Value) -> Result<Point> {
    if p.as_array().is_none_or(|p| p.len() != 2) {
        return Err(BAD);
    }
    Ok([p[0].as_f64().ok_or(BAD)?, p[1].as_f64().ok_or(BAD)?])
}
fn distance(a: Point, b: Point) -> f64 {
    let dx = (a[0] - b[0]).abs();
    let dy = (a[1] - b[1]).abs();
    let m = dx.max(dy);
    if m == 0. {
        return 0.;
    }
    let x = dx / m;
    let y = dy / m;
    m * (x * x + y * y).sqrt()
}
fn turn(x: f64) -> f64 {
    ((x % TAU) + TAU) % TAU
}
fn on_circle([x, y]: Point, r: f64, t: f64) -> Point {
    let (s, c) = trig(t);
    [x + r * c, y + r * s]
}

#[derive(Clone, Copy)]
struct Arc {
    c: Point,
    r: f64,
    t: f64,
    s: f64,
    full: bool,
}
#[derive(Clone, Copy, Default)]
struct Edge {
    a: Point,
    b: Point,
    arc: Option<Arc>,
    ring: Option<usize>,
    approx: bool,
}
impl Edge {
    fn endpoints(a: Point, b: Point) -> Self {
        Self {
            a,
            b,
            ..Self::default()
        }
    }
    fn from_arc(arc: Arc) -> Self {
        let Arc { c, r, t, s, .. } = arc;
        Self {
            a: on_circle(c, r, t),
            b: on_circle(c, r, t + s),
            arc: Some(arc),
            ..Self::default()
        }
    }
    fn full(&self) -> bool {
        self.arc.is_some_and(|a| a.full)
    }
    fn json(&self, place: impl Fn(Point) -> Point, scale: f64) -> Value {
        let mut edge = json!({"a":place(self.a),"b":place(self.b)});
        if let Some(arc) = self.arc {
            edge["c"] = json!(place(arc.c));
            edge["r"] = json!(arc.r * scale);
            edge["t"] = json!(arc.t);
            edge["s"] = json!(arc.s);
            if arc.full {
                edge["full"] = json!(true)
            }
        }
        if let Some(id) = self.ring {
            edge["ring"] = json!(id)
        }
        if self.approx {
            edge["approximated"] = json!(true)
        } else if self.arc.is_none() {
            edge["native"] = json!(true)
        }
        edge
    }
    fn decode(v: &Value, i: usize, vector: bool) -> Result<Self> {
        let a = point(&v["a"])?;
        let b = point(&v["b"])?;
        let full = v["full"] == true;
        let has_center = v.get("c").is_some_and(|x| !x.is_null());
        let flag = |k: &str| match v.get(k) {
            None => Ok(false),
            Some(Value::Bool(true)) => Ok(true),
            _ => Err(BAD),
        };
        let approx = flag("approximated")?;
        if approx && has_center || flag("native")? && (vector || approx || has_center) {
            return Err(BAD);
        }
        if a.iter().chain(&b).any(|x| x.abs() > 2000.001) || !full && distance(a, b) == 0. {
            return Err(BAD);
        }
        let ring = v
            .get("ring")
            .map(|r| {
                r.as_u64()
                    .filter(|&n| !full && n <= i as u64)
                    .map(|n| n as usize)
                    .ok_or(BAD)
            })
            .transpose()?;
        let arc = if has_center {
            let c = point(&v["c"])?;
            let r = v["r"].as_f64().ok_or(BAD)?;
            let t = v["t"].as_f64().ok_or(BAD)?;
            let s = v["s"].as_f64().ok_or(BAD)?;
            if !(0. < r && r <= 1e8 && s != 0. && s.abs() <= TAU)
                || full && s.abs() != TAU
                || distance(a, on_circle(c, r, t)) > EPS
                || distance(b, on_circle(c, r, t + s)) > EPS
            {
                return Err(BAD);
            }
            Some(Arc { c, r, t, s, full })
        } else {
            if full {
                return Err(BAD);
            }
            None
        };
        Ok(Self {
            a,
            b,
            arc,
            ring,
            approx,
        })
    }
}

fn bounds(edges: &[Edge]) -> (Point, Point) {
    let mut min = [f64::INFINITY; 2];
    let mut max = [f64::NEG_INFINITY; 2];
    let mut include = |p: Point| {
        for i in 0..2 {
            min[i] = min[i].min(p[i]);
            max[i] = max[i].max(p[i])
        }
    };
    for e in edges {
        include(e.a);
        include(e.b);
        if let Some(Arc { c, r, t, s, .. }) = e.arc {
            for i in 0..4 {
                let u = i as f64 * PI / 2.;
                if turn((u - t) * s.signum()) <= s.abs() + 1e-12 {
                    include(on_circle(c, r, u))
                }
            }
        }
    }
    (min, [max[0] - min[0], max[1] - min[1]])
}

/// Validate the original drawing object before reconstructing its topology.
/// The stock extends to 0.001 mm even on a flat, single-axis trace.
fn decode(d: &Value) -> Result<Vec<Edge>> {
    let name = d["name"].as_str().ok_or(BAD)?;
    if name.trim().is_empty() || name.encode_utf16().count() > 255 {
        return Err(BAD);
    }
    factor(d["unit"].as_str().ok_or(Unit)?)?;
    point(&d["originMM"])?;
    if !(0.001..=2000.).contains(&d["thickness"].as_f64().ok_or(BAD)?) {
        return Err(BAD);
    }
    let segments = d["segments"]
        .as_array()
        .filter(|s| !s.is_empty() && s.len() <= LIMIT)
        .ok_or(BAD)?;
    let vector = d.get("sourceFormat").is_some();
    if vector != d.get("vectorPaths").is_some()
        || vector && !matches!(d["sourceFormat"].as_str(), Some("svg" | "bitmap"))
    {
        return Err(BAD);
    }
    let edges = segments
        .iter()
        .enumerate()
        .map(|(i, e)| Edge::decode(e, i, vector))
        .collect::<Result<Vec<_>>>()?;
    let (min, size) = bounds(&edges);
    if size.iter().any(|x| !(0.0..=2000.000001).contains(x))
        || size.iter().all(|&x| x < 0.001)
        || min.iter().any(|x| x.abs() > EPS)
    {
        return Err(Dimensions);
    }
    if let Some(list) = d.get("sketchPoints") {
        for p in list
            .as_array()
            .filter(|a| !vector && a.len() <= LIMIT)
            .ok_or(BAD)?
        {
            if point(p)?.iter().any(|x| x.abs() > 1e8) {
                return Err(BAD);
            }
        }
    }
    Ok(edges)
}

pub fn drawing_size(d: &Value) -> Result<[f64; 3]> {
    let (_, size) = bounds(&decode(d)?);
    Ok([
        size[0].max(0.001),
        size[1].max(0.001),
        d["thickness"].as_f64().ok_or(BAD)?,
    ])
}
