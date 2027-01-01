//! OCCT worker boundary and stable face identities from model-import.js.
use super::{
    json, normalize,
    ImportError::{self, *},
    Mesh, Triangle, Value,
};

fn face_id(triangles: &[Triangle], translation: [f64; 3]) -> String {
    let mut keys = Vec::with_capacity(triangles.len());
    for tri in triangles {
        let mut points: [String; 3] = std::array::from_fn(|j| {
            let q: [i64; 3] = std::array::from_fn(|i| {
                let v = (tri[j * 3 + i] - translation[i]) * 1e6;
                // Math.round breaks ties toward positive infinity.
                let floor = v.floor();
                floor as i64 + i64::from(v - floor >= 0.5)
            });
            format!("{},{},{}", q[0], q[1], q[2])
        });
        points.sort();
        keys.push(points.join("/"));
    }
    keys.sort();
    let (mut low, mut high) = (2166136261u32, 2246822519u32);
    for key in keys {
        for byte in key.bytes().chain([255]) {
            low = (low ^ u32::from(byte)).wrapping_mul(16777619);
            high = (high ^ u32::from(byte)).wrapping_mul(1597334677);
        }
    }
    format!("occt:{high:08x}{low:08x}")
}

fn ranges(value: &Value, n: usize) -> Option<Vec<(usize, usize)>> {
    let list = value.as_array()?;
    if list.is_empty() || list.len() > 250_000 {
        return None;
    }
    let mut out = Vec::new();
    for face in list {
        let first = face["first"].as_i64()?;
        let last = face["last"].as_i64()?;
        if first < 0 || last < first - 1 || last >= n as i64 {
            return None;
        }
        if last >= first {
            out.push((first as usize, last as usize))
        }
    }
    out.sort();
    if out.windows(2).any(|p| p[0].1 >= p[1].0) {
        return None;
    }
    Some(out)
}

pub(super) fn convert(data: &Value, step: bool) -> Result<Mesh, ImportError> {
    if data["success"] != true {
        return Err(InvalidCad);
    }
    let meshes = data["meshes"]
        .as_array()
        .filter(|list| !list.is_empty())
        .ok_or(InvalidCad)?;
    let mut node = &data["root"];
    let len = |v: &Value| v.as_array().map_or(0, Vec::len);
    while len(&node["children"]) == 1 && len(&node["meshes"]) == 0 {
        node = &node["children"][0]
    }
    if len(&node["children"]) != 0 || len(&node["meshes"]) != 1 || meshes.len() != 1 {
        return Err(Assembly);
    }
    let mesh = &meshes[0];
    let positions = mesh["attributes"]["position"]["array"]
        .as_array()
        .ok_or(InvalidCad)?;
    let indices = mesh["index"]["array"].as_array().ok_or(InvalidCad)?;
    if indices.len() > 750_000 || indices.len() % 3 != 0 {
        return Err(TriangleLimit(indices.len() / 3));
    }
    let mut triangles = Vec::with_capacity(indices.len() / 3);
    for face in indices.chunks_exact(3) {
        let mut t = [0.; 9];
        for (point, idx) in t.chunks_exact_mut(3).zip(face) {
            let i = idx
                .as_u64()
                .filter(|&v| v < (positions.len() / 3) as u64)
                .ok_or(InvalidCad)? as usize;
            for (dst, src) in point.iter_mut().zip(&positions[i * 3..]) {
                *dst = src.as_f64().ok_or(InvalidCad)?;
            }
        }
        triangles.push(t);
    }
    let mut map = vec![None; triangles.len()];
    let mut model = normalize(triangles, 1., false, |i, j| map[i] = Some(j))?;
    if step {
        let tolerance = data["cadTessellationToleranceMM"]
            .as_f64()
            .ok_or(InvalidCad)?;
        if !(0. < tolerance && tolerance <= 100.) {
            return Err(InvalidCad);
        }
        if let Some(ranges) = ranges(&mesh["brep_faces"], map.len()) {
            for (a, b) in ranges {
                let mut surviving = map[a..=b].iter().flatten().copied();
                if let Some(first) = surviving.next() {
                    let last = surviving.next_back().unwrap_or(first);
                    let id = face_id(&model.triangles[first..=last], model.translation);
                    model.faces.push(json!({"id":id,"first":first,"last":last}));
                }
            }
        }
        model.tolerance = tolerance;
    }
    Ok(model)
}

/// Only restore an older STEP's missing face table if every triangle and
/// placement still agrees with the embedded copy. Never replace the mesh.
pub fn restore_step_faces(model: &mut Value, step: &Value, occt: &Value) -> bool {
    let Ok(result) = convert(occt, true) else {
        return false;
    };
    if model.get("cadFaceRanges").is_some()
        || result.faces.is_empty()
        || step["toleranceMM"].as_f64() != Some(result.tolerance)
        || model["triangleCount"].as_u64() != Some(result.triangles.len() as u64)
        || model["encoding"] != "triangles-f64le-base64"
    {
        return false;
    }
    let close = |value: &Value, expected: [f64; 3]| {
        value.as_array().is_some_and(|list| {
            list.len() == 3
                && list
                    .iter()
                    .zip(expected)
                    .all(|(a, b)| a.as_f64().is_some_and(|n| (n - b).abs() <= 1e-7))
        })
    };
    if !close(&model["size"], result.size) || !close(&step["translationMM"], result.translation) {
        return false;
    }
    let Some(data) = model["data"]
        .as_str()
        .filter(|s| s.len() == result.triangles.len() * 96)
        .and_then(super::decode_base64)
    else {
        return false;
    };
    if data.len() != result.triangles.len() * 72
        || !data
            .chunks_exact(8)
            .zip(result.triangles.iter().flatten())
            .all(|(a, b)| (f64::from_le_bytes(a.try_into().unwrap()) - b).abs() <= 1e-7)
    {
        return false;
    }
    model["cadFaceRanges"] = Value::Array(result.faces);
    model["cadTessellationToleranceMM"] = json!(result.tolerance);
    true
}
