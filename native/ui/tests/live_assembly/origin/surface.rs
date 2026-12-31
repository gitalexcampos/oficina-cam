//! Mouse, focus, size and inspector closure on a single paused publication.
//! Input files contain only actions and local pointer coordinates.
use super::*;

fn pointer(h: &mut Live<'_>, at: Pos2, button: PointerButton, pressed: bool) {
    h.input_mut().events.push(Event::PointerButton {
        pos: at,
        button,
        pressed,
        modifiers: Modifiers::NONE,
    });
    h.run_steps(2);
}

fn drive(h: &mut Live<'_>, event: &str, points: &[f32], probe: &RefCell<Probe>, tablet: bool) {
    let at = |index| pos2(points[index], points[index + 1]);
    match event {
        "side" => {
            let row = probe.borrow().view_row(None);
            let center = pos2(
                (row[8] + row[10] / 2.) as f32,
                (row[9] + row[11] / 2.) as f32,
            );
            view_focus::hit_at(h, center, tablet);
        }
        "size" | "mouse-size" => {
            assert!(tablet);
            let row = probe.borrow().surface_row();
            assert_eq!(&row[15..17], &[44., 44.]);
            let center = pos2((row[13] + 22.) as f32, (row[14] + 22.) as f32);
            view_focus::hit_at(h, center, event == "size");
        }
        "left" | "right" => {
            let button = if event == "left" {
                PointerButton::Primary
            } else {
                PointerButton::Secondary
            };
            move_to(h, at(0));
            pointer(h, at(0), button, true);
            for i in (2..points.len()).step_by(2) {
                move_to(h, at(i));
            }
            pointer(h, at(points.len() - 2), button, false);
        }
        "wheel" => {
            move_to(h, at(0));
            h.input_mut().events.push(Event::MouseWheel {
                unit: egui::MouseWheelUnit::Point,
                phase: egui::TouchPhase::Move,
                source: egui::MouseWheelSource::Unknown,
                delta: vec2(0., -points[2]),
                modifiers: Modifiers::NONE,
            });
        }
        "Tab" | "Shift+Tab" | "Space" | "Enter" => {
            // Keyboard activation is only allowed on the readout, never Play.
            let v = probe.borrow().surface_row();
            assert_eq!(v[22], f64::from(event != "Shift+Tab"));
            assert_eq!(v[36..38], [1., 0.]);
            match event {
                "Tab" => h.key_press(Key::Tab),
                "Shift+Tab" => h.key_press_modifiers(Modifiers::SHIFT, Key::Tab),
                "Space" => h.key_press(Key::Space),
                _ => h.key_press(Key::Enter),
            }
        }
        "Escape" => h.key_press(Key::Escape),
        "sample" => (),
        _ => panic!("unknown input {event}"),
    }
    h.run_steps(4);
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>, flow: &str) {
    let stem = format!("{mode}-{flow}");
    let script = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let tablet = mode != "classic";
    let first = probe.borrow().toggle.unwrap().center();
    view_focus::hit_at(h, first, tablet);
    h.run_steps(3);
    let mut file = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    for action in script.lines() {
        let mut parts = action.split_whitespace();
        let state = parts.next().unwrap();
        let shot = if flow == "touch" {
            assert!(tablet);
            let capture = parts.next().unwrap() == "1";
            touch::drive(h, parts);
            capture
        } else {
            let event = parts.next().unwrap();
            let capture = parts.next().unwrap() == "1";
            let points = parts.map(|v| v.parse().unwrap()).collect::<Vec<f32>>();
            drive(h, event, &points, probe, tablet);
            capture
        };
        if state == "-" {
            continue;
        }
        let p = probe.borrow();
        let mut v = p.surface_row();
        assert!(h.state().is_none() && p.confirmed.is_none());
        if p.returned() {
            assert!(p.player().is_none() && p.layer.is_none() && p.toggle.is_none());
            assert_eq!(v.len(), 29);
            assert_eq!(&v[10..13], &[0.; 3]);
        } else {
            assert_eq!(v.len(), 110);
            assert_eq!(v[36..38], [1., 0.]);
            let player = p.player().unwrap();
            assert!(player.heights() == stock);
            assert!(
                p.continuation_available() && player.play_boxes()[2] > 0.,
                "Continue unavailable"
            );
            assert!(!player.playing() && player.playback_refusal().is_empty());
        }
        if flow == "touch" {
            v.push(f64::from(p.touch_rotating()));
        }
        println!("{stem} {state} {:?} {:?}", &v[..8], &v[21..25]);
        writeln!(
            file,
            "{state}|{}|{}",
            v.iter().map(f64::to_string).collect::<Vec<_>>().join(" "),
            p.surface_description()
        )
        .unwrap();
        drop(p);
        if shot {
            let mut image =
                File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
            h.render()
                .unwrap()
                .write_to(&mut image, image::ImageFormat::Png)
                .unwrap();
        }
    }
    let mut raw = File::create_new(dir.join(format!("{stem}.native.bin"))).unwrap();
    raw.write_all(
        &stock
            .iter()
            .flat_map(|v| v.to_le_bytes())
            .collect::<Vec<_>>(),
    )
    .unwrap();
}
