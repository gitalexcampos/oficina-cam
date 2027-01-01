//! Z schedule, maxZ prefilter and optional digest of clipped source faces.
//! Shared schedule for the restricted floor calculation and offline reports.
use super::*;
use sha2::{Digest, Sha256};

#[path = "corridor.rs"]
mod corridor;

#[path = "layer_shapes.rs"]
mod shapes;

#[path = "level_grid.rs"]
mod grid;

pub(super) fn calculate(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    let schedule = review(model, p, origin, limits, false, cancelled)?;
    let mut result = grid::run(model, p, origin, &schedule, cancelled)?;
    check(cancelled)?;
    let fields = result.as_object_mut().ok_or(OUTSIDE)?;
    fields.remove("trace");
    let paths: Paths =
        serde_json::from_value(fields.remove("paths").ok_or(OUTSIDE)?).map_err(|_| OUTSIDE)?;
    if paths.len() != 4
        || paths
            .iter()
            .any(|path| path.len() < 2 || !path.iter().flatten().all(|x| x.is_finite()))
    {
        return Err(OUTSIDE.into());
    }
    *data = result;
    Ok(paths)
}

#[cfg(feature = "geometry-review")]
pub(super) fn inspect(
    model: &Value,
    p: &Value,
    origin: &Origin,
    schedule: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    grid::inspect(model, p, origin, schedule, cancelled)
}

#[cfg(feature = "geometry-review")]
pub(super) fn replay(
    model: &Value,
    p: &Value,
    schedule: &Value,
    queries: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    grid::replay(model, p, schedule, queries, cancelled)
}

#[cfg(feature = "geometry-review")]
pub(super) fn review_grid(
    model: &Value,
    p: &Value,
    schedule: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    grid::review(model, p, schedule, cancelled)
}

fn membership(heights: &[f64], cutoff: f64) -> Vec<u8> {
    heights
        .iter()
        .map(|&z| u8::from(z > cutoff + 1e-9))
        .collect()
}

pub(super) fn review(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    with_shapes: bool,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    if p["tool"] != "flat"
        || p["areaMode"] != "faces"
        || p["adaptiveFineStep"] != 0
        || p["adaptiveEngagement"] == true
        || p["restMachining"] == true
    {
        return Err(OUTSIDE.into());
    }
    let faces = triangles(model)?;
    let ids = p["areaFaces"]
        .as_array()
        .filter(|v| !v.is_empty())
        .ok_or(OUTSIDE)?;
    let mut seen = std::collections::HashSet::new();
    for value in ids {
        let i = value.as_u64().ok_or(OUTSIDE)?;
        if i >= faces.len() as u64 || !seen.insert(i) {
            return Err(OUTSIDE.into());
        }
    }
    // The reference prefilters the entire model, including unselected walls.
    let mut heights = Vec::with_capacity(faces.len());
    for face in faces {
        check(cancelled)?;
        let [a, b, c] = triangle(face)?;
        heights.push(a[2].max(b[2]).max(c[2]));
    }
    let zero = origin.position[2];
    let up = |value: f64| zero + ((value - zero) * 1000. - 1e-8).ceil() / 1000.;
    let allowance = number(&p["allowance"]);
    let target = up(number(&limits["bottom"]) + allowance + 0.002);
    let depth = number(&p["depth"]);
    let mut upper = number(&limits["stockTop"]);
    if !target.is_finite() || target >= upper - 0.001 || depth > number(&p["flute"]) + 1e-9 {
        return Err(OUTSIDE.into());
    }
    let mut rows = Vec::new();
    // Bound the isolated report, without changing any limit in the editor.
    while upper > target + 1e-8 {
        check(cancelled)?;
        if rows.len() >= 1024 || (rows.len() + 1) > 1_000_000 / faces.len() {
            return Err(OUTSIDE.into());
        }
        let z = up(target.max(upper - depth));
        if !z.is_finite() || z >= upper - 1e-8 {
            return Err(OUTSIDE.into());
        }
        let cutoff = z - allowance - 0.002;
        let mask = membership(&heights, cutoff);
        let active = mask.iter().filter(|&&b| b == 1).count();
        let ordered = format!("{:x}", Sha256::digest(&mask));
        let mut row = json!({"z":z,"cutoff":cutoff,"candidates":active,"ordered":ordered});
        if with_shapes {
            row["shapes"] = shapes::digest(faces, &mask, cutoff, cancelled)?;
        }
        rows.push(row);
        upper = z;
    }
    check(cancelled)?;
    Ok(json!({"origin":origin.position,"limits":limits,"levels":rows}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn floor_ties_and_first_float_above_threshold() {
        let floor = [-3.; 4];
        for delta in [-0.5e-9, 0., 2e-9] {
            assert_eq!(membership(&floor, -3. + delta), [0; 4]);
        }
        assert_eq!(membership(&floor, -3. - 2e-9), [1; 4]);
        let exact = -3.0_f64 + 1e-9;
        assert_eq!(
            membership(&[exact.next_down(), exact, exact.next_up()], -3.),
            [0, 0, 1]
        );
    }
}
