//! app.js visibleMeshHitAt. The original mesh order breaks ties.
use oficina_parity::render::guides::Point;

pub(crate) fn depth([a, b, c]: [Point; 3], [x, y]: [f64; 2]) -> Option<f64> {
    let den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if den.abs() < 1e-8 {
        return None;
    }
    let u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    let v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    if u < 0. || v < 0. || u + v > 1. {
        return None;
    }
    Some(u * a[2] + v * b[2] + (1. - u - v) * c[2])
}

pub(crate) fn visible(
    vertices: &[f64],
    project: impl Fn(Point) -> Point,
    point: [f64; 2],
) -> Option<usize> {
    let mut best = f64::NEG_INFINITY;
    let mut hit = None;
    for (index, triangle) in vertices.chunks_exact(9).enumerate() {
        let points = std::array::from_fn(|i| {
            let j = 3 * i;
            project([triangle[j], triangle[j + 1], triangle[j + 2]])
        });
        if let Some(z) = depth(points, point).filter(|z| *z > best) {
            best = z;
            hit = Some(index);
        }
    }
    hit
}
