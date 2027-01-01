//! One touch to Continue after inspecting the whole-stock finish. The tape
//! carries only touch coordinates and the monotonic times used by the host.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let stem = format!("{mode}-finish-resume");
    let tape = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let states = tape.lines().count();
    assert!(states >= 4, "inspect, start and at least two real ticks");
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    let mut last_tick = 0.;
    let mut pause_time = None;
    for (i, line) in tape.lines().enumerate() {
        let args: Vec<_> = line.split_whitespace().collect();
        let sample = match (i, args.as_slice()) {
            (0, ["inspect", "tap", _, _]) | (1, ["start", "tap", _, _]) => {
                drive(h, &args[1..]);
                None
            }
            (2.., ["tick", "tick", time]) => {
                let now: f64 = time.parse().unwrap();
                assert!(now.is_finite() && now > last_tick, "{line}");
                last_tick = now;
                let mut origin = probe.borrow_mut();
                let player = origin
                    .player_mut()
                    .or_else(|| h.state_mut().as_mut())
                    .unwrap();
                assert!(player.playing(), "clock stopped before tick {i}");
                Some(player.sample_ticks(&[now]))
            }
            _ => panic!("unexpected finish continuation action: {line}"),
        };
        h.run_steps(3);

        let (row, labels) = {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert_ne!(slot.is_some(), origin.player().is_some());
            let player = origin.player().or(slot).unwrap();
            assert!(
                player.playback_refusal().is_empty(),
                "{i}: {}",
                player.playback_refusal()
            );
            let row = origin.finish_resume_metrics(slot);
            assert_eq!(row.len(), 27, "{i}: publication");
            assert!(row.iter().all(|v| v.is_finite()), "{i}: nonfinite metrics");
            assert_eq!(row[25..27], [576., 576.], "{i}: finish grid");
            assert_eq!(row[16], 1., "{i}: speed");
            assert_eq!(player.heights().len(), 576 * 576, "{i}: material");
            write_stock(dir, &format!("{stem}-{i}"), player.heights());
            (row, player.play_labels())
        };
        if let Some((values, sampled_labels)) = sample {
            assert_eq!(
                values.get(..17),
                Some(&row[..17]),
                "{i}: painted publication"
            );
            assert_eq!(sampled_labels, format!("{labels}\n"), "{i}: painted labels");
        }
        if i == 0 {
            pause_time = Some(row[2]);
        }
        if i == 0 || i + 1 == states {
            assert_eq!(row[3..5], [0., 1.], "{i}: safety stop");
            assert_eq!(
                [row[13], row[17]],
                [1., 0.],
                "{i}: contact without acknowledgment"
            );
            if i != 0 {
                assert!(
                    row[2] > pause_time.unwrap(),
                    "no advancement before second stop"
                );
            }
            let mut image = File::create_new(dir.join(format!("{stem}-{i}.native.png"))).unwrap();
            h.render()
                .unwrap()
                .write_to(&mut image, image::ImageFormat::Png)
                .unwrap();
        } else {
            assert_eq!(row[3..5], [1., 0.], "{i}: expected active playback");
        }

        let metrics = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
        writeln!(log, "{metrics}|{labels}").unwrap();
        println!(
            "{stem} {i} time {} playing {} stock {}",
            row[2], row[3], row[10]
        );
    }
}
