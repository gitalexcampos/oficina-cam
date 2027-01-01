//! P10–12. Detached project payloads, without local paths, handles or approval.
//! The host must bind a worker reply to the original request and current revision.
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

const BASE64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
pub(crate) fn encode_base64(bytes: &[u8]) -> String {
    let mut text = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let a = chunk[0];
        let b = chunk.get(1).copied().unwrap_or(0);
        let c = chunk.get(2).copied().unwrap_or(0);
        let code = |n: u8| BASE64[(n & 63) as usize] as char;
        text.push(code(a >> 2));
        text.push(code((a << 4) | (b >> 4)));
        text.push(if chunk.len() > 1 {
            code((b << 2) | (c >> 6))
        } else {
            '='
        });
        text.push(if chunk.len() > 2 { code(c) } else { '=' });
    }
    text
}

pub(crate) fn decode_base64(text: &str) -> Option<Vec<u8>> {
    if !text.len().is_multiple_of(4) {
        return None;
    }
    let data = text.trim_end_matches('=');
    if text.len() - data.len() > 2 {
        return None;
    }
    let mut bytes = Vec::with_capacity(text.len() / 4 * 3);
    let mut bits = 0;
    let mut buf = 0u16;
    for ch in data.bytes() {
        let value = match ch {
            b'A'..=b'Z' => ch - b'A',
            b'a'..=b'z' => ch - b'a' + 26,
            b'0'..=b'9' => ch - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            _ => return None,
        };
        buf = (buf << 6) | u16::from(value);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            bytes.push((buf >> bits) as u8);
        }
    }
    Some(bytes)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ImportError {
    Unsupported,
    InvalidName,
    SizeLimit,
    TriangleLimit(usize),
    InvalidStl,
    IncompleteStl,
    InvalidVertex(usize),
    InvalidIndex(usize),
    MissingVertex(usize),
    RepeatedVertex(usize),
    InvalidFace(usize),
    FaceSize,
    VertexLimit,
    Complexity,
    Empty,
    Unit,
    Coordinates,
    Dimensions,
    CadUnavailable,
    InvalidCad,
    Assembly,
    InvalidDrawing,
    MultiplePlanes,
    SegmentLimit,
    OpenContour,
    Selection,
}

#[derive(Debug)]
pub struct Imported {
    /// Serialized mesh or DXF drawing. DXF is stored as drawing with model=null.
    pub model: Value,
    /// Source without the host key or modification time. Null for DXF.
    pub source: Value,
    pub fingerprint: String,
    /// Skipped DXF entities are reported in the dialog only.
    pub skipped: Value,
}

mod cad;
mod drawing;
pub(crate) use drawing::{drawing_segment, trig};
mod export;
pub(crate) mod identity;
mod obj;
mod stl;
pub use export::{binary_stl, stl_filename};

pub use cad::restore_step_faces;
pub use drawing::import_svg;
pub use drawing::{drawing_paths, drawing_size, validate_drawing_selection, Circle, Path};
pub use identity::{match_step_profile, same_mesh_geometry, same_step_geometry};
use ImportError::*;
type Triangle = [f64; 9];
struct Mesh {
    size: [f64; 3],
    translation: [f64; 3],
    triangles: Vec<Triangle>,
    faces: Vec<Value>,
    tolerance: f64,
}

fn non_collinear(t: &Triangle) -> bool {
    let u: [f64; 3] = std::array::from_fn(|i| t[i + 3] - t[i]);
    let v: [f64; 3] = std::array::from_fn(|i| t[i + 6] - t[i]);
    (0..3).any(|i| u[i] * v[(i + 1) % 3] != v[i] * u[(i + 1) % 3])
}

