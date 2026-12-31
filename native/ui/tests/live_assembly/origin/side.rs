//! The three rows of each face coincide in Side. Exercise the actual
//! overlapped targets, not a programmatic choice of the farthest row.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let tablet = mode != "classic";
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    let before = metrics(h);
    let button = probe.borrow().toggle.unwrap().center();
    view_focus::hit_at(h, button, tablet);
    h.run_steps(2);
    let v = probe.borrow().view_row(None);
    let side = pos2((v[8] + v[10] / 2.) as f32, (v[9] + v[11] / 2.) as f32);
    view_focus::hit_at(h, side, tablet);
    h.run_steps(3);
    let mut row = probe.borrow().view_row(None);
    assert_eq!(row.len(), 101);
    assert_eq!(row[16..22], [0., 0., 0., 0., 0., 1.]);
    assert_eq!(row[24..27], [1., 5., 7.]);
    let at = {
        let p = probe.borrow();
        let player = p.player().unwrap();
        assert!(player.heights() == stock);
        let m = player.live_metrics();
        for range in [37..49, 84..90, 96..98] {
            assert_eq!(m[range.clone()], before[range]);
        }
        let layer = p.layer.as_ref().unwrap();
        let targets = &layer.targets;
        for i in 0..18 {
            let center = targets.bounds(i).unwrap().center();
            let winner = targets.hit(center, layer.canvas, &p.above, None);
            row.push(winner.map_or(-1., |i| i as f64));
        }
        // The reference clicks the middle top column or the exposed right
        // bottom column. Neither address identifies which of three wins.
        targets
            .bounds(if mode == "portrait" { 11 } else { 1 })
            .unwrap()
            .center()
            .round()
    };
    if !tablet {
        move_to(h, at);
    }
    let mut png = File::create_new(dir.join(format!("{mode}-side.native.png"))).unwrap();
    h.render()
        .unwrap()
        .write_to(&mut png, image::ImageFormat::Png)
        .unwrap();
    view_focus::hit_at(h, at, tablet);
    h.run_steps(2);
    let p = probe.borrow();
    let zero = p
        .confirmed
        .as_ref()
        .expect("overlap click")
        .origin
        .as_ref()
        .unwrap();
    assert!(p.player().is_none() && p.layer.is_none() && h.state().is_none());
    row.extend([at.x as f64, at.y as f64]);
    row.extend(zero.position);
    println!("{mode} side {:?} => {:?}", at, zero.position);
    let mut file = File::create_new(dir.join(format!("{mode}-side.native.txt"))).unwrap();
    writeln!(
        file,
        "{}",
        row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ")
    )
    .unwrap();
    let mut bytes = File::create_new(dir.join(format!("{mode}-side.native.bin"))).unwrap();
    bytes
        .write_all(
            &stock
                .iter()
                .flat_map(|n| n.to_le_bytes())
                .collect::<Vec<_>>(),
        )
        .unwrap();
}
