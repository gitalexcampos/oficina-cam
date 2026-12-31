//! src/ui/tablet.js:6–10 and src/ui/tablet-shortcuts.js:5–19.
//! Viewport sizes are logical pixels, never the backing-buffer dimensions.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Preference {
    Auto,
    Classic,
    Tablet,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct TabletLayout {
    pub active: bool,
    pub narrow: bool,
    pub short: bool,
    pub editor: u32,
}

pub fn tablet_layout(
    coarse: bool,
    width: u32,
    height: u32,
    preference: Preference,
) -> TabletLayout {
    let active = match preference {
        Preference::Auto => coarse || width < 950 || height < 560,
        Preference::Classic => false,
        Preference::Tablet => true,
    };
    let editor = if width < 600 {
        width.min(316)
    } else {
        ((width as f64 * 0.52).round() as u32).min(316)
    };
    TabletLayout {
        active,
        narrow: width < 940,
        short: height < 530,
        editor,
    }
}

/// Validated configuration adapters pass None for an absent or non-array preference.
/// Non-string elements of an array never match a known command ID.
pub fn tablet_shortcut_ids<'a>(saved: Option<&[&'a str]>, known: &[&str]) -> Vec<&'a str> {
    let mut ids = Vec::new();
    for &id in saved.unwrap_or(&["contours2d", "parallel"]) {
        if known.contains(&id) && !ids.contains(&id) {
            ids.push(id);
        }
    }
    ids
}

pub fn move_tablet_shortcut<'a>(
    ids: &[&'a str],
    id: &'a str,
    pin: bool,
    before: Option<&str>,
) -> Vec<&'a str> {
    if pin && before == Some(id) {
        return ids.to_vec();
    }
    let mut next: Vec<_> = ids.iter().copied().filter(|item| *item != id).collect();
    if pin {
        let index = next.iter().position(|item| Some(*item) == before);
        next.insert(index.unwrap_or(next.len()), id);
    }
    next
}
