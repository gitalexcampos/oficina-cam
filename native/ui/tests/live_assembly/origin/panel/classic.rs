//! Replay the classic inspector tape on the local workspace with mouse input.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    assert_eq!(mode, "classic");
    let stem = "classic-inspector";
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    assert_eq!(actions.lines().count(), 19);
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();

    for (i, line) in actions.lines().enumerate() {
        let mut words = line.split_whitespace();
        let state = words.next().unwrap();
        let args: Vec<_> = words.collect();
        match (i, state, args.as_slice()) {
            (0, "stop", []) => {}
            (1.., _, ["click", x, y]) => {
                let at = pos2(x.parse().unwrap(), y.parse().unwrap());
                assert!(at.x.is_finite() && at.y.is_finite(), "{state}");
                view_focus::hit_at(h, at, false);
            }
            (1.., _, ["wheel", _, _, _] | ["key", _]) => drive(h, &args),
            _ => panic!("unexpected classic inspector action: {line}"),
        }
        h.run_steps(4);

        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert_ne!(slot.is_some(), origin.player().is_some());
            let player = origin.player().or(slot).unwrap();
            assert!(!player.playing(), "{state}: unexpected playback");
            assert!(
                player.playback_refusal().is_empty(),
                "{state}: {}",
                player.playback_refusal()
            );
            let row = origin.classic_metrics(slot);
            assert_eq!(row.len(), 170, "{state}: publication");
            assert!(
                row.iter().all(|v| v.is_finite()),
                "{state}: nonfinite metrics"
            );
            let paused = if matches!(state, "return-detailed" | "near-bottom") {
                0.
            } else {
                1.
            };
            assert_eq!(
                row[3..6],
                [0., paused, 0.],
                "{state}: play, pause, acknowledgment"
            );
            assert_eq!(row[10], paused, "{state}: collision or near miss");
            let side = if matches!(state, "inspect-finish" | "quality-focus") {
                576
            } else {
                288
            };
            assert_eq!(row[13..15], [side as f64; 2], "{state}: grid");
            assert_eq!(player.heights().len(), side * side, "{state}: material");
            let labels = player.classic_labels();
            assert_eq!(labels.split('\t').count(), 13, "{state}: readouts");
            let metrics = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
            writeln!(log, "{state}|{metrics}|{labels}").unwrap();
            write_stock(dir, &format!("{stem}-{state}"), player.heights());
            println!(
                "{stem} {state} time {} paused {} grid {}",
                row[0], row[4], row[13]
            );
        }

        let mut image = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut image, image::ImageFormat::Png)
            .unwrap();
    }
}
