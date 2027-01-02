//! P24. What a pair may ask for, read only from the request. Every field has
//! one kind of value here. Anything else keeps the refusal.
use super::super::{slope_for_angle, value, Origin, Point, Pose, Source, Value};
use super::{ceil, exact, grid, Grid, UNIT};
use serde_json::Map;

/// Room left between the stock and the shank or the holder, in millimetres.
const SHOULDER: f64 = 0.5;
/// Smallest cutter of the form. Under it, one micrometre is no longer small.
const NARROWEST: f64 = 0.1;
/// Lowest feed that the emitted program can represent, in mm/min.
const SLOWEST: f64 = 0.001;
const MAX_LAYERS: f64 = 1000.;

/// Values sent by the form. An empty number arrives as null.
#[derive(Clone, Copy)]
pub(super) enum Kind {
    Number,
    /// A number which older projects may also leave as an empty text.
    Measure,
    Flag,
    Text,
    List,
}

impl Kind {
    pub(super) fn holds(self, v: &Value) -> bool {
        v.is_null()
            || match self {
                Self::Number => v.is_number(),
                Self::Measure => v.is_number() || v == "",
                Self::Flag => v.is_boolean(),
                Self::Text => v.is_string(),
                Self::List => v.is_array(),
            }
    }
}

const ROOT: [&str; 4] = ["model", "p", "job", "fixtures"];
const MODEL: [&str; 4] = ["dxf", "orientation", "size", "triangles"];
/// `sketchPoints` are marks for holes. No contour reads them.
const DRAWING: [&str; 6] = [
    "name",
    "originMM",
    "segments",
    "sketchPoints",
    "thickness",
    "unit",
];

/// Fields which the contour reads.
const PARAMETERS: [(&str, Kind); 52] = [
    ("allowance", Kind::Number),
    ("areaMode", Kind::Text),
    ("bottomMargin", Kind::Number),
    ("depth", Kind::Number),
    ("diameter", Kind::Number),
    ("direction", Kind::Text),
    ("dxfProfileIds", Kind::List),
    ("feed", Kind::Number),
    ("flute", Kind::Number),
    ("flutes", Kind::Number),
    ("limitBottomOffset", Kind::Number),
    ("limitBottomRef", Kind::Text),
    ("limitTopOffset", Kind::Number),
    ("limitTopRef", Kind::Text),
    ("marginX", Kind::Number),
    ("marginY", Kind::Number),
    ("operation", Kind::Text),
    ("originAxis", Kind::Text),
    ("originPoint", Kind::Number),
    ("originRef", Kind::Text),
    ("originX", Kind::Number),
    ("originY", Kind::Number),
    ("originZ", Kind::Text),
    ("originZValue", Kind::Number),
    ("pathControl", Kind::Text),
    ("plunge", Kind::Number),
    ("profileDirection", Kind::Text),
    ("profileFinishTurns", Kind::Number),
    ("profileOffset", Kind::Number),
    ("profileOffsetEnabled", Kind::Flag),
    ("profilePassMode", Kind::Text),
    ("profileRampAngle", Kind::Number),
    ("profileRampFeed", Kind::Number),
    ("profileRampStep", Kind::Number),
    ("profileTabCount", Kind::Number),
    ("profileTabHeight", Kind::Number),
    ("profileTabPoints", Kind::List),
    ("profileTabPosition", Kind::Text),
    ("profileTabShape", Kind::Text),
    ("profileTabSpacing", Kind::Number),
    ("profileTabWidth", Kind::Number),
    ("profileTabs", Kind::Flag),
    ("profileWidth", Kind::Number),
    ("reach", Kind::Measure),
    ("resolution", Kind::Number),
    ("rpm", Kind::Number),
    ("safe", Kind::Number),
    ("shankDiameter", Kind::Measure),
    ("silhouetteSide", Kind::Text),
    ("step", Kind::Number),
    ("tool", Kind::Text),
    ("top", Kind::Number),
];

