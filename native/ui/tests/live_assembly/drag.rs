//! Capture the viewport with one actual button at a time.
use super::*;

fn drag(h: &mut Live<'_>, center: Pos2, button: PointerButton, delta: egui::Vec2) {
    let press = |pos, pressed| Event::PointerButton {
        pos,
        button,
        pressed,
        modifiers: Modifiers::NONE,
    };
    move_to(h, center);
    h.input_mut().events.push(press(center, true));
    h.run_steps(2);
    move_to(h, center + delta);
    h.input_mut().events.push(press(center + delta, false));
    h.run_steps(2);
    move_to(h, center);
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    let center = pos2(park.x.floor(), park.y.floor());
    let initial = metrics(h);
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut camera: [f64; 6] = initial[49..55].try_into().unwrap();
    camera[0] += 30. * 0.006;
    camera[1] += 12. * 0.006;
    for (name, button, dx, dy) in [
        ("rotate", PointerButton::Primary, 30., 12.),
        ("pan", PointerButton::Secondary, -18., 9.),
    ] {
        drag(h, center, button, vec2(dx, dy));
        if button == PointerButton::Secondary {
            camera[3] += f64::from(dx);
            camera[4] += f64::from(dy);
        }
        let next = save(h, dir, mode, name);
        assert_eq!(next[36], 6., "view focus");
        assert_eq!(next[37..42], initial[37..42]);
        assert_eq!(next[45..49], initial[45..49]);
        assert_eq!(next[49..55], camera);
        assert!(h.state().as_ref().unwrap().heights() == stock);
    }
    focus(h, REGION, false);
    key(h, Key::ArrowDown);
    let part = save(h, dir, mode, "i1");
    assert_eq!(part[49..52], camera[..3]);
    assert_eq!(part[52..55], [0., 0., 1.]);
    key(h, Key::ArrowUp);
    let block = save(h, dir, mode, "whole");
    assert_eq!(block[49..55], camera);
    assert_eq!(block[37..42], initial[37..42]);
    assert!(h.state().as_ref().unwrap().heights() == stock);
}
