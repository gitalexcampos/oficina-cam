//! Replay the left classic tree through the recorded workspace inputs.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    assert_eq!(mode, "classic");
    let stem = "classic-tree";
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    assert!(actions.lines().count() > 1, "missing classic tree actions");
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    assert_eq!(stock.len(), 288 * 288);
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    let mut initial = None;

    for (i, line) in actions.lines().enumerate() {
        let mut words = line.split_whitespace();
        let state = words.next().unwrap();
        let args: Vec<_> = words.collect();
        match (i, state, args.as_slice()) {
            (0, "stop", []) => {}
            (1.., _, ["click", x, y]) => {
                let at = pos2(x.parse().unwrap(), y.parse().unwrap());
                assert!(at.x.is_finite() && at.y.is_finite(), "{state}: coordinates");
                view_focus::hit_at(h, at, false);
            }
            (1.., _, ["key", _] | ["wheel", _, _, _]) => drive(h, &args),
            _ => panic!("unexpected classic tree action: {line}"),
        }
        h.run_steps(4);

        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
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
                    .map(|h| h.to_bits())
                    .eq(stock.iter().map(|h| h.to_bits())),
                "{state}: material bits"
            );
            let row = origin.classic_tree_metrics(slot);
            assert_eq!(row.len(), 199, "{state}: publication");
            assert!(
                row.iter().all(|v| v.is_finite()),
                "{state}: nonfinite metrics"
            );
            assert_eq!(
                row[3..6],
                [0., 1., 0.],
                "{state}: play, pause, acknowledgment"
            );
            assert_eq!(row[10], 1., "{state}: collision");
            assert_eq!(row[13..15], [288., 288.], "{state}: grid");
            let invariant = initial.get_or_insert_with(|| row[..38].to_vec());
            let mut expected = invariant.clone();
            // The final keyboard actions commit one project input each.
            expected[25] += match state {
                "unit-in" => 1.,
                "unit-mm" => 2.,
                _ => 0.,
            };
            assert_eq!(
                expected.as_slice(),
                &row[..38],
                "{state}: simulation and project"
            );
            let labels = player.classic_labels();
            assert_eq!(labels.split('\t').count(), 13, "{state}: readouts");

            let metrics = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
            writeln!(log, "{state}|{metrics}|{labels}").unwrap();
            println!("{stem} {state} {:?}", &row[170..176]);
        }

        let image = h.render().unwrap();
        assert_eq!(
            [image.width(), image.height()],
            [1440, 718],
            "{state}: workspace"
        );
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
    }

    write_stock(dir, stem, &stock);
}
