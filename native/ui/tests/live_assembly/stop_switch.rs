//! Switch the region at the first safety stop and back, without acknowledging
//! either contact. Quality is hidden for i1 but remains Detalhada on return.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    move_to(h, park);
    focus(h, PROGRESS, false);
    key(h, Key::End);
    let first = save(h, dir, mode, "stop");
    assert_eq!(first[84..90], [1., 0., 288., 288., 1., 0.]);
    assert_eq!(first[44], 1000.);
    playing::tab_to(h, true, |p| p.live_metrics()[83] == 1.);
    let mut target = first[39];
    for (name, k, part, side) in [
        ("i1", Key::ArrowDown, 1., 576.),
        ("whole", Key::ArrowUp, 0., 288.),
    ] {
        let before = metrics(h);
        assert_eq!([before[83], before[88], before[89]], [1., 1., 0.]);
        h.key_press(k);
        h.run_steps(4);
        let row = save(h, dir, mode, name);
        assert_eq!(row[83..90], [1., 1., part, side, side, part, 0.]);
        assert_eq!([row[37], row[41], row[44], row[45]], [3., 1., -1., 2.]);
        let player = h.state().as_ref().unwrap();
        assert!(player.playback_refusal().is_empty());
        let clock = player.playback_metrics();
        assert_eq!([clock[0], clock[2], clock[13]], [row[39], row[39], part]);
        if name == "i1" {
            assert!(row[39] < target);
            assert_eq!(row[97], 0.);
        } else {
            assert_eq!(row[39], target);
            assert!(row[97] > 0.);
        }
        target = row[39];
    }
    let m = metrics(h);
    let [x, y, w, height]: [f64; 4] = m[12..16].try_into().unwrap();
    let button = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    view_focus::hit_at(h, button, mode != "classic");
    move_to(h, park);
    let clean = save(h, dir, mode, "reset");
    assert_eq!(clean[36..42], [3., 4., 0., 0., 0., 0.]);
    assert_eq!(clean[84..90], [1., 0., 288., 288., 0., 0.]);
    assert!(h
        .state()
        .as_ref()
        .unwrap()
        .heights()
        .iter()
        .all(|v| *v == 0.));
}
