//! Project tabs. src/projects/project-tabs.js and project-tabs.css.
use super::{regular, rgb, Hits, Ink, Skin, Spot, NONE};
use crate::localization::Language;
use egui::{
    pos2, scroll_area::ScrollBarVisibility, vec2, Key, Rect, Role, ScrollArea, Stroke, Ui,
    UiBuilder,
};

pub const HEIGHT: f32 = 32.;

pub struct Tab {
    pub number: u64,
    pub title: String,
    pub dirty: bool,
}

pub struct Tabs<'a> {
    pub lang: Language,
    pub tabs: &'a [Tab],
    pub current: u64,
    pub enabled: bool,
    /// 44 px bar of tablet.css, with the version before the projects.
    pub touch: bool,
}

impl Tabs<'_> {
    /// Hits are `tab-N`, `close-tab` on the current tab, `close-tab-N` on the
    /// others and `new-tab`. Returns the tab chosen with the keyboard.
    pub fn show(&self, ui: &mut Ui, bar: Rect, hits: &mut Hits) -> Option<u64> {
        let p = ui.painter();
        p.rect_filled(bar, 0., rgb(38, 46, 56));
        p.hline(
            bar.x_range(),
            bar.bottom() - 0.5,
            Stroke::new(1., rgb(82, 97, 116)),
        );
        let name = Ink::new(regular(12.), rgb(240, 246, 252));
        let widths: Vec<f32> = self
            .tabs
            .iter()
            .map(|tab| {
                let dot = if tab.dirty { 5.44 } else { 0. };
                (name.width(p, self.title(tab)) + dot + 52.64).clamp(112., 240.)
            })
            .collect();
        let widths: Vec<f32> = if self.touch {
            widths.iter().map(|w| w + 18.4).collect()
        } else {
            widths
        };
        let tall = if self.touch { 43. } else { 31. };
        let mut left = 8.;
        if self.touch {
            left += self.version(ui, bar, hits) + 10.;
        }
        let total: f32 = widths.iter().sum::<f32>() + 3. * (widths.len() - 1) as f32;
        // The + button stays visible. Only the list scrolls.
        let plus_width = if self.touch { 44. } else { 30. };
        let room = (bar.width() - left - 8. - plus_width - 4.).min(total);
        let list = Rect::from_min_size(bar.min + vec2(left, 0.), vec2(room, tall));
        let mut child = ui.new_child(UiBuilder::new().id_salt("project-tabs").max_rect(list));
        let choice = ScrollArea::horizontal()
            .scroll_bar_visibility(ScrollBarVisibility::AlwaysHidden)
            .show(&mut child, |ui| {
                let (area, _) = ui.allocate_exact_size(vec2(total, tall), egui::Sense::hover());
                let mut x = area.left();
                let mut choice = None;
                for (i, (tab, width)) in self.tabs.iter().zip(widths).enumerate() {
                    let rect = Rect::from_min_size(pos2(x, area.top()), vec2(width, tall));
                    x += width + 3.;
                    choice = self.tab(ui, rect, i, tab, hits).or(choice);
                }
                choice
            })
            .inner;
        let rect = Rect::from_min_size(pos2(list.right() + 4., bar.top()), vec2(plus_width, tall));
        let new = self.lang.text("Novo projeto");
        let r = self.spot("new-tab", rect, new).add(ui, hits);
        let p = ui.painter();
        Skin::flat(NONE, NONE, 3.)
            .hover(rgb(83, 103, 127), NONE)
            .paint(p, rect, r.hovered(), 1.);
        let plus = Ink::new(regular(20.), rgb(188, 217, 237)).centred();
        plus.faded(super::fade(self.enabled)).line(p, rect, "+");
        choice
    }

    /// `#web-version` of the tablet bar. Returns its width.
    fn version(&self, ui: &mut Ui, bar: Rect, hits: &mut Hits) -> f32 {
        let text = format!("v{}", super::header::version());
        let ink = Ink::new(super::medium(12.), rgb(167, 214, 250)).centred();
        let width = ink.width(ui.painter(), &text) + 21.;
        let rect = Rect::from_min_size(bar.min + vec2(8., 0.5), vec2(width, 42.));
        let tip = format!(
            "{} · {}",
            self.lang.text("Versão web"),
            super::header::version()
        );
        let spot = Spot {
            id: "version",
            rect,
            enabled: false,
            name: &tip,
            tip: &tip,
        };
        spot.add(ui, hits);
        let p = ui.painter();
        ink.line(p, rect, &text);
        p.vline(
            rect.right() - 0.5,
            rect.y_range(),
            Stroke::new(1., rgb(72, 86, 105)),
        );
        width
    }

    fn title<'a>(&self, tab: &'a Tab) -> &'a str {
        if tab.title.is_empty() {
            self.lang.unnamed_project()
        } else {
            &tab.title
        }
    }

    fn spot<'a>(&self, id: &'a str, rect: Rect, name: &'a str) -> Spot<'a> {
        Spot {
            id,
            rect,
            enabled: self.enabled,
            name,
            tip: name,
        }
    }

    fn tab(
        &self,
        ui: &mut Ui,
        rect: Rect,
        index: usize,
        tab: &Tab,
        hits: &mut Hits,
    ) -> Option<u64> {
        let l = self.lang;
        let active = tab.number == self.current;
        let title = self.title(tab);
        let p = ui.painter().clone();
        let (fill, line, ink) = if active {
            (rgb(65, 78, 96), rgb(97, 120, 145), rgb(240, 246, 252))
        } else {
            (rgb(48, 57, 71), NONE, rgb(174, 189, 205))
        };
        let round = egui::CornerRadius {
            nw: 5,
            ne: 5,
            sw: 0,
            se: 0,
        };
        p.rect(
            rect,
            round,
            fill,
            Stroke::new(1., line),
            egui::StrokeKind::Inside,
        );
        if active {
            let top = Rect::from_min_size(rect.min + vec2(2., 0.), vec2(rect.width() - 4., 2.));
            p.rect_filled(top, 1., rgb(135, 203, 244));
            p.hline(
                rect.x_range().shrink(1.),
                rect.bottom() - 0.5,
                Stroke::new(1., fill),
            );
        }
        let cross = if self.touch { 45. } else { 26.64 };
        let close = Rect::from_min_max(pos2(rect.right() - cross, rect.top() + 2.), rect.max);
        let select = Rect::from_min_max(
            pos2(rect.left() + 1., rect.top() + 2.),
            pos2(close.left(), rect.bottom()),
        );
        let tip = if tab.dirty {
            format!("{title} · {}", l.text("Alterações não salvas"))
        } else {
            title.to_owned()
        };
        let id = format!("tab-{}", tab.number);
        let r = self
            .spot(&id, select, &tip)
            .sense(ui, Role::Tab, Some(active));
        hits.push(&id, &r);
        let mut text = select.shrink2(vec2(9., 0.));
        if tab.dirty {
            text.max.x -= 12.45;
        }
        let end = Ink::new(regular(12.), ink).line(&p, text, title).right();
        if tab.dirty {
            let dot =
                Rect::from_min_max(pos2(end + 7., text.top()), pos2(end + 20., text.bottom()));
            Ink::new(regular(9.), rgb(243, 203, 119)).line(&p, dot, "●");
        }
        let id = if active {
            "close-tab".to_owned()
        } else {
            format!("close-tab-{}", tab.number)
        };
        let r_close = self
            .spot(&id, close, l.text("Fechar projeto"))
            .add(ui, hits);
        Skin::flat(NONE, NONE, 3.)
            .hover(rgb(83, 103, 127), NONE)
            .paint(&p, close, r_close.hovered(), 1.);
        Ink::new(regular(17.), ink).centred().line(&p, close, "×");
        if !(r.has_focus() && self.enabled) {
            return None;
        }
        let count = self.tabs.len();
        let next = ui.input(|i| {
            if i.key_pressed(Key::Home) {
                Some(0)
            } else if i.key_pressed(Key::End) {
                Some(count - 1)
            } else if i.key_pressed(Key::ArrowLeft) {
                Some((index + count - 1) % count)
            } else if i.key_pressed(Key::ArrowRight) {
                Some((index + 1) % count)
            } else {
                None
            }
        });
        next.map(|i| self.tabs[i].number)
    }
}
