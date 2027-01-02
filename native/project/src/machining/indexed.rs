//! Indexed geometry in part coordinates. B changes the machine frame, not the mesh.
use crate::imports::{decode_base64, encode_base64, orient_mesh, trig};
use serde_json::{json, Value};
use std::f64::consts::PI;
pub(super) mod angle;
mod batch;
mod editor;
mod sequence;
mod session;
pub use editor::indexed_access;
pub(super) use editor::poses;
pub use sequence::{machine_differs, Position, Progress, Sequence};
pub use session::indexed_stock;

type Checked<T> = Result<T, String>;
fn poll(stopped: &dyn Fn() -> bool) -> Checked<()> {
    if stopped() {
        return Err("cancelled".into());
    }
    Ok(())
}
fn number(value: &Value) -> Checked<f64> {
    value.as_f64().ok_or_else(|| "invalid".into())
}
fn encoded_mesh(source: &Value) -> Checked<Value> {
    let triangles: Vec<[f64; 9]> =
        serde_json::from_value(source["triangles"].clone()).map_err(|_| "invalid")?;
    let bytes: Vec<_> = triangles
        .iter()
        .flatten()
        .flat_map(|v| v.to_le_bytes())
        .collect();
    let mut mesh = json!({"encoding":"triangles-f64le-base64","triangleCount":triangles.len(),"size":source["size"],
        "data":encode_base64(&bytes)});
    for k in ["cadFaceRanges", "cadTessellationToleranceMM"] {
        if let Some(v) = source.get(k) {
            mesh[k] = v.clone();
        }
    }
    Ok(mesh)
}
pub(super) use angle::{atan, atan2};
type Point = [f64; 3];
const RAD: f64 = PI / 180.;
fn up(x: f64) -> f64 {
    ((x - 1e-9) * 1000.).ceil() / 1000.
}
fn axes([x, y, z]: Point, a: f64) -> Point {
    if a == 0. || (y % 360. == 0. && z % 360. == 0.) {
        return [(x + a) % 360., y, z];
    }
    let [(sx, cx), (sy, cy), (sz, cz), (sa, ca)] = [x, y, z, a].map(|v| trig(v * RAD));
    let m00 = cz * cy;
    let m10 = ca * sz * cy + sa * sy;
    let m20 = sa * sz * cy - ca * sy;
    let m21 = sa * (sz * sy * sx + cz * cx) + ca * cy * sx;
    let m22 = sa * (sz * sy * cx - cz * sx) + ca * cy * cx;
    let h = hypot(m00, m10);
    let s = (-m20).signum();
    let first = if h < 1e-12 {
        atan2(s * (cz * sy * sx - sz * cx), s * (cz * sy * cx + sz * sx))
    } else {
        atan2(m21, m22)
    };
    [
        first,
        atan2(-m20, h),
        if h < 1e-12 { 0. } else { atan2(m10, m00) },
    ]
    .map(|v| v / RAD)
}
pub fn hypot(x: f64, y: f64) -> f64 {
    let m = x.abs().max(y.abs());
    if m == 0. {
        return 0.;
    }
    let (a, b) = (x / m, y / m);
    (a * a + b * b).sqrt() * m
}

fn rotate(mesh: &Value, rotation: Point) -> Result<Value, String> {
    let mut model = orient_mesh(mesh, rotation).map_err(|_| "invalid")?;
    let raw = decode_base64(model["data"].as_str().ok_or("invalid")?).ok_or("invalid")?;
    let triangles: Vec<[f64; 9]> = raw
        .chunks_exact(72)
        .map(|row| {
            std::array::from_fn(|j| f64::from_le_bytes(row[j * 8..j * 8 + 8].try_into().unwrap()))
        })
        .collect();
    for key in ["data", "encoding", "triangleCount"] {
        model.as_object_mut().unwrap().shift_remove(key);
    }
    model["triangles"] = json!(triangles);
    model["orientation"] = json!(rotation.map(|a| ((a % 360.) + 540.) % 360. - 180.));
    Ok(model)
}
/// Reuse the exact rotateModel conversion for a validated part outside indexed CAM.
pub(super) fn oriented_part(source: &Value, angles: Point) -> Checked<Value> {
    rotate(&encoded_mesh(source)?, angles)
}

