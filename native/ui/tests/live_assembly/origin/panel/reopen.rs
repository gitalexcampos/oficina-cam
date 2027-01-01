//! Replay reopening the simulation through the real ribbon and timeline controls.
use super::*;

const PROGRESS_FOCUS: usize = 68;
const TIME: usize = 71;
const PAUSED: usize = 79;
const ACK: usize = 80;

pub(in super::super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let size = match mode {
        "classic" => [1440, 800],
        "landscape" => [1024, 694],
        "portrait" => [768, 950],
        _ => panic!("layout {mode}"),
    };
    let tablet = mode != "classic";
    let mut order = vec!["stop", "lateral", "closed"];
    if tablet {
        order.extend(["menu-open", "menu-escape", "menu-reopen"]);
    }
    order.extend(["reopened", "new-stop"]);

    let stem = format!("{mode}-reopen");
    let tape = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    assert_eq!(tape.lines().count(), order.len());
    let mesh = fs::read(dir.join(format!("{stem}.native.mesh"))).unwrap();
    let paths = fs::read(dir.join(format!("{stem}.native.packed"))).unwrap();
    assert!(!mesh.is_empty() && !paths.is_empty());
    let mut old = None;
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    for (line, state) in tape.lines().zip(order) {
        let mut words = line.split_whitespace();
        assert_eq!(words.next(), Some(state));
        let args: Vec<_> = words.collect();
        match (state, args.as_slice()) {
            ("stop", []) => {}
            ("menu-escape", ["key", "Escape"]) if tablet => h.key_press(Key::Escape),
            ("new-stop", ["key", "End"]) => {
                focus_progress(h, probe);
                h.key_press(Key::End);
                for _ in 0..60 {
                    h.run_steps(1);
                    let row = metrics(h, probe);
                    if row[PAUSED] == 1. && row[1] == 0. {
                        break;
                    }
                }
            }
            ("stop" | "menu-escape" | "new-stop", _) => panic!("unexpected action {line}"),
            (_, [kind, x, y]) => {
                assert_eq!(*kind, if tablet { "tap" } else { "click" }, "{state}");
                let point = pos2(x.parse().unwrap(), y.parse().unwrap());
                assert!(point.x >= 0. && point.x < size[0] as f32);
                assert!(point.y >= 0. && point.y < size[1] as f32);
                view_focus::hit_at(h, point, tablet);
            }
            _ => panic!("unexpected action {line}"),
        }
        h.run_steps(4);
        let row = metrics(h, probe);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            let owner = origin.player().or(slot);
            let alive = matches!(state, "stop" | "lateral" | "reopened" | "new-stop");
            assert!(
                !(slot.is_some() && origin.player().is_some()),
                "{state}: duplicate owner"
            );
            assert_eq!(owner.is_some(), alive, "{state}: active owner");
            assert_eq!(
                row[..4],
                [f64::from(alive), 0., 0., f64::from(!alive)],
                "{state}"
            );
            if let Some(player) = owner {
                assert!(
                    !player.playing() && player.playback_refusal().is_empty(),
                    "{state}"
                );
                assert_eq!(
                    row[PAUSED..=ACK],
                    [f64::from(state != "reopened"), 0.],
                    "{state}"
                );
                let stock = player.heights();
                assert_eq!(stock.len(), 288 * 288, "{state}");
                if state == "stop" {
                    old = Some(stock.iter().map(|n| n.to_bits()).collect::<Vec<_>>());
                }
                let old = old.as_ref().unwrap();
                assert_eq!(
                    stock.iter().map(|n| n.to_bits()).eq(old.iter().copied()),
                    state != "reopened",
                    "{state}: material bits"
                );
                if state != "lateral" {
                    write_stock(dir, &format!("{stem}-{state}"), stock);
                }
            }
            assert!(
                origin.reopen_buffer(slot, true) == mesh,
                "{state}: STL bytes"
            );
            assert!(
                origin.reopen_buffer(slot, false) == paths,
                "{state}: path bytes"
            );
        }
        let values = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
        writeln!(log, "{state}|{values}").unwrap();
        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size, "{state}");
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
        assert_eq!(metrics(h, probe), row, "{state}: changed during capture");
    }
}

fn metrics(h: &Live<'_>, probe: &RefCell<Probe>) -> Vec<f64> {
    let row = probe.borrow().reopen_metrics(h.state().as_ref());
    assert_eq!(row.len(), 101);
    assert!(row.iter().all(|value| value.is_finite()));
    row
}

fn focus_progress(h: &mut Live<'_>, probe: &RefCell<Probe>) {
    let before = metrics(h, probe);
    assert_eq!(before[TIME], 0.);
    assert_eq!(before[PAUSED..=81], [0.; 3], "new simulation must be clear");
    let before_stock = {
        let origin = probe.borrow();
        origin
            .player()
            .or(h.state().as_ref())
            .unwrap()
            .heights()
            .iter()
            .map(|n| n.to_bits())
            .collect::<Vec<_>>()
    };
    for i in 0..=64 {
        let row = metrics(h, probe);
        assert_eq!(row[4..11], before[4..11], "Tab changed the draft");
        assert_eq!(row[TIME..84], before[TIME..84], "Tab changed playback");
        if row[PROGRESS_FOCUS] == 1. {
            let origin = probe.borrow();
            let player = origin.player().or(h.state().as_ref()).unwrap();
            assert!(
                player
                    .heights()
                    .iter()
                    .map(|n| n.to_bits())
                    .eq(before_stock),
                "Tab changed the stock"
            );
            return;
        }
        if i < 32 {
            h.key_press(Key::Tab);
        } else {
            h.key_press_modifiers(Modifiers::SHIFT, Key::Tab);
        }
        h.run_steps(3);
    }
    panic!("Tab could not reach the new simulation's progress slider");
}
