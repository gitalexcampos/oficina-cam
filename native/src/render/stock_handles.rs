//! Stock-only XYZ origin picker during simulation. No geometry markers or
//! hole rims participate (app.js:2562–2573, origin-picker.js:165–212).
use super::guides::{Frame, Stock};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Plane {
    Top,
    Bottom,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Handle {
    pub plane: Plane,
    pub point: u8,
    pub xyz: [f64; 3],
    /// True projected point, including depth, before any leader offset.
    pub projection: [f64; 3],
    /// Button centre in viewport CSS pixels, before DOM layout rounding.
    pub anchor: [f64; 2],
    pub hidden: bool,
    pub pressed: bool,
}

/// DOM order is nine top handles followed by nine bottom handles. The
/// anchors use the full stock, even when playback shows a local region.
/// Pass None for a non-stock origin. The caller owns the picking camera.
pub fn handles(
    stock: &Stock,
    frame: &Frame,
    viewport: [f64; 2],
    selected: Option<(Plane, u8)>,
) -> [Handle; 18] {
    let [w, d, _] = stock.size;
    let [mx, my] = stock.margin;
    let [width, height] = viewport;
    std::array::from_fn(|i| {
        let point = (i % 9) as u8;
        let (plane, z, opposite, shift) = if i < 9 {
            (Plane::Top, stock.top, stock.bottom, -19.)
        } else {
            (Plane::Bottom, stock.bottom, stock.top, 19.)
        };
        let x = -mx + (w + 2. * mx) * f64::from(point % 3) / 2.;
        let y = -my + (d + 2. * my) * f64::from(point / 3) / 2.;
        let xyz = [x, y, z];
        let projection = frame.project(xyz);
        let [mut sx, sy, _] = projection;
        let [u, v, _] = frame.project([x, y, opposite]);
        if (sx - u).hypot(sy - v) < 34. {
            sx += shift;
        }
        Handle {
            plane,
            point,
            xyz,
            projection,
            anchor: [sx, sy],
            hidden: sx < 16. || sx > width - 16. || sy < 16. || sy > height - 16.,
            pressed: selected == Some((plane, point)),
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::render::guides::Rotation;

    const VIEW: [f64; 2] = [180., 200.];
    const STOCK: Stock = Stock {
        size: [100., 60., 24.],
        margin: [2., 4.],
        top: 8.,
        bottom: -26.,
    };

    // Front view at one pixel per unit, independent of stock thickness.
    fn front(pan: [f64; 2]) -> Frame {
        Frame::fit(
            STOCK.size,
            VIEW,
            Rotation::from_angles(0., 0., 0., f64::sin_cos),
            pan,
            1.,
            [[0.; 3], [100., 0., 0.]],
        )
        .unwrap()
    }

    #[test]
    fn points_use_stock_margins_and_the_selected_height() {
        let frame = front([0.; 2]);
        let buttons = handles(&STOCK, &frame, VIEW, Some((Plane::Bottom, 4)));
        for (i, b) in buttons.iter().enumerate() {
            let point = i % 9;
            let x = [-2., 50., 102.][point % 3];
            let y = [-4., 30., 64.][point / 3];
            assert_eq!(b.point as usize, point);
            assert_eq!(b.plane, if i < 9 { Plane::Top } else { Plane::Bottom });
            assert_eq!(b.xyz, [x, y, if i < 9 { 8. } else { -26. }]);
            assert_eq!(b.projection, frame.project(b.xyz));
            assert_eq!(b.pressed, i == 13);
        }
        assert!(handles(&STOCK, &frame, VIEW, None)
            .iter()
            .all(|b| !b.pressed));
    }

    #[test]
    fn separate_only_below_34_pixels_without_moving_the_projected_endpoint() {
        let frame = front([0.; 2]);
        let exact = handles(&STOCK, &frame, VIEW, None);
        assert_eq!(exact[4].anchor, [90., 92.]);
        assert_eq!(exact[13].anchor, [90., 126.]);
        let thin = Stock {
            bottom: -25.75,
            ..STOCK
        };
        let close = handles(&thin, &frame, VIEW, None);
        assert_eq!(close[4].anchor, [71., 92.]);
        assert_eq!(close[13].anchor, [109., 125.75]);
        assert_eq!(close[4].projection, exact[4].projection);
        assert_eq!(close[13].projection[0], 90.);
        let edge = handles(&thin, &front([-56., 0.]), VIEW, Some((Plane::Top, 4)));
        assert_eq!(edge[4].projection[0], 34.);
        assert_eq!(edge[4].anchor[0], 15.);
        assert!(edge[4].hidden && edge[4].pressed);
    }

    #[test]
    fn visibility_includes_all_four_16_pixel_boundaries() {
        let hidden = |pan, index: usize| handles(&STOCK, &front(pan), VIEW, None)[index].hidden;
        assert!(!hidden([-74., -76.], 4));
        assert!(hidden([-74.25, -76.], 4));
        assert!(hidden([-74., -76.25], 4));
        assert!(!hidden([74., 58.], 13));
        assert!(hidden([74.25, 58.], 13));
        assert!(hidden([74., 58.25], 13));
    }
}
