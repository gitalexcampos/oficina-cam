//! Label placement in src/app/app.js:2817–2888. XYZ editor, no machine
//! playback, indexed sides or tool assembly in this view.
use super::annotations::Point;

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
) -> LabelBox {
    let [w, h] = view;
    let clear = |x: f64, y: f64| {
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
