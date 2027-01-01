//! Persisted limits and mode compatibility. No rotary planning or post output.
use super::*;

fn continuous(p: &Value, trace: bool) -> Result<()> {
    let f = &p[if trace {
        "cylinderTrace"
    } else {
        "rotaryFinish"
    }];
    check(f["reverse"].is_boolean())?;
    for k in ["diameter", "length"] {
        check(number(&f[k], 0., 10000.)? > 0.)?;
    }
    number(&f["angle"], -360., 360.)?;
    number(&f["offsetX"], -10000., 10000.)?;
    number(&f["clearance"], 0.1, 10000.)?;
    if trace {
        return check(p["operation"] == "trace" && p["areaMode"] == "dxf-profile");
    }
    let rough = f["roughing"] == true;
    check(p["areaFaces"].as_array().is_none_or(Vec::is_empty))?;
    if p["tool"] == "tapered-ball" {
        let angle = number(&p["taperAngle"], 0., 45.)?.to_radians();
        let radius = number(&p["diameter"], 0., 2000.)? / 2.;
        let flute = number(&p["flute"], 0., 2000.)?;
        let tangent = radius * (1. - angle.sin());
        check(
            angle > 0.
                && radius > 0.
                && flute >= tangent
                && radius * angle.cos() + (flute - tangent) * angle.tan() <= 1000.,
        )?;
        if !p["reach"].is_null() {
            check(number(&p["reach"], 0., 2000.)? + 1e-9 >= flute)?;
        }
    }
    let rest = f["useRest"] == true;
    let mode = f["mode"] == "model";
    check(
        (mode || f["mode"] == "relief")
            && matches!(
                f["strategy"].as_str(),
                Some("longitudinal" | "circular" | "spiral")
            ),
    )?;
    check(
        p["operation"] == "parallel"
            && p["areaMode"] == "stock"
            && p["restMachining"] != true
            && (p["tool"] == "ball"
                || rough && p["tool"] == "flat"
                || !rough && p["tool"] == "tapered-ball"),
    )?;
    check(f["prepared"].is_boolean() && (!(rough || rest) || mode && f["prepared"] == false))?;
    for k in [
        "step",
        "scallop",
        "tolerance",
        "depth",
        "diameter",
        "length",
    ] {
        number(&f[k], 0.001, 10000.)?;
    }
    for k in ["offsetY", "offsetZ"] {
        number(&f[k], -10000., 10000.)?;
    }
    if !mode {
        check(
            f["depth"].as_f64().unwrap() < f["diameter"].as_f64().unwrap() / 2.
                && ["offsetY", "offsetZ"]
                    .iter()
                    .all(|k| f[k].as_f64() == Some(0.)),
        )?;
    }
    if rough {
        number(&f["stepDown"], 0.001, 10000.)?;
        number(&f["allowance"], 0., 10000.)?;
        check(f["useRest"].is_boolean())?;
    }
    if rest && !rough {
        number(&f["restLimit"], 0.001, 10000.)?;
    }
    if let Some(regions) = f.get("regions") {
        let length = f["length"].as_f64().unwrap();
        let items = list(regions, 16)?;
        check(!items.is_empty())?;
        let mut prior = vec![];
        for r in items {
            check(r.as_object().is_some_and(|r| r.len() == 4))?;
            let x0 = number(&r["x0"], -length / 2. - 1e-8, length / 2.)?;
            let x1 = number(&r["x1"], -length / 2., length / 2. + 1e-8)?;
            let a = number(&r["a0"], -360., 360.)?;
            let span = number(&r["span"], 0., 360.)?;
            check(x0 < x1 && span > 0.)?;
            for &(l, h, start, width) in &prior {
                if x0 < h - 1e-8 && x1 > l + 1e-8 {
                    let delta = (a - start + 1080.) % 360.;
                    check(delta >= width - 1e-8 && delta + span <= 360. + 1e-8)?;
                }
            }
            prior.push((x0, x1, a, span));
        }
    }
    Ok(())
}
pub(super) fn validate(d: &Value) -> Result<()> {
    let ops = list(&d["operations"], 20)?;
    let post = d["postProcessor"].as_str().unwrap_or("");
    let inverse = matches!(
        post,
        "mach3" | "mach4" | "linuxcnc" | "fluidnc" | "ddcs31" | "masso"
    );
    let free = d["fixtures"].as_array().is_none_or(Vec::is_empty);
    if d.get("workbench").is_some() || d.get("rotaryStock").is_some() {
        check(
            d["workbench"] == "continuous"
                && d.get("assembly").is_none()
                && d.get("rotary").is_none(),
        )?;
        if let Some(stock) = d.get("rotaryStock") {
            check(stock.as_object().is_some_and(|m| m.len() == 2))?;
            for k in ["diameter", "length"] {
                check(number(&stock[k], 0., 10000.)? > 0.)?;
            }
        }
        check(ops.iter().all(|r| {
            r["parameters"]["rotaryFinish"].is_object()
                || r["parameters"]["cylinderTrace"].is_object()
        }))?;
    }
    if let Some(r) = d.get("rotary") {
        check(
            free && (inverse || matches!(post, "ddcs41" | "ddcsexpert"))
                && r["axis"] == "A"
                && r["reverse"].is_boolean(),
        )?;
        check(
            r.as_object().is_some_and(|o| o.len() == 11)
                && (r["shape"] == "box" || r["shape"] == "cylinder" && r["width"] == r["height"]),
        )?;
        for k in ["length", "width", "height"] {
            check(number(&r[k], 0., 10000.)? > 0.)?;
        }
        for k in ["offsetY", "offsetZ"] {
            number(&r[k], -10000., 10000.)?;
        }
        number(&r["clearance"], 0.1, 10000.)?;
        number(&r["fixtureRadius"], 0., 10000.)?;
        number(&r["degreesPerMinute"], 1., 360000.)?;
    }
    let rows = std::iter::once(&d["draft"])
        .chain(d["drafts"].as_array().into_iter().flatten())
        .chain(ops);
    for row in rows {
        let p = &row["parameters"];
        if d.get("rotary").is_some() {
            let a = number(&p["rotaryAngle"], -360., 360.)?;
            check((a * 1000.).round() / 1000. == a)?;
            if let Some(axis) = d["machine"].get("rotaryA") {
                check(
                    axis["minAngle"].as_f64().is_some_and(|v| a >= v)
                        && axis["maxAngle"].as_f64().is_some_and(|v| a <= v),
                )?;
            }
            check(
                !matches!(
                    p["operation"].as_str(),
                    Some("trace" | "vcarve" | "photo" | "chamfer")
                ) && p["restMachining"] != true
                    && p["areaMode"] != "dxf-profile"
                    && !p["drillHoles"]
                        .as_array()
                        .is_some_and(|h| h.iter().any(|r| r["kind"] == "dxf")),
            )?;
            if p["operation"] == "contours2d"
                && p["contourMultiLayer"] != true
                && p["areaMode"] != "cad-pocket"
            {
                check(p.get("contourHeight").is_some_and(|v| v != "previous"))?;
            }
        }
        for key in ["cylinderTrace", "rotaryFinish"] {
            if p.get(key).is_some() {
                check(inverse && free)?;
                continuous(p, key == "cylinderTrace")?;
                if key == "rotaryFinish" {
                    let image = d["source"]["format"] == "image"
                        || d["source"].get("reliefEditor").is_some();
                    let f = &p[key];
                    check((f["mode"] == "relief") == image)?;
                    if image {
                        check(
                            d["rotation"]
                                .as_array()
                                .into_iter()
                                .flatten()
                                .all(|a| a.as_f64() == Some(0.)),
                        )?;
                    }
                    if let Some(regions) = f["regions"].as_array() {
                        let width = oriented_width(d)?;
                        let at = f["offsetX"].as_f64().ok_or(Error::Invalid)?;
                        for r in regions {
                            number(&r["x0"], at - width / 2. - 1e-8, at + width / 2. + 1e-8)?;
                            number(&r["x1"], at - width / 2. - 1e-8, at + width / 2. + 1e-8)?;
                        }
                    }
                }
            }
        }
        if let Some(side) = p.get("rotarySides") {
            let r = d
                .get("rotary")
                .or_else(|| p.get("rotaryFinish"))
                .unwrap_or(&p["cylinderTrace"]);
            let total = number(&side["left"], 0., 10000.)? + number(&side["right"], 0., 10000.)?;
            check(
                side.as_object().is_some_and(|s| s.len() == 2)
                    && total < number(&r["length"], 0., 10000.)?,
            )?;
        }
    }
    for (key, keys) in [
        ("cylinderTrace", "diameter length reverse clearance"),
        (
            "rotaryFinish",
            "diameter length reverse clearance mode offsetX offsetY offsetZ angle depth",
        ),
    ] {
        if ops.iter().any(|r| r["parameters"].get(key).is_some()) {
            let first = &ops[0]["parameters"][key];
            for op in ops {
                let next = &op["parameters"][key];
                check(next.is_object() && keys.split_whitespace().all(|k| first[k] == next[k]))?;
            }
        }
    }
    Ok(())
}

// Use the oriented vertices, never a rotated bounding box.
fn oriented_width(d: &Value) -> Result<f64> {
    let angle = |i: usize| {
        d["rotation"][i]
            .as_f64()
            .unwrap_or(0.)
            .to_radians()
            .sin_cos()
    };
    let (sx, cx) = angle(0);
    let (sy, cy) = angle(1);
    let (sz, cz) = angle(2);
    let row = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx];
    let data = d["model"]["data"].as_str().ok_or(Error::Geometry)?;
    let bytes = crate::imports::decode_base64(data).ok_or(Error::Geometry)?;
    let mut lo = f64::INFINITY;
    let mut hi = f64::NEG_INFINITY;
    for q in bytes.chunks_exact(24) {
        let x = q
            .chunks_exact(8)
            .zip(row)
            .map(|(b, k)| f64::from_le_bytes(b.try_into().unwrap()) * k)
            .sum::<f64>();
        lo = lo.min(x);
        hi = hi.max(x);
    }
    Ok(hi - lo)
}
