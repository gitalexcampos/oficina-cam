//! File constraints only. Validation by the operation remains mandatory before CAM.
use super::*;

pub(super) fn view(v: &Value) -> Result<()> {
    use std::f64::consts::{FRAC_PI_2, PI};
    check(v.is_object())?;
    for (k, lo, hi) in [
        ("yaw", -1e8, 1e8),
        ("panX", -1e8, 1e8),
        ("panY", -1e8, 1e8),
        ("pitch", -FRAC_PI_2, FRAC_PI_2),
        ("roll", -PI, PI),
        ("zoom", 0.25, 20.),
        ("lightAngle", 0., 360.),
        ("contrast", 0., 100.),
    ] {
        if let Some(n) = v.get(k) {
            number(n, lo, hi)?;
        }
    }
    if let Some(n) = v.get("simulationSpeed") {
        check(matches!(n.as_u64(), Some(1 | 10 | 50 | 200)))?;
    }
    for k in ["showPath", "showLimits", "showTool"] {
        check(v.get(k).is_none_or(Value::is_boolean))?;
    }
    for (k, options) in [
        ("simulationQuality", "standard detail finish"),
        ("simulationView", "stock model"),
        (
            "simulationMaterial",
            "default wood walnut oak pine ipe peroba mdf plywood aluminum graphite steel",
        ),
        ("lighting", "studio raking"),
    ] {
        if let Some(s) = v.get(k) {
            check(options.split_whitespace().any(|o| s == o))?;
        }
    }
    Ok(())
}
// checkedOriginReference in origin-geometry.js. A well-formed reference is
// still only an input. Review against the live geometry precedes calculation.
pub(crate) fn origin(setup: &Value, r: &Value) -> Result<()> {
    let lengths: &[usize] = match r["kind"].as_str() {
        Some("point" | "vertex") => &[0],
        Some("endpoint" | "arc" | "circle") => &[4, 5],
        Some("midpoint") => &[4, 5, 6],
        Some("hole") => &[1],
        _ => return Err(Error::Invalid),
    };
    let n = list(&r["support"], 6)?.len();
    check(lengths.contains(&n))?;
    vector(&r["support"], n, -1e8, 1e8)?;
    vector(&r["point"], 3, -1e8, 1e8)?;
    let key = r["key"].as_str().ok_or(Error::Invalid)?;
    check(
        key == "rim"
            || (2..=21).contains(&key.len())
                && matches!(key.as_bytes()[0], b'#' | b'p' | b'd')
                && key.as_bytes()[1..].iter().all(u8::is_ascii_digit),
    )?;
    check(
        r.get("instance").is_none_or(id)
            && r.get("stale").is_none_or(|v| v == true)
            && setup["originRef"] == "custom"
            && setup["originX"].as_f64() == r["point"][0].as_f64()
            && setup["originY"].as_f64() == r["point"][1].as_f64(),
    )
}

