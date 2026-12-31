//! Real egui taps in the measured tablet workspace. Only the nine local
//! contact positions come from the reference. Check the same publication
//! before and after each drawer activation, including the picker transfer.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    assert_ne!(mode, "classic");
    let stem = format!("{mode}-dock");
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut file = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    assert_eq!(actions.lines().count(), 10);
    for (i, line) in actions.lines().enumerate() {
        let mut tokens = line.split_whitespace();
        let state = tokens.next().unwrap();
        if i == 0 {
            assert_eq!(state, "stop");
        } else {
            let x = tokens.next().unwrap().parse().unwrap();
            let y = tokens.next().unwrap().parse().unwrap();
            view_focus::hit_at(h, pos2(x, y), true);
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
            let row = origin.dock_metrics(slot);
            assert_eq!(row.len(), 153, "{state}");
            assert_eq!(&row[144..146], &[1., 0.]);
            assert_eq!(row[152], 1.);
            println!("{stem} {state} {:?} {:?}", &row[..5], &row[5..9]);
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
