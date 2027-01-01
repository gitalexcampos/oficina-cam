//! Editor preferences from browser-language.js, i18n.js and unit-controls.js.
//! The host supplies storage and the presence of optional language files.
//! Project snapshots own their units. No host handles enter the editor.
mod language;
mod measure;
mod units;

pub use language::Language;
pub use measure::{Measure, MeasureField};
use std::sync::Arc;
pub use units::{InvalidUnits, Output, Post, ProjectUnits, Unit, UnitControls};

mod catalog {
    use super::Measure;
    include!(concat!(env!("OUT_DIR"), "/catalog.rs"));
}

pub const LANGUAGE_KEY: &str = "oficina-cam.language.v1";
pub const DEFAULT_UNIT_KEY: &str = "oficina-cam.default-length-unit.v1";
pub const STL_PROMPT_KEY: &str = "oficina-cam.stl-unit-prompt.v1";

/// Missing values include blocked storage. A failed write returns false.
pub trait Storage {
    fn get(&self, key: &str) -> Option<String>;
    fn set(&mut self, key: &str, value: &str) -> bool;
}

#[derive(Debug)]
pub struct Preferences {
    language: Language,
    default_unit: Unit,
    ask_stl: bool,
    pending: Option<Arc<Language>>,
}

/// One request in one session. A slow completion cannot replace a later
/// selection or the preference of a reopened tab.
#[derive(Debug)]
pub struct LanguageRequest(Arc<Language>);

impl LanguageRequest {
    pub fn language(&self) -> Language {
        *self.0
    }
}

impl Preferences {
    pub fn open(
        storage: &impl Storage,
        native: bool,
        requested: &[&str],
        missing: impl Fn(Language) -> bool,
    ) -> Self {
        let saved = storage.get(LANGUAGE_KEY);
        let preferred = Language::preferred(saved.as_deref(), native, requested);
        let mut prefs = Self {
            language: if missing(preferred) {
                Language::En
            } else {
                preferred
            },
            default_unit: Unit::Mm,
            ask_stl: false,
            pending: None,
        };
        prefs.reload_units(storage);
        prefs
    }

    pub fn language(&self) -> Language {
        self.language
    }

    pub fn select_language(
        &mut self,
        code: &str,
        missing: impl Fn(Language) -> bool,
        storage: &mut impl Storage,
    ) -> Result<Option<LanguageRequest>, &'static str> {
        self.pending = None;
        let next = Language::parse(code).ok_or("Unsupported interface language.")?;
        if missing(next) {
            let token = Arc::new(next);
            self.pending = Some(token.clone());
            return Ok(Some(LanguageRequest(token)));
        }
        self.activate(next, storage);
        Ok(None)
    }

    pub fn loaded(
        &mut self,
        request: LanguageRequest,
        success: bool,
        storage: &mut impl Storage,
    ) -> Result<(), &'static str> {
        let current = self
            .pending
            .as_ref()
            .is_some_and(|active| Arc::ptr_eq(active, &request.0));
        if current {
            self.pending = None;
        }
        // As in changeLanguage(), failed downloads report an error even when
        // a newer choice arrived, but cannot cancel that newer request.
        if !success {
            return Err(self.language.text(
                "Não foi possível baixar este idioma. Confira a conexão e tente novamente.",
            ));
        }
        if current {
            self.activate(request.language(), storage);
        }
        Ok(())
    }

    fn activate(&mut self, language: Language, storage: &mut impl Storage) {
        self.language = language;
        // i18n.js keeps the active language even when storage is unavailable.
        storage.set(LANGUAGE_KEY, language.code());
    }

    pub fn reload_units(&mut self, storage: &impl Storage) {
        self.default_unit = if storage.get(DEFAULT_UNIT_KEY).as_deref() == Some("in") {
            Unit::In
        } else {
            Unit::Mm
        };
        self.ask_stl = storage.get(STL_PROMPT_KEY).as_deref() == Some("true");
    }

    pub fn new_project(&self) -> ProjectUnits {
        ProjectUnits {
            display: self.default_unit,
            output: Output::Project,
        }
    }

    pub fn prompt_stl(&self, current: Unit, new_tab: bool) -> bool {
        self.ask_stl || (if new_tab { self.default_unit } else { current }) == Unit::In
    }

    pub fn set_default(
        &mut self,
        unit: Unit,
        storage: &mut impl Storage,
    ) -> Result<(), &'static str> {
        self.save(DEFAULT_UNIT_KEY, unit.suffix(), storage)
    }

    pub fn set_prompt(
        &mut self,
        ask: bool,
        storage: &mut impl Storage,
    ) -> Result<(), &'static str> {
        self.save(STL_PROMPT_KEY, if ask { "true" } else { "false" }, storage)
    }

    fn save(
        &mut self,
        key: &str,
        value: &str,
        storage: &mut impl Storage,
    ) -> Result<(), &'static str> {
        let saved = storage.set(key, value);
        self.reload_units(storage);
        if saved {
            Ok(())
        } else {
            Err(self
                .language
                .unit_text("Não foi possível salvar a preferência de unidade."))
        }
    }
}
