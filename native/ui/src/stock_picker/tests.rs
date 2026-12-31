use super::*;
use egui::pos2;
use oficina_parity::render::guides::{Framing, Rotation};

// Physical inputs from the stop, not projected button coordinates.
fn setup(w: f32, h: f32) -> Targets {
    let bottom = -14.53082010059234;
    let stock = Stock {
        size: [72., 72., -bottom],
        margin: [0., 0.],
        top: 0.,
        bottom,
    };
    let rotation = Rotation::from_angles(-0.65, 0.8, 0., f64::sin_cos);
    let bounds = [-14., 86.].into_iter().flat_map(|x| {
        [-14., 86.]
            .into_iter()
            .flat_map(move |y| [[x, y, bottom], [x, y, 85.]])
    });
    let frame = Frame::fit_for(
        stock.size,
        [w.into(), h.into()],
        rotation,
        [0., 0.],
        1.,
        bounds,
        Framing::StockOrigin,
    )
    .unwrap();
    Targets::project(
        &stock,
        &frame,
        None,
        Rect::from_min_size(Pos2::ZERO, vec2(w, h)),
        None,
    )
}

#[test]
fn timeline_masks_the_centre_but_not_the_entire_lower_right_button() {
    let t = setup(820., 682.703125);
    let timeline = Rect::from_min_size(pos2(195., 554.), vec2(430., 117.));
    let covered = [timeline];
    let centre = t.bounds(11).unwrap().center();
    assert_eq!(centre, pos2(451.5625, 563.984375));
    assert_eq!(t.hit(centre, t.canvas, &covered, None), None);
    assert_eq!(
        t.hit(centre - vec2(0., 12.), t.canvas, &covered, None),
        Some(11)
    );
    for i in 0..18 {
        let r = t.bounds(i).unwrap();
        assert_eq!(r.size(), vec2(30., 30.));
        assert_eq!(
            t.hit(r.center(), t.canvas, &covered, None),
            (i != 11).then_some(i)
        );
    }
}

#[test]
fn tablet_centres_and_leader_thresholds_survive_panel_collapse() {
    for (w, h, shifted) in [(1024., 554., true), (768., 810., false)] {
        let t = setup(w, h);
        let outer = Rect::from_min_size(Pos2::ZERO, vec2(w, h + 84.));
        let mask = [Rect::from_min_size(
            pos2((w - 430.) / 2., h - 75.),
            vec2(430., 147.),
        )];
        for (i, b) in t.handles.iter().enumerate() {
            assert_eq!(b.anchor[0] != b.projection[0], shifted);
            assert_eq!(
                t.hit(t.bounds(i).unwrap().center(), outer, &mask, None),
                Some(i)
            );
        }
        if shifted {
            assert_eq!(t.hit(pos2(512., 277.), outer, &mask, None), Some(15));
        }
    }
}

#[test]
fn halo_and_box_corners_are_not_buttons_and_aria_keeps_the_plane() {
    let t = setup(768., 810.);
    let r = t.bounds(4).unwrap();
    assert_eq!(
        t.hit(r.left_top() + vec2(1., 1.), t.canvas, &[], None),
        None
    );
    assert_eq!(t.hit(r.center() + vec2(16., 0.), t.canvas, &[], None), None);
    assert_eq!(
        label(&t.handles[4]).0,
        "Topo do bloco: definir zero no centro do bloco"
    );
    assert_eq!(label(&t.handles[13]).1, "Base do bloco · centro do bloco");
    assert!(t.bounds(18).is_none());
}

#[cfg(target_os = "windows")]
mod input;
