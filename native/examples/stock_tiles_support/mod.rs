//! Binary test transport only. Input: eight f64 grid parameters, then row-major
//! f64 heights. Each output tile has nine u32 fields followed by interleaved
//! f32 vertices and unpadded u16 or u32 indices. All numbers are little-endian.
use oficina_parity::render::stock_mesh::{chunks, Indices};
use oficina_parity::render::stock_surface::Surface;

pub fn encode(values: &[f64]) -> Vec<u8> {
    let (header, heights) = values.split_at(8);
    let [nx, ny, dx, dy, x0, y0, bottom, tile_size]: [f64; 8] = header.try_into().unwrap();
    let surface = Surface {
        cells: [nx as usize, ny as usize],
        origin_xy: [x0, y0],
        pitch: [dx, dy],
        bottom,
        heights,
    };
    let mut out = Vec::new();
    for tile in chunks(&surface, tile_size as usize).expect("invalid test grid") {
        let (count, width) = match &tile.indices {
            Indices::U16(ids) => (ids.len(), 2),
            Indices::U32(ids) => (ids.len(), 4),
        };
        for value in [
            tile.tx,
            tile.ty,
            tile.tw,
            tile.th,
            tile.center_count,
            tile.wall_triangles,
            tile.vertices.len(),
            count,
            width,
        ] {
            out.extend_from_slice(&(value as u32).to_le_bytes());
        }
        for value in tile.vertices {
            out.extend_from_slice(&value.to_le_bytes());
        }
        match tile.indices {
            Indices::U16(ids) => {
                for id in ids {
                    out.extend_from_slice(&id.to_le_bytes());
                }
            }
            Indices::U32(ids) => {
                for id in ids {
                    out.extend_from_slice(&id.to_le_bytes());
                }
            }
        }
    }
    out
}
