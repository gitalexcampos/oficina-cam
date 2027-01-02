//! normalizeLeads, and the normalized option as the planners read it.
use super::*;

fn check(ok: bool) -> Plan<()> {
    if ok {
        return Ok(());
    }
    Err(INVALID.into())
}

fn finishing(op: &str) -> bool {
    matches!(op, "parallel" | "zContour" | "scallop")
}

fn number(v: &Value, min: f64, max: f64) -> Plan<f64> {
    v.as_f64()
        .filter(|x| (min..=max).contains(x))
        .ok_or_else(|| INVALID.into())
}

/// A field that JavaScript replaces only when it is absent.
fn flag(v: &Value, key: &str, default: bool) -> Plan<bool> {
    v.get(key)
        .map_or(Some(default), Value::as_bool)
        .ok_or_else(|| INVALID.into())
}

fn coordinates(v: &Value) -> Plan<Value> {
    check(v.is_object())?;
    let kind = v.get("kind").map_or(Some("point"), Value::as_str);
    let kinds = ["point", "vertex", "edge", "center", "arc-center"];
    let kind = kind.filter(|k| kinds.contains(k)).ok_or(INVALID)?;
    let mut out =
        json!({"kind":kind,"x":number(&v["x"], -1e6, 1e6)?,"y":number(&v["y"], -1e6, 1e6)?});
    if let Some(id) = v.get("id") {
        let text = id.as_str().ok_or(INVALID)?;
        check(!text.is_empty() && text.encode_utf16().count() <= 256)?;
        out["id"] = id.clone();
    }
    Ok(out)
}

fn position(v: Option<&Value>, op: &str) -> Plan<Value> {
    let Some(v) = v else {
        return Ok(json!({"mode":"auto"}));
    };
    check(v.is_object())?;
    let more = match v.get("additional") {
        Some(list) => list.as_array().ok_or(INVALID)?.as_slice(),
        None => &[],
    };
    check(more.len() < 256)?;
    let mode = v.get("mode").map_or(Some("auto"), Value::as_str);
    if mode == Some("auto") {
        check(more.is_empty())?;
        return Ok(json!({"mode":"auto"}));
    }
    let mode = mode
        .filter(|m| matches!(*m, "preferred" | "required"))
        .ok_or(INVALID)?;
    let first = coordinates(v)?;
    let mut out = json!({"mode":mode});
    if let (Some(out), Some(first)) = (out.as_object_mut(), first.as_object()) {
        out.extend(first.clone());
    }
    if more.is_empty() {
        return Ok(out);
    }
    if !finishing(op) && !matches!(op, "contours2d" | "adaptive3d" | "adaptive2d") {
        return Err(INCOMPATIBLE.into());
    }
    let mut points = vec![first];
    for raw in more {
        let point = coordinates(raw)?;
        check(raw.get("additional").is_none() && raw.get("mode").is_none_or(|m| m == mode))?;
        let at = place(&point);
        check(
            !points
                .iter()
                .any(|q| selection::distance(place(q), at) < 1e-6),
        )?;
        points.push(point);
    }
    points.remove(0);
    out["additional"] = Value::Array(points);
    Ok(out)
}

fn place(v: &Value) -> Point {
    ["x", "y"].map(|k| v[k].as_f64().unwrap_or(f64::NAN))
}

fn shape(v: Option<&Value>) -> Plan<Value> {
    let empty = json!({});
    let v = v.unwrap_or(&empty);
    check(v.is_object())?;
    let side = v.get("side").map_or(Some("auto"), Value::as_str);
    let side = side
        .filter(|s| matches!(*s, "auto" | "left" | "right"))
        .ok_or(INVALID)?;
    let read = |key: &str, default: f64, max: f64| {
        v.get(key)
            .map_or(Ok(default), |value| number(value, 0., max))
    };
    let long = |key: &str| {
        let d = read(key, 0., 10000.)?;
        check(d == 0. || d >= 0.001)?;
        Ok::<_, String>(d)
    };
    let (length, radius, vertical) = (long("length")?, long("radius")?, long("vertical")?);
    let angle = read("angle", 90., 180.)?;
    Ok(json!({"length":length,"radius":radius,"angle":angle,"vertical":vertical,"side":side}))
}

