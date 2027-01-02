//! P31. What a reopened roughing may ask for. Each field has one kind of
//! value and one range here, the ones of the comparison with the reference.
//! Anything else keeps the refusal of raster.rs, even an empty new field.
use super::super::{field, margins, size, triangle, triangles, Origin, Point, Value};
use super::round3;
use serde_json::json;

pub(super) const MAX_FACES: usize = 8;
/// Sides of the blank without its margins, in millimetres.
const SIZES: std::ops::RangeInclusive<f64> = 0.01..=250.;

pub(super) enum Rule {
    Word(&'static [&'static str]),
    Number(f64, f64),
    /// A number which the form may leave empty.
    Measure(f64, f64),
}

impl Rule {
    fn holds(&self, v: &Value) -> bool {
        let within = |lo: f64, hi: f64| v.as_f64().is_some_and(|n| (lo..=hi).contains(&n));
        match *self {
            Self::Word(list) => v.as_str().is_some_and(|s| list.contains(&s)),
            Self::Number(lo, hi) => within(lo, hi),
            Self::Measure(lo, hi) => v.is_null() || within(lo, hi),
        }
    }
}

pub(super) const FIELDS: [(&str, Rule); 32] = [
    ("allowance", Rule::Number(0., 5.)),
    ("areaMode", Rule::Word(&["stock"])),
    ("bottomMargin", Rule::Measure(0., 25.)),
    ("depth", Rule::Number(0.01, 20.)),
    ("diameter", Rule::Number(0.2, 25.)),
    ("direction", Rule::Word(&["x", "y"])),
    ("feed", Rule::Number(0.001, 1e6)),
    ("flute", Rule::Number(0.2, 100.)),
    ("flutes", Rule::Measure(1., 12.)),
    ("marginX", Rule::Number(0., 25.)),
    ("marginY", Rule::Number(0., 25.)),
    ("meshMode", Rule::Word(&["adaptive"])),
    ("meshTolerance", Rule::Number(0.005, 5.)),
    ("operation", Rule::Word(&["rough"])),
    ("originAxis", Rule::Word(&["x+", "x-", "y+", "y-"])),
    ("originPoint", Rule::Measure(0., 8.)),
    ("originRef", Rule::Word(&["model", "stock", "custom"])),
    ("originX", Rule::Measure(-300., 300.)),
    ("originY", Rule::Measure(-300., 300.)),
    (
        "originZ",
        Rule::Word(&["model-top", "stock-top", "bottom", "stock-bottom", "custom"]),
    ),
    ("originZValue", Rule::Measure(-300., 300.)),
    ("pathControl", Rule::Word(&["continuous"])),
    ("plunge", Rule::Number(0.001, 1e6)),
    ("reach", Rule::Measure(0.2, 200.)),
    ("resolution", Rule::Number(0.001, 1e6)),
    ("rpm", Rule::Number(0.001, 1e6)),
    ("safe", Rule::Number(0.01, 300.)),
    ("shankDiameter", Rule::Measure(0., 25.)),
    ("step", Rule::Number(0.01, 20.)),
    ("taperAngle", Rule::Measure(0.1, 44.9)),
    ("tool", Rule::Word(&["flat", "ball", "tapered-ball"])),
    ("top", Rule::Number(0., 25.)),
];

fn only(v: &Value, keys: &[&str]) -> bool {
    let map = v.as_object();
    map.is_some_and(|m| m.keys().all(|k| keys.contains(&k.as_str())))
}

