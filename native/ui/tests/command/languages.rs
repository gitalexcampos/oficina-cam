//! Compare F3 text to the legacy resolver and shape it in the two families
//! used by the Windows client. This checks text, not physical screen readers.
use egui::{Color32, Context, FontFamily, FontId};
use oficina_parity::editor::preferences::Language as Locale;
use oficina_ui::{localization::Language, render::annotations::FACE};
use std::{
    collections::BTreeSet,
    io::Write,
    path::Path,
    process::{Command, Stdio},
};

const SOURCES: &[&str] = &[
    include_str!("../../src/app.rs"),
    include_str!("../../src/app/classic.rs"),
    include_str!("../../src/app/files.rs"),
    include_str!("../../src/app/panels.rs"),
    include_str!("../../src/app/scene.rs"),
    include_str!("../../src/app/xy.rs"),
    include_str!("../../src/app/xy/plan.rs"),
    include_str!("../../src/app/tablet.rs"),
    include_str!("../../src/app/navigation.rs"),
    include_str!("../../src/app/navigation/shortcuts.rs"),
    include_str!("../../src/shell/header.rs"),
    include_str!("../../src/shell/inspector.rs"),
    include_str!("../../src/shell/inspector/pages.rs"),
    include_str!("../../src/shell/inspector/passes.rs"),
    include_str!("../../src/shell/ribbon.rs"),
    include_str!("../../src/shell/scene.rs"),
    include_str!("../../src/shell/tablet.rs"),
    include_str!("../../src/shell/tablet/menus.rs"),
    include_str!("../../src/shell/tabs.rs"),
    include_str!("../../src/shell/tree.rs"),
    include_str!("../../src/shell/tree/touch.rs"),
    include_str!("../../../src/cam/face_validation.rs"),
];

const MODES: &str = include_str!("../../src/app/navigation/workbench.rs");
const NAMES: &[&str] = &[
    "Português",
    "English",
    "Español",
    "Deutsch",
    "Italiano",
    "Français",
    "Русский",
    "Türkçe",
    "Polski",
    "繁體中文（台灣）",
];

fn literals(source: &'static str) -> impl Iterator<Item = &'static str> {
    source
        .lines()
        .flat_map(|line| line.split('"').skip(1).step_by(2))
}

// The controls use literal Portuguese labels, including match arms for
// warnings and data-driven button lists. Command IDs are lower case. Do not
// use suffixes of format strings, authored names or file names as keys.
fn labels() -> BTreeSet<&'static str> {
    let mut keys = BTreeSet::from([
        "MANUFATURA",
        "Plugins",
        "Ø haste · mm",
        "mm. Sem descida, remoção de espessura ou sobremetal.",
    ]);
    for &source in SOURCES {
        for label in literals(source.split("mod tests {").next().unwrap()) {
            if label.contains('{')
                || label.starts_with("XYZ ")
                || NAMES.contains(&label)
                // SVG path data of the drawn icons.
                || label.strip_prefix('M').is_some_and(|r| r.starts_with(|c: char| c.is_ascii_digit()))
                || matches!(
                    label,
                    "OFICINA CAM" | "OFICINA" | "CAM" | "G54" | "Mach3" | "GitHub" | "LinuxCNC · G33.1" | "XYZ" | "Microsoft JhengHei" | "Viewport bold"
                )
            {
                continue;
            }
            if label.starts_with(char::is_uppercase)
                || label.starts_with("+ ")
                || label.starts_with("✓ ")
            {
                keys.insert(label);
            }
        }
    }
    for required in [
        "Calcular percurso →",
        "✓ Atualizar operação",
        "+ Adicionar operação",
        "Projeto inválido.",
        "Selecionar Faceamento",
        "Atualizar percurso",
        "Delimitar região XY",
        "Parâmetros devem ser números positivos até 1000000.",
    ] {
        assert!(
            keys.contains(required),
            "source no longer contains {required:?}"
        );
    }
    keys
}

// A test-only reader. No translations or observed candidate values are
// provided as inputs to the reference. Send just the sorted source keys.
fn reference(keys: &BTreeSet<&str>) -> Vec<String> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let js = r#"
        import { readFileSync } from 'node:fs';
        import { reference } from './tests/parity/tela/tables.mjs';
        const keys = readFileSync(0, 'utf8').trimEnd().split('\n');
        process.stdout.write(keys.flatMap(reference).join('\0'));
    "#;
    let mut child = Command::new("node")
        .current_dir(root)
        .args(["--input-type=module", "-e", js])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .expect("Node.js is required for the frozen language catalogs");
    let mut input = child.stdin.take().unwrap();
    for key in keys {
        writeln!(input, "{key}").unwrap();
    }
    drop(input);
    let result = child.wait_with_output().unwrap();
    assert!(result.status.success());
    String::from_utf8(result.stdout)
        .unwrap()
        .split('\0')
        .map(str::to_owned)
        .collect()
}

fn read_label(ctx: &Context, font: &FontId, text: &str) {
    assert!(!text.trim().is_empty());
    ctx.fonts_mut(|fonts| {
        assert!(
            fonts.has_glyphs(font, text),
            "missing glyph in {font:?} for {text:?}"
        );
        let galley = fonts.layout(text.to_owned(), font.clone(), Color32::WHITE, 280.);
        assert!(!galley.is_empty() && galley.size().x <= 280.5, "{text}");
    });
}

#[test]
fn client_catalog_and_windows_glyphs() {
    let keys = labels();
    let expected = reference(&keys);
    assert_eq!(expected.len(), keys.len() * Locale::ALL.len());
    let context = Context::default();
    super::setup_fonts(&context);
    let font = FontId::proportional(14.);
    let scene = FontId::new(13., FontFamily::Name(FACE.into()));
    let mut output = context.run_ui(Default::default(), |ui| {
        let ctx = ui.ctx();
        for (i, key) in keys.iter().copied().enumerate() {
            let control = &expected[i * 10..i * 10 + 10];
            assert!(
                key == "Plugins" || control.iter().any(|s| s != key),
                "unknown key {key}"
            );
            for (code, sample) in Locale::ALL.into_iter().zip(control) {
                let actual = Language::from(code).text(key);
                assert_eq!(actual, sample.as_str(), "{code:?}: {key}");
                read_label(ctx, &font, actual);
                if matches!(key, "Superior" | "Inferior" | "Segurança" | "G54 · ZERO") {
                    read_label(ctx, &scene, &format!("{actual} · G54 Z-1.000"));
                }
            }
        }
        for language in Locale::ALL.map(Language::from) {
            for sample in [
                language.face_reopen_title(1),
                language.face_reopen_detail(1, "6.5", Some(73)),
                language.face_reopen_timing(Some(228.)),
                language.calculated_status(73, 146),
            ] {
                read_label(ctx, &font, &sample);
            }
        }
        // Workbench labels are outside the language catalog. Their source
        // values are checked separately by workbench_strings_match_the_reference.
        let modes: Vec<_> = literals(MODES.split("#[derive").next().unwrap())
            .filter(|s| *s != "unavailable")
            .collect();
        assert_eq!(modes.len(), 7 * 10);
        for label in modes.into_iter().chain(NAMES.iter().copied()) {
            read_label(ctx, &font, label);
        }
        read_label(ctx, &font, "↑ ↓ − ⋯ ☑ ☐ Ø ° · G54 mm/min rpm");
    });
    output.textures_delta.clear();
    println!(
        "F3: {} keys, {} translations, 40 templates, 70 workbench labels",
        keys.len(),
        expected.len()
    );
}
