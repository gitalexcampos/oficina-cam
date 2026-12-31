//! Presets with the paused simulation and its actual stock. No seek or
//! replacement player between commands. Compare each view with the portable app.
use super::*;

fn read(h: &Live<'_>, probe: &RefCell<Probe>) -> Vec<f64> {
    probe.borrow().view_row(h.state().as_ref())
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let tablet = mode != "classic";
    let initial = metrics(h);
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut data = File::create_new(dir.join(format!("{mode}-views.native.txt"))).unwrap();
    for (state, index, count) in [
        ("top-before", Some(1), 1),
        ("pick", None, 1),
        ("top", Some(1), 2),
        ("side", Some(2), 3),
        ("fit", Some(3), 4),
        ("iso", Some(0), 5),
        ("cancel", None, 5),
        ("top-again", Some(1), 6),
        ("reopen", None, 6),
        ("top-active", Some(1), 7),
        ("close-top", None, 7),
        ("reopen-top", None, 7),
    ] {
        let at = if let Some(i) = index {
            let v = read(h, probe);
            let k = 4 * i;
            pos2(
                (v[k] + v[k + 2] * 0.5) as f32,
                (v[k + 1] + v[k + 3] * 0.5) as f32,
            )
        } else {
            probe.borrow().toggle.unwrap().center()
        };
        view_focus::hit_at(h, at, tablet);
        h.run_steps(2);
        let v = read(h, probe);
        assert_eq!(
            &v[24..27],
            &[count as f64, (4 + count) as f64, 7.],
            "{state}"
        );
        let active = !matches!(state, "top-before" | "cancel" | "top-again" | "close-top");
        assert_eq!(v.len(), if active { 101 } else { 29 }, "{state}");
        if state == "close-top" {
            assert_eq!(v[17], std::f64::consts::FRAC_PI_2);
        }
        if matches!(state, "reopen" | "reopen-top") {
            assert_eq!(v[16..19], [-0.65, 0.8, 0.]);
        }
        {
            let p = probe.borrow();
            let player = p.player().or(h.state().as_ref()).unwrap();
            assert!(player.heights() == stock, "{state}");
            let m = player.live_metrics();
            for range in [37..49, 84..90, 96..98] {
                assert_eq!(m[range.clone()], initial[range], "{state}");
            }
        }
        writeln!(
            data,
            "{state} {}",
            v.iter().map(f64::to_string).collect::<Vec<_>>().join(" ")
        )
        .unwrap();
        if matches!(state, "pick" | "top" | "side" | "iso") {
            let mut png =
                File::create_new(dir.join(format!("{mode}-views-{state}.native.png"))).unwrap();
            h.render()
                .unwrap()
                .write_to(&mut png, image::ImageFormat::Png)
                .unwrap();
        }
        println!(
            "{mode} {state} camera {:?} edits {} revision {}",
            &v[16..19],
            v[24],
            v[25]
        );
    }
    let mut bytes = File::create_new(dir.join(format!("{mode}-views.native.bin"))).unwrap();
    bytes
        .write_all(
            &stock
                .iter()
                .flat_map(|n| n.to_le_bytes())
                .collect::<Vec<_>>(),
        )
        .unwrap();
}