fn parameters(p: &Value, setup: bool, draft: bool) -> Result<()> {
    check(p.is_object())?;
    for &k in fields::NUMBERS {
        if !setup || fields::SETUP.contains(&k) {
            if let Some(v) = p.get(k).filter(|n| !n.is_null()) {
                number(v, -1e8, 1e8)?;
            }
        }
    }
    for &(k, options) in fields::CHOICES {
        if !setup || fields::SETUP.contains(&k) {
            if let Some(v) = p.get(k) {
                check(options.iter().any(|s| v == s))?;
            }
        }
    }
    if setup {
        return check(p.get("assemblyIds").is_none());
    }
    check(p["operation"].is_string())?;
    if let Some(key) = p.get("libraryToolId") {
        check(key.is_null() || key == "" || id(key))?;
    }
    check(p.get("smoothPath").is_none_or(Value::is_boolean))?;
    check(p["smoothPath"] != true || p["operation"] == "parallel")?;
    if !p["faceAngle"].is_null() {
        number(&p["faceAngle"], 1., 60.)?;
    }
    if let Some(cavities) = p.get("areaCavities") {
        for cavity in list(cavities, 10000)? {
            number(&cavity["planeZ"], -1e8, 1e8)?;
            vector(&cavity["seed"], 2, -1e8, 1e8)?;
            check(
                cavity
                    .get("clippedToModelBounds")
                    .is_none_or(Value::is_boolean),
            )?;
            let loops = list(&cavity["loops"], 10000)?;
            check(!loops.is_empty())?;
            for contour in loops {
                let vertices = list(contour, 250000)?;
                check(vertices.len() >= 3)?;
                for point in vertices {
                    vector(point, 2, -1e8, 1e8)?;
                }
            }
        }
    }
    if let Some(profile) = p.get("cadProfile") {
        text(&profile["matchKey"], 48000, false)?;
        if let Some(z) = profile.get("planeZ") {
            number(z, -1e8, 1e8)?;
        }
    }
    for k in [
        "faceMultiPass",
        "profileTabs",
        "adaptiveEngagement",
        "restMachining",
        "adaptive2dFinish",
        "scallopRefine",
    ] {
        check(p.get(k).is_none_or(Value::is_boolean))?;
    }
    check(p["restMachining"] != true || p["operation"] == "adaptive3d")?;
    check(p["adaptiveEngagement"] != true || p["operation"] == "adaptive3d")?;
    for k in ["faceMarginX", "faceMarginY", "faceExtraPasses", "flutes"] {
        let Some(v) = p.get(k) else { continue };
        if draft && v.is_null() {
            continue;
        }
        match k {
            "faceExtraPasses" => {
                integer(v, 1, 100000)?;
            }
            "flutes" => {
                integer(v, 1, 12)?;
            }
            _ => {
                number(v, 0., 10000.)?;
            }
        }
    }
    if let Some(points) = p.get("profileTabPoints") {
        for point in list(points, 2000)? {
            vector(point, 2, -1e8, 1e8)?;
        }
    }
    if let Some(v) = p.get("smoothingTolerance") {
        if !(draft && v.is_null()) {
            check(number(v, 0., 1e8)? > 0.)?;
        }
    }
    Ok(())
}
fn entry(r: &Value, editor: bool) -> Result<()> {
    if let Some(c) = r.get("coolant") {
        check(matches!(c.as_str(), Some("off" | "mist" | "air" | "flood")))?;
    }
    for k in ["needsAreaReview", "collisionBlocked"] {
        check(r.get(k).is_none_or(Value::is_boolean))?;
    }
    if editor {
        let t = r.get("toolNumber").ok_or(Error::Invalid)?;
        if !t.is_null() {
            number(t, -1e8, 1e8)?;
        }
        if let Some(n) = r.get("name") {
            text(n, 80, true)?;
        }
        for k in ["editingDirty", "pending", "rotationPending"] {
            check(r.get(k).is_none_or(Value::is_boolean))?;
        }
        if let Some(items) = r.get("rotationInputs") {
            let inputs = list(items, 3)?;
            check(inputs.len() == 3)?;
            for item in inputs.iter().filter(|x| !x.is_null()) {
                number(item, -360000., 360000.)?;
            }
        }
    } else {
        text(&r["name"], 80, false)?;
        integer(&r["toolNumber"], 1, 999)?;
        check(r.get("selected").is_none_or(Value::is_boolean))?;
    }
    parameters(&r["parameters"], false, editor)
}
fn fixtures(v: &Value) -> Result<()> {
    let mut seen = HashSet::new();
    for f in list(v, 64)? {
        check(id(&f["id"]) && seen.insert(f["id"].as_str()))?;
        text(&f["name"], 80, false)?;
        check(f["type"] == "box" || f["type"] == "cylinder")?;
        for k in ["x", "y", "z"] {
            number(&f[k], -1e5, 1e5)?;
        }
        for k in ["width", "depth", "height", "diameter", "viseCapacity"] {
            if let Some(v) = f.get(k) {
                check(number(v, 0., 10000.)? > 0.)?;
            }
        }
        if let Some(n) = f.get("rotation") {
            number(n, -360000., 360000.)?;
        }
        if let Some(n) = f.get("clearance") {
            number(n, 0., 1000.)?;
        }
        check(f.get("viseCapacity").is_none() || f["type"] == "box")?;
        check(f.get("anchor").is_none() || f["anchor"] == "table")?;
    }
    Ok(())
}
fn travel(input: &Value, axis: &str, targets: &[&str]) -> Result<()> {
    let coordinate = |key: &str| -> Result<f64> {
        let n = number(&input[key], -1e6, 1e6)?;
        check((n * 1000.).round() / 1000. == n)?;
        Ok(n)
    };
    let lo = coordinate(&format!("min{axis}"))?;
    let hi = coordinate(&format!("max{axis}"))?;
    check(lo < hi && !targets.is_empty())?;
    for k in targets {
        check((lo..=hi).contains(&coordinate(k)?))?;
    }
    Ok(())
}
pub(crate) fn machine(m: &Value) -> Result<()> {
    check(m.is_object())?;
    if let Some(r) = m.get("retractReference") {
        check(r.as_object().is_some_and(|o| {
            o.keys()
                .all(|k| matches!(k.as_str(), "minZ" | "maxZ" | "parkZ" | "storedZ" | "parkXY"))
        }))?;
        let targets: Vec<_> = ["parkZ", "storedZ"]
            .into_iter()
            .filter(|k| r.get(k).is_some())
            .collect();
        travel(r, "Z", &targets)?;
        if let Some(xy) = r.get("parkXY") {
            check(r.get("parkZ").is_some() && xy.as_object().is_some_and(|o| o.len() == 6))?;
            travel(xy, "X", &["x"])?;
            travel(xy, "Y", &["y"])?;
        }
    }
    if let Some(t) = m.get("tapping") {
        check(
            t.as_object().is_some_and(|o| o.len() == 7)
                && t["controller"] == "linuxcnc"
                && t["synchronized"] == true
                && t["positionFeedback"] == true
                && t["reversible"] == true,
        )?;
        let min = integer(&t["minRPM"], 1, 1_000_000)?;
        integer(&t["maxRPM"], min, 1_000_000)?;
        number(&t["overrun"], 0.001, 10000.)?;
    }
    if let Some(axes) = m.get("axes") {
        for (axis, values) in axes.as_object().ok_or(Error::Invalid)? {
            check(matches!(axis.as_str(), "x" | "y" | "z"))?;
            for (k, n) in values.as_object().ok_or(Error::Invalid)? {
                let limit = match k.as_str() {
                    "maxFeed" => 1e6,
                    "acceleration" => 1e5,
                    _ => return Err(Error::Invalid),
                };
                check(number(n, 0., limit)? > 0.)?;
            }
        }
    }
    for (k, limit) in [
        ("maxFeed", 1e6),
        ("acceleration", 1e5),
        ("rapidFeed", 1e6),
        ("junctionDeviation", 100.),
        ("toolChangeSeconds", 86400.),
        ("holderDiameter", 2000.),
        ("holderLength", 2000.),
    ] {
        if let Some(x) = m.get(k) {
            if k.starts_with("holder") && (x.is_null() || x == "") {
                continue;
            }
            let n = number(x, 0., limit)?;
            check(n > 0. || matches!(k, "junctionDeviation" | "toolChangeSeconds"))?;
        }
    }
    if let Some(a) = m.get("rotaryA") {
        check(matches!(a["side"].as_str(), Some("x+" | "x-")))?;
        for k in ["maxFeed", "acceleration", "minAngle", "maxAngle"] {
            number(&a[k], -1e8, 1e8)?;
        }
        check(number(&a["minAngle"], -360., 0.)? < number(&a["maxAngle"], 0., 360.)?)?;
        number(&a["maxFeed"], 1., 360000.)?;
        number(&a["acceleration"], 0.001, 100000.)?;
        check(a.get("jaws").is_none() || a["chuck"].is_object())?;
        for k in ["continuous", "autoAvoid", "exampleHardware"] {
            check(a.get(k).is_none_or(Value::is_boolean))?;
        }
        for k in ["outputAxis", "orientation"] {
            check(a.get(k).is_none_or(|v| v == "A" || v == "B"))?;
        }
        if let Some(m) = a.get("safetyMargin") {
            number(m, 0., 1000.)?;
        }
        for (k, keys) in [
            ("chuck", "diameter length"),
            ("jaws", "count gripDiameter depth width height phase"),
            ("tailstock", "diameter length tipDiameter tipLength"),
        ] {
            if let Some(part) = a.get(k).filter(|p| !p.is_null()) {
                for field in keys.split_whitespace() {
                    match field {
                        "phase" => {
                            number(&part[field], -360., 360.)?;
                        }
                        "count" => {
                            integer(&part[field], 2, 12)?;
                        }
                        _ => {
                            number(&part[field], 0.001, 10000.)?;
                        }
                    }
                }
            }
        }
    }
    Ok(())
}
pub(super) fn setup(d: &Value, v: u64) -> Result<()> {
    let base = version::base(d, v)?;
    if let Some(post) = d.get("postProcessor") {
        let id = post.as_str().ok_or(Error::Invalid)?;
        if let Some(key) = id.strip_prefix("custom-") {
            profile::archived(&d["postProfile"], key)?;
        } else {
            check(d.get("postProfile").is_none())?;
            check(matches!(
                id,
                "mach3"
                    | "grbl"
                    | "linuxcnc"
                    | "mach4"
                    | "fluidnc"
                    | "ddcs31"
                    | "ddcs41"
                    | "ddcsexpert"
                    | "estlcam"
                    | "masso"
            ))?;
        }
    } else {
        check(d.get("postProfile").is_none())?;
    }
    rotary::validate(d)?;
    let scope = geometry::Scope::read(d, v, base)?;
    check(d["setup"].get("rotaryAngle").is_none() && d["setup"].get("indexedDepth").is_none())?;
    let drawing = d
        .get("drawing")
        .map(crate::imports::drawing_paths)
        .transpose()
        .map_err(|_| Error::Geometry)?;
    if let Some(name) = d.get("name") {
        text(name, 120, false)?;
    }
    if let Some(name) = d.get("modelName") {
        text(name, 255, false)?;
    }
    if let Some(rotation) = d.get("rotation") {
        vector(rotation, 3, -360000., 360000.)?;
    }
    if let Some(view_data) = d.get("view") {
        view(view_data)?;
    }
    if let Some(setup) = d.get("setup") {
        parameters(setup, true, false)?;
        if let Some(r) = setup.get("originGeometry") {
            check(d["workbench"] != "continuous")?;
            origin(setup, r)?;
        }
    }
    if let Some(m) = d.get("machine") {
        machine(m)?;
    }
    if let Some(f) = d.get("fixtures") {
        fixtures(f)?;
    }
    for tool in list(&d["tools"], 500)? {
        if let Some(n) = tool.get("flutes") {
            integer(n, 1, 12)?;
        }
        if tool["tool"] == "tapered-ball" {
            check(number(&tool["taperAngle"], 0., 45.)? > 0.)?;
        }
        text(&tool["name"], 80, false)?;
        integer(&tool["toolNumber"], 1, 999)?;
        check(tool["tool"].is_string())?;
        for k in ["diameter", "flute", "feed", "plunge", "rpm"] {
            check(number(&tool[k], 0., 1e8)? > 0.)?;
        }
    }
    let ops = list(&d["operations"], 20)?;
    let mut ids = HashSet::new();
    for r in ops {
        let key = integer(&r["id"], 1, SAFE)?;
        check(ids.insert(key))?;
    }
    let current = &d["draft"];
    if !current["editingId"].is_null() {
        check(ids.contains(&integer(&current["editingId"], 1, SAFE)?))?;
    }
    let parked = d["drafts"].as_array().into_iter().flatten();
    let rows = std::iter::once((current, true))
        .chain(parked.map(|r| (r, true)))
        .chain(ops.iter().map(|r| (r, false)));
    let mut topology = rings::Selection::default();
    for (row, editor) in rows {
        entry(row, editor)?;
        let p = &row["parameters"];
        if p["adaptive2dFinish"] == true {
            check(p["operation"] == "adaptive2d" && p.get("adaptive2dStrategy").is_some())?;
            if editor {
                check(p.get("adaptive2dReserve").is_none_or(Value::is_number))?;
            } else {
                check(
                    p["tool"] == "flat"
                        && p["adaptive2dMotion"] != "continuous"
                        && p.get("rotaryAngle").is_none()
                        && p.get("assemblyIds").is_none()
                        && d.get("assembly").is_none(),
                )?;
                number(
                    &p["adaptive2dReserve"],
                    0.001,
                    p["step"].as_f64().ok_or(Error::Invalid)?,
                )?;
            }
        }
        if p["operation"] == "adaptive2d" && p["leads"]["enabled"] == true {
            check(p.get("adaptive2dStrategy").is_some())?;
        }
        scope.selection(
            p,
            !editor && row["needsAreaReview"] != true && p["operation"] != "face",
        )?;
        if let Some(paths) = &drawing {
            crate::imports::validate_drawing_selection(paths, p).map_err(|_| Error::Geometry)?;
            topology.validate(&d["drawing"], paths, p)?;
        }
        if d.get("assembly").is_some() {
            check(
                !matches!(p["operation"].as_str(), Some("trace" | "vcarve" | "photo"))
                    && p["areaMode"] != "dxf-profile",
            )?;
        }
        if d.get("rotary").is_some() {
            number(&p["rotaryAngle"], -360000., 360000.)?;
            check(p.get("indexedDepth").is_none_or(|n| n == 1))?;
        } else {
            check(p.get("rotaryAngle").is_none() && p.get("indexedDepth").is_none())?;
        }
    }
    check(!matches!(base, 14 | 15 | 22) || d.get("drawing").is_some())?;
    Shelf::restore(d.get("drafts"), current, ops).map_err(|_| Error::Draft)?;
    Ok(())
}