/// Fields of other operations and cutters which app.js sends with every
/// contour. The reference gives the same motion for any value of them, and
/// the tests compare both planners field by field.
pub(super) const OTHERS: [(&str, Kind); 15] = [
    ("adaptiveFineStep", Kind::Number),
    ("adaptiveHelixDiameter", Kind::Number),
    ("adaptiveLoad", Kind::Number),
    ("adaptiveRampAngle", Kind::Number),
    ("areaFaces", Kind::List),
    ("contourHeight", Kind::Text),
    ("faceAngle", Kind::Number),
    ("faceExtension", Kind::Number),
    ("facePattern", Kind::Text),
    ("faceSelectionMode", Kind::Text),
    ("faceZ", Kind::Number),
    ("libraryToolId", Kind::Text),
    ("meshMode", Kind::Text),
    ("meshTolerance", Kind::Number),
    ("taperAngle", Kind::Number),
];

fn known(v: &Value, keys: &[&str]) -> bool {
    let named = |map: &Map<String, Value>| map.keys().all(|k| keys.contains(&k.as_str()));
    v.as_object().is_some_and(named)
}

fn empty(v: &Value) -> bool {
    v.is_null() || v.as_array().is_some_and(Vec::is_empty)
}

/// Nothing comes along without a rule which was read for these pairs.
fn carried(input: &Value) -> bool {
    let (job, model, p) = (&input["job"], &input["model"], &input["p"]);
    let holds = |(key, v): (&String, &Value)| {
        let mut fields = PARAMETERS.iter().chain(&OTHERS);
        fields.any(|(name, kind)| name == key && kind.holds(v))
    };
    let still = |v: &Vec<Value>| v.len() == 3 && v.iter().all(|a| a.as_f64() == Some(0.));
    known(input, &ROOT)
        && empty(&input["fixtures"])
        && (job.is_null() || known(job, &["profileSpindle"]))
        && known(model, &MODEL)
        && empty(&model["triangles"])
        && (model["orientation"].is_null() || model["orientation"].as_array().is_some_and(still))
        && known(&model["dxf"], &DRAWING)
        && p.as_object().is_some_and(|map| map.iter().all(holds))
        && empty(&p["areaFaces"])
}

/// Nominal request. Nothing in this structure is read from planned rows.
pub(super) struct Request {
    pub(super) centers: [Point; 2],
    pub(super) radii: [f64; 2],
    pub(super) origin: Pose,
    pub(super) cutter: f64,
    pub(super) safe: f64,
    pub(super) top: f64,
    pub(super) levels: Vec<i64>,
    pub(super) clockwise: bool,
    pub(super) feed: f64,
    pub(super) ramp_feed: f64,
    /// Tangent of the requested angle.
    pub(super) slope: f64,
    /// Requested descent of one turn.
    pub(super) pitch: f64,
    pub(super) tabs: Option<Tabs>,
}

pub(super) struct Tabs {
    pub(super) count: usize,
    pub(super) width: f64,
    /// Lowest program height which does not touch a tab.
    pub(super) roof: i64,
    /// The same roof before rounding, over the program origin.
    pub(super) top: f64,
    /// The only height that a pass may take over a tab.
    pub(super) shelf: i64,
    /// Radial extent of the support strip beyond the nominal wall.
    pub(super) strip: f64,
}

