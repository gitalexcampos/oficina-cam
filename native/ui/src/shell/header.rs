//! Top bar. src/index.html, src/app/web-version.js and the header rules of
//! src/ui/workspace.css. The desktop shows updates where the web has the
//! version and the download, as in initSpaceMouseControls of src/app/app.js.
use super::{icons, medium, regular, rgb, svg, Hits, Ink, Select, Skin, Spot, NONE};
use crate::localization::Language;
use egui::{pos2, vec2, Color32, Rect, Stroke, Ui};
use oficina_parity::editor::preferences::Language as Locale;

pub const HEIGHT: f32 = 39.;
pub const NAMES: [&str; 10] = [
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
const LINK: Color32 = rgb(211, 237, 255);
const TOOL: Color32 = rgb(219, 229, 239);
const ACTIVE: Color32 = rgb(185, 228, 255);

pub struct Header<'a> {
    pub lang: Language,
    pub title: &'a str,
    pub settings: bool,
    pub enabled: bool,
}

/// The version released with this source, without the prefix.
pub fn version() -> &'static str {
    let package = include_str!("../../../../package.json");
    let (_, rest) = package.split_once("\"version\": \"").unwrap_or_default();
    rest.split('"').next().unwrap_or_default()
}

/// Address opened by a header link. ebookText and desktopDownload.
pub fn link(id: &str, lang: Language) -> Option<String> {
    let site = "https://www.oficinacam.com/";
    Some(match id {
        "ebook" if lang == Language::Pt => format!("{site}ebook-pt.html"),
        "ebook" => format!("{site}ebook.html"),
        "download" => {
            let page = match lang {
                Language::Pt => "pt.html",
                Language::Es => "es.html",
                _ => "",
            };
            format!("{site}{page}#downloads")
        }
        "github" => "https://github.com/gitalexcampos/oficina-cam".into(),
        _ => return None,
    })
}

