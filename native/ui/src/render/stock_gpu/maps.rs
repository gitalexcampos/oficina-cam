//! Full CPU maps from createStockMaps (src/simulation/stock-materials.js).
//! These encode one XYZ publication. Tile invalidation and texture upload
//! belong to the renderer.

use oficina_parity::render::stock_surface::Surface;

const GRAIN_SIZE: usize = 256;
const SLICE_Y: usize = 43;
const SLICE_Z: usize = 79;
const MAX_CELLS: usize = 1_100_000;
const CHANNELS: usize = 4;

pub(super) struct Maps {
    pub grain: Vec<u8>,
    pub surface: Vec<u8>,
    pub board: [f32; 4],
    pub grid: [f32; 4],
    pub size: [u32; 2],
}

impl Maps {
    pub(super) fn new(
        surface: &Surface<'_>,
        max_initial_height: f64,
    ) -> Result<Self, &'static str> {
        let [nx, ny] = surface.cells;
        let [dx, dy] = surface.pitch;
        let [x0, y0] = surface.origin_xy;
        let bottom = surface.bottom;
        if nx == 0
            || ny == 0
            || nx.checked_mul(ny) != Some(surface.heights.len())
            || surface.heights.len() > MAX_CELLS
            || dx <= 0.
            || dy <= 0.
            || ![dx, dy, x0, y0, bottom].into_iter().all(f64::is_finite)
        {
            return Err("invalid stock grid");
        }
        if !max_initial_height.is_finite() {
            return Err("invalid initial stock height");
        }
        let mut max_height = bottom.max(max_initial_height);
        for &height in surface.heights {
            if !height.is_finite() || height < bottom - 1e-6 {
                return Err("invalid stock height");
            }
            max_height = max_height.max(height);
        }
        // Set the range exactly as on the first bind. The initial maximum
        // keeps the normalized values stable even when the top has all been cut.
        let span = (max_height - bottom).max(0.01);
        let board = [x0, y0, dx * nx as f64, dy * ny as f64].map(|n| n as f32);
        let grid = [dx, dy, bottom, span].map(|n| n as f32);
        if !board.into_iter().chain(grid).all(f32::is_finite) {
            return Err("invalid stock map uniforms");
        }

        let mut packed = zeroed(CHANNELS * surface.heights.len())?;
        for (&height, texel) in surface
            .heights
            .iter()
            .zip(packed.chunks_exact_mut(CHANNELS))
        {
            // For nonnegative values Rust round agrees with Math.round.
            // Negative input is clamped before the bytes can differ.
            let code = ((height - bottom) * 65_535. / span)
                .round()
                .clamp(0., 65_535.) as u16;
            texel[..2].copy_from_slice(&code.to_be_bytes());
        }
        Ok(Self {
            grain: grain_table()?,
            surface: packed,
            board,
            grid,
            size: [nx as u32, ny as u32],
        })
    }
}

fn zeroed(len: usize) -> Result<Vec<u8>, &'static str> {
    let mut bytes = Vec::new();
    bytes
        .try_reserve_exact(len)
        .map_err(|_| "stock map allocation failed")?;
    bytes.resize(len, 0);
    Ok(bytes)
}

fn grain_table() -> Result<Vec<u8>, &'static str> {
    let mut noise = zeroed(GRAIN_SIZE * GRAIN_SIZE * CHANNELS)?;
    // Keep JS bitwise shifts on a 32-bit seed. Red is the high byte.
    let mut seed = 0x71a96135_u32;
    for texel in noise.chunks_exact_mut(CHANNELS) {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        texel[0] = (seed >> 24) as u8;
    }
    for z in 0..GRAIN_SIZE {
        for y in 0..GRAIN_SIZE {
            let offset = CHANNELS * (z * GRAIN_SIZE + y);
            let next = ((z + SLICE_Z) % GRAIN_SIZE) * GRAIN_SIZE + (y + SLICE_Y) % GRAIN_SIZE;
            noise[offset + 1] = noise[CHANNELS * next];
        }
    }
    Ok(noise)
}

