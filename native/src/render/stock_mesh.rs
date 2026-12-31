//! Pure stockRendererChunks (src/simulation/stock-renderer.js:113-184).
//! Single-valued XYZ stock only. The caller routes undercuts and form voids
//! separately and applies the GPU memory budget when uploading the tiles.
mod fields;
mod walls;

use super::stock_surface::Surface;
use fields::Fields;

/// One indexed draw. Indices are local to the tile, including its perimeter.
#[derive(Debug)]
pub enum Indices {
    U16(Vec<u16>),
    U32(Vec<u32>),
}

#[derive(Debug)]
pub struct Tile {
    pub tx: usize,
    pub ty: usize,
    pub tw: usize,
    pub th: usize,
    pub center_count: usize,
    pub wall_triangles: usize,
    /// XYZ and normal XYZ, six consecutive floats per vertex.
    pub vertices: Vec<f32>,
    pub indices: Indices,
}

/// The grid-wide fields keep normals and ledges consistent at tile seams.
pub struct Chunks<'a> {
    surface: &'a Surface<'a>,
    fields: Fields,
    tile_size: usize,
    x: usize,
    y: usize,
    pub max_height: f64,
    pub edges: usize,
}

/// Use 128 for the default tile size, 48 for the legacy 16-bit-only path.
pub fn chunks<'a>(surface: &'a Surface<'_>, tile_size: usize) -> Result<Chunks<'a>, &'static str> {
    let (fields, max_height, edges) = Fields::build(surface)?;
    Ok(Chunks {
        surface,
        fields,
        tile_size: tile_size.clamp(1, 128),
        x: 0,
        y: 0,
        max_height,
        edges,
    })
}

impl Iterator for Chunks<'_> {
    type Item = Tile;

    fn next(&mut self) -> Option<Tile> {
        let [nx, ny] = self.surface.cells;
        if self.y >= ny {
            return None;
        }
        let (tx, ty) = (self.x, self.y);
        let tw = self.tile_size.min(nx - tx);
        let th = self.tile_size.min(ny - ty);
        self.x += tw;
        if self.x == nx {
            self.x = 0;
            self.y += th;
        }
        let mut mesh = Mesh::default();
        let [x0, y0] = self.surface.origin_xy;
        let [dx, dy] = self.surface.pitch;
        for j in ty..ty + th {
            for i in tx..tx + tw {
                let k = j * nx + i;
                let x = x0 + (i as f64 + 0.5) * dx;
                let y = y0 + (j as f64 + 0.5) * dy;
                mesh.vertex([x, y, self.surface.heights[k]], self.fields.normals[k]);
            }
        }
        let mut corners = Vec::with_capacity((tw + 1) * (th + 1));
        for j in ty..=ty + th {
            for i in tx..=tx + tw {
                corners.push(self.fields.corner(self.surface, &mut mesh, i, j));
            }
        }
        for j in ty..ty + th {
            for i in tx..tx + tw {
                let center = ((j - ty) * tw + i - tx) as u32;
                let lower = (j - ty) * (tw + 1) + i - tx;
                let upper = lower + tw + 1;
                let ll = corners[lower][2];
                let lr = corners[lower + 1][3];
                let ur = corners[upper + 1][0];
                let ul = corners[upper][1];
                mesh.indices.extend([
                    center, ll, lr, center, lr, ur, center, ur, ul, center, ul, ll,
                ]);
                if i + 1 < nx {
                    let other = [corners[lower + 1][2], corners[upper + 1][1]];
                    mesh.ledge([lr, ur], other, [1., 0.]);
                }
                if j + 1 < ny {
                    let other = [corners[upper][2], corners[upper + 1][3]];
                    mesh.ledge([ul, ur], other, [0., 1.]);
                }
                let bottom = self.surface.bottom;
                if i == 0 {
                    mesh.side([ll, ul], bottom, [-1., 0.]);
                }
                if i == nx - 1 {
                    mesh.side([lr, ur], bottom, [1., 0.]);
                }
                if j == 0 {
                    mesh.side([ll, lr], bottom, [0., -1.]);
                }
                if j == ny - 1 {
                    mesh.side([ul, ur], bottom, [0., 1.]);
                }
            }
        }
        if tx == 0 && ty == 0 {
            mesh.bottom(self.surface);
        }
        let indices = if mesh.vertices.len() / 6 <= u16::MAX as usize {
            Indices::U16(mesh.indices.into_iter().map(|id| id as u16).collect())
        } else {
            Indices::U32(mesh.indices)
        };
        Some(Tile {
            tx,
            ty,
            tw,
            th,
            center_count: tw * th,
            wall_triangles: mesh.wall_triangles,
            vertices: mesh.vertices,
            indices,
        })
    }
}

#[derive(Default)]
struct Mesh {
    vertices: Vec<f32>,
    indices: Vec<u32>,
    wall_triangles: usize,
}

impl Mesh {
    fn vertex(&mut self, point: [f64; 3], normal: [f32; 3]) -> u32 {
        let id = (self.vertices.len() / 6) as u32;
        self.vertices.extend(point.map(|n| n as f32));
        self.vertices.extend(normal);
        id
    }
}
