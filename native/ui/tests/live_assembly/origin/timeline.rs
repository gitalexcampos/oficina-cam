//! The stop must be released by Reset, never by acknowledging a collision.
//! Real Tab focus reaches the range even where the tablet footer obscures it.
use super::*;

fn sample(
    h: &mut Live<'_>,
    dir: &Path,
    mode: &str,
    probe: &RefCell<Probe>,
    state: &str,
) -> Vec<f64> {
    let stem = format!("{mode}-picker-{state}.native");
    let row = probe.borrow().timeline_row();
    assert_eq!(row.len(), 63);
    assert_eq!(row[62], 1., "picker closed at {state}");
    assert_eq!(row[55], 0.);
    let mut log = File::create_new(dir.join(format!("{stem}.txt"))).unwrap();
    writeln!(
        log,
        "{}",
        row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ")
    )
    .unwrap();
    {
        let p = probe.borrow();
        let player = p.player().unwrap();
        writeln!(log, "{}", player.labels()).unwrap();
        if state != "progress-focus" {
            let mut data = File::create_new(dir.join(format!("{stem}.bin"))).unwrap();
            data.write_all(
                &player
                    .heights()
                    .iter()
                    .flat_map(|a| a.to_le_bytes())
                    .collect::<Vec<_>>(),
            )
            .unwrap();
        }
    }
    println!(
        "{mode} {state} focus {} {} ring {} revision {} stock {} time {}",
        row[36], row[58], row[59], row[60], row[37], row[39]
    );
    if matches!(state, "reset" | "again") {
        let mut image = File::create_new(dir.join(format!("{stem}.png"))).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut image, image::ImageFormat::Png)
            .unwrap();
    }
    row
}
pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let tablet = mode != "classic";
    let button = probe.borrow().toggle.unwrap().center();
    view_focus::hit_at(h, button, tablet);
    h.run_steps(3);
    let start = sample(h, dir, mode, probe, "pick");
    assert_eq!(start[54], 1.);
    let at = pos2(
        (start[12] + start[14] / 2.) as f32,
        (start[13] + start[15] / 2.) as f32,
    );
    view_focus::hit_at(h, at, tablet);
    h.run_steps(3);
    let reset = sample(h, dir, mode, probe, "reset");
    assert_eq!(reset[36], 3.);
    assert_eq!(reset[38..42], [0.; 4]);
    let clean = probe.borrow().player().unwrap().heights().to_vec();
    for (control, focus) in [(3., 0.), (4., 2.), (6., 4.)] {
        assert_eq!(probe.borrow().timeline_row()[54], 0.);
        h.key_press(Key::Tab);
        h.run_steps(3);
        let m = probe.borrow().timeline_row();
        println!("{mode} Tab {} {}", m[58], m[36]);
        assert_eq!([m[58], m[36]], [control, focus]);
        assert!(probe.borrow().player().unwrap().heights() == clean);
        assert_eq!(m[37..42], reset[37..42]);
    }
    let focused = sample(h, dir, mode, probe, "progress-focus");
    assert_eq!(focused[54], 0.);
    h.key_press(Key::End);
    h.run_steps(4);
    let again = sample(h, dir, mode, probe, "again");
    assert_eq!(again[54], 1.);
    assert_eq!(again[37], reset[37] + 2.);
    assert_eq!(again[38..42], start[38..42]);
    assert_eq!(again[60], start[60] + 1.);
    if tablet {
        let center = pos2(
            (again[28] + again[30] / 2.) as f32,
            (again[29] + again[31] / 2.) as f32,
        );
        assert!(probe.borrow().hint.unwrap().panel.contains(center));
        let cut = probe.borrow().player().unwrap().heights().to_vec();
        view_focus::hit_at(h, center, true);
        h.run_steps(3);
        let covered = sample(h, dir, mode, probe, "covered");
        assert_eq!(covered[37..58], again[37..58]);
        assert_eq!(covered[60..], again[60..]);
        assert!(probe.borrow().player().unwrap().heights() == cut);
    }
}
