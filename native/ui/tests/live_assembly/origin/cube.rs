//! Actual press and release coordinates in the clipped viewport. A state
//! label only names the observation and never selects a camera command.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let tablet = mode != "classic";
    let initial = metrics(h);
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let mut data = File::create_new(dir.join(format!("{mode}-cube.native.txt"))).unwrap();
    let clicks = std::fs::read_to_string(dir.join(format!("{mode}.cube-clicks"))).unwrap();
    assert_eq!(clicks.lines().count(), if tablet { 6 } else { 4 });
    for line in clicks.lines() {
        let mut cells = line.split_ascii_whitespace();
        let state = cells.next().unwrap();
        let x = cells.next().unwrap().parse().unwrap();
        let y = cells.next().unwrap().parse().unwrap();
        assert!(cells.next().is_none());
        view_focus::hit_at(h, pos2(x, y), tablet);
        h.run_steps(2);
        let v = probe.borrow().cube_row(h.state().as_ref());
        assert_eq!(v.len(), 21);
        assert_eq!(
            v[19],
            f64::from(state != "cancel"),
            "{state}: picker visibility"
        );
        if state.ends_with("-covered") {
            assert_eq!(v[8], -1.);
            assert_eq!(v[10..13], [-0.65, 0.8, 0.]);
        }
        assert_eq!(&v[16..19], &[4., 0., 7.]);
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
        if matches!(state, "upper" | "home") {
            let mut png =
                File::create_new(dir.join(format!("{mode}-cube-{state}.native.png"))).unwrap();
            h.render()
                .unwrap()
                .write_to(&mut png, image::ImageFormat::Png)
                .unwrap();
        }
        println!(
            "{mode} {state} camera {:?} cube focus {} picker {}",
            &v[10..13],
            v[8],
            v[20]
        );
    }
    let mut bytes = File::create_new(dir.join(format!("{mode}-cube.native.bin"))).unwrap();
    bytes
        .write_all(
            &stock
                .iter()
                .flat_map(|n| n.to_le_bytes())
                .collect::<Vec<_>>(),
        )
        .unwrap();
}
