//! Only physical inputs and keys from the tablet reference enter the player.
use super::*;

fn drive(h: &mut Live<'_>, args: &[&str]) {
    let point = |x: &str, y: &str| pos2(x.parse().unwrap(), y.parse().unwrap());
    match args {
        ["tap", x, y] => view_focus::hit_at(h, point(x, y), true),
        ["key", "Space"] => h.key_press(Key::Space),
        ["key", "Enter"] => h.key_press(Key::Enter),
        ["wheel", x, y, dy] => {
            move_to(h, point(x, y));
            h.input_mut().events.push(Event::MouseWheel {
                unit: egui::MouseWheelUnit::Point,
                phase: egui::TouchPhase::Move,
                source: egui::MouseWheelSource::Unknown,
                delta: vec2(0., -dy.parse::<f32>().unwrap()),
                modifiers: Modifiers::NONE,
            });
        }
        _ => panic!("unrecognized panel input: {args:?}"),
    }
}

pub(super) fn load_motion(h: &mut Live<'_>, dir: &Path, mode: &str) {
    let raw = fs::read(dir.join(format!("{mode}-motion.bin"))).unwrap();
    assert_eq!(raw.len() % 8, 0);
    let input: Vec<_> = raw
        .chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let player = h.state_mut().as_mut().unwrap();
    player
        .display_motion(&input)
        .expect("full simulation motion");
    let mut packed = File::create_new(dir.join(format!("{mode}-inspector.native.packed"))).unwrap();
    packed.write_all(player.packed_motion()).unwrap();
}

pub(super) fn run(
    h: &mut Live<'_>,
    dir: &Path,
    mode: &str,
    probe: &RefCell<Probe>,
    inspection: bool,
) {
    assert_ne!(mode, "classic");
    let panel = if inspection { "inspector" } else { "tree" };
    let stem = format!("{mode}-{panel}");
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut file = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    assert_eq!(
        actions.lines().count(),
        (if mode == "portrait" { 13 } else { 14 }) - if inspection { 3 } else { 0 }
    );
    for (i, line) in actions.lines().enumerate() {
        let mut tokens = line.split_whitespace();
        let state = tokens.next().unwrap();
        if i == 0 {
            assert_eq!(state, "stop");
        } else {
            drive(h, &tokens.by_ref().collect::<Vec<_>>());
        }
        assert!(tokens.next().is_none());
        h.run_steps(4);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert_ne!(slot.is_some(), origin.player().is_some());
            let player = origin.player().or(slot).unwrap();
            assert!(player.heights() == stock);
            assert!(!player.playing() && player.playback_refusal().is_empty());
            let row = if inspection {
                origin.inspector_metrics(slot)
            } else {
                origin.tree_metrics(slot)
            };
            assert_eq!(row.len(), if inspection { 200 } else { 182 }, "{state}");
            assert_eq!(&row[144..146], &[1., 0.]);
            assert_eq!(row[152], 1.);
            println!("{stem} {state} {:?} {:?}", &row[..5], &row[153..162]);
            writeln!(
                file,
                "{state}|{}|{}",
                row.iter().map(f64::to_string).collect::<Vec<_>>().join(" "),
                player.labels()
            )
            .unwrap();
        }
        let mut image = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut image, image::ImageFormat::Png)
            .unwrap();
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
