//! Embedded model bounds, source identity and assembly instance ownership.
use super::*;
use crate::imports::decode_base64;
use std::collections::HashMap;

type Bounds = ([f64; 3], [f64; 3], f64);
fn in_bounds(point: [f64; 3], (low, span, tol): Bounds) -> Result<()> {
    check((0..3).all(|i| point[i] >= low[i] - tol && point[i] <= low[i] + span[i] + tol))
}
fn xyz(v: &Value) -> Result<[f64; 3]> {
    vector(v, 3, -1e8, 1e8)?;
    Ok(std::array::from_fn(|i| v[i].as_f64().unwrap()))
}
impl Scope<'_> {
    fn bounds(&self, owner: &str) -> Result<Bounds> {
        let part = self
            .parts
            .iter()
            .find(|p| p.0 == owner)
            .ok_or(Error::Geometry)?;
        let row = self
            .instances
            .as_array()
            .into_iter()
            .flatten()
            .find(|r| r["id"] == owner)
            .ok_or(Error::Geometry)?;
        let mut low = xyz(&row["position"])?;
        low[2] -= self.stock[2].as_f64().ok_or(Error::Geometry)?;
        let mesh = crate::imports::orient_mesh(part.2, xyz(&row["rotation"])?)
            .map_err(|_| Error::Geometry)?;
        Ok((
            low,
            xyz(&mesh["size"])?,
            part.3["step"]["toleranceMM"].as_f64().unwrap_or(0.) + 0.002,
        ))
    }
    fn edges(&self, p: &Value, selected: &HashSet<&str>) -> Result<()> {
        let mut open = HashSet::new();
        let mut boxes = HashMap::new();
        if let Some(lines) = p.get("profileLines") {
            check(
                matches!(
                    p["operation"].as_str(),
                    Some("trace" | "chamfer" | "profile2d")
                ) && (!self.targeted || p["operation"] == "chamfer"),
            )?;
            for line in list(lines, 2000)? {
                let name = line["id"].as_str().ok_or(Error::Invalid)?;
                check(open.insert(name))?;
                let (key, source, bounds) = if self.targeted {
                    let (owner, key) = name.split_once(':').ok_or(Error::Invalid)?;
                    let part = self
                        .parts
                        .iter()
                        .find(|r| r.0 == owner && selected.contains(owner))
                        .ok_or(Error::Geometry)?;
                    if !boxes.contains_key(owner) {
                        boxes.insert(owner, self.bounds(owner)?);
                    }
                    (key, part.3, boxes.get(owner).copied())
                } else {
                    (name, self.source, None)
                };
                let prefix = if source["step"].is_object() {
                    "step-"
                } else if self.model.is_null() {
                    "dxf-"
                } else {
                    "mesh-"
                };
                let suffix = key.strip_prefix(prefix).ok_or(Error::Invalid)?;
                check(
                    (1..=20).contains(&suffix.len())
                        && (suffix == "0" || !suffix.starts_with('0'))
                        && suffix.bytes().all(|b| b.is_ascii_digit()),
                )?;
                let a = xyz(&line["a"])?;
                let b = xyz(&line["b"])?;
                check((a[2] - b[2]).abs() <= 1e-7 && (a[0] - b[0]).hypot(a[1] - b[1]) >= 0.001)?;
                if let Some(bounds) = bounds {
                    in_bounds(a, bounds)?;
                    in_bounds(b, bounds)?;
                }
                if line.get("arc").is_some() || line.get("points").is_some() {
                    check(p["operation"] == "chamfer" && prefix == "step-")?;
                    let points = list(&line["points"], 160000)?;
                    let arc = &line["arc"];
                    let r = number(&arc["radius"], 0., 1e8)?;
                    let sweep = number(&arc["sweep"], -7., 7.)?.abs();
                    check(
                        points.len() >= 3 && r > 0. && sweep > 0. && sweep < std::f64::consts::TAU,
                    )?;
                    let center = &arc["center"];
                    vector(center, 2, -1e8, 1e8)?;
                    let (x, y) = (center[0].as_f64().unwrap(), center[1].as_f64().unwrap());
                    for (i, v) in points.iter().enumerate() {
                        let q = xyz(v)?;
                        if let Some(bounds) = bounds {
                            in_bounds(q, bounds)?;
                        }
                        check(
                            (q[2] - a[2]).abs() <= 1e-7
                                && ((q[0] - x).hypot(q[1] - y) - r).abs() <= 0.0001,
                        )?;
                        if i == 0 || i == points.len() - 1 {
                            let end = if i == 0 { a } else { b };
                            check((0..3).all(|axis| (end[axis] - q[axis]).abs() <= 1e-7))?;
                        }
                    }
                }
            }
        }
        if let Some(sides) = p.get("chamferSides") {
            check(p["operation"] == "chamfer")?;
            let mut closed = HashSet::new();
            for profile in p
                .get("cadProfile")
                .into_iter()
                .chain(p["cadProfiles"].as_array().into_iter().flatten())
            {
                let owner = if self.targeted {
                    profile["matchKey"]
                        .as_str()
                        .and_then(|s| s.find(':').map(|i| &s[..=i]))
                        .ok_or(Error::Invalid)?
                } else {
                    ""
                };
                let key = json!([
                    profile["matchKey"],
                    profile["z"],
                    profile["circle"]["radius"]
                ]);
                closed.insert(format!(
                    "{owner}cad-{}",
                    configurations::text(&key).map_err(|_| Error::Invalid)?
                ));
            }
            let mut seen = HashSet::new();
            for row in list(sides, 40000)? {
                let id = text(&row["id"], 49000, false)?;
                check(seen.insert(id) && row.as_object().is_some_and(|o| o.len() == 2))?;
                let local = if self.targeted {
                    let (owner, key) = id.split_once(':').ok_or(Error::Geometry)?;
                    check(selected.contains(owner))?;
                    key
                } else {
                    id
                };
                let rim = local.starts_with("rim-")
                    && matches!(
                        p["areaMode"].as_str(),
                        Some("faces" | "silhouette" | "cavity")
                    );
                let dxf = p["areaMode"] == "dxf-profile"
                    && p["dxfProfileIds"].as_array().is_some_and(|ids| {
                        ids.iter().any(|i| {
                            format!(
                                "dxf-{}",
                                i.as_str()
                                    .map(str::to_owned)
                                    .unwrap_or_else(|| i.to_string())
                            ) == id
                        })
                    });
                check(match row["side"].as_str() {
                    Some("left" | "right") => open.contains(id) || dxf,
                    Some("inside" | "outside") => closed.contains(id) || rim || dxf,
                    _ => false,
                })?;
            }
        }
        Ok(())
    }
}

