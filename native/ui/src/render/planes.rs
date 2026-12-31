//! Label placement in src/app/app.js:2817–2888. XYZ editor, no machine
//! scene or indexed sides. Playback also reserves the player and visible tool.
use super::annotations::{Point, ToolBounds};
use oficina_parity::render::guides::Frame;

#[derive(Clone, Copy)]
pub(super) struct Reserved {
    assembly: Option<[f64; 4]>,
}

impl Reserved {
    pub(super) fn playback(frame: &Frame, tool: Option<ToolBounds>) -> Self {
        let assembly = tool.map(|tool| {
            let [x, y, z] = tool.position;
            let a = frame.project([x, y, z]);
            let b = frame.project([x, y, z + tool.height]);
            let p = frame.project([x + tool.radius, y, z]);
            let q = frame.project([x, y + tool.radius, z]);
            let dx = (p[0] - a[0]).hypot(q[0] - a[0]) + 5.;
            let dy = (p[1] - a[1]).hypot(q[1] - a[1]) + 5.;
            [
                a[0].min(b[0]) - dx,
                a[0].max(b[0]) + dx,
                a[1].min(b[1]) - dy,
                a[1].max(b[1]) + dy,
            ]
        });
        Self { assembly }
    }

    fn overlaps(self, [w, h]: Point, x: f64, y: f64, width: f64) -> bool {
        if let Some([x0, x1, y0, y1]) = self.assembly {
            if x < x1 && x + width > x0 && y < y1 && y + 18. > y0 {
                return true;
            }
        }
        y > h - 144. && x < w / 2. + 225. && x + width > w / 2. - 225.
    }
}

#[derive(Clone, Copy, Debug)]
pub struct LabelBox(pub [f64; 4]);

impl LabelBox {
    pub fn closest(&self, [x, y]: Point) -> Point {
        let [u, v, w, h] = self.0;
        [x.clamp(u, u + w), y.clamp(v, v + h)]
    }
}

pub fn place(
    view: Point,
    prior: &[LabelBox],
    anchor: Point,
    width: f64,
    above: bool,
    below: bool,
    reserved: Option<Reserved>,
) -> LabelBox {
    let [w, h] = view;
    let clear = |x: f64, y: f64| {
        if reserved.is_some_and(|r| r.overlaps(view, x, y, width)) {
            return false;
        }
        if y < 88. && x < 222. || y < 52. && x + width > w - 285. {
            return false;
        }
        if y > h - 210. && (x < 190. || x + width > w - 155.) {
            return false;
        }
        !prior.iter().any(|label| {
            let [left, top, size, _] = label.0;
            x < left + size + 4. && x + width + 4. > left && (y - top).abs() < 20.
        })
    };
    let x0 = (anchor[0] + if above { -width / 2. } else { 8. })
        .min(w - width - 5.)
        .max(5.);
    let dir = if below { 1. } else { -1. };
    let base = (anchor[1] + dir * 21. - 9.).min(h - 23.).max(5.);
    for i in 0..23 {
        let side = if i % 2 == 1 { 1. } else { -1. };
        let y = base + dir * side * ((i + 1) / 2) as f64 * 21.;
        if y < 5. || y > h - 23. {
            continue;
        }
        for x in [
            x0,
            x0 + width * 0.5,
            x0 - width * 0.5,
            x0 + width,
            x0 - width,
        ] {
            if x >= 5. && x + width <= w - 5. && clear(x, y) {
                return LabelBox([x, y, width, 18.]);
            }
        }
    }
    LabelBox([x0, base, width, 18.])
}

#[cfg(test)]
mod tests {
    use super::*;
    use oficina_parity::render::guides::Rotation;

    #[test]
    fn assembly_reserves_height_radius_and_five_pixels_of_padding() {
        // At 100 px/mm in this front view, Y does not contribute to screen Y.
        let view = [480., 465.];
        let frame = Frame::fit(
            [4., 4., 4.],
            view,
            Rotation::from_angles(0., 0., 0., f64::sin_cos),
            [0.; 2],
            1.,
            [[0., 0., -4.], [4., 4., 0.]],
        )
        .unwrap();
        let tool = ToolBounds {
            position: [2., 2., -4.],
            height: 2.,
            radius: 0.5,
        };
        let visible = Reserved::playback(&frame, Some(tool));
        assert_eq!(visible.assembly, Some([185., 295., 227.5, 437.5]));
        assert!(visible.overlaps(view, 240., 230., 80.));
        assert!(!visible.overlaps(view, 295., 230., 80.));
        assert!(!visible.overlaps(view, 240., 209.5, 80.));
        assert!(!Reserved::playback(&frame, None).overlaps(view, 240., 230., 80.));
    }

    #[test]
    fn player_is_reserved_even_without_a_visible_tool() {
        let view = [1000., 700.];
        let player = Some(Reserved { assembly: None });
        let label = |y, reserved| place(view, &[], [392., y], 80., false, true, reserved).0;
        assert_eq!(label(568., None), [400., 580., 80., 18.]);
        assert_eq!(label(568., player), [400., 538., 80., 18.]);
        assert_eq!(label(544., player), [400., 556., 80., 18.]);
    }

    #[test]
    fn tool_overlap_searches_sideways_before_changing_rows() {
        let tool = Reserved {
            assembly: Some([380., 450., 190., 230.]),
        };
        let rect = place(
            [1000., 700.],
            &[],
            [392., 230.],
            80.,
            false,
            false,
            Some(tool),
        );
        assert_eq!(rect.0, [480., 200., 80., 18.]);
        assert_eq!(rect.closest([392., 230.]), [480., 218.]);
    }
}
