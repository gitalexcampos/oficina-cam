//! Local probe transport for trusted fixtures from the F0 Worker. No file or
//! project decoding. The test verifies the planner subset before invoking Rust.
use oficina_parity::cam::face_validation::{FaceRequest, FaceValue};
use oficina_parity::render::{
    face_preview::flat_face_preview,
    path_preview::{pack, Preview},
};

use oficina_parity::cam::face_validation::FaceValidationError;
use oficina_ui::FacingEditor;

pub fn generate(data: &[u8]) -> Result<Preview, String> {
    resolve(data, None)
}

pub fn resolve(data: &[u8], editor: Option<&FacingEditor>) -> Result<Preview, String> {
    let number = |s: &str| {
        u64::from_str_radix(s, 16)
            .map(f64::from_bits)
            .map_err(|e| e.to_string())
    };
    let mut t = std::str::from_utf8(data)
        .map_err(|e| e.to_string())?
        .split_ascii_whitespace();
    if [t.next(), t.next(), t.next(), t.next()]
        != [Some("sweep"), Some("xyz"), Some("mesh"), Some("0")]
    {
        return Err("unsupported fixture".into());
    }
    let mut size = [0.; 3];
    for v in &mut size {
        *v = number(t.next().ok_or("missing size")?)?;
    }
    let mut parameters = Vec::new();
    for pair in t {
        let (k, v) = pair.split_once('=').ok_or("missing field")?;
        parameters.push((
            k,
            match v {
                "[]" => FaceValue::EmptyList,
                "true" => FaceValue::Bool(true),
                "false" => FaceValue::Bool(false),
                _ if v.starts_with(':') => FaceValue::Text(&v[1..]),
                _ => FaceValue::Number(number(v)?),
            },
        ));
    }
    if let Some(editor) = editor {
        let fields = editor.values();
        let num = |s: &str| s.parse::<f64>().unwrap_or(f64::NAN);
        for (key, v) in &mut parameters {
            let n = match *key {
                "diameter" => editor.diameter().number(),
                "feed" => num(&fields.feed),
                "rpm" => num(&fields.rpm),
                "flutes" => num(&fields.flutes),
                _ => continue,
            };
            *v = FaceValue::Number(n);
        }
    }
    let request = FaceRequest {
        mode: "xyz",
        single_mesh: true,
        fixture_count: 0,
        size,
        parameters: &parameters,
    };
    flat_face_preview(&request).map_err(|e| match e {
        FaceValidationError::Unsupported => "outside fixture".into(),
        FaceValidationError::Rejected(why) => {
            format!("Não foi possível calcular: Faceamento · {why}")
        }
    })
}

/// Test-only transfer for exact differential checks of both f64 fragments
/// with original motion ordinals and f32 draw data.
pub fn inspect(data: &[u8]) -> Result<Vec<u8>, String> {
    transfer(&generate(data)?)
}

pub fn transfer(preview: &Preview) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    for v in [preview.count, preview.motion_count, preview.segments.len()] {
        out.extend((v as u32).to_le_bytes());
    }
    for (i, part) in &preview.segments {
        out.extend((*i as u32).to_le_bytes());
        out.push(part.category as u8);
        for v in part.start.into_iter().chain(part.end) {
            out.extend(v.to_le_bytes());
        }
    }
    out.extend(pack(preview)?);
    Ok(out)
}
