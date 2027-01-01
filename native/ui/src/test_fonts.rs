//! Font setup for geometry and event tests built without egui's bundled fonts.
use egui::{Context, FontData, FontDefinitions, FontFamily};

pub(crate) fn windows_ui_fonts(ctx: &Context, extra: &[(&str, &[&str])]) {
    let dir = std::path::PathBuf::from(std::env::var_os("WINDIR").expect("Windows directory"))
        .join("Fonts");
    let mut fonts = FontDefinitions::default();
    let mut register = |family: FontFamily, files: &[&str]| {
        let names = files
            .iter()
            .map(|&file| {
                let name = file.to_owned();
                fonts.font_data.entry(name.clone()).or_insert_with(|| {
                    let path = dir.join(file).with_extension("ttf");
                    let bytes = std::fs::read(&path).unwrap_or_else(|err| {
                        panic!("Windows test font {}: {err}", path.display())
                    });
                    FontData::from_owned(bytes).into()
                });
                name
            })
            .collect();
        fonts.families.insert(family, names);
    };

    let body = ["segoeui", "seguisym"];
    register(FontFamily::Proportional, &body);
    register(FontFamily::Name("Segoe UI".into()), &body);
    for &(name, files) in extra {
        register(FontFamily::Name(name.into()), files);
    }
    ctx.set_fonts(fonts);
}
