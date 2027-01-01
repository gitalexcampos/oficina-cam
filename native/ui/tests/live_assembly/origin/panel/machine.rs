//! Replay the XYZ illustration on unchanged stock or across quality changes.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>, finish: bool) {
    let size = match mode {
        "classic" => [1440, 718],
        "landscape" => [1024, 638],
        "portrait" => [768, 894],
        _ => panic!("layout {mode}"),
    };
    let stem = format!("{mode}-machine{}", if finish { "-finish" } else { "" });
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    assert_eq!(stock.len(), 288 * 288);
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    let mut first = None;
    for (i, line) in actions.lines().enumerate() {
        let mut words = line.split_whitespace();
        let state = words.next().unwrap();
        let args: Vec<_> = words.collect();
        match (i, state, args.as_slice()) {
            (0, "stop", []) => {}
            (1.., _, ["click", x, y]) if mode == "classic" => {
                view_focus::hit_at(h, pos2(x.parse().unwrap(), y.parse().unwrap()), false)
            }
            (1.., _, ["tap", _, _] | ["key", _] | ["wheel", _, _, _]) => drive(h, &args),
            _ => panic!("unexpected input {line}"),
        }
        h.run_steps(4);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert_ne!(slot.is_some(), origin.player().is_some());
            let p = origin.player().or(slot).unwrap();
            assert!(!p.playing() && p.playback_refusal().is_empty(), "{state}");
            if finish {
                let prefix = format!("{stem}-{state}");
                write_stock(dir, &prefix, p.heights());
                let values = p.machine_draws();
                assert_eq!(values.len() % 34, 0);
                assert!(values.iter().all(|v| v.is_finite()));
                let mut out = File::create_new(dir.join(format!("{prefix}.native.draws"))).unwrap();
                out.write_all(
                    &values
                        .iter()
                        .flat_map(|v| v.to_le_bytes())
                        .collect::<Vec<_>>(),
                )
                .unwrap();
            } else {
                assert!(
                    p.heights()
                        .iter()
                        .map(|h| h.to_bits())
                        .eq(stock.iter().map(|h| h.to_bits())),
                    "{state}: material bits"
                );
            }
            let row = origin.machine_metrics(slot);
            assert_eq!(row.len(), 214);
            assert!(row.iter().all(|v| v.is_finite()));
            if finish {
                let paused = if matches!(state, "return-detailed" | "near-bottom") {
                    0.
                } else {
                    1.
                };
                assert_eq!(row[3..6], [0., paused, 0.], "{state}: playback");
                assert_eq!(row[10], paused, "{state}: collision");
                let side = if matches!(state, "inspect-finish" | "quality-focus") {
                    576
                } else {
                    288
                };
                assert_eq!(p.heights().len(), side * side, "{state}: grade");
            } else {
                assert_eq!(
                    row[3..6],
                    [0., 1., 0.],
                    "{state}: play, pause, acknowledgment"
                );
                assert_eq!(row[10], 1., "{state}: collision");
                assert_eq!(
                    first.get_or_insert_with(|| row[..25].to_vec()).as_slice(),
                    &row[..25],
                    "{state}: simulation"
                );
            }
            let labels = p.machine_labels();
            assert_eq!(labels.split('\t').count(), 15);
            let metrics = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
            writeln!(log, "{state}|{metrics}|{labels}").unwrap();
            println!("{stem} {state} {:?}", &row[170..174]);
            if state == "machine-on" {
                for (layer, tool) in [("frame", false), ("tool", true)] {
                    File::create_new(dir.join(format!("{stem}.native.{layer}")))
                        .unwrap()
                        .write_all(&p.machine_vertices(tool))
                        .unwrap();
                }
            }
        }
        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size);
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
    }
    if !finish {
        write_stock(dir, &stem, &stock);
    }
}
