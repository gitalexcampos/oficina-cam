//! Repeat real field entry for the two routes captured by typed-face.cjs.
//! Keep the complete original path, estimate and operation comparison.
use super::{click_center, CommandProbe, Event, Harness, Key, Modifiers};
use std::{fs, path::Path};

pub(super) fn observe(
    h: &mut Harness<'_, CommandProbe>,
    mode: &str,
    dir: &Path,
    kind: &str,
    stage: &str,
) {
    assert!(matches!(kind, "same" | "return"));
    let key = format!("{mode}-{kind}-{stage}");
    let values = fs::read_to_string(dir.join(format!("{key}.changes"))).unwrap();
    let changes = values
        .split(',')
        .map(|s| s.parse::<u32>().unwrap())
        .collect::<Vec<_>>();
    assert_eq!(
        h.state().draft_state().as_slice(),
        changes.as_slice(),
        "{key}"
    );
    h.render()
        .unwrap()
        .save(dir.join(format!("windows-{key}.png")))
        .unwrap();
}

pub(super) fn edit(
    h: &mut Harness<'_, CommandProbe>,
    mode: &str,
    dir: &Path,
    kind: &str,
    diameter: [f32; 4],
) {
    let mut type_value = |text: &str, expected: &str, stage: &str| {
        click_center(h, diameter);
        assert!(h.state().state().ends_with("|Some(0)|idle"));
        h.key_press_modifiers(
            Modifiers {
                ctrl: true,
                command: true,
                ..Modifiers::NONE
            },
            Key::A,
        );
        h.run_steps(2);
        for letter in text.chars() {
            h.input_mut().events.push(Event::Text(letter.to_string()));
            h.run_steps(2);
        }
        h.key_press(Key::Tab);
        h.run_steps(4);
        assert_eq!(h.state().state(), format!("{expected}|2|Some(1)|idle"));
        assert!(h.state().output().is_empty());
        observe(h, mode, dir, kind, stage);
    };
    if kind == "return" {
        type_value("6,5", "6.5", "intermediate");
    }
    type_value("4", "4", "edited");
}
