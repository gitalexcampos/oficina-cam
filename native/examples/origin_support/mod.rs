//! Pure coordinate probe, no DOM positions, material samples or expected
//! projections as input. One fixed, whole-stock XYZ simulation at G54.
use oficina_parity::render::{
    guides::{Frame, Framing, Rotation, Stock},
    stock_handles::{handles, Plane},
};

pub const INPUT: usize = 20;

pub fn project(data: &[f64], trig: fn(f64) -> (f64, f64)) -> Vec<f64> {
    assert_eq!(data.len(), INPUT);
    assert!(data.iter().all(|x| x.is_finite()));
    let stock = Stock {
        size: data[..3].try_into().unwrap(),
        margin: data[3..5].try_into().unwrap(),
        top: data[5],
        bottom: data[6],
    };
    let [width, depth, _] = stock.size;
    let [radius, upper] = [data[7], data[8]];
    // With zero XY margins and no fixtures in the reference, these
    // corners also enclose limits, work axes and the clearance plane.
    assert_eq!(stock.margin, [0., 0.]);
    assert!(radius > 0. && upper >= stock.top && stock.top > stock.bottom);
    let bounds = [-radius, width + radius].into_iter().flat_map(|x| {
        [-radius, depth + radius]
            .into_iter()
            .flat_map(move |y| [[x, y, stock.bottom], [x, y, upper]])
    });
    let viewport = data[9..11].try_into().unwrap();
    let rotation = Rotation::from_angles(data[11], data[12], data[13], trig);
    let pan = data[14..16].try_into().unwrap();
    let framing = match data[17] {
        0. => Framing::Standard,
        1. => Framing::StockOrigin,
        _ => panic!("unknown framing"),
    };
    let frame = Frame::fit_for(
        stock.size, viewport, rotation, pan, data[16], bounds, framing,
    )
    .unwrap();
    let mut out = Vec::new();
    for p in [
        [0.; 3],
        [width, 0., 0.],
        [0., depth, 0.],
        [width, depth, 0.],
        [width / 2., depth / 2., stock.bottom],
    ] {
        out.extend(frame.project(p));
    }
    if framing == Framing::StockOrigin {
        let point = data[19];
        assert!(point.fract() == 0. && (0.0..=8.0).contains(&point));
        let active = match data[18] {
            0. => Some((Plane::Top, point as u8)),
            1. => Some((Plane::Bottom, point as u8)),
            -1. => None,
            _ => panic!("unknown stock plane"),
        };
        for h in handles(&stock, &frame, viewport, active) {
            out.extend([f64::from(h.plane == Plane::Bottom), f64::from(h.point)]);
            out.extend(h.xyz);
            out.extend(h.projection);
            out.extend(h.anchor);
            out.extend([f64::from(h.hidden), f64::from(h.pressed)]);
        }
    }
    out
}