/// `None` when the option is turned off, whatever else it carries.
pub(in crate::machining) fn normalize(v: &Value, op: &str) -> Plan<Option<Value>> {
    check(v.is_object())?;
    if v["enabled"] == false {
        return Ok(None);
    }
    check(v["enabled"] == true)?;
    let (reverse, matching) = (flag(v, "reverse", false)?, flag(v, "match", true)?);
    let (incoming, outgoing) = (shape(v.get("in"))?, shape(v.get("out"))?);
    let flat = |s: &Value| s["radius"] != 0. && s["angle"] == 0.;
    check(!flat(&incoming) && (matching || !flat(&outgoing)))?;
    let adaptive = op == "adaptive2d";
    let entry = if adaptive && v["entry"]["mode"] == "helix" {
        check(v["entry"].as_object().is_some_and(|o| o.len() == 1))?;
        json!({"mode":"helix"})
    } else {
        position(v.get("entry"), op)?
    };
    // An adaptive position is the centre of a helix, never an exit.
    let free = |s: &Spot| s.id.is_none() || s.kind != "point";
    let leaves = &v["exit"]["mode"];
    if adaptive && (reverse || active(leaves) && leaves != "auto" || spots(&entry).iter().any(free))
    {
        return Err(INCOMPATIBLE.into());
    }
    let exit = position(v.get("exit"), op)?;
    let required = entry["mode"] == "required" || exit["mode"] == "required";
    let mut out = json!({"enabled":true,"entry":entry,"exit":exit,"reverse":reverse,
        "match":matching,"in":incoming,"out":outgoing});
    for key in ["optimizeTransfers", "reduceFragments"] {
        if !flag(v, key, false)? {
            continue;
        }
        if !finishing(op) {
            return Err(INCOMPATIBLE.into());
        }
        out[key] = json!(true);
    }
    if finishing(op) {
        let follow = flag(v, "followSurface", op != "zContour")?;
        if reverse || required || op == "zContour" && follow {
            return Err(INCOMPATIBLE.into());
        }
        out["followSurface"] = json!(follow);
        if flag(v, "precleared", false)? {
            out["precleared"] = json!(true);
        }
    }
    let round = |s: &Spot| !matches!(s.kind.as_str(), "point" | "center");
    let mut all = spots(&out["entry"]);
    all.extend(spots(&out["exit"]));
    if op == "adaptive3d" && (reverse || required || all.iter().any(round)) {
        return Err(INCOMPATIBLE.into());
    }
    Ok(Some(out))
}

/// One position that the operator picked.
#[derive(Clone)]
pub(in crate::machining) struct Spot {
    pub point: Point,
    pub kind: String,
    pub id: Option<String>,
    pub required: bool,
}

/// leadPositions: the first pick and the alternatives, in the same mode.
fn spots(v: &Value) -> Vec<Spot> {
    if v["mode"] == "auto" || v["mode"] == "helix" {
        return Vec::new();
    }
    let more = v["additional"].as_array().map_or(&[][..], Vec::as_slice);
    std::iter::once(v)
        .chain(more)
        .map(|q| Spot {
            point: place(q),
            kind: q["kind"].as_str().unwrap_or("point").into(),
            id: q["id"].as_str().map(Into::into),
            required: v["mode"] == "required",
        })
        .collect()
}

#[derive(Clone, Copy, PartialEq)]
pub(in crate::machining) enum Side {
    Left,
    Right,
}

impl Side {
    pub fn other(self) -> Self {
        match self {
            Self::Left => Self::Right,
            Self::Right => Self::Left,
        }
    }
}

#[derive(Clone, Copy)]
pub(in crate::machining) struct Shape {
    pub length: f64,
    pub radius: f64,
    pub angle: f64,
    pub vertical: f64,
    /// `None` leaves the side to the strategy.
    pub side: Option<Side>,
}

impl Shape {
    fn read(v: &Value) -> Self {
        let n = |key: &str| v[key].as_f64().unwrap_or(f64::NAN);
        Self {
            length: n("length"),
            radius: n("radius"),
            angle: n("angle"),
            vertical: n("vertical"),
            side: match v["side"].as_str() {
                Some("left") => Some(Side::Left),
                Some("right") => Some(Side::Right),
                _ => None,
            },
        }
    }

    pub fn active(&self) -> bool {
        self.length != 0. || self.radius != 0. || self.vertical != 0.
    }
}

/// The option after `prepare`.
pub(in crate::machining) struct Leads {
    pub entries: Vec<Spot>,
    pub exits: Vec<Spot>,
    pub reverse: bool,
    matching: bool,
    incoming: Shape,
    outgoing: Shape,
}

impl Leads {
    pub fn read(v: &Value) -> Plan<Self> {
        check(v["enabled"] == true)?;
        Ok(Self {
            entries: spots(&v["entry"]),
            exits: spots(&v["exit"]),
            reverse: v["reverse"] == true,
            matching: v["match"] == true,
            incoming: Shape::read(&v["in"]),
            outgoing: Shape::read(&v["out"]),
        })
    }

    /// `None` when the operation has no leads, or has them turned off.
    pub fn of(p: &Value) -> Plan<Option<Self>> {
        let on = p.get("leads").filter(|v| v["enabled"] != false);
        on.map(Self::read).transpose()
    }

    pub fn shape(&self, incoming: bool) -> Shape {
        if incoming || self.matching {
            self.incoming
        } else {
            self.outgoing
        }
    }

    /// The operation keeps its own ends, direction and heights.
    pub fn automatic(&self) -> bool {
        let moved = self.incoming.active() || !self.matching && self.outgoing.active();
        self.entries.is_empty() && self.exits.is_empty() && !self.reverse && !moved
    }

    /// Only the ends and the direction of the cut change.
    pub fn plain(&self) -> bool {
        let plain = |s: &Shape| !s.active() && s.side.is_none();
        plain(&self.incoming) && plain(&self.outgoing)
    }
}
