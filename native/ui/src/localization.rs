//! Authored interface translations shared by the native and WASM UI.
mod lighting;
mod material;

/// Language order from the frozen interface catalog. The tablet probe selects
/// Portuguese by default. Host preference resolution belongs to the host.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[repr(usize)]
pub enum Language {
    #[default]
    Pt = 0,
    En = 1,
    Es = 2,
    De = 3,
    It = 4,
    Fr = 5,
    Ru = 6,
    Tr = 7,
    Pl = 8,
    ZhTw = 9,
}

impl Language {
    pub fn text(self, source: &'static str) -> &'static str {
        lighting::ROWS
            .iter()
            .chain(material::ROWS)
            .find(|(key, _)| *key == source)
            .map_or(source, |(_, translations)| translations[self as usize])
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_each_generated_key_at_its_language_index() {
        let languages = [
            Language::Pt,
            Language::En,
            Language::Es,
            Language::De,
            Language::It,
            Language::Fr,
            Language::Ru,
            Language::Tr,
            Language::Pl,
            Language::ZhTw,
        ];
        assert_eq!(lighting::ROWS.len(), 7);
        assert_eq!(material::ROWS.len(), 13);
        for (index, language) in languages.into_iter().enumerate() {
            for &(source, translations) in lighting::ROWS.iter().chain(material::ROWS) {
                assert_eq!(
                    language.text(source),
                    translations[index],
                    "{language:?} / {source}"
                );
            }
        }
        assert_eq!(Language::default(), Language::Pt);
        assert_eq!(Language::En.text("G54"), "G54");
    }
}
