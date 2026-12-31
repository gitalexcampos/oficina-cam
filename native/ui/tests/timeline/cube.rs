//! Use the projected center of each visible face, independent of the
//! reference, and exercise only input events reachable in the app.
use super::*;

fn at(h: &mut Timeline<'_>, p: Pos2) {
    move_to(h, p);
    pointer(h, p, true);
    pointer(h, p, false);
}

pub(super) fn exercise_cube(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let before = h.state().as_ref().unwrap().heights().to_vec();
    for name in [
        "pause", "lift", "right", "home", "tab", "top", "again", "front", "space", "return",
    ] {
        let m = h.state().as_ref().unwrap().cube();
        match name {
            "pause" => {}
            "lift" if mode == "classic" => continue,
            "lift" => {
                click(h, HANDLE);
                for _ in 0..5 {
                    h.key_press_modifiers(Modifiers::SHIFT, Key::ArrowUp);
                }
            }
            "right" | "front" => {
                let i = if name == "right" { 2 } else { 1 };
                // Isometric pose contains the first three faces.
                let center = 30 + i * 31 + 29;
                assert!(m[30 + i * 31] >= 0.);
                at(
                    h,
                    pos2(
                        (m[0] + m[center] * m[2] / 176.) as f32,
                        (m[1] + m[center + 1] * m[2] / 176.) as f32,
                    ),
                );
            }
            "home" | "again" | "return" => at(
                h,
                pos2((m[4] + m[6] / 2.) as f32, (m[5] + m[7] / 2.) as f32),
            ),
            "tab" => h.key_press(Key::Tab),
            "top" => h.key_press(Key::Enter),
            "space" => h.key_press(Key::Space),
            _ => unreachable!(),
        }
        h.run_steps(3);
        let player = h.state().as_ref().unwrap();
        let base = dir.join(format!("windows-{mode}-{name}"));
        let values = player.cube();
        assert!(values.iter().all(|x| x.is_finite()));
        save_words(base.with_extension("metrics"), &values);
        assert!(player.heights() == before.as_slice());
        if name == "pause" {
            save_words(base.with_extension("heights"), &before);
        }
        println!(
            "Cube {mode} {name} {:?} {:?}",
            &values[8..10],
            &values[14..17]
        );
        let mut file = File::create_new(base.with_extension("png")).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut file, image::ImageFormat::Png)
            .unwrap();
    }
}
