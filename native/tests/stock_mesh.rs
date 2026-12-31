//! Geometry cases from tests/auto/simulation/stock-renderer.test.mjs:6-32,
//! plus exact draw order, tile seams and the index-width boundary.
use oficina_parity::render::stock_mesh::{chunks, Indices, Tile};
use oficina_parity::render::stock_surface::Surface;

fn stock(cells: [usize; 2], heights: &[f64]) -> Surface<'_> {
    Surface {
        origin_xy: [-2., 3.],
        cells,
        pitch: [1., 1.],
        bottom: -20.,
        heights,
    }
}

fn indices(tile: &Tile) -> Vec<u32> {
    match &tile.indices {
        Indices::U16(ids) => ids.iter().copied().map(u32::from).collect(),
        Indices::U32(ids) => ids.clone(),
    }
}

#[test]
fn one_cell_preserves_center_corners_four_sides_and_bottom() {
    let s = stock([1, 1], &[4.]);
    let mut tiles = chunks(&s, 128).unwrap();
    assert_eq!((tiles.max_height, tiles.edges), (4., 0));
    let tile = tiles.next().unwrap();
    assert!(tiles.next().is_none());
    assert_eq!((tile.center_count, tile.wall_triangles), (1, 8));
    assert_eq!(tile.vertices.len(), 25 * 6);
    assert_eq!(&tile.vertices[..3], &[-1.5, 3.5, 4.]);
    for &n in &tile.vertices[3..5] {
        assert_eq!(n.to_bits(), (-0.0_f32).to_bits());
    }
    for (i, xy) in [[-2., 3.], [-1., 3.], [-2., 4.], [-1., 4.]]
        .iter()
        .enumerate()
    {
        let k = (i + 1) * 6;
        assert_eq!(&tile.vertices[k..k + 2], xy);
        assert_eq!(&tile.vertices[k + 2..k + 6], &[4., 0., 0., 1.]);
    }
    let Indices::U16(ids) = tile.indices else {
        panic!("expected 16-bit draw");
    };
    assert_eq!(&ids[..12], &[0, 1, 2, 0, 2, 4, 0, 4, 3, 0, 3, 1]);
    for (i, v) in [5, 9, 13, 17].into_iter().enumerate() {
        let k = 12 + 6 * i;
        assert_eq!(&ids[k..k + 6], &[v, v + 1, v + 3, v, v + 3, v + 2]);
    }
    assert_eq!(&ids[36..], &[21, 23, 22, 21, 24, 23]);
}

#[test]
fn center_at_bottom_keeps_the_top_fan_without_zero_height_walls() {
    let tile = chunks(&stock([1, 1], &[-20.]), 1).unwrap().next().unwrap();
    assert_eq!(tile.wall_triangles, 0);
    assert_eq!(tile.vertices.len(), 9 * 6);
    assert_eq!(indices(&tile).len(), 18);
}

#[test]
fn anisotropic_ramp_normals_match_across_seams_and_at_boundaries() {
    let heights: Vec<_> = (0..56)
        .map(|k| 0.4 * (f64::from(k % 8) + 0.5) * 0.2 - 0.2 * (f64::from(k / 8) + 0.5) * 0.7)
        .collect();
    let mut s = stock([8, 7], &heights);
    s.pitch = [0.2, 0.7];
    let tiles = chunks(&s, 3).unwrap();
    assert_eq!(tiles.edges, 0);
    let length = 1.2_f64.sqrt();
    let mut centers = 0;
    let mut bottoms = 0;
    for (number, tile) in tiles.enumerate() {
        assert_eq!((tile.tx, tile.ty), ((number % 3) * 3, (number / 3) * 3));
        for k in 0..tile.center_count {
            let i = tile.tx + k % tile.tw;
            let j = tile.ty + k / tile.tw;
            let v = &tile.vertices[k * 6..k * 6 + 6];
            assert_eq!(v[0], (-2. + (i as f64 + 0.5) * 0.2) as f32);
            assert_eq!(v[1], (3. + (j as f64 + 0.5) * 0.7) as f32);
            assert_eq!(v[2], heights[j * 8 + i] as f32);
            for (actual, n) in v[3..].iter().zip([-0.4, 0.2, 1.]) {
                assert!((f64::from(*actual) - n / length).abs() < 1e-6);
            }
            centers += 1;
        }
        bottoms += tile
            .vertices
            .chunks_exact(6)
            .filter(|v| v[5] == -1.)
            .count();
    }
    assert_eq!((centers, bottoms), (56, 4));
}