fn image_signature(e: &Value) -> Result<()> {
    let data =
        decode_base64(e["original"].as_str().ok_or(Error::Invalid)?).ok_or(Error::Invalid)?;
    check(
        data.len() <= 25 << 20
            && (data.starts_with(b"\x89PNG\r\n\x1a\n") || data.starts_with(&[255, 216])),
    )
}
fn relief(s: &Value, editor: bool) -> Result<()> {
    let width = number(&s["widthMM"], 0.001, 2000.)?;
    let depth = number(&s["reliefMM"], 0.001, 2000.)?;
    let base = number(&s["baseMM"], 0.001, 2000.)?;
    check(base + depth <= 2000. && s["invert"].is_boolean())?;
    if !editor {
        check(matches!(s["samples"].as_u64(), Some(65 | 129 | 257)))?;
        if let Some(method) = s.get("method") {
            check(method == "heightmap" || method == "depth-v2-small")?;
            if method == "depth-v2-small" {
                number(&s["background"], 0., 90.)?;
                number(&s["volume"], 0.25, 4.)?;
                if let Some(detail) = s.get("detail") {
                    integer(detail, 0, 100)?;
                }
            }
        }
        if s.get("crop").is_none() {
            return Ok(());
        }
    }
    let crop = &s["crop"];
    let x = integer(&crop["x"], 0, SAFE)?;
    let y = integer(&crop["y"], 0, SAFE)?;
    let w = integer(&crop["w"], 1, SAFE)?;
    let h = integer(&crop["h"], 1, SAFE)?;
    if editor {
        check(s["version"] == 1 && matches!(s["preset"].as_str(), Some("balanced" | "tones")))?;
        let name = text(&s["name"], 255, false)?;
        check(!name.contains(['/', '\\']) && !name.chars().any(|c| c < ' '))?;
        let sw = integer(&s["sourceWidth"], 1, 32_000_000)?;
        let sh = integer(&s["sourceHeight"], 1, 32_000_000)?;
        check(sw * sh <= 32_000_000 && x + w <= sw && y + h <= sh)?;
        let ratio = number(&s["pixelAspect"], 0., f64::MAX)?;
        check((0.001..=2000.).contains(&(width * (h as f64 / w as f64) * ratio)))?;
        let scale = (1025. / w.max(h) as f64).min(1.);
        for (key, n) in [("cols", w), ("rows", h)] {
            check(integer(&s[key], 2, 1025)? == (n as f64 * scale).round().max(2.) as u64)?;
        }
        image_signature(s)?;
    }
    Ok(())
}
fn source(s: &Value, m: &Value) -> Result<()> {
    if s["format"] == "image" {
        relief(&s["relief"], false)?;
    }
    if let Some(e) = s.get("reliefEditor") {
        check(
            s.get("format").is_none()
                && s.get("solidcraft").is_none()
                && s.get("solidcraftOrigin").is_none(),
        )?;
        relief(e, true)?;
        let w = integer(&e["cols"], 1, 1025)?;
        let h = integer(&e["rows"], 1, 1025)?;
        let decoded =
            decode_base64(e["field"].as_str().ok_or(Error::Invalid)?).ok_or(Error::Invalid)?;
        check(
            decoded.len() as u64 == w * h * 4
                && decoded
                    .chunks_exact(4)
                    .all(|b| (0.0..=1.0).contains(&f32::from_le_bytes(b.try_into().unwrap()))),
        )?;
    }
    if let Some(data) = s.get("solidcraft") {
        for (k, limit) in [
            ("documentId", 256),
            ("bodyId", 600),
            ("documentName", 255),
            ("bodyName", 255),
        ] {
            let value = text(&data[k], limit, false)?;
            check(!value.chars().any(|c| c.is_ascii_control()))?;
        }
        integer(&data["revision"], 0, SAFE)?;
        if let Some(key) = data.get("documentKey") {
            check(
                key.as_str()
                    .and_then(|s| s.strip_prefix("file-sha256:"))
                    .is_some_and(|h| hex(h, 64)),
            )?;
        }
        check(data.get("automatic").is_none_or(Value::is_boolean))?;
    }
    if s.is_null() {
        return check(m.get("cadFaceRanges").is_none());
    }
    let kind = s["format"].as_str().unwrap_or("stl");
    check(matches!(kind, "stl" | "step" | "iges" | "obj" | "image") && id(&s["key"]))?;
    check(
        text(&s["name"], 255, false)?
            .find(['/', char::from(92)])
            .is_none(),
    )?;
    integer(&s["lastModified"], 0, SAFE)?;
    let size = integer(
        &s["size"],
        0,
        if kind == "stl" && s.get("reliefEditor").is_none() {
            128 << 20
        } else {
            25 << 20
        },
    )?;
    if let Some(fp) = s.get("fingerprint") {
        check(hex(fp.as_str().unwrap_or(""), 64))?;
    }
    if kind == "obj" {
        check(matches!(
            s["objUnit"].as_str(),
            Some("mm" | "cm" | "m" | "in" | "ft")
        ))?;
    }
    if kind == "stl" && s.get("stlUnit").is_some() {
        check(s["stlUnit"] == "mm" || s["stlUnit"] == "in")?;
    }
    check((kind == "step") == s.get("step").is_some())?;
    if kind == "step" {
        let step = &s["step"];
        let data = step["data"].as_str().ok_or(Error::Invalid)?;
        check(
            size > 0
                && step["encoding"] == "base64"
                && data.len() as u64 == 4 * size.div_ceil(3)
                && decode_base64(data).is_some_and(|d| d.len() as u64 == size),
        )?;
        vector(&step["translationMM"], 3, -1e8, 1e8)?;
        check(number(&step["toleranceMM"], 0., 100.)? > 0.)?;
    }
    if m.get("cadFaceRanges").is_some() {
        check(
            kind == "step"
                && s["step"]["toleranceMM"].as_f64() == m["cadTessellationToleranceMM"].as_f64(),
        )?;
    }
    Ok(())
}

