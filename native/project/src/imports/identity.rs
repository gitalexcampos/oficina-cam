//! Linked geometry equality from model-identity.js and step-profiles.js.
//! Equality is for retaining a selection, never for renewing a permission.
use super::{decode_base64, Value};
use std::collections::{HashMap, HashSet};

fn close(a: &Value, b: &Value, epsilon: f64) -> bool {
    (0..3).all(|i| {
        a[i].as_f64()
            .zip(b[i].as_f64())
            .is_some_and(|(x, y)| (x - y).abs() <= epsilon)
    })
}

/// Both arguments must be validated project meshes.
pub fn same_mesh_geometry(a: &Value, b: &Value) -> bool {
    if a["encoding"] != "triangles-f64le-base64"
        || a["encoding"] != b["encoding"]
        || !close(&a["size"], &b["size"], 0.)
    {
        return false;
    }
    let Some(n) = a["triangleCount"]
        .as_u64()
        .filter(|&n| n > 0 && n <= 500_000)
    else {
        return false;
    };
    if b["triangleCount"].as_u64() != Some(n) {
        return false;
    }
    let load = |v: &Value| {
        v["data"]
            .as_str()
            .filter(|s| s.len() == n as usize * 96)
            .and_then(decode_base64)
            .filter(|s| s.len() == n as usize * 72)
    };
    let (Some(left), Some(right)) = (load(a), load(b)) else {
        return false;
    };
    let number = |s: &[u8]| f64::from_le_bytes(s.try_into().unwrap());
    left.chunks_exact(8)
        .zip(right.chunks_exact(8))
        .all(|(x, y)| number(x) == number(y))
}

/// Exclude labels and comments, including fake references inside them.
pub(crate) fn stripped(bytes: &[u8]) -> Option<String> {
    let mut out = String::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'\'' {
            i += 1;
            loop {
                if *bytes.get(i)? == b'\'' {
                    i += 1;
                    if bytes.get(i) != Some(&b'\'') {
                        break;
                    }
                }
                i += 1;
            }
            out.push_str("''");
        } else if bytes[i..].starts_with(b"/*") {
            i += 2;
            i += bytes[i..].windows(2).position(|pair| pair == b"*/")? + 2;
            out.push(' ');
        } else {
            out.push(bytes[i] as char);
            i += 1;
        }
    }
    Some(out)
}

pub(crate) fn fields(body: &str) -> Option<Vec<&str>> {
    let (_, s) = body.split_once('(')?;
    let s = s.strip_suffix(')')?;
    let mut out = Vec::new();
    let (mut start, mut level) = (0, 0usize);
    for (i, ch) in s.char_indices() {
        match ch {
            '(' => level += 1,
            ')' => level = level.checked_sub(1)?,
            ',' if level == 0 => {
                out.push(s[start..i].trim());
                start = i + 1
            }
            _ => {}
        }
    }
    out.push(s[start..].trim());
    (level == 0).then_some(out)
}

fn references(text: &str) -> Vec<&str> {
    text.match_indices('#')
        .filter_map(|(i, _)| {
            let n = text[i + 1..].bytes().take_while(u8::is_ascii_digit).count();
            (n > 0).then_some(&text[i..i + n + 1])
        })
        .collect()
}

