//! stl-export.js: use only the embedded original, before CAM orientation.
use super::{decode_base64, ImportError, Value};
use ImportError::{Coordinates, Empty, TriangleLimit};

pub fn binary_stl(model: &Value) -> Result<Vec<u8>, ImportError> {
    let count = model["triangleCount"]
        .as_u64()
        .filter(|n| *n > 0)
        .ok_or(Empty)?;
    if count > 500_000 {
        return Err(TriangleLimit(count.try_into().unwrap_or(usize::MAX)));
    }
    let count = count as usize;
    if model["encoding"] != "triangles-f64le-base64" {
        return Err(Coordinates);
    }
    let raw = model["data"]
        .as_str()
        .filter(|s| s.len() == 96 * count)
        .and_then(decode_base64)
        .filter(|b| b.len() == 72 * count)
        .ok_or(Coordinates)?;
    let mut output = Vec::with_capacity(84 + 50 * count);
    output.extend_from_slice(
        b"Oficina CAM | Binary STL | mm | Embedded model before CAM orientation",
    );
    output.resize(80, 0);
    output.extend_from_slice(&(count as u32).to_le_bytes());
    for triangle in raw.chunks_exact(72) {
        let mut v = [0.; 9];
        for (n, src) in v.iter_mut().zip(triangle.chunks_exact(8)) {
            *n = f64::from_le_bytes(src.try_into().unwrap()) as f32 as f64;
            if !n.is_finite() {
                return Err(Coordinates);
            }
        }
        let u: [f64; 3] = std::array::from_fn(|i| v[3 + i] - v[i]);
        let w: [f64; 3] = std::array::from_fn(|i| v[6 + i] - v[i]);
        let normal: [f64; 3] = std::array::from_fn(|i| {
            let (a, b) = ((i + 1) % 3, (i + 2) % 3);
            u[a] * w[b] - u[b] * w[a]
        });
        let len = normal.iter().map(|n| n * n).sum::<f64>().sqrt();
        for n in normal {
            let value = if len == 0. { 0. } else { (n / len) as f32 };
            output.extend_from_slice(&value.to_le_bytes());
        }
        for n in v {
            output.extend_from_slice(&(n as f32).to_le_bytes());
        }
        output.extend_from_slice(&[0, 0]);
    }
    Ok(output)
}

pub fn stl_filename(input: &str) -> String {
    let trim = |c: char| c == '.' || c == '\u{feff}' || c.is_whitespace() && c != '\u{85}';
    let mut s = input
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or_default()
        .trim_end_matches(trim);
    while let Some(stem) = s
        .get(..s.len().saturating_sub(4))
        .filter(|p| s[p.len()..].eq_ignore_ascii_case(".stl"))
    {
        s = stem;
    }
    let mut filtered = String::new();
    let mut bad = false;
    for c in s.chars() {
        let illegal = c < ' ' || "<>:\"|?*\u{7f}".contains(c);
        if illegal && !bad {
            filtered.push('-');
        }
        if !illegal && !matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}') {
            filtered.push(c);
        }
        bad = illegal;
    }
    let s = filtered.trim_matches(trim);
    let key = s.split('.').next().unwrap().to_ascii_uppercase();
    let prefix = if s.is_empty() {
        "modelo"
    } else if matches!(key.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || matches!(
            key.as_bytes(),
            [b'C', b'O', b'M', b'1'..=b'9'] | [b'L', b'P', b'T', b'1'..=b'9']
        )
    {
        "modelo-"
    } else {
        ""
    };
    let mut units = 0;
    let stem: String = prefix
        .chars()
        .chain(s.chars())
        .take_while(|c| {
            units += c.len_utf16();
            units <= 180
        })
        .collect();
    format!("{}.stl", stem.trim_end_matches(trim))
}

#[test]
fn files_and_rounded_faces() {
    for (name, expected) in [
        ("", "modelo.stl"),
        ("NUL", "modelo-NUL.stl"),
        ("..\\cruz.STL.stl . ", "cruz.stl"),
        ("perfil<>:?*|.stl", "perfil-.stl"),
        ("um\u{202e}exe.stl", "umexe.stl"),
        ("...", "modelo.stl"),
    ] {
        assert_eq!(stl_filename(name), expected);
    }
    assert_eq!(stl_filename(&"😀".repeat(200)).encode_utf16().count(), 184);
    let model = |x: f64| {
        let raw: Vec<u8> = [1e8, 0., 0., x, 0., 0., 1e8, 1., 0.]
            .into_iter()
            .flat_map(f64::to_le_bytes)
            .collect();
        serde_json::json!({"encoding":"triangles-f64le-base64","triangleCount":1,"data":super::encode_base64(&raw)})
    };
    assert_eq!(&binary_stl(&model(100000001.)).unwrap()[84..96], &[0; 12]);
    assert_eq!(binary_stl(&model(f64::MAX)), Err(Coordinates));
}