impl Header<'_> {
    /// Returns the language picked in this pass.
    pub fn show(&self, ui: &mut Ui, bar: Rect, hits: &mut Hits) -> Option<usize> {
        let l = self.lang;
        let p = ui.painter().clone();
        p.rect_filled(bar, 0., rgb(48, 55, 68));
        p.hline(
            bar.x_range(),
            bar.bottom() - 0.5,
            Stroke::new(1., rgb(72, 81, 96)),
        );
        crate::workspace::mark(ui);
        let at = |x: f32, w: f32| Rect::from_min_size(pos2(x, bar.top()), vec2(w, 38.));
        let brand = Ink::new(medium(13.), rgb(236, 241, 239)).spaced(1.);
        let name = brand.line(&p, at(43., 120.), "OFICINA");
        let wide = bar.width() > 1100.;
        let muted = rgb(172, 182, 196);
        let cam = Ink::new(medium(13.), muted).spaced(1.);
        let mut left = cam.line(&p, at(name.right() + 5., 60.), "CAM").right();
        if wide {
            let kind = Ink::new(regular(10.), muted).spaced(1.);
            let area = at(left + 8., 200.);
            left = kind.line(&p, area, l.text("MANUFATURA")).right();
        }
        left += 8.;

        // Widths first. The buttons are then created from left to right, which
        // is the Tab order of the original header.
        let small = Ink::new(regular(11.), LINK);
        let version = format!("v{}", version());
        let web = cfg!(target_arch = "wasm32");
        let first = if web {
            version.as_str()
        } else {
            l.text("Atualizações")
        };
        let [book, save, help] = ["E-book", "Baixar versão desktop", "Ajuda"].map(|s| l.text(s));
        let first_width = small.width(&p, first) + 18.;
        let book_width = if wide {
            small.width(&p, book) + 39.
        } else {
            30.
        };
        let save_width = if web { small.width(&p, save) + 18. } else { 0. };
        let help_width = small.width(&p, help) + 20.;
        let mut x = bar.right() - 10. - 28. - 6. - 28. - 6. - 126. - 6. - help_width - 6.;
        if web {
            x -= save_width + 8.;
        }
        x -= book_width + 8. + first_width;
        let title = Rect::from_min_max(pos2(left, bar.top()), pos2(x - 8., bar.top() + 38.));
        if title.width() > 40. {
            let ink = Ink::new(regular(12.), rgb(210, 217, 227));
            if ink.width(&p, self.title) > title.width() {
                ink.line(&p, title, self.title);
            } else {
                ink.centred().line(&p, title, self.title);
            }
        }
        let mut next = |width: f32, height: f32, gap: f32| {
            let middle = pos2(x + width / 2., bar.top() + 19.);
            x += width + gap;
            Rect::from_center_size(middle, vec2(width, height))
        };

        let rect = next(first_width, 27., 8.);
        let tip = format!("{} · {}", l.text("Versão web"), self::version());
        let spot = Spot {
            id: "version",
            rect,
            enabled: false,
            name: if web { &tip } else { first },
            tip: if web { &tip } else { "" },
        };
        spot.add(ui, hits);
        // The version is also read, not only pressed. Keep it at full contrast.
        Skin::flat(rgb(59, 70, 84), rgb(98, 112, 128), 4.).paint(&p, rect, false, 1.);
        let ink = Ink::new(regular(11.), rgb(219, 231, 242)).centred();
        ink.line(&p, rect, first);

        let credit = Skin::flat(rgb(48, 68, 85), rgb(114, 145, 168), 4.)
            .hover(rgb(64, 94, 118), rgb(165, 213, 242));
        let rect = next(book_width, 28., if web { 8. } else { 6. });
        let tip = format!("{book} · {}", l.text("Guia de CNC e CAM para iniciantes"));
        let r = self.button("ebook", rect, &tip, &tip).add(ui, hits);
        credit.paint(&p, rect, r.hovered(), 1.);
        let icon = Rect::from_min_size(
            rect.min + vec2(if wide { 9. } else { 7. }, 6.),
            vec2(16., 16.),
        );
        for path in icons::EBOOK {
            svg::paint(&p, icon, vec2(24., 24.), path, Stroke::new(1.7, LINK), NONE);
        }
        if wide {
            small.line(&p, rect.with_min_x(rect.left() + 30.), book);
        }

        if web {
            let rect = next(save_width, 28., 6.);
            let r = self.button("download", rect, save, "").add(ui, hits);
            credit.paint(&p, rect, r.hovered(), 1.);
            small.clone().centred().line(&p, rect, save);
        }

        let rect = next(help_width, 30., 6.);
        let mut spot = self.button("help", rect, help, "");
        spot.enabled = false;
        spot.add(ui, hits);
        let fade = super::DISABLED;
        Skin::flat(rgb(41, 59, 73), rgb(130, 152, 170), 4.).paint(&p, rect, false, fade);
        small.clone().centred().faded(fade).line(&p, rect, help);

        let codes: [&str; 10] = std::array::from_fn(|i| Locale::ALL[i].code());
        let options: [(&str, &str); 10] = std::array::from_fn(|i| (codes[i], NAMES[i]));
        let choice = Select {
            spot: self.button("language", next(126., 28., 6.), l.text("Idioma"), ""),
            skin: Skin::flat(rgb(35, 53, 70), rgb(130, 152, 170), 4.)
                .hover(rgb(54, 83, 107), rgb(130, 152, 170)),
            ink: small.clone(),
            padding: 9.,
            options: &options,
            current: l as usize,
            fade: 1.,
        }
        .show(ui, hits);

        let frameless = Skin::flat(NONE, NONE, 4.).hover(rgb(64, 80, 99), rgb(130, 182, 217));
        let tip = l.text("Projeto Oficina CAM no GitHub");
        let rect = next(28., 28., 6.);
        let r = self.button("github", rect, tip, tip).add(ui, hits);
        frameless.paint(&p, rect, r.hovered(), 1.);
        let ink = if r.hovered() { ACTIVE } else { TOOL };
        let icon = Rect::from_center_size(rect.center(), vec2(20., 20.));
        svg::paint(
            &p,
            icon,
            vec2(24., 24.),
            icons::GITHUB,
            Stroke::new(0.5, ink),
            ink,
        );

        let tip = l.text("Configurações do aplicativo");
        let rect = next(28., 28., 0.);
        let mut spot = self.button("settings", rect, tip, tip);
        spot.enabled = self.enabled;
        let r = spot.add(ui, hits);
        let active = self.settings || r.hovered();
        let fade = super::fade(self.enabled);
        frameless.paint(&p, rect, active, fade);
        let ink = if active { ACTIVE } else { TOOL }.gamma_multiply(fade);
        let icon = Rect::from_center_size(rect.center(), vec2(18., 18.));
        let stroke = Stroke::new(1.7, ink);
        let gear = icon.translate(vec2(0., -0.75));
        svg::paint(&p, gear, vec2(24., 24.), icons::GEAR, stroke, NONE);
        p.circle_stroke(icon.center(), 2.4, Stroke::new(1.275, ink));
        choice
    }

    fn button<'a>(&self, id: &'a str, rect: Rect, name: &'a str, tip: &'a str) -> Spot<'a> {
        Spot {
            id,
            rect,
            enabled: true,
            name,
            tip,
        }
    }
}

#[test]
fn version_and_links_follow_the_sources() {
    let parts: Vec<_> = version().split('.').collect();
    assert!(parts.len() == 3 && parts.iter().all(|n| n.parse::<u32>().is_ok()));
    let source = include_str!("../../../../src/app/web-version.js");
    for page in [
        "ebook-pt.html",
        "ebook.html",
        "page:'pt.html'",
        "page:'es.html'",
        "'#downloads'",
    ] {
        assert!(source.contains(page), "{page}");
    }
    let html = include_str!("../../../../src/index.html");
    assert!(html.contains(&link("github", Language::Pt).unwrap()));
}
