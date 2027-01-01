//! Start from the editor returned by REG-ZERO-37. Never recreate the retired player.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let size = exit::replay(h, dir, mode, probe, "close-button");
    let tablet = mode != "classic";
    let stem = format!("{mode}-editor-zero");
    let before = format!("{mode}-exit-close-button.native");
    let mesh = fs::read(dir.join(format!("{before}.mesh"))).unwrap();
    let packed = fs::read(dir.join(format!("{before}.packed"))).unwrap();
    let mut order = vec![
        "open-toggle",
        "cancel-toggle",
        "open-escape",
        "cancel-escape",
    ];
    if tablet {
        order.extend(["open-footer", "cancel-footer"]);
    }
    order.extend(["open-choose", "applied"]);
    let tape = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    assert_eq!(tape.lines().count(), order.len());
    let mut log = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();

    for (line, state) in tape.lines().zip(order) {
        let mut words = line.split_whitespace();
        assert_eq!(words.next(), Some(state));
        let args: Vec<_> = words.collect();
        if state == "cancel-escape" {
            assert_eq!(args.as_slice(), ["key", "Escape"]);
            h.key_press(Key::Escape);
        } else {
            assert_eq!(args.len(), 3, "{line}");
            assert_eq!(args[0], if tablet { "tap" } else { "click" });
            let point = pos2(args[1].parse().unwrap(), args[2].parse().unwrap());
            assert!(point.x >= 0. && point.x < size[0] as f32);
            assert!(point.y >= 0. && point.y < size[1] as f32);
            view_focus::hit_at(h, point, tablet);
        }
        h.run_steps(4);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert!(
                slot.is_none() && origin.player().is_none(),
                "{state}: retired owner"
            );
            let row = origin.editor_zero_metrics(slot);
            assert!(
                !row.is_empty() && row.iter().all(|v| v.is_finite()),
                "{state}"
            );
            let values = row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
            writeln!(log, "{state}|{values}").unwrap();
            println!("{stem} {state}: {} fields", row.len());
        }
        let image = h.render().unwrap();
        assert_eq!([image.width(), image.height()], size);
        let mut png = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        image.write_to(&mut png, image::ImageFormat::Png).unwrap();

        // Hidden paths while choosing are distinct from invalidated paths after applying.
        if state.starts_with("open-") {
            continue;
        }
        let origin = probe.borrow();
        for (kind, model, initial) in [("mesh", true, &mesh), ("packed", false, &packed)] {
            let after = origin.exit_buffer(model);
            let expected = if !model && state == "applied" {
                &[][..]
            } else {
                initial.as_slice()
            };
            assert!(after.as_slice() == expected, "{state}: editor {kind} bytes");
            if state == "applied" {
                File::create_new(dir.join(format!("{stem}.native.after-{kind}")))
                    .unwrap()
                    .write_all(&after)
                    .unwrap();
            }
        }
    }
}
