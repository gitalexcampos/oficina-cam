//! src/simulation/stock-renderer.js:355-369. XYZ studio view only.
//! The camera framing may include safe Z and the tool, but the depth range
//! for this pass uses only the eight corners of the displayed stock.
use oficina_parity::render::{guides::Frame, stock_surface::Surface};

/// Pixel extent of the untextured layer at the reference device scale of 1.
/// The main canvas rounds each CSS dimension before the renderer infers DPR.
pub fn layer_size(viewport: [f64; 2]) -> Result<[u32; 2], &'static str> {
    let [w, h] = viewport;
    if !viewport.into_iter().all(|n| n.is_finite() && n > 0.) {
        return Err("invalid stock viewport");
    }
    let ratio = (w.round() / w).max(h.round() / h).clamp(0.5, 2.);
    let scale = ratio.min((4_000_000. / (w * h)).sqrt());
    Ok(viewport.map(|n| (n * scale).round().max(1.) as u32))
}

pub(super) fn uniforms(
    frame: &Frame,
    viewport: [f64; 2],
    surface: &Surface<'_>,
    max_height: f64,
) -> Result<[u8; 80], &'static str> {
    let [w, h] = viewport;
    let [x0, y0] = surface.origin_xy;
    let [dx, dy] = surface.pitch;
    let [nx, ny] = surface.cells;
    let mut lo = f64::INFINITY;
    let mut hi = f64::NEG_INFINITY;
    for x in [x0, x0 + nx as f64 * dx] {
        for y in [y0, y0 + ny as f64 * dy] {
            for z in [surface.bottom, max_height] {
                let depth = frame.project([x, y, z])[2];
                lo = lo.min(depth);
                hi = hi.max(depth);
            }
        }
    }
    let middle = (lo + hi) / 2.;
    let span = ((hi - lo) / 2.).max(1.) * 1.1;
    let [[xx, xy, xz, ox], [yx, yy, yz, oy]] = frame.rows();
    let oz = frame.project([0.; 3])[2];
    let view = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|axis| frame.project(axis)[2] - oz);
    let length = view[0].hypot(view[1]).hypot(view[2]);
    if !length.is_finite() || length == 0. {
        return Err("invalid stock view direction");
    }
    let [vx, vy, vz] = view.map(|value| value / length);
    // src/index.html:119 and app.js:3072-3074. Studio, 315 degrees, 60%.
    let angle = 315. * std::f64::consts::PI / 180.;
    let elevation = 0.8_f64;
    let horizontal = elevation.cos();
    let light = [
        angle.cos() * horizontal,
        angle.sin() * horizontal,
        elevation.sin(),
        0.6,
    ];
    let rows = [
        [2. * xx / w, 2. * xy / w, 2. * xz / w, 2. * ox / w - 1.],
        [-2. * yx / h, -2. * yy / h, -2. * yz / h, 1. - 2. * oy / h],
        [
            -view[0] / span,
            -view[1] / span,
            -view[2] / span,
            (middle - oz) / span,
        ],
        light,
        [vx, vy, vz, 0.],
    ];
    let mut bytes = [0; 80];
    for (slot, value) in bytes.chunks_exact_mut(4).zip(rows.into_iter().flatten()) {
        let scalar = value as f32;
        if !scalar.is_finite() {
            return Err("invalid stock projection");
        }
        slot.copy_from_slice(&scalar.to_le_bytes());
    }
    Ok(bytes)
}