#[cfg(test)]
mod tests {
    use super::*;

    // Recorded by tests/parity/region-stock-maps.mjs from fe9df17.
    const EXPECTED_GRAIN: u64 = 0xbf3db344f1187a5d;
    const EXPECTED: [(&str, u64); 4] = [
        ("offset-region", 0x64c104b3ffacce2f),
        ("expanded-span", 0x63cb899462895fbe),
        ("minimum-span", 0x0ec13a59edef4b74),
        ("whole-detail-grid", 0xe41b531ffce9f9f9),
    ];

    fn checksum(bytes: impl IntoIterator<Item = u8>) -> u64 {
        bytes.into_iter().fold(0xcbf29ce484222325, |hash, byte| {
            (hash ^ u64::from(byte)).wrapping_mul(0x100000001b3)
        })
    }

    fn check(name: &str, surface: Surface<'_>) {
        let maps = Maps::new(&surface, 0.).unwrap();
        assert_eq!(maps.grain.len(), 256 * 256 * 4);
        assert_eq!(checksum(maps.grain.iter().copied()), EXPECTED_GRAIN);
        assert_eq!(maps.surface.len(), surface.heights.len() * 4);
        let hash = checksum(
            maps.surface
                .into_iter()
                .chain(maps.size.into_iter().flat_map(u32::to_le_bytes))
                .chain(
                    maps.board
                        .into_iter()
                        .chain(maps.grid)
                        .flat_map(f32::to_le_bytes),
                ),
        );
        let (_, expected) = EXPECTED.iter().find(|(key, _)| *key == name).unwrap();
        assert_eq!(hash, *expected, "{name}");
    }

    #[test]
    fn matches_frozen_grain_and_height_encodings() {
        check(
            "offset-region",
            Surface {
                origin_xy: [-12.5, 7.25],
                cells: [3, 2],
                pitch: [0.25, 0.625],
                bottom: -14.5,
                heights: &[-14.5, -14.5000005, -14.25, -9.5, -5.25, -4.],
            },
        );
        check(
            "expanded-span",
            Surface {
                origin_xy: [0., 0.],
                cells: [4, 1],
                pitch: [0.5, 0.75],
                bottom: -1.,
                heights: &[-1., -0.5, 0., 1.],
            },
        );
        check(
            "minimum-span",
            Surface {
                origin_xy: [0.125, -0.25],
                cells: [2, 2],
                pitch: [0.25, 0.25],
                bottom: 0.,
                heights: &[-0.0000005, 0.0005, 0.005, 0.0075],
            },
        );
        let heights: Vec<_> = (0..288 * 288)
            .map(|k| {
                let (x, y) = (k % 288, k / 288);
                if x >= 240 && y < 64 {
                    -14.53 + ((x * 17 + y * 29) % 128) as f64 / 16.
                } else {
                    0.
                }
            })
            .collect();
        check(
            "whole-detail-grid",
            Surface {
                origin_xy: [0., 0.],
                cells: [288, 288],
                pitch: [0.25, 0.25],
                bottom: -14.53,
                heights: &heights,
            },
        );
    }

    #[test]
    fn rejects_invalid_grid_heights_and_uniforms() {
        let good = Surface {
            origin_xy: [0., 0.],
            cells: [1, 1],
            pitch: [0.25, 0.25],
            bottom: -1.,
            heights: &[0.],
        };
        assert!(Maps::new(&good, f64::NAN).is_err());
        for bad in [
            Surface {
                cells: [0, 1],
                ..good
            },
            Surface {
                cells: [usize::MAX, 2],
                ..good
            },
            Surface {
                pitch: [0., 1.],
                ..good
            },
            Surface {
                heights: &[-1.01],
                ..good
            },
            Surface {
                heights: &[f64::NAN],
                ..good
            },
            Surface {
                origin_xy: [f64::MAX, 0.],
                ..good
            },
        ] {
            assert!(Maps::new(&bad, 0.).is_err());
        }
    }
}
