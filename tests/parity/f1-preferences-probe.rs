//! Single test adapter. The host supplies the same UTF-8 input to both targets.
use oficina_parity::editor::preferences::*;
use std::collections::BTreeMap;

const FIELD: char = '\u{1f}';
const CASE: char = '\u{1e}';

#[derive(Default)]
struct Memory(BTreeMap<String, String>);
impl Storage for Memory {
    fn get(&self, key: &str) -> Option<String> {
        self.0.get(key).cloned()
    }
    fn set(&mut self, key: &str, value: &str) -> bool {
        self.0.insert(key.into(), value.into());
        true
    }
}

fn translations(mut render: impl FnMut(Language) -> String) -> String {
    Language::ALL.map(&mut render).join("\u{1f}")
}

fn edit(actions: &[&str]) -> String {
    let mut memory = Memory::default();
    let mut prefs = Preferences::open(&memory, false, &["en-US"], |_| false);
    let mut unit = Unit::Mm;
    let mut diameter = MeasureField::new(Measure::Length, unit, "4");
    for action in actions {
        match *action {
            "blur" => diameter.blur(),
            "up" | "down" => {
                assert!(diameter.step_expression(*action == "up", 0.1, Some(0.1), None));
            }
            "in" | "mm" => {
                diameter.blur();
                unit = Unit::parse(action).unwrap();
                diameter.switch(unit);
            }
            _ if action.starts_with('=') => diameter.edit(&action[1..]),
            _ => {
                diameter.blur();
                prefs
                    .select_language(action, |_| false, &mut memory)
                    .unwrap();
            }
        }
    }
    let error = diameter
        .validation(prefs.language(), Some(0.1), None)
        .unwrap_or_default();
    [
        prefs.language().code(),
        unit.suffix(),
        diameter.canonical(),
        diameter.shown(),
        &error,
    ]
    .join("\u{1f}")
}

fn bits(number: f64) -> String {
    if number.is_nan() {
        "NaN".into()
    } else {
        format!("{:016x}", number.to_bits())
    }
}

fn compare(row: &str) -> String {
    let parts = row.split(FIELD).collect::<Vec<_>>();
    match parts.as_slice() {
        ["profile", code, display, ask] => {
            let mut memory = Memory::default();
            let mut initial = Preferences::open(&memory, false, &["en-US"], |_| false);
            initial
                .select_language(code, |_| false, &mut memory)
                .unwrap();
            initial
                .set_default(Unit::parse(display).unwrap(), &mut memory)
                .unwrap();
            initial.set_prompt(*ask == "true", &mut memory).unwrap();
            let reopened = Preferences::open(&memory, false, &["en-US"], |_| false);
            let (unit, output) = reopened.new_project().snapshot();
            let ask = reopened.prompt_stl(Unit::Mm, false).to_string();
            [reopened.language().code(), unit, output, &ask].join("\u{1f}")
        }
        ["catalog", key] => translations(|language| language.text(key).to_owned()),
        ["count", selected, total] => translations(|language| {
            language.selected_operations(selected.parse().unwrap(), total.parse().ok())
        }),
        ["summary", mode] => {
            translations(|language| {
                let counter = language.selected_operations(1, Some(1));
                if *mode == "pending" {
                    let pending = language.text("percurso(s) pendente(s). Recalcule as selecionadas antes de simular ou exportar.");
                    format!("{counter} · 1 {pending}")
                } else {
                    let changes = language.text("troca(s) manual(is) · retração comum Z");
                    let ready = language.text("Somente as operações marcadas entram no arquivo final, na ordem da árvore.");
                    format!("{counter} · 0 {changes}5.000 (G54). {ready}")
                }
            })
        }
        ["preferred", saved, native, tags @ ..] => {
            Language::preferred(Some(saved), *native == "1", tags)
                .code()
                .into()
        }
        ["project", display, output] => ProjectUnits::parse(Some((display, output)))
            .map(|units| units.resolved().suffix())
            .unwrap_or("invalid")
            .into(),
        ["post", id, unit, rotary, confirmed] => {
            let post = match *id {
                "cps" => Post::Cps {
                    metric: false,
                    inch: true,
                },
                "custom" => Post::Profile {
                    metric: true,
                    inch: true,
                    indexed: false,
                    simultaneous: true,
                },
                _ => Post::BuiltIn(id),
            };
            let rotary = *rotary == "1";
            let mut controls = UnitControls::default();
            controls.restore(ProjectUnits::parse(Some((unit, "project"))).unwrap());
            controls.confirm_inches(post, rotary, *confirmed == "1");
            translations(
                |language| match controls.check_units(post, rotary, language) {
                    Ok(_) => String::new(),
                    Err(error) => error.to_owned(),
                },
            )
        }
        ["measure", index, unit, raw] => {
            use Measure::*;
            let kind = [
                Length,
                Feed,
                Acceleration,
                SurfaceSpeed,
                PerTooth,
                PerRev,
                Area,
                Volume,
            ][index.parse::<usize>().unwrap()];
            let unit = Unit::parse(unit).unwrap();
            let number = kind.parse(raw, unit);
            [
                bits(number),
                bits(kind.display(number, unit)),
                kind.format(number, unit),
                kind.suffix(unit).to_owned(),
            ]
            .join("\u{1f}")
        }
        ["edit", actions @ ..] => edit(actions),
        ["fields"] => Measure::fields()
            .iter()
            .map(|(id, kind)| format!("{id}={kind:?}"))
            .collect::<Vec<_>>()
            .join("\u{1f}"),
        ["field", id] => {
            Measure::field(id, false).map_or_else(String::new, |kind| format!("{kind:?}"))
        }
        _ => unreachable!(),
    }
}

fn response() -> String {
    include_str!(env!("OFICINA_P05_INPUT"))
        .split(CASE)
        .map(compare)
        .collect::<Vec<_>>()
        .join("\u{1e}")
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::Write;
    std::io::stdout().write_all(response().as_bytes()).unwrap();
}

#[cfg(target_arch = "wasm32")]
static RESULT: std::sync::OnceLock<String> = std::sync::OnceLock::new();
#[cfg(target_arch = "wasm32")]
#[no_mangle]
pub extern "C" fn pointer() -> *const u8 {
    RESULT.get_or_init(response).as_ptr()
}
#[cfg(target_arch = "wasm32")]
#[no_mangle]
pub extern "C" fn size() -> usize {
    RESULT.get_or_init(response).len()
}
