//! Saved preference and browser detection from browser-language.js.
//! Only authored UI keys go through the catalog. File names, comments,
//! operation names entered by the operator and NC data remain with the caller.
use super::catalog::{CATALOG, SELECTED, UNIT_MESSAGES};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
#[repr(usize)]
pub enum Language {
    Pt,
    #[default]
    En,
    Es,
    De,
    It,
    Fr,
    Ru,
    Tr,
    Pl,
    ZhTw,
}

impl Language {
    pub const ALL: [Self; 10] = [
        Self::Pt,
        Self::En,
        Self::Es,
        Self::De,
        Self::It,
        Self::Fr,
        Self::Ru,
        Self::Tr,
        Self::Pl,
        Self::ZhTw,
    ];

    pub fn code(self) -> &'static str {
        [
            "pt", "en", "es", "de", "it", "fr", "ru", "tr", "pl", "zh-TW",
        ][self as usize]
    }

    pub fn parse(code: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|lang| lang.code() == code)
    }

    pub fn preferred(saved: Option<&str>, native: bool, requested: &[&str]) -> Self {
        if let Some(saved) = saved.and_then(Self::parse) {
            return saved;
        }
        if !native {
            for tag in requested {
                let lower = tag.to_ascii_lowercase();
                let mut parts = lower.split('-');
                match parts.next() {
                    Some("zh") if matches!(parts.next(), Some("hant" | "tw" | "hk" | "mo")) => {
                        return Self::ZhTw
                    }
                    Some(code) => {
                        if let Some(language) = Self::parse(code) {
                            return language;
                        }
                    }
                    None => {}
                }
            }
        }
        Self::En
    }

    fn lookup<'a>(self, key: &'a str, table: &'static [(&str, [&str; 10])]) -> &'a str {
        match table.binary_search_by(|entry| entry.0.cmp(key)) {
            Ok(index) => table[index].1[self as usize],
            Err(_) => key,
        }
    }

    /// Resolve a literal source key. Unknown keys retain the original text.
    pub fn text(self, key: &str) -> &str {
        self.lookup(key, CATALOG)
    }

    pub fn rotary_trace(self, key: &str) -> &str {
        self.lookup(key, super::catalog::ROTARY_TRACE)
    }

    /// unit-controls.js and unit-fields.js use separate authored labels.
    pub fn unit_text(self, key: &str) -> &str {
        self.lookup(key, UNIT_MESSAGES)
    }

    pub fn selected_operations(self, count: u32, total: Option<u32>) -> String {
        let few = matches!(count % 10, 2..=4) && !(12..=14).contains(&(count % 100));
        let index = match total {
            Some(1) => 3,
            Some(_) => 4,
            None if count == 1 => 0,
            None if self == Self::Ru && count % 10 == 1 && count % 100 != 11 => 0,
            None if matches!(self, Self::Ru | Self::Pl) && !few => 2,
            None => 1,
        };
        let text = SELECTED[index][self as usize].replace("{count}", &count.to_string());
        match total {
            Some(n) => text.replace("{total}", &n.to_string()),
            None => text,
        }
    }
}