#[test]
fn ledge_is_owned_by_one_tile_and_a_steep_ramp_stays_connected() {
    let heights = [8., 8., 8., 0., 0., 0.];
    let s = stock([6, 1], &heights);
    let mut tiles = chunks(&s, 3).unwrap();
    assert_eq!(tiles.edges, 1);
    let left = tiles.next().unwrap();
    let right = tiles.next().unwrap();
    assert_eq!((left.wall_triangles, right.wall_triangles), (16, 14));
    let wall: Vec<_> = left
        .vertices
        .chunks_exact(6)
        .filter(|v| v[0] == 1. && v[3] == 1.)
        .map(|v| v[2])
        .collect();
    assert_eq!(wall, [8., 8., 0., 0.]);
    for line in [[0., 2., 2.], [0., 8., 16.]] {
        assert_eq!(chunks(&stock([3, 1], &line), 1).unwrap().edges, 0);
    }
}

#[test]
fn peaks_pits_and_saddles_have_no_folded_triangles() {
    for heights in [
        [0., 0., 0., 0., 10., 0., 0., 0., 0.],
        [10., 10., 10., 10., 0., 10., 10., 10., 10.],
        [8., 0., 8., 0., 8., 0., 8., 0., 8.],
    ] {
        let s = stock([3, 3], &heights);
        for tile in chunks(&s, 2).unwrap() {
            let vertex = |id: u32| {
                let k = id as usize * 6;
                [tile.vertices[k], tile.vertices[k + 1], tile.vertices[k + 2]]
            };
            for t in indices(&tile).chunks_exact(3) {
                let [a, b, c] = [t[0], t[1], t[2]].map(vertex);
                assert!((0..3).any(|i| {
                    let j = (i + 1) % 3;
                    (b[i] - a[i]) * (c[j] - a[j]) != (b[j] - a[j]) * (c[i] - a[i])
                }));
            }
        }
    }
}

#[test]
fn dense_checkerboard_requires_wide_indices_and_tile_size_is_clamped() {
    let heights: Vec<_> = (0..128 * 128)
        .map(|k| if (k % 128 + k / 128) % 2 == 0 { 0. } else { 8. })
        .collect();
    let s = stock([128, 128], &heights);
    let tile = chunks(&s, 999).unwrap().next().unwrap();
    assert_eq!(tile.center_count, 128 * 128);
    assert!(matches!(tile.indices, Indices::U32(_)));
    let small = chunks(&s, 0).unwrap().next().unwrap();
    assert_eq!(small.center_count, 1);
    assert!(matches!(small.indices, Indices::U16(_)));
}

#[test]
fn invalid_samples_and_grid_are_rejected_before_drawing() {
    for z in [-20.000002, f64::NAN, f64::INFINITY] {
        assert!(chunks(&stock([1, 1], &[z]), 128).is_err());
    }
    assert!(chunks(&stock([1, 1], &[-20.000001]), 128).is_ok());
    for cells in [[0, 1], [usize::MAX, 2], [1, 2]] {
        assert!(chunks(&stock(cells, &[0.]), 128).is_err());
    }
    let mut s = stock([1, 1], &[0.]);
    s.pitch[0] = 0.;
    assert!(chunks(&s, 128).is_err());
}