impl Request {
    /// Supported requests. Everything omitted here stays refused as before.
    pub(super) fn read(
        input: &Value,
        origin: &Origin,
        limits: &Value,
        sources: &[Source],
    ) -> Option<Self> {
        let p = &input["p"];
        let [a, b] = sources else {
            return None;
        };
        let identity = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]];
        let shared = p["silhouetteSide"] != "inside"
            && p["tool"] == "flat"
            && origin.axes == identity
            && p["profileOffsetEnabled"] != true
            && value(p, "profileWidth", 0.) == 0.
            // The pass of one profile would take the stock left on the other.
            && p["allowance"].as_f64() == Some(0.)
            && value(p, "profileFinishTurns", 1.) == 1.;
        if !shared || !carried(input) || limits["assumesClearedAbove"] == true {
            return None;
        }
        let oz = origin.position[2];
        let top = p["top"].as_f64()?;
        let bottom = limits["bottom"].as_f64()?;
        let safe = p["safe"].as_f64()?;
        let depth = top - bottom;
        let aligned = (top - oz) * 1000.;
        let diameter = p["diameter"].as_f64()?;
        let flute = p["flute"].as_f64()?;
        // Without a measure, the holder may start where the flute ends and the
        // shank may be wider than the cutter. Both keep their room.
        let holder = p["reach"].as_f64().unwrap_or(flute) - SHOULDER;
        let shank = p["shankDiameter"].as_f64();
        let narrow = shank.is_some_and(|d| d > 0. && d <= diameter);
        let reach = holder.min(if narrow { flute } else { flute - SHOULDER });
        let heights = limits["stockTop"].as_f64()? == top && safe > top && bottom < top;
        if !heights || diameter < NARROWEST || grid(top - oz)? as f64 != aligned {
            return None;
        }
        let multiple = p["profilePassMode"] == "multiple";
        let continuous = p["profilePassMode"] == "continuous";
        if !multiple && !continuous && p["profilePassMode"] != "single" {
            return None;
        }
        let down = if multiple {
            p["depth"].as_f64()?
        } else {
            depth
        };
        let layers = (depth / down).ceil();
        if !(1.0..=MAX_LAYERS).contains(&layers) {
            return None;
        }
        let levels: Vec<i64> = (1..=layers as usize)
            .map(|k| ceil(bottom.max(top - k as f64 * down), oz))
            .collect();
        // As asked for, and as the program emits the last layer.
        let deepest = i128::from(aligned as i64 - levels[levels.len() - 1]) * UNIT;
        if depth > reach || deepest > exact(reach)? {
            return None;
        }
        let spindle = &input["job"]["profileSpindle"];
        let forward = spindle.is_null() || spindle == "cw";
        let clockwise = match p["profileDirection"].as_str() {
            Some("climb") => forward,
            Some("conventional") => !forward,
            _ => false,
        };
        let plunge = p["plunge"].as_f64()?;
        let out = Self {
            centers: [a.center, b.center],
            radii: [a.radius, b.radius],
            origin: origin.position,
            cutter: diameter / 2.,
            safe,
            top,
            levels,
            clockwise,
            feed: p["feed"].as_f64()?,
            ramp_feed: if continuous {
                value(p, "profileRampFeed", plunge)
            } else {
                plunge
            },
            slope: slope_for_angle(2. * value(p, "profileRampAngle", 2.)),
            pitch: if continuous {
                value(p, "profileRampStep", 0.5)
            } else {
                f64::INFINITY
            },
            tabs: Tabs::read(p, limits, oz)?,
        };
        let sizes = [out.cutter, out.radii[0], out.radii[1], out.slope, out.pitch];
        let feeds = [plunge, out.feed, out.ramp_feed];
        if !feeds.iter().all(|&v| v >= SLOWEST) {
            return None;
        }
        // Each tab takes less than a third of its own turn.
        let wide = |tabs: &Tabs| out.radii.iter().any(|r| tabs.width > 2. * r);
        if out.tabs.as_ref().is_some_and(wide) {
            return None;
        }
        sizes.iter().all(|&v| v > 0.).then_some(out)
    }

    pub(super) fn work(&self, q: Pose) -> Option<Grid> {
        let [x, y, z] = self.origin;
        Some([grid(q[0] - x)?, grid(q[1] - y)?, grid(q[2] - z)?])
    }

    pub(super) fn height(&self, z: f64) -> Option<i64> {
        grid(z - self.origin[2])
    }

    /// A program height as the planner stores it, without rounding error.
    pub(super) fn stored(&self, level: i64) -> f64 {
        self.origin[2] + level as f64 / 1000.
    }
}

impl Tabs {
    fn read(p: &Value, limits: &Value, oz: f64) -> Option<Option<Self>> {
        if p["profileTabs"] != true {
            return Some(None);
        }
        let shape = &p["profileTabShape"];
        let rectangular = shape.is_null() || shape == "rectangular";
        let bottom = limits["bottom"].as_f64()?;
        let base = value(limits, "spoilboardTop", bottom);
        if !rectangular || p["profileTabPosition"] != "count" || base != bottom {
            return None;
        }
        let top = bottom + value(p, "profileTabHeight", 1.);
        Some(Some(Self {
            count: value(p, "profileTabCount", 4.) as usize,
            width: value(p, "profileTabWidth", 4.),
            roof: ceil(top, oz),
            top: top - oz,
            // Two micrometres over the roof, as profile-2d.js.
            shelf: ceil(top + 0.002, oz),
            strip: p["diameter"].as_f64()? + 0.02,
        }))
    }
}