fn mesh(m: &Value, s: &Value) -> Result<u64> {
    source(s, m)?;
    let cap = if s.get("format").is_some() || s.get("reliefEditor").is_some() {
        250000
    } else {
        500000
    };
    let n = integer(&m["triangleCount"], 1, cap)?;
    check(m["encoding"] == "triangles-f64le-base64")?;
    vector(&m["size"], 3, 0.001, 3000.)?;
    let data = m["data"].as_str().ok_or(Error::Geometry)?;
    check(data.len() as u64 == n * 96)?;
    let raw = decode_base64(data).ok_or(Error::Geometry)?;
    check(raw.len() as u64 == n * 72)?;
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    for (i, bytes) in raw.chunks_exact(8).enumerate() {
        let x = f64::from_le_bytes(bytes.try_into().unwrap());
        if !x.is_finite() || x.abs() > 3000.000001 {
            return Err(Error::Geometry);
        }
        let axis = i % 3;
        lo[axis] = lo[axis].min(x);
        hi[axis] = hi[axis].max(x);
    }
    for i in 0..3 {
        let span = m["size"][i].as_f64().ok_or(Error::Geometry)?;
        if (hi[i] - lo[i] - span).abs() > 1e-7 || (if i == 2 { hi[i] } else { lo[i] }).abs() > 1e-7
        {
            return Err(Error::Geometry);
        }
    }
    if m.get("cadTessellationToleranceMM").is_some() || m.get("cadFaceRanges").is_some() {
        let ranges = list(&m["cadFaceRanges"], n as usize)?;
        check(!ranges.is_empty() && number(&m["cadTessellationToleranceMM"], 0., 100.)? > 0.)?;
        let mut start = 0;
        for r in ranges {
            let first = integer(&r["first"], start, n - 1)?;
            start = integer(&r["last"], first, n - 1)? + 1;
            check(
                r["id"]
                    .as_str()
                    .and_then(|s| s.strip_prefix("occt:"))
                    .is_some_and(|s| hex(s, 16)),
            )?;
        }
    }
    Ok(n)
}

