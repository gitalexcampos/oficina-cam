//! Optional continuation of region-live at 18/1000. All hit targets are
//! derived from the rendered player, independent of the portable reference.
use super::*;

fn center(rect: &[f64]) -> Pos2 {
    let [x, y, w, h]: [f64; 4] = rect.try_into().unwrap();
    assert!(w > 0. && h > 0.);
    pos2((x + w / 2.) as f32, (y + h / 2.) as f32)
}

fn click_and_park(h: &mut Live<'_>, pos: Pos2, park: Pos2) {
    assert_eq!(metrics(h)[88], 0.);
    move_to(h, pos);
    for pressed in [true, false] {
        h.input_mut().events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        h.run_steps(2);
    }
    move_to(h, park);
}

fn right_face(h: &Live<'_>) -> Pos2 {
    let cube = h.state().as_ref().unwrap().cube();
    // Isometric pose: top, front and right each report a flag, four
    // vertices, four grid segments and six affine text coefficients.
    let face = 30 + 2 * 31;
    assert!(cube[30] >= 0. && cube[61] >= 0. && cube[face] >= 0.);
    let scale = cube[2] / 176.;
    pos2(
        (cube[0] + cube[face + 29] * scale) as f32,
        (cube[1] + cube[face + 30] * scale) as f32,
    )
}

fn unchanged(h: &Live<'_>, before: &[f64], after: &[f64], material: &[f64]) {
    assert_eq!(before[37..42], after[37..42]);
    assert_eq!(before[45..49], after[45..49]);
    assert_eq!(before[84..90], after[84..90]);
    assert_eq!(after[88], 0.);
    assert!(h.state().as_ref().unwrap().heights() == material);
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    let advance = metrics(h);
    assert_eq!([advance[40], advance[85], advance[88]], [18., 0., 0.]);
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    move_to(h, park);
    // egui reverses DOM deltaY before delivering the wheel event.
    h.input_mut().events.push(Event::MouseWheel {
        unit: egui::MouseWheelUnit::Point,
        phase: egui::TouchPhase::Move,
        source: egui::MouseWheelSource::Unknown,
        delta: vec2(0., 120.),
        modifiers: Modifiers::NONE,
    });
    h.run_steps(3);
    let enlarged = save(h, dir, mode, "enlarged");
    unchanged(h, &advance, &enlarged, &stock);
    assert_eq!(enlarged[36], 4., "wheel must preserve slider focus");
    assert_eq!(enlarged[49..54], advance[49..54]);
    assert!((enlarged[54] - advance[54] * 0.12_f64.exp()).abs() < 1e-12);

    focus(h, REGION, false);
    key(h, Key::ArrowDown);
    let part = save(h, dir, mode, "i1");
    assert_eq!(part[83..89], [1., 1., 1., 576., 576., 0.]);
    assert_eq!(part[39..41], advance[39..41]);
    assert_eq!(part[45..49], advance[45..49]);
    assert_eq!(part[49..52], advance[49..52]);
    assert_eq!(part[52..55], [0., 0., 1.]);

    let stock = h.state().as_ref().unwrap().heights().to_vec();
    if mode == "portrait" {
        // Uncover the cube with the same keyboard gesture as the user.
        click_and_park(h, center(&part[4..8]), park);
        assert_eq!(metrics(h)[36], 1.);
        for _ in 0..5 {
            h.key_press_modifiers(Modifiers::SHIFT, Key::ArrowUp);
            h.run_steps(2);
        }
        assert!((metrics(h)[1] - part[1] + 200.).abs() < 0.001);
    }
    let point = right_face(h);
    click_and_park(h, point, park);
    let right = save(h, dir, mode, "right");
    unchanged(h, &part, &right, &stock);
    assert_eq!(right[49..52], [-std::f64::consts::FRAC_PI_2, 0., 0.]);
    assert_eq!(right[52..55], part[52..55]);

    focus(h, PROGRESS, false);
    key(h, Key::ArrowRight);
    let step = save(h, dir, mode, "step");
    assert_eq!(
        [step[36], step[37], step[40], step[85], step[88]],
        [4., 3., 19., 1., 0.]
    );
    assert_eq!(step[49..55], right[49..55]);

    focus(h, REGION, false);
    key(h, Key::ArrowUp);
    let whole = save(h, dir, mode, "whole");
    assert_eq!(whole[83..89], [1., 1., 0., 288., 288., 0.]);
    assert_eq!(whole[39..41], step[39..41]);
    assert_eq!(whole[45..52], step[45..52]);
    assert_eq!(whole[52..55], enlarged[52..55]);

    let stock = h.state().as_ref().unwrap().heights().to_vec();
    click_and_park(h, center(&whole[71..75]), park);
    let home = save(h, dir, mode, "home");
    unchanged(h, &whole, &home, &stock);
    assert_eq!(home[49..55], enlarged[49..55]);
    // Only the tool tip moved from step 18 to 19, not the five fixed points.
    assert_eq!(home[57..67], enlarged[57..67]);
    assert_eq!(home[91..96], enlarged[91..96]);
}
