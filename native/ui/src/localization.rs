//! Authored interface translations shared by the native and WASM UI.
mod lighting;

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
            .find(|(key, _)| *key == source)
            .map_or(source, |(_, translations)| translations[self as usize])
    }
}