pub(super) struct Scope<'a> {
    count: u64,
    parts: Vec<(&'a str, u64, &'a Value, &'a Value)>,
    model: &'a Value,
    source: &'a Value,
    targeted: bool,
    instances: &'a Value,
    stock: &'a Value,
}
impl<'a> Scope<'a> {
    pub(super) fn read(d: &'a Value, v: u64, base: u64) -> Result<Self> {
        let model = &d["model"];
        let source = &d["source"];
        let mut scope = Self {
            count: 0,
            parts: vec![],
            instances: &d["assembly"]["instances"],
            model,
            source,
            targeted: v == 25
                || d["assembly"].is_object()
                    && [
                        "coolantBaseVersion",
                        "contourBaseVersion",
                        "wallBaseVersion",
                        "originBaseVersion",
                        "leadBaseVersion",
                        "operationVersion",
                    ]
                    .iter()
                    .any(|k| d[k] == 25),
            stock: &d["assembly"]["size"],
        };
        if let Some(drawing) = d.get("drawing") {
            if let Some(e) = source.get("vectorEditor") {
                check(source.as_object().is_some_and(|o| {
                    o.keys()
                        .all(|k| matches!(k.as_str(), "name" | "vectorEditor"))
                }))?;
                check(
                    e["version"] == 1
                        && drawing["sourceFormat"] == "bitmap"
                        && drawing["unit"] == "mm",
                )?;
                let w = integer(&e["sourceWidth"], 1, 32000000)?;
                let h = integer(&e["sourceHeight"], 1, 32000000)?;
                check(w * h <= 32000000)?;
                let crop = &e["crop"];
                for (k, span, bound) in [("x", "w", w), ("y", "h", h)] {
                    let pos = integer(&crop[k], 0, bound)?;
                    integer(&crop[span], 1, bound - pos)?;
                }
                number(&e["widthMM"], 0.001, 2000.)?;
                let settings = &e["settings"];
                if !matches!(settings["method"].as_str(), Some("local" | "tones")) {
                    check(settings["invert"].is_boolean())?;
                }
                if settings["method"] == "mixed" && !settings["focus"].is_null() {
                    let focus = &settings["focus"];
                    vector(focus, 4, 0., 1.)?;
                    for i in 0..2 {
                        let size = focus[i + 2].as_f64().unwrap();
                        check(size > 0. && focus[i].as_f64().unwrap() + size <= 1. + 1e-12)?;
                    }
                }
                check(drawing["thickness"] == settings["stock"])?;
                check(matches!(
                    settings["grid"].as_u64(),
                    Some(
                        48 | 64
                            | 80
                            | 96
                            | 112
                            | 128
                            | 144
                            | 160
                            | 192
                            | 224
                            | 256
                            | 288
                            | 320
                            | 384
                            | 512
                            | 768
                            | 1024
                    )
                ))?;
                check(matches!(
                    settings["method"].as_str(),
                    Some(
                        "logo"
                            | "mixed"
                            | "fine"
                            | "local"
                            | "tones"
                            | "light"
                            | "balanced"
                            | "detail"
                            | "hatch"
                    )
                ))?;
                image_signature(e)?;
            }
            check(drawing.get("vectorPaths").is_some() == matches!(base, 15 | 22))?;
            check(
                d.get("model") == Some(&Value::Null)
                    && drawing.is_object()
                    && (source.is_null() || source.get("vectorEditor").is_some()),
            )?;
            check(
                d["rotation"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .all(|x| x.as_f64() == Some(0.)),
            )?;
            return Ok(scope);
        }
        let primary = mesh(model, source)?;
        scope.count = primary;
        let Some(a) = d.get("assembly") else {
            return Ok(scope);
        };
        vector(&a["size"], 3, 0.001, 100000.)?;
        if let Some(x) = a.get("margins") {
            vector(x, 4, 0., 10000.)?;
        }
        let mut sources = HashMap::new();
        for (i, s) in list(&a["sources"], 256)?.iter().enumerate() {
            check(id(&s["id"]))?;
            text(&s["name"], 255, false)?;
            let data = if i == 0 {
                check(s.get("model").is_none() && s.get("source").is_none())?;
                (primary, model, source)
            } else {
                (mesh(&s["model"], &s["source"])?, &s["model"], &s["source"])
            };
            check(sources.insert(s["id"].as_str().unwrap(), data).is_none())?;
        }
        let mut ids = HashSet::new();
        let mut used = HashSet::new();
        let mut count = 0;
        for r in list(&a["instances"], 256)? {
            let key = r["sourceId"].as_str().ok_or(Error::Geometry)?;
            let (n, m, s) = *sources.get(key).ok_or(Error::Geometry)?;
            let name = r["id"].as_str().ok_or(Error::Geometry)?;
            check(id(&r["id"]) && ids.insert(name))?;
            used.insert(key);
            text(&r["name"], 255, false)?;
            vector(&r["position"], 3, -100000., 100000.)?;
            vector(&r["rotation"], 3, -360000., 360000.)?;
            count += n;
            scope.parts.push((name, count, m, s));
        }
        check(used.len() == sources.len() && ids.contains(a["selectedId"].as_str().unwrap_or("")))?;
        if scope.targeted {
            scope.count = count;
        }
        Ok(scope)
    }
    pub(super) fn selection(&self, p: &Value, ready: bool) -> Result<()> {
        let mut selected = HashSet::new();
        if p.get("assemblyIds").is_some() {
            check(self.targeted)?;
            for item in list(&p["assemblyIds"], 256)? {
                let key = item.as_str().ok_or(Error::Invalid)?;
                check(self.parts.iter().any(|part| part.0 == key) && selected.insert(key))?;
            }
            check(p["operation"] != "face" || selected.len() == self.parts.len())?;
        } else {
            check(!self.targeted || p["operation"] == "face")?;
        }
        self.edges(p, &selected)?;
        if self.targeted {
            check(!ready || !selected.is_empty())?;
            let point = |q: &Value| -> Result<()> {
                for i in 0..2 {
                    number(
                        &q[i],
                        -1.,
                        self.stock[i].as_f64().ok_or(Error::Geometry)? + 1.,
                    )?;
                }
                Ok(())
            };
            let entries = p
                .get("cadProfile")
                .into_iter()
                .chain(p.get("cadPocket"))
                .chain(p["cadProfiles"].as_array().into_iter().flatten())
                .chain(
                    p["drillHoles"]
                        .as_array()
                        .into_iter()
                        .flatten()
                        .filter(|r| r.get("matchKey").is_some()),
                );
            for item in entries {
                let (owner, local) = item["matchKey"]
                    .as_str()
                    .and_then(|s| s.split_once(':'))
                    .ok_or(Error::Invalid)?;
                check(
                    selected.contains(owner)
                        && self
                            .parts
                            .iter()
                            .any(|r| r.0 == owner && r.3["step"].is_object()),
                )?;
                text(&json!(local), 48000, false)?;
                if let Some(points) = item["points"].as_array() {
                    let z = item["z"].as_f64().ok_or(Error::Geometry)?;
                    let bounds = self.bounds(owner)?;
                    for xy in points {
                        point(xy)?;
                        in_bounds(
                            [xy[0].as_f64().unwrap(), xy[1].as_f64().unwrap(), z],
                            bounds,
                        )?;
                    }
                }
                if let Some(z) = item.get("z") {
                    number(z, -self.stock[2].as_f64().ok_or(Error::Geometry)? - 1., 1.)?;
                }
                if let Some(c) = item["circle"].get("center") {
                    point(c)?;
                }
                if let Some(xy) = item.get("xy") {
                    point(xy)?;
                }
                for line in item["loops"].as_array().into_iter().flatten() {
                    for q in list(line, 250000)? {
                        point(q)?;
                    }
                }
            }
        }
        if let Some(faces) = p.get("areaFaces") {
            let mut ids = HashSet::new();
            for f in list(faces, self.count as usize)? {
                let i = integer(f, 0, self.count.saturating_sub(1))?;
                check(ids.insert(i))?;
                if self.targeted && ready {
                    check(
                        self.parts
                            .iter()
                            .find(|part| i < part.1)
                            .is_some_and(|part| selected.contains(part.0)),
                    )?;
                }
            }
        }
        for field in ["cadFaces", "cadParallelFaces"] {
            if let Some(faces) = p.get(field) {
                check(
                    p["areaMode"] == "faces" && p["areaFaces"].as_array().is_none_or(Vec::is_empty),
                )?;
                let mut uniq = HashSet::new();
                for face in list(faces, 2000)? {
                    let name = face.as_str().ok_or(Error::Invalid)?;
                    check(uniq.insert(name))?;
                    let (key, model, source) = if self.targeted {
                        let (owner, key) = name.split_once(':').ok_or(Error::Geometry)?;
                        let part = self
                            .parts
                            .iter()
                            .find(|r| r.0 == owner && selected.contains(owner))
                            .ok_or(Error::Geometry)?;
                        (key, part.2, part.3)
                    } else {
                        (name, self.model, self.source)
                    };
                    check(source["step"].is_object())?;
                    if field == "cadFaces" {
                        check(
                            key.strip_prefix("occt:").is_some_and(|h| hex(h, 16))
                                && model["cadFaceRanges"]
                                    .as_array()
                                    .is_some_and(|rs| rs.iter().any(|r| r["id"] == key)),
                        )?;
                    } else {
                        check(
                            p["operation"] == "parallel"
                                && key.strip_prefix("step-face-").is_some_and(|h| hex(h, 32)),
                        )?;
                    }
                }
            }
        }
        Ok(())
    }
}
