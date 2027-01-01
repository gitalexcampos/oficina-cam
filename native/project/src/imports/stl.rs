use super::{
    ImportError::{self, *},
    Triangle,
};

const LIMIT: usize = 500_000;
pub(super) fn read(bytes: &[u8]) -> Result<Vec<Triangle>, ImportError> {
    if bytes.len() >= 84 {
        let n = u32::from_le_bytes(bytes[80..84].try_into().unwrap()) as usize;
        if n > 0 && n <= (bytes.len() - 84) / 50 {
            let rest = &bytes[84 + n * 50..];
            if rest.len() < 50 || rest.iter().all(|&b| b == 0) {
                if n > LIMIT {
                    return Err(TriangleLimit(n));
                }
                return bytes[84..]
                    .chunks_exact(50)
                    .take(n)
                    .map(|facet| {
                        let mut t = [0.; 9];
                        for (slot, chunk) in t.iter_mut().zip(facet[12..].chunks_exact(4)) {
                            *slot = f32::from_le_bytes(chunk.try_into().unwrap()) as f64;
                            if !slot.is_finite() {
                                return Err(InvalidStl);
                            }
                        }
                        Ok(t)
                    })
                    .collect();
            }
        }
    }
    let mut output = Vec::new();
    #[derive(PartialEq)]
    enum State {
        Outside,
        Solid,
        Outer,
        Facet,
        EndLoop,
        EndFacet,
    }
    use State::*;
    let mut state = Outside;
    let mut t = [0.; 9];
    let mut vertex = 0;
    let mut count = 0;
    for line in bytes.split(|&x| x == 10 || x == 13) {
        if line.iter().any(|&c| c < 32 && c != 9 || c == 127) {
            return Err(InvalidStl);
        }
        let text = String::from_utf8_lossy(line);
        let text = text.trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}');
        if text.len() > 65536 {
            return Err(InvalidStl);
        }
        let mut words = text.split_whitespace();
        let Some(first) = words.next() else { continue };
        let token = first.to_ascii_lowercase();
        match (&state, token.as_str()) {
            (Outside, "solid") => state = Solid,
            (Solid, "endsolid" | "facet") => {
                if vertex != 0 {
                    return Err(IncompleteStl);
                }
                state = if token == "facet" { Outer } else { Outside };
            }
            (Outer, "outer")
                if words.next().is_some_and(|s| s.eq_ignore_ascii_case("loop"))
                    && words.next().is_none() =>
            {
                state = Facet
            }
            (EndLoop, "endloop") if words.next().is_none() => state = EndFacet,
            (EndFacet, "endfacet") if words.next().is_none() => state = Solid,
            (Solid | Facet, "vertex") => {
                for entry in &mut t[vertex..vertex + 3] {
                    let field = words.next().ok_or(IncompleteStl)?;
                    if !field.bytes().all(|c| b"0123456789+-.Ee".contains(&c)) {
                        return Err(IncompleteStl);
                    }
                    *entry = field
                        .parse::<f64>()
                        .ok()
                        .filter(|v| v.is_finite())
                        .ok_or(InvalidStl)?;
                }
                if words.next().is_some() {
                    return Err(IncompleteStl);
                }
                vertex += 3;
                if vertex == 9 {
                    count += 1;
                    if count <= LIMIT {
                        output.push(t)
                    }
                    vertex = 0;
                    if state == Facet {
                        state = EndLoop
                    }
                }
            }
            (Solid | Facet, _) => return Err(IncompleteStl),
            _ => return Err(InvalidStl),
        }
    }
    if state != Outside || vertex != 0 {
        return Err(IncompleteStl);
    }
    if count == 0 {
        return Err(InvalidStl);
    }
    if count > LIMIT {
        return Err(TriangleLimit(count));
    }
    Ok(output)
}
