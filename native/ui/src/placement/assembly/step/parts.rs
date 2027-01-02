//! app.js visibleMeshHitAt and the assembly branch of pointerup.
//! Keep the original f64 mesh order, including hidden and unselected parts.
use super::*;
use oficina_parity::render::guides::Frame;
use crate::operation_editor::visible::visible;
#[cfg(test)]
use crate::operation_editor::visible::depth;

pub(super) fn pick(
    geometry: &Value,
    vertices: &[f64],
    frame: &Frame,
    point: [f64; 2],
) -> Option<Value> {
    let index = visible(vertices, |p| frame.project(p), point)? as u64;
    let part = geometry["parts"].as_array()?.iter().find(|part| {
        let Some(start) = part["start"].as_u64() else {
            return false;
        };
        index >= start && index - start < part["count"].as_u64().unwrap_or_default()
    })?;
    Some(part["id"].clone())
}

pub(super) fn selected(geometry: &Value) -> Result<Vec<usize>, String> {
    geometry["selected"]
        .as_array()
        .ok_or(INVALID)?
        .iter()
        .map(|v| {
            v.as_u64()
                .and_then(|i| i.try_into().ok())
                .ok_or_else(|| INVALID.into())
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn visible_face_uses_interpolated_depth_and_first_tie() {
        let flat = [0., 0., 1., 4., 0., 1., 0., 4., 1.];
        let slope = [0., 0., 0., 0., 4., 0., 4., 0., 4.];
        let rows = [flat, slope, slope];
        let hit = |p| visible(rows.as_flattened(), |v| v, p);
        assert_eq!(hit([0.5, 1.]), Some(0));
        assert_eq!(hit([1., 1.]), Some(0));
        assert_eq!(hit([2., 1.]), Some(1));
        assert_eq!(hit([4., 0.]), Some(1));
        assert_eq!(hit([3., 3.]), None);
    }

    #[test]
    fn visible_face_uses_js_projected_area_limit() {
        let at = |y| depth([[0., 0., 1.], [1., 0., 1.], [0., y, 1.]], [0., 0.]);
        assert_eq!(at(0.), None);
        assert_eq!(at(0.99e-8), None);
        assert_eq!(at(-1e-8), Some(1.));
    }
}
