//! Change only the quality selector at the first automatic stop. No new
//! progress request and no acknowledgment between the three stock rebuilds.
use super::*;

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2) {
    move_to(h, park);
    focus(h, PROGRESS, false);
    key(h, Key::End);
    let first = save(h, dir, mode, "stop");
    assert_eq!(first[84..90], [1., 0., 288., 288., 1., 0.]);
    assert_eq!(first[44], 1000.);
    let stock = h.state().as_ref().unwrap().heights().to_vec();

    playing::tab_to(h, true, |p| p.live_metrics()[83] == 2.);
    let mut previous = first[39];
    for (name, command, quality, cells, paused) in [
        ("standard", Key::Home, 0., 100., false),
        ("detail", Key::ArrowDown, 1., 288., true),
        ("finish", Key::End, 2., 576., true),
    ] {
        let before = metrics(h);
        assert_eq!([before[83], before[89]], [2., 0.]);
        h.key_press(command);
        h.run_steps(4);
        let row = save(h, dir, mode, name);
        let player = h.state().as_ref().unwrap();
        assert!(player.playback_refusal().is_empty());
        assert_eq!(
            row[83..90],
            [2., quality, 0., cells, cells, f64::from(paused), 0.]
        );
        assert_eq!([row[37], row[41], row[44], row[45]], [3., 1., -1., 2.]);
        let live = player.playback_metrics();
        assert_eq!(
            [live[0], live[2], live[13]],
            [row[39], row[39], f64::from(paused)]
        );
        if name == "finish" {
            assert!(row[39] < previous);
        } else {
            assert_eq!(row[39], previous);
        }
        if name == "detail" {
            assert!(player.heights() == stock);
        }
        previous = row[39];
    }

    let m = metrics(h);
    let [x, y, w, height]: [f64; 4] = m[12..16].try_into().unwrap();
    let button = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    view_focus::hit_at(h, button, mode != "classic");
    move_to(h, park);
    let clean = save(h, dir, mode, "reset");
    assert_eq!(clean[36..42], [3., 4., 0., 0., 0., 0.]);
    assert_eq!(clean[84..90], [2., 0., 576., 576., 0., 0.]);
    assert!(h
        .state()
        .as_ref()
        .unwrap()
        .heights()
        .iter()
        .all(|v| *v == 0.));
}
