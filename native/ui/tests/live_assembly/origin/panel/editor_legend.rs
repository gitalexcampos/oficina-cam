//! Replay the editor legend and stock-origin selection after leaving a paused simulation.
use super::*;

pub(in super::super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let size = match mode {
        "classic" => [1440, 800],
        "landscape" => [1024, 694],
        "portrait" => [768, 950],
        _ => panic!("layout {mode}"),
    };
    let tablet = mode != "classic";

    let reopening = fs::read_to_string(dir.join(format!("{mode}-reopen.actions"))).unwrap();
    let lateral = reopening.lines().nth(1).expect("recorded Lateral command");
    let mut words = lateral.split_whitespace();
    assert_eq!(words.next(), Some("lateral"));
    let heights = {
        let origin = probe.borrow();
        let player = origin.player().or(h.state().as_ref()).unwrap();
        assert!(!player.playing() && player.playback_refusal().is_empty());
        let playback = player.playback_metrics();
        assert_eq!(
            [playback[4], playback[13]],
            [1., 1.],
            "initial collision pause"
        );
        assert_eq!(player.heights().len(), 288 * 288);
        player
            .heights()
            .iter()
            .map(|n| n.to_bits())
            .collect::<Vec<_>>()
    };
    pointer(h, tablet, size, &words.collect::<Vec<_>>());
    h.run_steps(4);
    {
        let origin = probe.borrow();
        let player = origin.player().or(h.state().as_ref()).unwrap();
        assert!(!player.playing() && player.playback_refusal().is_empty());
        let playback = player.playback_metrics();
        assert_eq!(
            [playback[4], playback[13]],
            [1., 1.],
            "Lateral collision pause"
        );
        assert!(
            player.heights().iter().map(|n| n.to_bits()).eq(heights),
            "Lateral changed stock"
        );
    }

    let stem = format!("{mode}-editor-legend");
    let tape = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let output = format!("{stem}.native");
    let mesh = fs::read(dir.join(format!("{output}.mesh"))).unwrap();
    let paths = fs::read(dir.join(format!("{output}.packed"))).unwrap();
    assert!(!mesh.is_empty() && !paths.is_empty());
    let order: &[&str] = if tablet {
        &[
            "closed",
            "legend-open",
            "passive-row",
            "limits-off",
            "paths-off",
            "outside",
            "escape",
            "legend-close",
            "legend-reopen",
            "paths-on",
            "limits-on",
            "open-zero",
            "confirmed",
            "confirmed-legend-close",
            "confirmed-legend-open",
        ]
    } else {
        &[
            "closed",
            "passive-row",
            "limits-off",
            "limits-enter",
            "limits-on",
            "paths-off",
            "paths-enter",
            "paths-on",
            "open-zero",
            "confirmed",
        ]
    };
    assert_eq!(tape.lines().count(), order.len());
    let mut log = File::create_new(dir.join(format!("{output}.txt"))).unwrap();
    let mut confirmed = false;
    for (index, (line, &state)) in tape.lines().zip(order).enumerate() {
        let mut words = line.split_whitespace();
        assert_eq!(words.next(), Some(state));
        let args: Vec<_> = words.collect();
        let key = match (tablet, state) {
            (true, "escape") => Some("Escape"),
            (false, "limits-enter" | "paths-enter") => Some("Enter"),
            (false, "limits-on" | "paths-on") => Some("Space"),
            _ => None,
        };
        if let Some(key) = key {
            assert_eq!(args.as_slice(), ["key", key]);
            drive(h, &args);
        } else {
            pointer(h, tablet, size, &args);
        }
        h.run_steps(4);
        confirmed |= state == "confirmed";

        let row = {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert!(
                slot.is_none() && origin.player().is_none(),
                "{state}: retired owner"
            );
            let mesh_after = origin.exit_buffer(true);
            let paths_after = origin.exit_buffer(false);
            assert!(mesh_after == mesh, "{state}: editor STL bytes");
            let expected = if confirmed { &[][..] } else { paths.as_slice() };
            assert!(paths_after == expected, "{state}: editor path bytes");
            if index + 1 == order.len() {
                File::create_new(dir.join(format!("{output}.after-mesh")))
                    .unwrap()
                    .write_all(&mesh_after)
                    .unwrap();
                File::create_new(dir.join(format!("{output}.after-packed")))
                    .unwrap()
                    .write_all(&paths_after)
                    .unwrap();
            }
            let values = origin.editor_legend_metrics(slot);
            assert!(
                !values.is_empty() && values.iter().all(|v| v.is_finite()),
                "{state}"
            );
            values
        };
        let values = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
        writeln!(log, "{state}|{values}").unwrap();

        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size, "{state}");
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
        assert_eq!(
            probe.borrow().editor_legend_metrics(h.state().as_ref()),
            row,
            "{state}: metrics changed during capture"
        );
    }
}

fn pointer(h: &mut Live<'_>, tablet: bool, size: [u32; 2], args: &[&str]) {
    let [kind, x, y] = args else {
        panic!("expected pointer inputs: {args:?}");
    };
    assert_eq!(*kind, if tablet { "tap" } else { "click" });
    let point = pos2(x.parse().unwrap(), y.parse().unwrap());
    assert!(point.x >= 0. && point.x < size[0] as f32);
    assert!(point.y >= 0. && point.y < size[1] as f32);
    view_focus::hit_at(h, point, tablet);
}
