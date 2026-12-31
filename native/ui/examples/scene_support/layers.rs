//! Read the camera, model and draw parameters of a trusted local capture.
//! No reference pixels or stored toolpath output.
use oficina_parity::render::display_mesh::model_renderer_mesh;
use oficina_ui::render::model::{draw_model, ModelView};
use wgpu::*;
pub fn floats<const N: usize>(raw: &mut &[u8]) -> [f32; N] {
    std::array::from_fn(|_| {
        let (a, b) = raw.split_at(4);
        *raw = b;
        f32::from_le_bytes(a.try_into().unwrap())
    })
}

pub fn model(
    device: &Device,
    encoder: &mut CommandEncoder,
    target: &TextureView,
    size: [u32; 2],
    mut raw: &[u8],
) -> Result<(), String> {
    if raw.len() < 76 {
        return Err("incomplete camera".into());
    }
    let view = ModelView {
        rows: [floats(&mut raw), floats(&mut raw), floats(&mut raw)],
        light: floats(&mut raw),
        view: floats(&mut raw),
        highlight_all: floats::<1>(&mut raw)[0] != 0.,
    };
    if raw.len() % 84 != 0 {
        return Err("incomplete geometry".into());
    }
    let (xyz, selected) = raw.split_at(raw.len() / 84 * 72);
    let triangles: Vec<[f64; 9]> = xyz
        .chunks_exact(72)
        .map(|t| {
            std::array::from_fn(|i| f64::from_le_bytes(t[i * 8..i * 8 + 8].try_into().unwrap()))
        })
        .collect();
    let flags: Vec<f32> = selected
        .chunks_exact(4)
        .map(|b| f32::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let mesh = model_renderer_mesh(&triangles, 45.)?;
    draw_model(device, encoder, target, size, &mesh, &flags, &view)?;
    Ok(())
}

pub fn path_headers(raw: &mut &[u8]) -> Result<Vec<oficina_ui::render::paths::PathDraw>, String> {
    use oficina_ui::render::paths::PathDraw;
    if raw.len() < 4 {
        return Err("missing path header".into());
    }
    let count = floats::<1>(raw)[0] as usize;
    if !(1..=3).contains(&count) || raw.len() < count * 18 * 4 {
        return Err("invalid path headers".into());
    }
    let mut batches = Vec::new();
    for _ in 0..count {
        batches.push(PathDraw {
            row_x: floats(raw),
            row_y: floats(raw),
            clip_scale: floats(raw),
            width: floats::<1>(raw)[0],
            color: floats(raw),
            offset: floats::<1>(raw)[0] as u64,
            instances: floats::<1>(raw)[0] as u32,
            stencil_ref: floats::<1>(raw)[0] as u32,
        });
    }
    Ok(batches)
}
