//! XY window for a single assembly part, matching assembly-simulation.js:6–15.
//! The region restricts the stock grid. It must never filter cutting operations.

#[derive(Debug, Clone, Copy)]
pub struct Part<'a> {
    pub id: &'a str,
    pub min: [f64; 3],
    pub max: [f64; 3],
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Region<'a> {
    pub id: &'a str,
    /// Model coordinates in millimetres, ordered x0, x1, y0, y1.
    pub bounds: [f64; 4],
}

#[derive(Debug, PartialEq)]
pub enum RegionError<E> {
    /// Maps to the existing assembly.invalidLayout message.
    InvalidLayout,
    Profile(E),
}

/// Supply the resolved cutter radius of every program entry, lazily, in order.
/// A standalone result supplies one entry. An empty program supplies none.
/// Profile validation stays with the cutter. Grid validation stays with stock.
pub fn region<'a, E>(
    id: &'a str,
    parts: &[Part<'_>],
    size: [f64; 3],
    result_size: [f64; 3],
    radii: impl IntoIterator<Item = Result<f64, E>>,
) -> Result<Option<Region<'a>>, RegionError<E>> {
    if id.is_empty() {
        return Ok(None);
    }
    let part = parts
        .iter()
        .find(|part| part.id == id)
        .filter(|_| size == result_size)
        .ok_or(RegionError::InvalidLayout)?;

    let mut padding: f64 = 0.5;
    for radius in radii {
        let radius = radius.map_err(RegionError::Profile)?;
        // JS Math.max propagates NaN. Still evaluate all remaining profiles.
        if radius.is_nan() || radius > padding {
            padding = radius;
        }
    }
    let axis = |i: usize| {
        let start = part.min[i] - padding;
        let end = part.max[i] + padding;
        // Comparisons preserve NaN for the downstream grid validator.
        let lower = if start <= 0.0 { 0.0 } else { start };
        let upper = if end > size[i] { size[i] } else { end };
        (lower, upper)
    };
    let (x0, x1) = axis(0);
    let (y0, y1) = axis(1);
    Ok(Some(Region {
        id,
        bounds: [x0, x1, y0, y1],
    }))
}
