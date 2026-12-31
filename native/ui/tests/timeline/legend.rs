//! Real label hit, check mark, Enter, Space and camera changes while paused.
use super::*;

fn hit(h: &mut Timeline<'_>, coord: &[f64]) {
    let [x, y, w, height]: [f64; 4] = coord[..4].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    move_to(h, pos);
    pointer(h, pos, true);
    pointer(h, pos, false);
}

pub(super) fn exercise_legend(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let classic = mode == "classic";
    let before = h.state().as_ref().unwrap().heights().to_vec();
    let sequence: &[&str] = if classic {
        &[
            "pause", "off", "enter", "space", "label", "side", "iso", "back",
        ]
    } else {
        &["pause", "side", "iso"]
    };
    for &name in sequence {
        let player = h.state().as_ref().unwrap();
        let legend = player.legend();
        let camera = player.camera();
        match name {
            "pause" => {}
            "off" | "back" => hit(h, &legend[8..]),
            "enter" => h.key_press(Key::Enter),
            "space" => h.key_press(Key::Space),
            "label" => hit(h, &legend[4..]),
            "side" => hit(h, &camera[8..]),
            "iso" => hit(h, &camera),
            _ => unreachable!(),
        }
        h.run_steps(3);
        let player = h.state().as_ref().unwrap();
        let base = dir.join(format!("windows-{mode}-{name}"));
        let values = player.legend();
        assert!(values.iter().all(|x| x.is_finite()));
        save_words(base.with_extension("metrics"), &values);
        assert!(player.heights() == before.as_slice());
        if name == "pause" {
            save_words(base.with_extension("heights"), &before);
        }
        println!("Legend {mode} {name} {:?} {}", &values[12..15], values[31]);
        let mut file = File::create_new(base.with_extension("png")).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut file, image::ImageFormat::Png)
            .unwrap();
    }
}
