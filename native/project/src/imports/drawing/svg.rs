//! Geometry-only nodes supplied by the trusted SAX adapter in svg-xml.js.
//! Never resolve an external reference, a script, a stylesheet or a font.
use super::{curves::Frame, *};
use crate::imports::Imported;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
mod path;

const PX: f64 = 25.4 / 96.;
const NS: &str = "http://www.w3.org/2000/svg";

fn frame(m: [f64; 6]) -> Frame {
    Frame { m, z: 0., sz: 1. }
}
fn number(s: &str) -> Result<f64> {
    s.parse::<f64>().ok().filter(|v| v.is_finite()).ok_or(BAD)
}
fn numbers(s: &str) -> Result<Vec<f64>> {
    path::tokens(s, false)?.into_iter().map(number).collect()
}
fn length(s: &str) -> Result<f64> {
    let text = s.trim().to_ascii_lowercase();
    for (unit, scale) in [
        ("mm", 1. / PX),
        ("cm", 10. / PX),
        ("in", 96.),
        ("px", 1.),
        ("pt", 96. / 72.),
        ("pc", 16.),
        ("q", 0.25 / PX),
        ("", 1.),
    ] {
        if let Some(value) = text.strip_suffix(unit) {
            return Ok(number(value.trim_end())? * scale);
        }
    }
    Err(Unit)
}

fn transform(mut text: &str) -> Result<Frame> {
    let mut result = frame([1., 0., 0., 1., 0., 0.]);
    text = text.trim();
    while !text.is_empty() {
        let (key, tail) = text.split_once('(').ok_or(BAD)?;
        let (params, tail) = tail.split_once(')').ok_or(BAD)?;
        text = tail.trim_start_matches(|c: char| c.is_whitespace() || c == ',');
        let p = numbers(params)?;
        let x = *p.first().ok_or(BAD)?;
        let y = p.get(1).copied().unwrap_or(0.);
        let z = p.get(2).copied().unwrap_or(0.);
        let a = x * PI / 180.;
        let (s, c) = trig(a);
        let m = match (key.trim(), p.len()) {
            ("matrix", 6) => p.try_into().map_err(|_| BAD)?,
            ("translate", 1 | 2) => [1., 0., 0., 1., x, y],
            ("scale", 1) => [x, 0., 0., x, 0., 0.],
            ("scale", 2) => [x, 0., 0., y, 0., 0.],
            ("rotate", 1 | 3) => [c, s, -s, c, y * (1. - c) + z * s, z * (1. - c) - y * s],
            ("skewX", 1) => [1., 0., a.tan(), 1., 0., 0.],
            ("skewY", 1) => [1., a.tan(), 0., 1., 0., 0.],
            _ => return Err(BAD),
        };
        result = result.compose(frame(m));
    }
    Ok(result)
}
fn mapping(a: &Value, scale: f64) -> Result<Frame> {
    let dim = |k: &str| {
        a[k].as_str()
            .filter(|s| !s.trim_end().ends_with('%'))
            .map(length)
            .transpose()
    };
    let (w, h) = (dim("width")?, dim("height")?);
    if w.is_some_and(|x| x <= 0.) || h.is_some_and(|x| x <= 0.) {
        return Err(Dimensions);
    }
    let (mut sx, mut sy, mut tx, mut ty) = (1., 1., 0., 0.);
    if let Some(v) = a["viewBox"].as_str() {
        let [x, y, width, height]: [f64; 4] = numbers(v)?.try_into().map_err(|_| BAD)?;
        if width <= 0. || height <= 0. {
            return Err(BAD);
        }
        let w = w.unwrap_or_else(|| h.map_or(width, |h| h * width / height));
        let h = h.unwrap_or(w * height / width);
        sx = w / width;
        sy = h / height;
        let aspect = a["preserveAspectRatio"]
            .as_str()
            .unwrap_or("xMidYMid meet")
            .trim();
        if aspect != "none" {
            let mut parts = aspect.split_whitespace();
            let (ax, ay) = parts
                .next()
                .and_then(|s| s.strip_prefix('x'))
                .and_then(|s| s.split_once('Y'))
                .ok_or(BAD)?;
            let align = |s: &str| match s {
                "Min" => Ok(0.),
                "Mid" => Ok(0.5),
                "Max" => Ok(1.),
                _ => Err(BAD),
            };
            sx = match parts.next() {
                None | Some("meet") => sx.min(sy),
                Some("slice") => sx.max(sy),
                _ => return Err(BAD),
            };
            if parts.next().is_some() {
                return Err(BAD);
            }
            sy = sx;
            tx = (w - width * sx) * align(ax)?;
            ty = (h - height * sy) * align(ay)?;
        }
        tx -= x * sx;
        ty -= y * sy;
    }
    Ok(frame([scale, 0., 0., scale, 0., 0.]).compose(frame([
        sx * PX,
        0.,
        0.,
        -sy * PX,
        tx * PX,
        -ty * PX,
    ])))
}

