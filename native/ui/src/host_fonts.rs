//! Font families shared by every eframe host. The host supplies the bytes.
use crate::generate::BUTTON_FACE;
use egui::{FontData, FontDefinitions, FontFamily};

pub fn fonts(
    ctx: &egui::Context,
    normal: Vec<u8>,
    bold: Vec<u8>,
    labels: Option<Vec<u8>>,
    semibold: Option<Vec<u8>>,
) {
    fonts_with_symbols(ctx, normal, bold, labels, semibold, None)
}

pub fn fonts_with_symbols(
    ctx: &egui::Context,
    normal: Vec<u8>,
    bold: Vec<u8>,
    labels: Option<Vec<u8>>,
    semibold: Option<Vec<u8>>,
    symbols: Option<Vec<u8>>,
) {
    let mut f = FontDefinitions::empty();
    f.font_data
        .insert("Segoe UI".into(), FontData::from_owned(normal).into());
    f.font_data
        .insert(BUTTON_FACE.into(), FontData::from_owned(bold).into());
    let named = FontFamily::Name("Segoe UI".into());
    for family in [FontFamily::Proportional, FontFamily::Monospace, named] {
        f.families.insert(family, vec!["Segoe UI".into()]);
    }
    f.families.insert(
        FontFamily::Name(BUTTON_FACE.into()),
        vec![BUTTON_FACE.into(), "Segoe UI".into()],
    );
    if let Some(bytes) = labels {
        let name = "Viewport bold";
        f.font_data
            .insert(name.into(), FontData::from_owned(bytes).into());
        f.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    if let Some(bytes) = semibold {
        let name = "Segoe UI Semibold";
        f.font_data
            .insert(name.into(), FontData::from_owned(bytes).into());
        f.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    // Hosts without the optional font still use the regular platform face.
    f.families
        .entry(FontFamily::Name("Segoe UI Semibold".into()))
        .or_insert_with(|| vec!["Segoe UI".into()]);
    if let Some(symbols) = symbols {
        let name = "Segoe UI Symbol";
        f.font_data
            .insert(name.into(), FontData::from_owned(symbols).into());
        for family in f.families.values_mut() {
            family.push(name.into());
        }
    }
    ctx.set_fonts(f);
}

pub fn fallback(ctx: &egui::Context, cjk: Vec<u8>) {
    use egui::{FontInsert, FontPriority, InsertFontFamily};
    // The browser picks this face for any weight without a CJK glyph.
    let families = [
        "Viewport bold",
        BUTTON_FACE,
        "Segoe UI Semibold",
        "Segoe UI",
    ]
    .map(|name| FontFamily::Name(name.into()))
    .into_iter()
    .chain([FontFamily::Proportional])
    .map(|family| InsertFontFamily {
        family,
        priority: FontPriority::Lowest,
    })
    .collect();
    ctx.add_font(FontInsert::new(
        "Microsoft JhengHei",
        FontData::from_owned(cjk),
        families,
    ));
}