fn size(model: &Value) -> Result<Point, String> {
    serde_json::from_value(model["size"].clone()).map_err(|_| "invalid".into())
}
pub(super) fn pose(input: &Value) -> Result<Value, String> {
    let source = &input["model"];
    let c = &input["config"];
    let p = &input["p"];
    let rotation: Point =
        serde_json::from_value(input["rotation"].clone()).map_err(|_| "invalid")?;
    resolve(source, c, p, rotation, &|| false)
}

fn resolve(
    source: &Value,
    c: &Value,
    p: &Value,
    rotation: Point,
    stop: &dyn Fn() -> bool,
) -> Checked<Value> {
    if !source["dxf"].is_null()
        || !source["assemblyParts"].is_null()
        || source["triangles"].as_array().is_none_or(Vec::is_empty)
    {
        return Err("single".into());
    }
    let field = |key: &str| c[key].as_f64().ok_or("invalid");
    let (w, h, l) = (field("width")?, field("height")?, field("length")?);
    let (dy, dz) = (field("offsetY")?, field("offsetZ")?);
    let (clearance, fixture, speed) = (
        field("clearance")?,
        field("fixtureRadius")?,
        field("degreesPerMinute")?,
    );
    let reverse = c["reverse"].as_bool().ok_or("invalid")?;
    let rectangular = c["shape"] == "box";
    if c["axis"] != "A"
        || (!rectangular && (c["shape"] != "cylinder" || w != h))
        || [w, h, l].iter().any(|&v| v <= 0. || v > 10000.)
        || dy.abs() > 10000.
        || dz.abs() > 10000.
        || !(0.1..=10000.).contains(&clearance)
        || !(0.0..=10000.).contains(&fixture)
        || !(1.0..=360000.).contains(&speed)
    {
        return Err("invalid".into());
    }
    poll(stop)?;
    let mesh = encoded_mesh(source)?;
    poll(stop)?;
    let base = rotate(&mesh, rotation)?;
    poll(stop)?;
    let [length, depth, height] = size(&base)?;
    let (py, pz) = (depth / 2. + dy, -height / 2. + dz);
    if l + 1e-7 < length {
        return Err("outside".into());
    }
    let mut radius = 0_f64;
    let mut first = None;
    for row in base["triangles"].as_array().ok_or("invalid")? {
        poll(stop)?;
        for i in [0usize, 3, 6] {
            let y = row[i + 1].as_f64().ok_or("invalid")? - py;
            let z = row[i + 2].as_f64().ok_or("invalid")? - pz;
            first.get_or_insert((y, z));
            if rectangular && (y.abs() > w / 2. + 1e-7 || z.abs() > h / 2. + 1e-7) {
                return Err("outside".into());
            }
            radius = radius.max(y * y + z * z);
        }
    }
    let radius = radius.sqrt();
    if !rectangular && radius > w / 2. + 1e-7 {
        return Err("outside".into());
    }
    let (y, z) = first.ok_or("single")?;
    let safety = up(fixture.max(if rectangular {
        hypot(w, h) / 2.
    } else {
        w / 2.
    }) + clearance);
    let angle = p["rotaryAngle"].as_f64().ok_or("badAngle")?;
    if angle.abs() > 360. || ((angle * 1000.).round() - angle * 1000.).abs() > 1e-7 {
        return Err("badAngle".into());
    }
    let a = if reverse { -angle } else { angle };
    let model = rotate(&mesh, axes(rotation, a))?;
    poll(stop)?;
    let [sx, sy, sz] = size(&model)?;
    let (sin, cos) = trig(a * RAD);
    let (hy, hz) = if rectangular {
        (
            cos.abs() * (w / 2.) + sin.abs() * (h / 2.),
            sin.abs() * (w / 2.) + cos.abs() * (h / 2.),
        )
    } else {
        (w / 2., w / 2.)
    };
    let oy = model["triangles"][0][1].as_f64().ok_or("invalid")? - (cos * y - sin * z);
    let oz = model["triangles"][0][2].as_f64().ok_or("invalid")? - (sin * y + cos * z);
    if (sx - length).abs() > 1e-6
        || oy + hy < sy - 1e-6
        || oy > hy + 1e-6
        || oz + hz < -1e-6
        || hz - oz < sz - 1e-6
    {
        return Err("outside".into());
    }
    let mx = ((l - sx) / 2.).max(0.);
    let setup = json!({"originRef":"custom","originAxis":"x+","originPoint":4,"originZ":"custom","originX":sx/2.,
        "originY":oy,"originZValue":oz,"marginX":mx,"marginY":0_f64.max(hy-oy).max(hy+oy-sy),
        "top":0_f64.max(oz+hz),"bottomMargin":0_f64.max(hz-oz-sz)});
    let min_safe = up(safety + oz).max(1.);
    let view = json!({"angle":angle,"model":model,"setup":setup,"minSafe":min_safe,"safeZ":safety});
    if !p["assemblyIds"].is_null()
        || p["restMachining"] == true
        || p["areaMode"] == "dxf-profile"
        || matches!(p["operation"].as_str(), Some("photo" | "trace" | "vcarve"))
        || p["operation"] == "contours2d"
            && p["contourMultiLayer"] != true
            && p["areaMode"] != "cad-pocket"
            && (p["contourHeight"].is_null() || p["contourHeight"] == "previous")
    {
        return Err("unsupported".into());
    }
    let mut params = p.clone();
    for (k, v) in setup.as_object().unwrap() {
        params[k] = v.clone();
    }
    if params["rotarySides"].is_null() {
        params["rotarySides"] = json!({"left":up(mx),"right":up(mx)});
    }
    if let Some(safe) = p["safe"].as_f64() {
        params["safe"] = json!(safe.max(min_safe));
    }
    Ok(json!({"view":view,"safety":safety,"radius":radius,"parameters":params}))
}