fn normalized(body: &str) -> String {
    let mut result = String::new();
    let compact: String = body.chars().filter(|c| !c.is_whitespace()).collect();
    let mut s = compact.as_str();
    while let Some(ch) = s.chars().next() {
        result.push(ch);
        s = &s[ch.len_utf8()..];
        if ch == '#' {
            s = s.trim_start_matches(|c: char| c.is_ascii_digit());
        } else if ch == '(' || ch == ',' {
            let n = s
                .bytes()
                .take_while(|c| b"0123456789E.+-".contains(c))
                .count();
            if n > 0 && s[n..].starts_with([',', ')']) {
                if let Ok(x) = s[..n].parse::<f64>() {
                    result.push_str(&if x == 0. { "0".into() } else { x.to_string() });
                    s = &s[n..];
                }
            }
        }
    }
    result
}
struct Graph<'a> {
    records: HashMap<&'a str, &'a str>,
    ids: Vec<&'a str>,
}
fn graph(text: &str) -> Option<Graph<'_>> {
    let mut records = HashMap::new();
    for row in text.split(';') {
        let Some((left, right)) = row.split_once('=') else {
            continue;
        };
        let id = left.trim();
        if !id.starts_with('#') || id.len() < 2 || !id[1..].bytes().all(|c| c.is_ascii_digit()) {
            continue;
        }
        if records.len() >= 500_000 {
            return None;
        }
        records.insert(id, right.trim_start());
    }
    let mut solid = None;
    let mut representations = Vec::new();
    for (&id, &body) in &records {
        let Some((tag, _)) = body.split_once('(') else {
            continue;
        };
        match tag.trim() {
            "MANIFOLD_SOLID_BREP" | "BREP_WITH_VOIDS" => {
                if solid.replace(id).is_some() {
                    return None;
                }
            }
            "ITEM_DEFINED_TRANSFORMATION" => return None,
            "ADVANCED_BREP_SHAPE_REPRESENTATION" => representations.push(body),
            _ => {}
        }
    }
    let solid = solid?;
    let mut ids = None;
    for body in representations {
        let params = fields(body)?;
        let mut roots = references(params.get(1)?);
        if !roots.contains(&solid) {
            continue;
        }
        if ids.is_some() {
            return None;
        }
        let context = records.get(params.get(2)?)?;
        let units = context
            .split_once("GLOBAL_UNIT_ASSIGNED_CONTEXT")?
            .1
            .trim_start()
            .strip_prefix('(')?
            .trim_start()
            .strip_prefix('(')?
            .split_once(')')?
            .0;
        roots.extend(references(units));
        ids = Some(roots);
    }
    Some(Graph { records, ids: ids? })
}

fn compare(a: &str, b: &str) -> Option<bool> {
    let read = |s: &str| {
        if s.len() <= 4 * (25usize * 1024 * 1024).div_ceil(3) {
            stripped(&decode_base64(s)?)
        } else {
            None
        }
    };
    let (left, right) = (read(a)?, read(b)?);
    let (l, r) = (graph(&left)?, graph(&right)?);
    if l.ids.len() != r.ids.len() {
        return None;
    }
    let mut work: Vec<_> = l.ids.into_iter().zip(r.ids).collect();
    let mut visited = HashSet::new();
    let mut i = 0;
    while i < work.len() {
        if work.len() > 3_000_000 {
            return None;
        }
        let pair = work[i];
        i += 1;
        if !visited.insert(pair) {
            continue;
        }
        let (x, y) = (*l.records.get(pair.0)?, *r.records.get(pair.1)?);
        if normalized(x) != normalized(y) {
            return None;
        }
        let (a, b) = (references(x), references(y));
        if a.len() != b.len() {
            return None;
        }
        work.extend(a.into_iter().zip(b));
    }
    Some(true)
}

/// Headers and STEP instance numbers do not establish a new solid. Compare
/// referenced records, including the unit context. Ambiguity invalidates.
pub fn same_step_geometry(previous: &Value, next: &Value) -> bool {
    if !close(&previous["translationMM"], &next["translationMM"], 1e-8) {
        return false;
    }
    let (Some(a), Some(b)) = (previous["data"].as_str(), next["data"].as_str()) else {
        return false;
    };
    !a.is_empty() && (a == b || compare(a, b) == Some(true))
}

/// Auxiliary profiles can outlive a radius edit only if the centre, axis,
/// role and unique match are known. Return the index into the new profiles.
pub fn match_step_profile(previous: &Value, candidates: &[Value]) -> Option<usize> {
    let key = previous["matchKey"].as_str()?;
    let same: Vec<_> = candidates
        .iter()
        .enumerate()
        .filter(|(_, p)| p["matchKey"] == key)
        .collect();
    if previous["circle"].is_null() {
        return (same.len() == 1).then(|| same[0].0);
    }
    let radius = previous["circle"]["radius"].as_f64()?;
    let mut exact = same.iter().filter(|(_, p)| {
        p["circle"]["radius"]
            .as_f64()
            .is_some_and(|r| (r - radius).abs() < 1e-6)
    });
    if let Some((index, _)) = exact.next() {
        if exact.next().is_none() {
            return Some(*index);
        }
    }
    ((key.starts_with("circle:hole:") || key.starts_with("circle:rim:"))
        && same.len() == 1
        && same[0].1["circle"]["radius"].as_f64().is_some())
    .then(|| same[0].0)
}