// STL retains the raw triangle order, including degenerates. Its unitless
// bounding box must be translated before scaling, unlike OBJ and OCCT.
fn normalize(
    mut triangles: Vec<Triangle>,
    scale: f64,
    stl: bool,
    mut record: impl FnMut(usize, usize),
) -> Result<Mesh, ImportError> {
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    let mut kept = 0;
    for i in 0..triangles.len() {
        let mut t = triangles[i];
        if !stl {
            for x in &mut t {
                *x *= scale;
                if !x.is_finite() || x.abs() > 1e8 {
                    return Err(Coordinates);
                }
            }
            if !non_collinear(&t) {
                continue;
            }
        }
        for (j, &x) in t.iter().enumerate() {
            let k = j % 3;
            if x < lo[k] || x == 0. && lo[k] == 0. && x.is_sign_negative() {
                lo[k] = x
            }
            if x > hi[k] || x == 0. && hi[k] == 0. && x.is_sign_positive() {
                hi[k] = x
            }
        }
        triangles[kept] = t;
        record(i, kept);
        kept += 1;
    }
    triangles.truncate(kept);
    let factor = if stl { scale } else { 1. };
    let size = std::array::from_fn(|i| (hi[i] - lo[i]) * factor);
    let maximum = if stl { 3000. } else { 2000. };
    if size.iter().any(|x| !(0.001..=maximum).contains(x)) {
        return Err(Dimensions);
    }
    let origin = [lo[0], lo[1], hi[2]];
    for tri in &mut triangles {
        for (j, x) in tri.iter_mut().enumerate() {
            *x = (*x - origin[j % 3]) * factor
        }
    }
    Ok(Mesh {
        size,
        translation: origin.map(|v| -v),
        triangles,
        faces: Vec::new(),
        tolerance: 0.,
    })
}

impl Mesh {
    fn encode(self) -> Value {
        let bytes: Vec<_> = self
            .triangles
            .iter()
            .flatten()
            .flat_map(|x| x.to_le_bytes())
            .collect();
        let mut model = json!({"encoding":"triangles-f64le-base64","triangleCount":self.triangles.len(),"size":self.size});
        model["data"] = Value::String(encode_base64(&bytes));
        if !self.faces.is_empty() {
            model["cadFaceRanges"] = Value::Array(self.faces);
            model["cadTessellationToleranceMM"] = json!(self.tolerance);
        }
        model
    }
}

/// No implicit unit selection. OCCT is supplied by the existing local
/// tessellator for STEP/IGES only, never by reading fields from the project.
pub fn input_limit(name: &str) -> Result<usize, ImportError> {
    if name.trim().is_empty()
        || name.encode_utf16().count() > 255
        || name.contains(['\\', '/'])
        || name.chars().any(|x| x < ' ')
    {
        return Err(InvalidName);
    }
    let ext = name
        .rsplit_once('.')
        .ok_or(Unsupported)?
        .1
        .to_ascii_lowercase();
    let limit = match ext.as_str() {
        "stl" => 128 * 1024 * 1024,
        "obj" | "step" | "stp" | "ste" | "igs" | "iges" => 25 * 1024 * 1024,
        "dxf" => 8_000_000,
        _ => return Err(Unsupported),
    };
    Ok(limit)
}
pub fn import_model(
    name: &str,
    bytes: &[u8],
    unit: &str,
    thickness: f64,
    occt: Option<&Value>,
) -> Result<Imported, ImportError> {
    let limit = input_limit(name)?;
    let ext = name.rsplit_once('.').unwrap().1.to_ascii_lowercase();
    if bytes.len() > limit {
        return Err(SizeLimit);
    }
    let fingerprint = format!("{:x}", Sha256::digest(bytes));
    let mut source = json!({"name":name,"size":bytes.len(),"fingerprint":fingerprint});
    let mesh = match ext.as_str() {
        "stl" => {
            let factor = match unit {
                "mm" => 1.,
                "in" => {
                    source["stlUnit"] = json!("in");
                    25.4
                }
                _ => return Err(Unit),
            };
            normalize(stl::read(bytes)?, factor, true, |_, _| {})?
        }
        "obj" => {
            let factor = match unit {
                "mm" => 1.,
                "cm" => 10.,
                "m" => 1000.,
                "in" => 25.4,
                "ft" => 304.8,
                _ => return Err(Unit),
            };
            source["format"] = json!("obj");
            source["objUnit"] = json!(unit);
            normalize(obj::read(bytes)?, factor, false, |_, _| {})?
        }
        "dxf" => {
            let (model, skipped) = drawing::read(name, bytes, unit, thickness)?;
            return Ok(Imported {
                model,
                source: Value::Null,
                fingerprint,
                skipped,
            });
        }
        _ => {
            let step = matches!(ext.as_str(), "step" | "ste" | "stp");
            let mesh = cad::convert(occt.ok_or(CadUnavailable)?, step)?;
            source["format"] = json!(if step { "step" } else { "iges" });
            if step {
                if mesh.tolerance != 0.05 || bytes.is_empty() {
                    return Err(InvalidCad);
                }
                let mut original = json!({"encoding":"base64","translationMM":mesh.translation,"toleranceMM":0.05});
                original["data"] = Value::String(encode_base64(bytes));
                source["step"] = original;
            }
            mesh
        }
    };
    Ok(Imported {
        model: mesh.encode(),
        source,
        fingerprint,
        skipped: json!({}),
    })
}

