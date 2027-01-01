//! Replay the real simulation command after G54 invalidates the editor result.
use super::*;

pub(in super::super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let size = match mode {
        "classic" => [1440, 829],
        "landscape" => [1024, 724],
        "portrait" => [768, 980],
        _ => panic!("layout {mode}"),
    };
    let tablet = mode != "classic";
    let stem = format!("{mode}-editor-empty");
    let output = format!("{stem}.native");
    let counts = fs::read_to_string(dir.join(format!("{stem}.paths-counts"))).unwrap();
    let counts: Vec<u32> = counts
        .split_whitespace()
        .map(|x| x.parse().unwrap())
        .collect();
    let [passes, vertices] = counts.as_slice() else {
        panic!("expected two measured path counts");
    };
    probe.borrow_mut().enable_status(*passes, *vertices);
    h.run_steps(4);

    let reopening = fs::read_to_string(dir.join(format!("{mode}-reopen.actions"))).unwrap();
    let lateral = reopening.lines().nth(1).expect("recorded Lateral command");
    let mut words = lateral.split_whitespace();
    assert_eq!(words.next(), Some("lateral"));
    let stock = paused_stock(h, probe);
    pointer(h, tablet, size, &words.collect::<Vec<_>>());
    h.run_steps(4);
    assert_eq!(paused_stock(h, probe), stock, "Lateral changed stock");

    let tape = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let mesh = fs::read(dir.join(format!("{output}.mesh"))).unwrap();
    let paths = fs::read(dir.join(format!("{output}.packed"))).unwrap();
    assert!(!mesh.is_empty() && !paths.is_empty());
    let order: &[&str] = if tablet {
        &[
            "closed",
            "open-zero",
            "confirmed",
            "menu-open",
            "empty",
            "empty-close",
            "menu-reopen",
            "empty-reopen",
            "empty-escape",
        ]
    } else {
        &[
            "closed",
            "open-zero",
            "confirmed",
            "empty",
            "empty-close",
            "empty-reopen",
            "empty-escape",
        ]
    };
    assert_eq!(tape.lines().count(), order.len());
    let mut log = File::create_new(dir.join(format!("{output}.txt"))).unwrap();
    let mut confirmed = false;
    for (line, &state) in tape.lines().zip(order) {
        let mut words = line.split_whitespace();
        assert_eq!(words.next(), Some(state));
        let args: Vec<_> = words.collect();
        if state == "empty-escape" {
            assert_eq!(args.as_slice(), ["key", "Escape"]);
            drive(h, &args);
        } else {
            pointer(h, tablet, size, &args);
        }
        h.run_steps(4);
        confirmed |= state == "confirmed";

        let (row, labels) = {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert!(
                slot.is_none() && origin.player().is_none(),
                "{state}: unexpected owner"
            );
            let after_mesh = origin.exit_buffer(true);
            let after_paths = origin.exit_buffer(false);
            assert!(after_mesh == mesh, "{state}: editor STL bytes");
            assert!(
                after_paths.as_slice() == if confirmed { &[][..] } else { paths.as_slice() },
                "{state}: editor path bytes"
            );
            if state == "empty-escape" {
                File::create_new(dir.join(format!("{output}.after-mesh")))
                    .unwrap()
                    .write_all(&after_mesh)
                    .unwrap();
                File::create_new(dir.join(format!("{output}.after-packed")))
                    .unwrap()
                    .write_all(&after_paths)
                    .unwrap();
            }
            (
                origin.editor_empty_metrics(slot),
                origin.editor_empty_labels(),
            )
        };
        assert_eq!(row.len(), 128, "{state}");
        assert!(row.iter().all(|v| v.is_finite()), "{state}");
        assert_eq!(row[3], 0., "{state}: no simulation owner");
        assert_eq!(labels.split('\t').count(), 5, "{state}");
        assert!(
            !labels.contains(['\n', '\r', '|']),
            "{state}: invalid labels"
        );
        let values = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
        writeln!(log, "{state}|{values}|{labels}").unwrap();

        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size, "{state}");
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();
        let origin = probe.borrow();
        assert_eq!(
            origin.editor_empty_metrics(h.state().as_ref()),
            row,
            "{state}: metrics changed during capture"
        );
        assert_eq!(
            origin.editor_empty_labels(),
            labels,
            "{state}: labels changed during capture"
        );
    }
}

fn paused_stock(h: &Live<'_>, probe: &RefCell<Probe>) -> Vec<u64> {
    let origin = probe.borrow();
    let player = origin.player().or(h.state().as_ref()).unwrap();
    assert!(!player.playing() && player.playback_refusal().is_empty());
    let row = player.playback_metrics();
    assert_eq!(
        [row[4], row[13]],
        [1., 1.],
        "expected a stable collision pause"
    );
    assert_eq!(player.heights().len(), 288 * 288);
    player.heights().iter().map(|n| n.to_bits()).collect()
}

fn pointer(h: &mut Live<'_>, tablet: bool, size: [u32; 2], args: &[&str]) {
    let [kind, x, y] = args else {
        panic!("expected pointer inputs: {args:?}")
    };
    assert_eq!(*kind, if tablet { "tap" } else { "click" });
    let point = pos2(x.parse().unwrap(), y.parse().unwrap());
    assert!(point.x >= 0. && point.x < size[0] as f32);
    assert!(point.y >= 0. && point.y < size[1] as f32);
    view_focus::hit_at(h, point, tablet);
}
