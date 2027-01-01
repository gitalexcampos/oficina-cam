//! P05 • tests/auto/ui/{browser-language,language-files,project-units,unit-fields}.test.mjs
use oficina_parity::editor::preferences::*;
use std::collections::HashMap;

#[derive(Default)]
struct Memory {
    locked: bool,
    items: HashMap<String, String>,
}

impl Storage for Memory {
    fn get(&self, key: &str) -> Option<String> {
        self.items.get(key).cloned()
    }

    fn set(&mut self, key: &str, value: &str) -> bool {
        if self.locked {
            return false;
        }
        self.items.insert(key.into(), value.into());
        true
    }
}

#[test]
fn reopening_preserves_language_default_and_independent_project_units() {
    let mut storage = Memory::default();
    let mut p = Preferences::open(&storage, false, &["zh-Hans", "zh-Hant-HK"], |_| false);
    assert_eq!(p.language(), Language::ZhTw);
    assert_eq!(p.new_project(), ProjectUnits::default());
    p.set_default(Unit::In, &mut storage).unwrap();
    assert!(p.prompt_stl(Unit::Mm, true));
    assert!(!p.prompt_stl(Unit::Mm, false));
    p.set_prompt(true, &mut storage).unwrap();
    for lang in Language::ALL {
        p.select_language(lang.code(), |_| false, &mut storage)
            .unwrap();
        let next = Preferences::open(&storage, true, &["en-US"], |_| false);
        assert_eq!(next.language(), lang);
        assert_eq!(next.new_project().snapshot(), ("in", "project"));
        assert!(next.prompt_stl(Unit::Mm, false));
        assert_eq!(
            ProjectUnits::parse(None).unwrap().snapshot(),
            ("mm", "project")
        );
        for unit in ["mm", "in"] {
            for output in ["project", "mm", "in"] {
                let pair = (unit, output);
                let saved = ProjectUnits::parse(Some(pair)).unwrap();
                assert_eq!(saved.snapshot(), pair);
                assert_eq!(
                    saved.resolved().suffix(),
                    if output == "project" { unit } else { output }
                );
            }
        }
    }
    assert!(ProjectUnits::parse(Some(("inch", "project"))).is_err());
    assert!(ProjectUnits::parse(Some(("mm", "ft"))).is_err());
}

#[test]
fn stalled_missing_or_blocked_language_and_unit_storage() {
    let mut storage = Memory::default();
    storage.set(LANGUAGE_KEY, "ru");
    let mut p = Preferences::open(&storage, false, &["de"], |l| l == Language::Ru);
    assert_eq!(p.language(), Language::En);
    assert_eq!(storage.get(LANGUAGE_KEY).unwrap(), "ru");
    let old = p
        .select_language("tr", |_| true, &mut storage)
        .unwrap()
        .unwrap();
    let new = p
        .select_language("it", |_| true, &mut storage)
        .unwrap()
        .unwrap();
    p.loaded(old, true, &mut storage).unwrap();
    assert_eq!(storage.get(LANGUAGE_KEY).unwrap(), "ru");
    assert!(p
        .loaded(new, false, &mut storage)
        .unwrap_err()
        .contains("language"));
    let good = p
        .select_language("fr", |_| true, &mut storage)
        .unwrap()
        .unwrap();
    p.loaded(good, true, &mut storage).unwrap();
    assert_eq!(p.language(), Language::Fr);
    let slow = p
        .select_language("de", |_| true, &mut storage)
        .unwrap()
        .unwrap();
    let mut reopened = Preferences::open(&storage, true, &[], |_| false);
    reopened.loaded(slow, true, &mut storage).unwrap();
    assert_eq!(reopened.language(), Language::Fr);
    storage.locked = true;
    assert!(p.select_language("zz", |_| false, &mut storage).is_err());
    p.select_language("pl", |_| false, &mut storage).unwrap();
    assert_eq!(p.language(), Language::Pl);
    assert_eq!(storage.get(LANGUAGE_KEY).unwrap(), "fr");
    assert!(p.set_default(Unit::In, &mut storage).is_err());
    assert_eq!(p.new_project(), ProjectUnits::default());
}

#[test]
fn real_expression_values_and_increment_are_never_reparsed_from_rounded_text() {
    let precise = "1.012345678912345";
    let mut d = MeasureField::new(Measure::Length, Unit::Mm, precise);
    for _ in 0..20 {
        d.switch(Unit::In);
        d.edit(&d.shown().to_owned());
        d.switch(Unit::Mm);
        assert_eq!(d.canonical(), precise);
        assert_eq!(d.shown(), precise);
    }
    d.switch(Unit::In);
    d.edit("6,35 mm");
    d.blur();
    assert_eq!((d.canonical(), d.shown()), ("6.35", "0.25"));
    assert!(d.step_expression(true, 0.1, Some(0.001), None));
    assert_eq!(d.number(), 6.45);
    assert!(d.validation(Language::En, None, Some(6.)).is_some());
    d.step_expression(false, 0.1, None, Some(6.));
    assert_eq!(d.number(), 6.);
    d.edit("1/0");
    d.switch(Unit::Mm);
    assert_eq!(d.shown(), "1/0");
    assert_eq!(
        d.validation(Language::ZhTw, None, None).as_deref(),
        Some("無效的尺寸")
    );
    d.edit("");
    assert!(d.number().is_nan());
    assert!(d.validation(Language::Fr, None, None).is_none());
}

#[test]
fn dimensional_schema_excludes_counts_angles_and_rotary_feed() {
    for id in [
        "rpm",
        "flutes",
        "fixture-rotation",
        "machine-a-maxFeed",
        "adaptive2dReserve",
    ] {
        assert_eq!(Measure::field(id, false), None);
    }
    assert_eq!(Measure::field("", true), Some(Measure::Length));
    assert_eq!(Measure::field("library-feed", false), Some(Measure::Feed));
    assert_eq!(
        Measure::field("machine-x-acceleration", false),
        Some(Measure::Acceleration)
    );
    assert_eq!(
        Measure::field("preset-library-cuttingSpeed", false),
        Some(Measure::SurfaceSpeed)
    );
    for &(id, kind) in Measure::fields() {
        assert_eq!(Measure::field(id, false), Some(kind));
    }
}

#[test]
fn output_confirmation_is_scoped_and_never_persisted() {
    let mut controls = UnitControls::default();
    let settings = ProjectUnits::parse(Some(("mm", "in"))).unwrap();
    let est = Post::BuiltIn("estlcam");
    controls.restore(settings);
    assert!(controls.check_units(est, false, Language::En).is_err());
    controls.confirm_inches(est, false, true);
    assert_eq!(controls.check_units(est, false, Language::En), Ok(Unit::In));
    controls.restore(controls.snapshot());
    assert!(controls.check_units(est, false, Language::En).is_err());
    controls.confirm_inches(est, false, true);
    assert!(controls.check_units(est, true, Language::En).is_err());
    assert!(controls.check_units(est, false, Language::En).is_err());
    assert!(controls
        .check_units(Post::BuiltIn("ddcs41"), false, Language::Pt)
        .is_err());
    let cps = Post::Cps {
        metric: false,
        inch: true,
    };
    assert_eq!(controls.check_units(cps, false, Language::En), Ok(Unit::In));
    assert!(controls.check_units(cps, true, Language::En).is_err());
    controls.restore(ProjectUnits::default());
    assert!(controls.check_units(cps, false, Language::En).is_err());
}