pub(super) fn grip(input: &Value) -> Result<Value, String> {
    let c = &input["config"];
    let a = &input["axis"];
    let angle = input["angle"].as_f64().ok_or("badAngle")?;
    travel(a, angle)?;
    jaws(c, a)
}

fn travel(a: &Value, angle: f64) -> Checked<()> {
    let min = a["minAngle"].as_f64().ok_or("invalid")?;
    let max = a["maxAngle"].as_f64().ok_or("invalid")?;
    let axis = a["orientation"].as_str().unwrap_or("A");
    if angle < min || angle > max {
        return Err(format!("travel · {axis}{angle}° ({min}° … {max}°)"));
    }
    Ok(())
}

fn jaws(c: &Value, a: &Value) -> Checked<Value> {
    let j = &a["jaws"];
    if j.is_null() {
        return Ok(Value::Null);
    }
    let n = j["count"]
        .as_u64()
        .filter(|n| (1..=100).contains(n))
        .ok_or("invalid")?;
    let r = j["gripDiameter"].as_f64().ok_or("invalid")? / 2.;
    let w = j["width"].as_f64().ok_or("invalid")? / 2.;
    let phase = j["phase"].as_f64().ok_or("invalid")?;
    if j["depth"].as_f64().ok_or("invalid")? > c["length"].as_f64().ok_or("invalid")?
        || w > r * super::holes::tan(PI / n as f64) + 1e-7
    {
        return Err("grip".into());
    }
    let y = c["width"].as_f64().ok_or("invalid")? / 2.;
    let z = c["height"].as_f64().ok_or("invalid")? / 2.;
    let mut gap = false;
    for i in 0..n {
        let (sin, cos) = trig((phase + i as f64 * 360. / n as f64) * PI / 180.);
        let (s, t) = (sin.abs(), cos.abs());
        let d = if c["shape"] == "cylinder" {
            r - y
        } else {
            (r - y * t - z * s)
                .max(r * t - w * s - y)
                .max(r * s - w * t - z)
        };
        if d < -1e-7 {
            return Err("grip".into());
        }
        gap |= d > 1e-6;
    }
    Ok(json!(if gap { "gap" } else { "" }))
}
