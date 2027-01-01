//! src/simulation/stock-renderer.js:355-369. XYZ stock, studio and raking light.
//! Clip depth includes the displayed stock and any active machine envelope.
use super::super::model::clip_depth;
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

/// Mirrors stock.wgsl StockView. The last two rows contain light/contrast
/// and view/raking. Read back the same f32 values submitted to the shader.
pub(super) struct Uniforms {
    rows: [[f32; 4]; 5],
}

impl Uniforms {
    pub(super) fn lighting(&self) -> [f32; 5] {
        let [x, y, z, contrast] = self.rows[3];
        [x, y, z, contrast, self.rows[4][3]]
    }

    pub(super) fn set_lighting(
        &mut self,
        grazing: bool,
        angle: u16,
        contrast: u8,
    ) -> Result<bool, &'static str> {
        if angle > 360 || contrast > 100 {
            return Err("stock lighting outside inspector range");
        }
        // Keep 360 distinct from 0. app.js converts degrees before WebGL
        // rounds each component to f32, including sin(2 * PI).
        let radians = f64::from(angle) * std::f64::consts::PI / 180.;
        let elevation: f64 = if grazing { 0.22 } else { 0.8 };
        let horizontal = elevation.cos();
        let light = [
            (radians.cos() * horizontal) as f32,
            (radians.sin() * horizontal) as f32,
            elevation.sin() as f32,
            (f64::from(contrast) / 100.) as f32,
        ];
        let raking = if grazing { 1. } else { 0. };
        if light == self.rows[3] && raking == self.rows[4][3] {
            return Ok(false);
        }
        self.rows[3] = light;
        self.rows[4][3] = raking;
        Ok(true)
    }

    pub(super) fn set_depth(&mut self, frame: &Frame, depth: [f64; 2]) -> Result<(), &'static str> {
        let row = depth_row(frame, depth);
        if !row.into_iter().all(f32::is_finite) {
            return Err("invalid stock projection");
        }
        self.rows[2] = row;
        Ok(())
    }

    pub(super) fn bytes(&self) -> [u8; 80] {
        let mut bytes = [0; 80];
        for (slot, value) in bytes.chunks_exact_mut(4).zip(self.rows.iter().flatten()) {
            slot.copy_from_slice(&value.to_le_bytes());
        }
        bytes
    }
}

pub(super) fn stock_bounds(surface: &Surface<'_>, max_height: f64) -> [[f64; 3]; 2] {
    let [x0, y0] = surface.origin_xy;
    let [dx, dy] = surface.pitch;
    let [nx, ny] = surface.cells;
    [
        [x0, y0, surface.bottom],
        [x0 + nx as f64 * dx, y0 + ny as f64 * dy, max_height],
    ]
}

fn depth_row(frame: &Frame, [middle, span]: [f64; 2]) -> [f32; 4] {
    let oz = frame.project([0.; 3])[2];
    let view = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|axis| frame.project(axis)[2] - oz);
    [
        -view[0] / span,
        -view[1] / span,
        -view[2] / span,
        (middle - oz) / span,
    ]
    .map(|value| value as f32)
}

pub(super) fn uniforms(
    frame: &Frame,
    viewport: [f64; 2],
    [min, max]: [[f64; 3]; 2],
) -> Result<Uniforms, &'static str> {
    let [w, h] = viewport;
    let depth = clip_depth(frame, min, max, &[])?;
    let [[xx, xy, xz, ox], [yx, yy, yz, oy]] = frame.rows();
    let oz = frame.project([0.; 3])[2];
    let view = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|axis| frame.project(axis)[2] - oz);
    let length = view[0].hypot(view[1]).hypot(view[2]);
    if !length.is_finite() || length == 0. {
        return Err("invalid stock view direction");
    }
    let [vx, vy, vz] = view.map(|value| value / length);
    let rows = [
        [2. * xx / w, 2. * xy / w, 2. * xz / w, 2. * ox / w - 1.],
        [-2. * yx / h, -2. * yy / h, -2. * yz / h, 1. - 2. * oy / h],
        [0.; 4],
        [0.; 4],
        [vx, vy, vz, 0.],
    ]
    .map(|row| row.map(|value| value as f32));
    if !rows.iter().flatten().all(|value| value.is_finite()) {
        return Err("invalid stock projection");
    }
    let mut uniforms = Uniforms { rows };
    uniforms.set_depth(frame, depth)?;
    // src/index.html and app.js:3072-3074.
    uniforms.set_lighting(false, 315, 60)?;
    Ok(uniforms)
}
