//! Leave a paused assembly through Close or Escape, then exercise the actual editor view.
use super::*;

pub(in super::super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let route = env::var("OFICINA_EXIT").expect("recorded exit route");
    replay(h, dir, mode, probe, &route);
}

pub(super) fn replay(
    h: &mut Live<'_>,
    dir: &Path,
    mode: &str,
    probe: &RefCell<Probe>,
    route: &str,
) -> [u32; 2] {
    let size = match mode {
        "classic" => [1440, 718],
        "landscape" => [1024, 638],
        "portrait" => [768, 894],
        _ => panic!("layout {mode}"),
    };
    let tablet = mode != "classic";
    let order: &[&str] = match route {
        "close-button" if tablet => &[
            "stop",
            "folded",
            "restored",
            "lateral",
            "closed",
            "editor-top",
        ],
        "close-button" => &["stop", "lateral", "closed", "editor-top"],
        "escape" if mode == "landscape" => &[
            "stop",
            "lateral",
            "scroll-top",
            "machine-on",
            "closed",
            "editor-top",
        ],
        "escape" => &["stop", "lateral", "machine-on", "closed", "editor-top"],
        _ => panic!("exit route {route}"),
    };
    let stem = format!("{mode}-exit-{route}");
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    assert_eq!(actions.lines().count(), order.len());
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    assert_eq!(stock.len(), 288 * 288);
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    for (line, &state) in actions.lines().zip(order) {
        let mut parts = line.split_whitespace();
        assert_eq!(parts.next(), Some(state));
        let args: Vec<_> = parts.collect();
        match (state, args.as_slice()) {
            ("stop", []) => {}
            ("scroll-top", ["wheel", _, _, "-3000"]) => {
                drive(h, &args);
                h.run_steps(4);
                continue;
            }
            ("closed", ["key", "Escape"]) if route == "escape" => h.key_press(Key::Escape),
            ("stop" | "scroll-top", _) => panic!("unexpected action {line}"),
            ("closed", _) if route == "escape" => panic!("expected Escape"),
            (_, [kind, x, y]) => {
                assert_eq!(*kind, if tablet { "tap" } else { "click" });
                let point = pos2(x.parse().unwrap(), y.parse().unwrap());
                assert!(point.x >= 0. && point.x < size[0] as f32);
                assert!(point.y >= 0. && point.y < size[1] as f32);
                view_focus::hit_at(h, point, tablet);
            }
            _ => panic!("unexpected action {line}"),
        }
        h.run_steps(4);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            let closed = matches!(state, "closed" | "editor-top");
            if closed {
                assert!(
                    slot.is_none() && origin.player().is_none(),
                    "{state}: retired owner"
                );
            } else {
                assert_ne!(slot.is_some(), origin.player().is_some());
                let player = origin.player().or(slot).unwrap();
                assert!(
                    !player.playing() && player.playback_refusal().is_empty(),
                    "{state}"
                );
                assert!(
                    player
                        .heights()
                        .iter()
                        .map(|v| v.to_bits())
                        .eq(stock.iter().map(|v| v.to_bits())),
                    "{state}: material bits"
                );
            }
            let row = origin.exit_metrics(slot);
            assert_eq!(row.len(), 69, "{state}");
            assert!(row.iter().all(|value| value.is_finite()), "{state}");
            assert_eq!(
                row[..4],
                [f64::from(!closed), 0., 0., f64::from(closed)],
                "{state}: owner, playing, picking, cleared"
            );
            let values = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
            writeln!(log, "{state}|{values}").unwrap();
            println!("{stem} {state} {:?}", &row[..4]);
        }
        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size);
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
    }
    write_stock(dir, &stem, &stock);
    // Read from the surviving editor. Neither editor action may revive the player.
    let origin = probe.borrow();
    for (kind, model) in [("mesh", true), ("packed", false)] {
        let initial = fs::read(dir.join(format!("{stem}.native.{kind}"))).unwrap();
        let after = origin.exit_buffer(model);
        assert!(!after.is_empty() && after == initial, "editor {kind} bytes");
        File::create_new(dir.join(format!("{stem}.native.after-{kind}")))
            .unwrap()
            .write_all(&after)
            .unwrap();
    }
    size
}