/// Absolute rotation (Rz * Ry * Rx) of a validated original model. This
/// derived geometry never replaces the original stored in the project.
pub fn orient_mesh(model: &Value, angles: [f64; 3]) -> Result<Value, ImportError> {
    if angles.iter().any(|x| !x.is_finite() || x.abs() > 360_000.) {
        return Err(Coordinates);
    }
    let orientation = angles.map(|x| ((x % 360.) + 540.) % 360. - 180.);
    if model.get("segments").is_some() {
        if orientation != [0.; 3] {
            return Err(InvalidDrawing);
        }
        drawing_paths(model)?;
        return Ok(model.clone());
    }
    if model["encoding"] != "triangles-f64le-base64" {
        return Err(Coordinates);
    }
    let count = model["triangleCount"]
        .as_u64()
        .filter(|&n| n > 0 && n <= 500_000)
        .ok_or(Coordinates)? as usize;
    let raw = model["data"]
        .as_str()
        .filter(|s| s.len() == 96 * count)
        .and_then(decode_base64)
        .filter(|b| b.len() == 72 * count)
        .ok_or(Coordinates)?;
    let mut center = [0.; 3];
    for (i, v) in center.iter_mut().enumerate() {
        let size = model["size"][i]
            .as_f64()
            .filter(|x| (0.001..=3000.).contains(x))
            .ok_or(Dimensions)?;
        *v = if i == 2 { -size / 2. } else { size / 2. };
    }
    if orientation == [0.; 3] {
        return Ok(model.clone());
    }
    let clean = |n: f64| {
        if n.abs() < 1e-14 {
            0.
        } else if (n.abs() - 1.).abs() < 1e-14 {
            n.signum()
        } else {
            n
        }
    };
    let [(sx, cx), (sy, cy), (sz, cz)] = orientation.map(|angle| {
        let (s, c) = drawing::trig(angle * std::f64::consts::PI / 180.);
        (clean(s), clean(c))
    });
    let mut triangles = Vec::with_capacity(count);
    for facet in raw.chunks_exact(72) {
        let mut t = [0.; 9];
        for (q, p) in t.chunks_exact_mut(3).zip(facet.chunks_exact(24)) {
            let [x, y, z]: [f64; 3] = std::array::from_fn(|i| {
                f64::from_le_bytes(p[8 * i..8 * i + 8].try_into().unwrap()) - center[i]
            });
            let y1 = cx * y - sx * z;
            let z1 = sx * y + cx * z;
            let x2 = cy * x + sy * z1;
            let z2 = -sy * x + cy * z1;
            q.copy_from_slice(&[cz * x2 - sz * y1, sz * x2 + cz * y1, z2]);
        }
        if t.iter().any(|v| !v.is_finite()) {
            return Err(Coordinates);
        }
        triangles.push(t);
    }
    let mut mesh = normalize(triangles, 1., true, |_, _| {})?;
    if let Some(faces) = model.get("cadFaceRanges") {
        mesh.faces = faces.as_array().ok_or(InvalidCad)?.clone();
        mesh.tolerance = model["cadTessellationToleranceMM"]
            .as_f64()
            .ok_or(InvalidCad)?;
    }
    Ok(mesh.encode())
}