/// Every field has a rule, and every rule is met.
fn ruled(p: &Value) -> bool {
    only(p, &FIELDS.each_ref().map(|(key, _)| *key))
        && FIELDS.iter().all(|(key, rule)| rule.holds(&p[*key]))
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum Kind {
    Flat,
    Ball,
    Taper,
}

/// Nominal request in millimetres. No planned value is stored here.
#[derive(Clone)]
pub(super) struct Request {
    pub faces: Vec<[Point; 3]>,
    pub size: Point,
    pub origin: Point,
    pub axes: [Point; 3],
    pub kind: Kind,
    pub diameter: f64,
    pub flute: f64,
    pub reach: f64,
    pub shank: f64,
    pub taper: f64,
    pub allowance: f64,
    pub margin: [f64; 2],
    pub step: f64,
    pub depth: f64,
    pub top: f64,
    pub bottom: f64,
    pub tolerance: f64,
    pub safe: f64,
    pub along_x: bool,
}

impl Request {
    pub fn read(input: &Value, origin: &Origin, limits: &Value) -> Option<Self> {
        let (model, p) = (&input["model"], &input["p"]);
        let free = |v: &Value| v.as_array().is_some_and(Vec::is_empty);
        let known = only(input, &["fixtures", "model", "p"])
            && input.get("fixtures").is_none_or(free)
            && only(model, &["size", "triangles"])
            && ruled(p);
        if !known {
            return None;
        }
        let size = size(model).ok()?;
        let (top, bottom) = (p["top"].as_f64()?, -size[2]);
        // A height band clips rows and a cleared region changes the blank.
        let whole = json!({"enabled": false, "top": top, "bottom": bottom,
            "stockTop": top, "assumesClearedAbove": false});
        if *limits != whole || !size.iter().all(|v| SIZES.contains(v)) {
            return None;
        }
        let list = triangles(model).ok().filter(|v| v.len() <= MAX_FACES)?;
        let faces = list.iter().map(|t| triangle(t).ok());
        let flute = p["flute"].as_f64()?;
        Some(Self {
            faces: faces.collect::<Option<_>>()?,
            size,
            origin: origin.position,
            axes: origin.axes,
            kind: match p["tool"].as_str()? {
                "flat" => Kind::Flat,
                "ball" => Kind::Ball,
                _ => Kind::Taper,
            },
            diameter: p["diameter"].as_f64()?,
            flute,
            reach: field(p, "reach", flute),
            shank: field(p, "shankDiameter", 0.),
            taper: field(p, "taperAngle", 0.),
            allowance: p["allowance"].as_f64()?,
            margin: margins(p),
            step: p["step"].as_f64()?,
            depth: p["depth"].as_f64()?,
            top,
            bottom,
            tolerance: p["meshTolerance"].as_f64()?,
            safe: p["safe"].as_f64()?,
            along_x: (p["direction"] == "x") != matches!(origin.axis_x, "y+" | "y-"),
        })
    }

    /// Bands of one layer after the first one, and layers.
    pub fn layout(&self) -> [f64; 2] {
        let c = usize::from(self.along_x);
        let width = self.size[c] + 2. * self.margin[c];
        let layers = (self.top - self.bottom) / self.depth;
        [(width / self.step).ceil(), layers.ceil()]
    }

    /// Program height not below `v`, back in the model. As the reference.
    pub fn ceil(&self, v: f64) -> f64 {
        let zero = self.origin[2];
        zero + ((v - zero) * 1000. - 1e-8).ceil() / 1000.
    }

    /// Height asked for one layer, counted from one.
    pub fn level(&self, layer: usize) -> f64 {
        self.bottom.max(self.top - layer as f64 * self.depth)
    }

    /// Position in the program, in micrometres of the work axes.
    pub fn work(&self, q: Point) -> Point {
        let d: Point = std::array::from_fn(|i| q[i] - self.origin[i]);
        self.axes.map(|a| {
            let v = 0. + a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
            (round3(v) * 1000.).round() + 0.
        })
    }

    /// The same position back in the model, as local-links.js reads it.
    pub fn rounded(&self, q: Point) -> Point {
        let w = self.work(q).map(|v| v / 1000.);
        std::array::from_fn(|i| {
            let back = (0..3).fold(0., |s, k| s + w[k] * self.axes[k][i]);
            self.origin[i] + back
        })
    }
}