fn geometry(tag: &str, a: &Value, f: Frame) -> Result<Vec<path::Shape>> {
    let n = |key: &str| a[key].as_str().map(length).unwrap_or(Ok(0.));
    let text = match tag {
        "path" => a["d"].as_str().unwrap_or("").to_owned(),
        "line" => format!("M {} {} L {} {}", n("x1")?, n("y1")?, n("x2")?, n("y2")?),
        "polyline" | "polygon" => {
            let pts = a["points"].as_str().unwrap_or("");
            let count = numbers(pts)?.len();
            if count % 2 != 0 {
                return Err(BAD);
            }
            if count < 4 {
                return Ok(vec![]);
            }
            format!("M {pts} {}", if tag == "polygon" { "Z" } else { "" })
        }
        "circle" | "ellipse" => {
            let circle = tag == "circle";
            let (x, y) = (n("cx")?, n("cy")?);
            let (rx, ry) = if circle {
                (n("r")?, n("r")?)
            } else {
                (n("rx")?, n("ry")?)
            };
            if rx == 0. || ry == 0. {
                return Ok(vec![]);
            }
            if rx < 0. || ry < 0. {
                return Err(BAD);
            }
            let [a, b, c, d, ..] = f.m;
            let (sx, sy) = (distance([a, b], [0.; 2]), distance([c, d], [0.; 2]));
            let eps = 64. * f64::EPSILON;
            if circle
                && (sx - sy).abs() <= eps * sx.max(sy)
                && (a * c + b * d).abs() <= eps * sx * sy
            {
                let ctr = f.apply([x, y]);
                let left = [ctr[0] - a * rx, ctr[1] - b * rx];
                let right = [ctr[0] + a * rx, ctr[1] + b * rx];
                let arc = Arc {
                    c: ctr,
                    r: sx * rx,
                    t: b.atan2(a),
                    s: (a * d - b * c).signum() * PI,
                    full: false,
                };
                let first = Edge {
                    arc: Some(arc),
                    ..Edge::endpoints(right, left)
                };
                let second = Edge {
                    arc: Some(Arc {
                        t: arc.t + arc.s,
                        ..arc
                    }),
                    ..Edge::endpoints(left, right)
                };
                return Ok(vec![path::Shape {
                    closed: true,
                    approx: false,
                    edges: vec![first, second],
                }]);
            }
            format!(
                "M {} {y} A {rx} {ry} 0 0 1 {} {y} {rx} {ry} 0 0 1 {} {y} Z",
                x + rx,
                x - rx,
                x + rx
            )
        }
        "rect" => {
            let (x, y, w, h) = (n("x")?, n("y")?, n("width")?, n("height")?);
            if w <= 0. || h <= 0. {
                return Ok(vec![]);
            }
            let rx = (w / 2.).min(if a["rx"].is_null() {
                n("ry")?
            } else {
                n("rx")?
            });
            let ry = (h / 2.).min(if a["ry"].is_null() {
                n("rx")?
            } else {
                n("ry")?
            });
            if rx == 0. || ry == 0. {
                format!("M{x} {y} h{w} v{h} h{} Z", -w)
            } else {
                let arc = format!("a{rx} {ry} 0 0 1");
                format!("M{} {y} h{} {arc} {rx} {ry} v{} {arc} {} {ry} h{} {arc} {} {} v{} {arc} {rx} {} Z",
                    x+rx,w-2.*rx,h-2.*ry,-rx,2.*rx-w,-rx,-ry,2.*ry-h,-ry)
            }
        }
        _ => return Err(Unsupported),
    };
    path::read(&text, f, tag != "circle")
}

#[derive(Default)]
struct Drawing {
    edges: Vec<Edge>,
    paths: Vec<Value>,
    groups: usize,
    visited: usize,
    ignored: serde_json::Map<String, Value>,
}
type Style = HashMap<String, String>;
fn zero(s: &str) -> bool {
    s.trim_end_matches('%').parse::<f64>() == Ok(0.)
}
fn transparent(s: &str) -> bool {
    if s == "transparent" || s.starts_with('#') && matches!(s.len(), 5 | 9) && s.ends_with('0') {
        return true;
    }
    let Some((kind, values)) = s.split_once('(') else {
        return false;
    };
    if !matches!(kind, "rgb" | "rgba" | "hsl" | "hsla") {
        return false;
    }
    if !kind.ends_with('a') && !values.contains('/') {
        return false;
    }
    values
        .trim_end_matches(')')
        .rsplit([',', '/'])
        .next()
        .is_some_and(|v| zero(v.trim()))
}

