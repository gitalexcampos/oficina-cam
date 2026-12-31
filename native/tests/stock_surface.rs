use oficina_parity::render::guides::{Frame, Rotation};
use oficina_parity::render::stock_surface::{project_default, Surface};

fn camera(yaw: f64, pitch: f64) -> Frame {
    Frame::fit(
        [2., 2., 4.],
        [800., 600.],
        Rotation::from_angles(yaw, pitch, 0., f64::sin_cos),
        [0.; 2],
        1.,
        [[0., 0., -4.], [2., 2., 0.]],
    )
    .unwrap()
}

#[test]
fn one_cell_preserves_wall_winding_and_stable_depth_ties() {
    // Front view: depth = 1 - y. The left and right walls tie at zero.
    let frame = camera(0., 0.);
    let surface = Surface {
        origin_xy: [0.; 2],
        cells: [1, 1],
        pitch: [2.; 2],
        bottom: -4.,
        heights: &[-1.],
    };
    let fills = project_default(&surface, &frame).unwrap();
    let a = [0., 0., -1.];
    let b = [2., 0., -1.];
    let c = [2., 2., -1.];
    let d = [0., 2., -1.];
    let wall_x = [0x64, 0x75, 0x83];
    let wall_y = [0x73, 0x85, 0x94];
    let expected = [
        (-1., wall_x, vec![d, c, [2., 2., -4.], [0., 2., -4.]]),
        (-1. / 3., [0xa6, 0xb3, 0xbd], vec![a, c, d]),
        (0., wall_y, vec![a, d, [0., 2., -4.], [0., 0., -4.]]),
        (0., wall_y, vec![b, c, [2., 2., -4.], [2., 0., -4.]]),
        (1. / 3., [0x9d, 0xaa, 0xb5], vec![a, b, c]),
        (1., wall_x, vec![a, b, [2., 0., -4.], [0., 0., -4.]]),
    ];
    assert_eq!(fills.len(), expected.len());
    for (fill, (depth, color, vertices)) in fills.iter().zip(expected) {
        assert_eq!((fill.depth, fill.color), (depth, color));
        let points: Vec<_> = vertices.into_iter().map(|p| frame.project(p)).collect();
        assert_eq!(fill.points(), points.as_slice());
    }
}

#[test]
fn regional_offset_and_nonuniform_pitch_preserve_actual_heights() {
    let frame = camera(-0.65, 0.8);
    let heights = [0., -1., -2., -3.];
    let surface = Surface {
        origin_xy: [249., 79.],
        cells: [2, 2],
        pitch: [0.5, 2.],
        bottom: -20.,
        heights: &heights,
    };
    let fills = project_default(&surface, &frame).unwrap();
    assert_eq!(fills.len(), 16);
    assert!(fills.windows(2).all(|pair| pair[0].depth <= pair[1].depth));
    for triangle in [
        [[249., 79., 0.], [249.5, 79., -1.], [249.5, 81., -3.]],
        [[249., 79., 0.], [249.5, 81., -3.], [249., 81., -2.]],
        [[249.5, 81., -3.], [250., 81., -3.], [250., 83., -3.]],
    ] {
        let points = triangle.map(|p| frame.project(p));
        assert!(fills.iter().any(|p| p.points() == points));
    }
    assert_eq!(heights, [0., -1., -2., -3.]);
}

#[test]
fn display_stride_is_shared_and_keeps_the_partial_last_strip() {
    let frame = camera(-0.65, 0.8);
    let mut heights = vec![0.; 121 * 3];
    heights[1] = -3.;
    heights[120 + 121 * 2] = -2.;
    let surface = Surface {
        origin_xy: [0.; 2],
        cells: [121, 3],
        pitch: [1.; 2],
        bottom: -4.,
        heights: &heights,
    };
    let fills = project_default(&surface, &frame).unwrap();
    assert_eq!(fills.len(), 2 * 61 * 2 + 2 * (61 + 2));
    let first = [[0., 0., 0.], [2., 0., 0.], [2., 2., 0.]].map(|p| frame.project(p));
    let last = [[120., 2., -2.], [121., 2., -2.], [121., 3., -2.]].map(|p| frame.project(p));
    assert!(fills.iter().any(|p| p.points() == first));
    assert!(fills.iter().any(|p| p.points() == last));
}

#[test]
fn malformed_grid_does_not_produce_a_partial_surface() {
    let frame = camera(0., 0.);
    let mut surface = Surface {
        origin_xy: [0.; 2],
        cells: [1, 1],
        pitch: [1.; 2],
        bottom: -4.,
        heights: &[f64::NAN],
    };
    assert!(project_default(&surface, &frame).is_err());
    surface.heights = &[0.];
    for cells in [[0, 0], [2, 1], [usize::MAX, 2]] {
        surface.cells = cells;
        assert!(project_default(&surface, &frame).is_err());
    }
}
