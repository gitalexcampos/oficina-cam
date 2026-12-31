//! Seven real focus transitions from region-focus.cjs on the untouched whole stock.
use super::*;
use egui::{TouchDeviceId, TouchId, TouchPhase};

enum Input {
    Hit(usize),
    Press(Key),
    BackTab,
}

fn hit(h: &mut Live<'_>, index: usize, tablet: bool) {
    let camera = h.state().as_ref().unwrap().camera();
    let offset = index * 4;
    let [x, y, w, height]: [f64; 4] = camera[offset..offset + 4].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    hit_at(h, pos, tablet);
}

pub(super) fn hit_at(h: &mut Live<'_>, pos: Pos2, tablet: bool) {
    if !tablet {
        move_to(h, pos);
    }
    for pressed in [true, false] {
        let events = &mut h.input_mut().events;
        if tablet {
            // An egui primary touch supplies both the contact and its pointer.
            events.push(Event::Touch {
                device_id: TouchDeviceId(1),
                id: TouchId(1),
                phase: if pressed {
                    TouchPhase::Start
                } else {
                    TouchPhase::End
                },
                pos,
                force: None,
            });
            if pressed {
                events.push(Event::PointerMoved(pos));
            }
        }
        events.push(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
        if tablet && !pressed {
            events.push(Event::PointerGone);
        }
        h.run_steps(2);
    }
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    use Input::{BackTab, Hit, Press};
    let initial = metrics(h);
    assert_eq!(initial[37..42], [1., 0., 0., 0., 0.]);
    assert_eq!(initial[84..90], [1., 0., 288., 288., 0., 0.]);
    let player = h.state().as_ref().unwrap();
    let stock = player.heights().to_vec();
    let boxes = player.camera()[..16].to_vec();
    assert_eq!(player.view_focus(), [0.; 3]);

    let iso = [-0.65, 0.8, 0.];
    let top = [0., std::f64::consts::FRAC_PI_2, 0.];
    let side = [0.; 3];
    // The activation count distinguishes Fit from a click that missed:
    // the view already has zero pan and unit zoom before this last command.
    for (state, input, angles, expected) in [
        ("iso", Hit(0), iso, [1., 0., 1.]),
        ("tab-top", Press(Key::Tab), iso, [2., 2., 1.]),
        ("top", Press(Key::Enter), top, [2., 2., 2.]),
        ("tab-side", Press(Key::Tab), top, [3., 3., 2.]),
        ("side", Press(Key::Space), side, [3., 3., 3.]),
        ("back", BackTab, side, [2., 2., 3.]),
        ("fit", Hit(3), side, [4., 0., 4.]),
    ] {
        match input {
            Hit(index) => hit(h, index, mode != "classic"),
            Press(k) => key(h, k),
            BackTab => {
                h.key_press_modifiers(Modifiers::SHIFT, Key::Tab);
                h.run_steps(3);
            }
        }
        move_to(h, park);
        let m = save(h, dir, mode, state);
        let player = h.state().as_ref().unwrap();
        let camera = player.camera();
        let focus = player.view_focus();
        let file = File::create_new(dir.join(format!("{mode}-{state}.native.view"))).unwrap();
        let words = camera[..16]
            .iter()
            .chain(focus.iter())
            .map(f64::to_string)
            .collect::<Vec<_>>()
            .join(" ");
        writeln!(&file, "{words}").unwrap();

        assert_eq!(camera[..16], boxes[..]);
        assert_eq!(focus, expected, "{mode} {state}: focus, ring, activations");
        assert_eq!(m[49..52], angles);
        assert_eq!(m[52..55], [0., 0., 1.]);
        assert_eq!(m[37..42], initial[37..42]);
        assert_eq!(m[45..49], initial[45..49]);
        assert_eq!(m[84..90], initial[84..90]);
        assert!(player.heights() == stock);
    }
}