impl Drawing {
    fn visit(&mut self, node: &Value, parent: &Style, base: Frame, level: usize) -> Result<()> {
        self.visited += 1;
        if self.visited > 80000 || level > 128 {
            return Err(SegmentLimit);
        }
        let tag = node["localName"].as_str().ok_or(BAD)?;
        if node["namespaceURI"] != NS || matches!(tag, "metadata" | "title" | "desc" | "defs") {
            return Ok(());
        }
        let a = &node["attributes"];
        let mut style = parent.clone();
        let mut inline = Style::new();
        for pair in a["style"].as_str().unwrap_or("").split(';') {
            if let Some((k, v)) = pair.split_once(':') {
                inline.insert(
                    k.trim().to_ascii_lowercase(),
                    v.trim().trim_end_matches("!important").trim().to_owned(),
                );
            }
        }
        let effects = [
            "clip-path",
            "mask",
            "filter",
            "marker-start",
            "marker-mid",
            "marker-end",
        ];
        for k in [
            "display",
            "visibility",
            "fill",
            "fill-rule",
            "opacity",
            "fill-opacity",
            "stroke",
        ]
        .into_iter()
        .chain(effects)
        {
            if let Some(v) = inline
                .get(k)
                .map(String::as_str)
                .or_else(|| a[k].as_str())
                .filter(|&v| v != "inherit")
            {
                style.insert(k.to_owned(), v.to_owned());
            }
        }
        let get = |k: &str| style.get(k).map_or("", String::as_str);
        if get("display") == "none" || zero(get("opacity")) {
            return Ok(());
        }
        let url = |s: &str| {
            s.to_ascii_lowercase()
                .split_whitespace()
                .collect::<String>()
                .contains("url(")
        };
        if inline.contains_key("transform")
            || effects.iter().any(|k| !matches!(get(k), "" | "none"))
            || url(get("fill"))
            || url(get("stroke"))
        {
            return Err(BAD);
        }
        let f = base.compose(transform(a["transform"].as_str().unwrap_or(""))?);
        let [m, n, o, p, ..] = f.m;
        if !f.m.iter().all(|x| x.is_finite()) || (m * p - n * o).abs() < 1e-15 {
            return Err(BAD);
        }
        if tag == "g" || tag == "svg" && level == 0 {
            for child in node["children"].as_array().ok_or(BAD)? {
                self.visit(child, &style, f, level + 1)?
            }
            return Ok(());
        }
        if matches!(get("visibility"), "hidden" | "collapse") {
            return Ok(());
        }
        let fill = get("fill").trim().to_ascii_lowercase();
        let rule = if fill == "none" || transparent(&fill) || zero(get("fill-opacity")) {
            "none"
        } else {
            match get("fill-rule") {
                "" | "nonzero" => "nonzero",
                "evenodd" => "evenodd",
                "none" => "none",
                _ => return Err(BAD),
            }
        };
        let shapes = match geometry(tag, a, f) {
            Err(Unsupported) => {
                let entry = self.ignored.entry(tag).or_insert(json!(0));
                *entry = json!(entry.as_u64().unwrap_or(0) + 1);
                return Ok(());
            }
            other => other?,
        };
        if shapes.is_empty() && tag != "path" {
            return Ok(());
        }
        for shape in shapes {
            let first = self.edges.len();
            if first + shape.edges.len() > LIMIT {
                return Err(SegmentLimit);
            }
            let mut path = json!({"first":first,"count":shape.edges.len(),"closed":shape.closed,"group":self.groups,"rule":rule});
            if shape.approx {
                path["approximated"] = json!(true)
            }
            self.edges.extend(shape.edges);
            self.paths.push(path);
        }
        self.groups += 1;
        Ok(())
    }
}

/// The adapter supplies parseSvgGeometry's safe, inert element tree. It
/// must reject active fields even in hidden elements, before this call.
pub fn import_svg(
    name: &str,
    bytes: &[u8],
    thickness: f64,
    scale: f64,
    root: &Value,
) -> Result<Imported> {
    if name.trim().is_empty() || name.encode_utf16().count() > 255 || name.contains(['\\', '/']) {
        return Err(InvalidName);
    }
    if bytes.len() > 8_000_000 {
        return Err(SizeLimit);
    }
    if !(scale.is_finite() && scale > 0.)
        || root["localName"] != "svg"
        || root["namespaceURI"] != NS
    {
        return Err(BAD);
    }
    let text = std::str::from_utf8(bytes)
        .map_err(|_| BAD)?
        .to_ascii_lowercase();
    if text.contains("<?xml-stylesheet") || text.contains("<!doctype") || text.contains("<!entity")
    {
        return Err(BAD);
    }
    let mut data = Drawing::default();
    data.visit(root, &Style::new(), mapping(&root["attributes"], scale)?, 0)?;
    if data.edges.is_empty() {
        return Err(Empty);
    }
    let (min, _) = bounds(&data.edges);
    let place = |p: Point| [p[0] - min[0], p[1] - min[1]];
    let mut model =
        json!({"name":name,"unit":"mm","thickness":thickness,"originMM":min,"sourceFormat":"svg"});
    model["segments"] = Value::Array(
        data.edges
            .iter()
            .map(|e| {
                let mut edge = e.json(place, 1.);
                edge.as_object_mut().unwrap().remove("native");
                edge
            })
            .collect(),
    );
    model["vectorPaths"] = Value::Array(data.paths);
    drawing_paths(&model)?;
    Ok(Imported {
        model,
        source: Value::Null,
        fingerprint: format!("{:x}", Sha256::digest(bytes)),
        skipped: Value::Object(data.ignored),
    })
}
