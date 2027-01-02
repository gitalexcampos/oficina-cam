//! Geometric placement and local model limits only. No clearance or stock verdict.
use crate::imports::trig;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::f64::consts::PI;

mod instances;
mod targets;
pub use instances::edit;
pub(super) use targets::{assembly_step_profiles, chamfer_targets, origin_mark, origin_rims, step_profiles_for_model};
pub use targets::{matched_step_centers, step_holes_for_model, StepHole};

type Point = [f64; 3];
type Matrix = [Point; 3];
const EPS: f64 = 1e-7;
const MODEL: &str = "assembly.model";
const BAD: &str = "assembly.invalid";
const LAYOUT: &str = "assembly.invalidLayout";

fn vector(v: &Value, lo: f64, hi: f64, msg: &str) -> Result<Point, String> {
    let xyz: Point = serde_json::from_value(v.clone()).map_err(|_| msg)?;
    if xyz.iter().any(|n| !(lo..=hi).contains(n)) {
        return Err(msg.into());
    }
    Ok(xyz)
}
fn id<'a>(v: &'a Value) -> Result<&'a str, String> {
    let s = v["id"].as_str().ok_or(BAD)?;
    let name = v["name"].as_str().ok_or(BAD)?;
    if s.is_empty()
        || s.len() > 80
        || !s
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
        || name.trim().is_empty()
        || name.encode_utf16().count() > 255
        || name.chars().any(|c| c < ' ' || c == '\u{7f}')
    {
        return Err(BAD.into());
    }
    Ok(s)
}
fn rotation(angles: Point) -> Matrix {
    let clean = |v: f64| {
        if v.abs() < 1e-14 {
            0.
        } else if (1. - v.abs()).abs() < 1e-14 {
            v.signum()
        } else {
            v
        }
    };
    let [(sx, cx), (sy, cy), (sz, cz)] = angles.map(|a| {
        let (s, c) = trig((((a % 360.) + 540.) % 360. - 180.) * PI / 180.);
        (clean(s), clean(c))
    });
    [
        [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
        [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
        [-sy, cy * sx, cy * cx],
    ]
}
fn apply(matrix: Matrix, p: &[f64]) -> Point {
    matrix.map(|[a, b, c]| a * p[0] + b * p[1] + c * p[2])
}
fn bounds(rows: &[[f64; 9]], matrix: Matrix) -> (Point, Point) {
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    for point in rows.iter().flat_map(|r| r.chunks_exact(3)) {
        let v = apply(matrix, point);
        for i in 0..3 {
            lo[i] = lo[i].min(v[i]);
            hi[i] = hi[i].max(v[i]);
        }
    }
    (lo, std::array::from_fn(|i| hi[i] - lo[i]))
}
fn read(source: &Value) -> Result<Vec<[f64; 9]>, String> {
    let m = &source["model"];
    let s = &source["source"];
    if !m["dxf"].is_null()
        || !m["photo"].is_null()
        || !s["vectorEditor"].is_null()
        || !s["photo"].is_null()
        || matches!(s["format"].as_str(), Some("dxf" | "photo"))
    {
        return Err("assembly.unsupported".into());
    }
    if !s.is_null() && !s.is_object() {
        return Err(BAD.into());
    }
    let size = vector(&m["size"], 0.001, 3000., MODEL)?;
    let max = if !s["step"].is_null()
        || !s["reliefEditor"].is_null()
        || matches!(
            s["format"].as_str(),
            Some("obj" | "step" | "iges" | "image")
        ) {
        250000
    } else {
        500000
    };
    if m["triangles"]
        .as_array()
        .is_none_or(|v| v.is_empty() || v.len() > max)
    {
        return Err(MODEL.into());
    }
    let rows: Vec<[f64; 9]> = serde_json::from_value(m["triangles"].clone()).map_err(|_| MODEL)?;
    let (lo, span) = bounds(&rows, rotation([0.; 3]));
    if lo[0].abs() > EPS
        || lo[1].abs() > EPS
        || (lo[2] + span[2]).abs() > EPS
        || (0..3).any(|i| (size[i] - span[i]).abs() > EPS)
    {
        return Err(MODEL.into());
    }
    Ok(rows)
}
fn heights(p: &Value, size: Point, parts: &[Value]) -> Result<Value, String> {
    let mut local = p.clone();
    let Some(ids) = p["assemblyIds"].as_array() else {
        return Ok(local);
    };
    let ids: HashSet<_> = ids.iter().collect();
    let selected: Vec<_> = parts.iter().filter(|v| ids.contains(&v["id"])).collect();
    if p["operation"] == "face" || selected.is_empty() || selected.len() != ids.len() {
        return Ok(local);
    }
    let high = selected
        .iter()
        .filter_map(|v| v["max"][2].as_f64())
        .fold(f64::NEG_INFINITY, f64::max);
    let low = selected
        .iter()
        .filter_map(|v| v["min"][2].as_f64())
        .fold(f64::INFINITY, f64::min);
    for (key, default) in [("limitTop", "stock-top"), ("limitBottom", "model-bottom")] {
        let r = format!("{key}Ref");
        let k = format!("{key}Offset");
        let value = match p[&r].as_str().unwrap_or(default) {
            "model-top" => {
                if high.abs() < EPS {
                    0.
                } else {
                    high
                }
            }
            "model-bottom" => {
                if (low + size[2]).abs() < EPS {
                    -size[2]
                } else {
                    low
                }
            }
            _ => continue,
        };
        let offset = if p[&k].is_null() {
            0.
        } else {
            p[&k].as_f64().ok_or(LAYOUT)?
        };
        if offset.abs() > 100000. {
            return Err(LAYOUT.into());
        }
        local[r] = json!("stock-top");
        local[k] = json!(value - p["top"].as_f64().unwrap_or_default() + offset);
    }
    Ok(local)
}

pub(super) fn place(input: &Value) -> Result<Value, String> {
    placed(&input["layout"], &input["p"])
}

fn placed(a: &Value, p: &Value) -> Result<Value, String> {
    let sources = a["sources"]
        .as_array()
        .filter(|s| !s.is_empty())
        .ok_or(BAD)?;
    let instances = a["instances"]
        .as_array()
        .filter(|s| !s.is_empty())
        .ok_or(BAD)?;
    if sources.len() > 256 || instances.len() > 256 {
        return Err("assembly.limit".into());
    }
    let size = vector(&a["size"], 0.001, 100000., "assembly.size")?;
    let mut models = HashMap::new();
    for s in sources {
        let key = id(s)?;
        if models.contains_key(key) {
            return Err(BAD.into());
        }
        models.insert(key, (s, read(s)?));
    }
    let mut used = HashSet::new();
    let mut ids = HashSet::new();
    let mut triangles = vec![];
    let mut parts = vec![];
    let mut faces = vec![];
    let mut transforms = vec![];
    for item in instances {
        let name = id(item)?;
        let source = item["sourceId"].as_str().ok_or(BAD)?;
        let (s, rows) = models.get(source).ok_or(BAD)?;
        if !ids.insert(name) {
            return Err(BAD.into());
        }
        used.insert(source);
        let position = vector(&item["position"], -100000., 100000., "assembly.position")?;
        let matrix = rotation(vector(
            &item["rotation"],
            -360000.,
            360000.,
            "assembly.rotation",
        )?);
        let (lo, span) = bounds(rows, matrix);
        let mut offset: Point = std::array::from_fn(|i| position[i] - lo[i]);
        transforms.push(json!({"size":span,"matrix":matrix.concat(),"offset":offset}));
        offset[2] -= size[2];
        let mut min = position;
        min[2] -= size[2];
        let max: Point = std::array::from_fn(|i| min[i] + span[i]);
        let start = triangles.len();
        let mut part = json!({"id":name,"name":item["name"],"sourceId":source,"min":min,"max":max,"start":start,"count":rows.len()});
        let step = &s["source"]["step"];
        if let Some(pad) = s["model"]
            .get("cadTessellationToleranceMM")
            .or(step.get("toleranceMM"))
        {
            part["cadPadding"] = pad.clone();
        }
        if !step.is_null() {
            part["step"] = json!(true);
            for face in s["model"]["cadFaceRanges"].as_array().into_iter().flatten() {
                part["mapped"] = json!(true);
                let local = face["id"].as_str().ok_or(MODEL)?;
                let first = face["first"].as_u64().ok_or(MODEL)?;
                let last = face["last"].as_u64().ok_or(MODEL)?;
                if last >= rows.len() as u64 || first > last {
                    return Err(MODEL.into());
                }
                faces.push(json!({"id":format!("{name}:{local}"),"first":start+first as usize,"last":start+last as usize}));
            }
        }
        parts.push(part);
        if start + rows.len() > 1000000 {
            return Err("assembly.limit".into());
        }
        for tri in rows {
            let mut placed = [0.; 9];
            for (p, q) in tri.chunks_exact(3).zip(placed.chunks_exact_mut(3)) {
                let t = apply(matrix, p);
                for k in 0..3 {
                    let (hi, low) = if k == 2 {
                        (0., -size[k])
                    } else {
                        (size[k], 0.)
                    };
                    let v = t[k] + offset[k];
                    q[k] = if (v - hi).abs() < EPS {
                        hi
                    } else if (v - low).abs() < EPS {
                        low
                    } else {
                        v
                    };
                }
            }
            triangles.push(placed);
        }
    }
    if !ids.contains(a["selectedId"].as_str().ok_or(BAD)?) || used.len() != models.len() {
        return Err(BAD.into());
    }
    let (parameters, selected) = target(p, size, &parts)?;
    Ok(
        json!({"parts":parts,"faces":faces,"transforms":transforms,"triangles":triangles,"parameters":parameters,"selected":selected}),
    )
}

fn target(p: &Value, size: Point, parts: &[Value]) -> Result<(Value, Vec<u64>), String> {
    let parameters = heights(p, size, parts)?;
    let mut selected = vec![];
    for part in parts {
        if p["assemblyIds"]
            .as_array()
            .is_some_and(|v| v.contains(&part["id"]))
        {
            let start = part["start"].as_u64().ok_or(BAD)?;
            selected.extend(start..start + part["count"].as_u64().ok_or(BAD)?);
        }
    }
    Ok((parameters, selected))
}
