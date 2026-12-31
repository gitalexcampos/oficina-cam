//! Mirror the real focus, keyboard and click sequence of detail-panel.cjs.
use super::*;
fn press(h: &mut Timeline<'_>, offset: usize) {
    let player = h.state().as_ref().unwrap();
    let p = player.panel();
    let [x, y, w, height]: [f64; 4] = p[offset..offset + 4].try_into().unwrap();
    assert!(w > 0. && height > 0.);
    let pos = pos2((x + w / 2.) as f32, (y + height / 2.) as f32);
    move_to(h, pos);
    pointer(h, pos, true);
    pointer(h, pos, false);
}
pub(super) fn exercise_panel(h: &mut Timeline<'_>, dir: &Path, mode: &str) {
    let before = h.state().as_ref().unwrap().heights().to_vec();
    let save = |h: &mut Timeline<'_>, name: &str| {
        h.run_steps(3);
        let player = h.state().as_ref().unwrap();
        let base = dir.join(format!("windows-{mode}-{name}"));
        let values = player.panel();
        assert!(values.iter().all(|x| x.is_finite()));
        save_words(base.with_extension("metrics"), &values);
        File::create_new(base.with_extension("labels"))
            .unwrap()
            .write_all(player.measures().as_bytes())
            .unwrap();
        if name != "reset" {
            assert!(player.heights() == before.as_slice());
        }
        if name == "pause" || name == "reset" {
            save_words(base.with_extension("heights"), player.heights());
        }
        println!("Panel {mode} {name} {:?}", &values[13..16]);
        let mut file = File::create_new(base.with_extension("png")).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut file, image::ImageFormat::Png)
            .unwrap();
    };
    save(h, "pause");
    if mode != "classic" {
        press(h, 0);
        save(h, "open");
    }
    press(h, 4);
    save(h, "group");
    if mode != "classic" {
        press(h, 0);
        save(h, "closed");
        h.key_press(Key::Space);
        save(h, "space");
        h.key_press(Key::Enter);
        save(h, "enter");
        press(h, 0);
        save(h, "reopen");
    }
    press(h, 9);
    h.key_press(Key::Escape);
    save(h, "cancel");
    press(h, 9);
    h.key_press(Key::ArrowUp);
    h.key_press(Key::Enter);
    save(h, "choose");
    for (key, state) in [
        (Key::ArrowDown, "restore"),
        (Key::ArrowUp, "ten"),
        (Key::Home, "one"),
        (Key::End, "fast"),
        (Key::ArrowLeft, "fifty"),
        (Key::ArrowRight, "max"),
        (Key::Tab, "next"),
    ] {
        h.key_press(key);
        save(h, state);
    }
    h.key_press_modifiers(Modifiers::SHIFT, Key::Tab);
    save(h, "prev");
    click(h, RESET);
    save(h, "reset");
}
