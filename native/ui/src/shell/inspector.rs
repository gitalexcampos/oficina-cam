//! Operation panel. src/index.html, workspace.js and workspace.css.
//! Receives the values of the draft ready and returns the controls drawn.
//! The pages are in `passes` and `pages`. A field the client cannot change
//! yet stays in its place, disabled, with the value of the project.
mod page;
mod pages;
mod passes;

use super::{bold, medium, regular, rgb, Hits, Ink, Skin, Spot, NONE, TEXT};
use crate::{localization::Language, FacingEditor, RowResponse};
use egui::{pos2, vec2, Key, Rect, Role, ScrollArea, Stroke, Ui, UiBuilder};
use page::{Page, FIELD_TEXT};
use std::collections::BTreeMap;

pub const WIDTH: f32 = 360.;
const HEADING: f32 = 43.;
const TABS: f32 = 35.4;
const DARK: Skin = Skin::flat(rgb(35, 46, 50), rgb(53, 67, 71), 3.);

#[derive(Clone, Copy, Default, PartialEq)]
pub enum Tab {
    #[default]
    Strategy,
    Tool,
    Area,
    Heights,
}

impl Tab {
    const ALL: [(Self, &'static str, &'static str); 4] = [
        (Self::Strategy, "strategy", "Passadas"),
        (Self::Tool, "tool", "Ferramenta"),
        (Self::Area, "geometry", "Geometria"),
        (Self::Heights, "heights", "Alturas"),
    ];

    pub fn from_id(id: &str) -> Option<Self> {
        Self::ALL.iter().find(|t| t.1 == id).map(|t| t.0)
    }

    pub fn id(self) -> &'static str {
        Self::ALL[self as usize].1
    }
}

/// Name, number and parameters of the operation, as the project keeps them.
#[derive(Default)]
pub struct Form {
    pub name: String,
    pub number: String,
    pub values: BTreeMap<String, String>,
}

impl Form {
    fn get(&self, key: &str) -> &str {
        self.values.get(key).map_or("", String::as_str)
    }

    /// Number inputs follow the decimal separator of the original fields.
    fn number(&self, key: &str) -> String {
        decimal(self.get(key))
    }
}

fn decimal(text: &str) -> String {
    text.replace('.', ",")
}

/// Message kept in the footer while it calculates or after a refusal.
pub enum Note<'a> {
    None,
    Busy(&'a str),
    Error(&'a str),
}

pub struct Inspector<'a> {
    pub lang: Language,
    pub tab: Tab,
    pub form: &'a Form,
    /// A saved operation has a fixed strategy.
    pub editing: bool,
    /// The edit holds something to lose, so it can be discarded, not closed.
    pub touched: bool,
    pub idle: bool,
    pub running: bool,
    pub commit: bool,
    /// Lower and upper planes, in G54.
    pub limits: [f64; 2],
    /// The result on display came from this edit.
    pub calculated: bool,
    pub note: Note<'a>,
    /// Sizes of tablet.css: 44 px controls and 16 px field text.
    pub touch: bool,
}

/// Title and close button, also used by the settings panel.
pub fn heading(
    ui: &mut Ui,
    area: Rect,
    title: &str,
    close: (&str, bool),
    touch: bool,
    hits: &mut Hits,
) -> Rect {
    let p = ui.painter().with_clip_rect(area);
    p.rect_filled(area, 0., rgb(48, 56, 68));
    let height = if touch { 44. } else { HEADING };
    let bar = Rect::from_min_size(area.min, vec2(area.width(), height));
    p.rect_filled(bar, 0., rgb(67, 79, 96));
    let text = Rect::from_min_max(bar.min + vec2(12., 0.), bar.max - vec2(40., 0.));
    Ink::new(bold(13.), TEXT).line(&p, text, title);
    let rect = if touch {
        Rect::from_min_size(pos2(bar.right() - 44., bar.top()), vec2(44., 44.))
    } else {
        Rect::from_min_size(pos2(bar.right() - 37., bar.top() + 10.5), vec2(25., 22.))
    };
    let spot = Spot {
        id: "inspector-close",
        rect,
        enabled: close.1,
        name: close.0,
        tip: "",
    };
    spot.add(ui, hits);
    let ink = Ink::new(regular(22.), TEXT).centred();
    ink.faded(super::fade(close.1)).line(&p, rect, "×");
    area.with_min_y(bar.bottom())
}

impl Inspector<'_> {
    /// Returns the tab chosen with the keyboard, and the fields of the cutter
    /// with the area that shows them.
    pub fn show(
        &self,
        ui: &mut Ui,
        area: Rect,
        editor: &mut FacingEditor,
        hits: &mut Hits,
    ) -> (Option<Tab>, Option<(RowResponse, Rect)>) {
        let l = self.lang;
        let close = (
            l.text("Fechar painel de opções"),
            self.idle && !self.touched,
        );
        let title = l.text("Operação de usinagem");
        let rest = heading(ui, area, title, close, self.touch, hits);
        if self.touch {
            let rect = Rect::from_min_size(pos2(area.right() - 88., area.top()), vec2(44., 44.));
            let name = l.text("Recolher painel");
            let spot = Spot {
                id: "collapse",
                rect,
                enabled: self.idle,
                name,
                tip: "",
            };
            spot.add(ui, hits);
            let ink = Ink::new(regular(23.), rgb(185, 222, 248)).centred();
            ink.line(ui.painter(), rect, "›");
        }
        let next = self.tabs(ui, rest, hits);
        // `.operation-footer{max-height:44%}` of the work area, 45% on tablets.
        let (_, tall) = self.footer_rows(ui, area.width());
        let share = if self.short(ui) {
            0.42
        } else if self.touch {
            0.45
        } else {
            0.44
        };
        let height = tall.min((area.height() * share).max(56.));
        let foot = area.with_min_y(area.bottom() - height);
        let body = Rect::from_min_max(
            pos2(rest.left(), rest.top() + self.tab_height()),
            pos2(rest.right(), foot.top()),
        );
        let mut child = ui.new_child(UiBuilder::new().id_salt("inspector-body").max_rect(body));
        child.set_clip_rect(body.intersect(ui.clip_rect()));
        let row = ScrollArea::vertical()
            .id_salt(self.tab.id())
            .auto_shrink(false)
            .show(&mut child, |ui| self.content(ui, editor, hits))
            .inner;
        ui.painter().rect_filled(foot, 0., rgb(44, 52, 64));
        ui.painter().hline(
            foot.x_range(),
            foot.top() + 0.5,
            Stroke::new(1., rgb(91, 103, 118)),
        );
        let inner = foot.with_min_y(foot.top() + 1.);
        let mut child = ui.new_child(UiBuilder::new().id_salt("inspector-foot").max_rect(inner));
        child.set_clip_rect(inner.intersect(ui.clip_rect()));
        ScrollArea::vertical()
            .id_salt("operation-footer")
            .auto_shrink(false)
            .show(&mut child, |ui| self.footer(ui, hits));
        (next, row.map(|row| (row, body)))
    }

    fn tab_height(&self) -> f32 {
        if self.touch {
            45.
        } else {
            TABS
        }
    }

    fn tabs(&self, ui: &mut Ui, area: Rect, hits: &mut Hits) -> Option<Tab> {
        let l = self.lang;
        let p = ui.painter().with_clip_rect(area);
        p.hline(
            area.x_range(),
            area.top() + self.tab_height() - 0.5,
            Stroke::new(1., rgb(86, 97, 113)),
        );
        let (edge, size) = if self.touch { (0., 11.) } else { (7., 12.) };
        let left = if self.touch { 1. } else { edge };
        let width = (area.width() - 2. * edge - left + edge) / 4.;
        let mut next = None;
        for (i, (tab, id, key)) in Tab::ALL.into_iter().enumerate() {
            let at = area.min + vec2(left + width * i as f32, 0.);
            let rect = Rect::from_min_size(at, vec2(width, self.tab_height() - 1.));
            let on = tab == self.tab;
            let name = l.text(key);
            let spot = Spot {
                id,
                rect,
                enabled: self.idle,
                name,
                tip: "",
            };
            let r = spot.sense(ui, Role::Tab, Some(on));
            hits.push(id, &r);
            let label = rect.shrink2(vec2(3., 0.)).with_max_y(rect.bottom() - 2.);
            let mut color = TEXT;
            if on {
                color = rgb(164, 217, 255);
                p.rect_filled(rect, 0., rgb(60, 72, 89));
                let line = rect.with_min_y(rect.bottom() - 2.);
                p.rect_filled(line, 0., rgb(136, 206, 255));
            }
            Ink::new(regular(size), color)
                .lines(size * 1.2)
                .centred()
                .block(&p, label, name);
            if r.has_focus() && self.idle {
                let count = Tab::ALL.len();
                let step = ui.input(|input| {
                    if input.key_pressed(Key::Home) {
                        Some(0)
                    } else if input.key_pressed(Key::End) {
                        Some(count - 1)
                    } else if input.key_pressed(Key::ArrowLeft) {
                        Some((i + count - 1) % count)
                    } else if input.key_pressed(Key::ArrowRight) {
                        Some((i + 1) % count)
                    } else {
                        None
                    }
                });
                next = step.map(|i| Tab::ALL[i].0).or(next);
            }
        }
        next
    }

    fn content(
        &self,
        ui: &mut Ui,
        editor: &mut FacingEditor,
        hits: &mut Hits,
    ) -> Option<RowResponse> {
        let mut page = Page::new(ui, hits, self.lang, self.touch);
        match self.tab {
            Tab::Strategy => self.strategy(&mut page),
            Tab::Tool => return Some(self.cutter(&mut page, editor)),
            Tab::Area => self.area(&mut page),
            Tab::Heights => self.heights(&mut page),
        }
        None
    }

    /// `.touch-short`: a low window puts the commands above the fields.
    fn short(&self, ui: &Ui) -> bool {
        self.touch && ui.ctx().content_rect().height() < 530.
    }

    /// Height of the labels and of the whole footer.
    fn footer_rows(&self, ui: &Ui, width: f32) -> (f32, f32) {
        let p = ui.painter();
        let ink = small();
        let wide = width - if self.touch { 17. } else { 21. };
        let name = ink.height(
            p,
            self.lang.text("Nome da operação"),
            wide - 89. + super::SLACK,
        );
        let number = ink.height(p, self.lang.text("Ferramenta nº"), 82. + super::SLACK);
        let labels = name.max(number);
        let mut total = if self.touch { 231.6 } else { 193.6 } + labels;
        if self.running || self.touched || self.editing {
            total += 34.;
        }
        if self.calculated {
            total += 36.8;
        }
        (labels, total)
    }

    fn footer(&self, ui: &mut Ui, hits: &mut Hits) {
        let l = self.lang;
        let area = ui.max_rect();
        let (labels, total) = self.footer_rows(ui, area.width());
        let p = ui.painter().clone();
        let touch = self.touch;
        let at = area.min + vec2(if touch { 8. } else { 10. }, if touch { -2. } else { -1. });
        let wide = area.width() - if touch { 16. } else { 21. };
        // Title, label, field and button positions of each stylesheet.
        let (top, field_y, tall, coolant, commands) = if touch {
            (6., 24., 44., 79., 142.)
        } else {
            (8., 28., 28., 67., 114.)
        };
        let rect =
            |x: f32, y: f32, w: f32, h: f32| Rect::from_min_size(at + vec2(x, y), vec2(w, h));
        ui.expand_to_include_rect(Rect::from_min_size(area.min, vec2(1., total - 1.)));
        let button = if touch { 44. } else { 32. };
        let short = self.short(ui);
        let mut at = at;
        if short {
            let first = rect(0., 5., wide, button);
            at.y += self.commands(ui, first, hits) + 2.;
        }
        let rect =
            |x: f32, y: f32, w: f32, h: f32| Rect::from_min_size(at + vec2(x, y), vec2(w, h));
        let title = if self.editing {
            "Editando operação da sequência"
        } else {
            "Operação atual · nova"
        };
        let ink = Ink::new(medium(11.), rgb(177, 213, 239));
        ink.line(&p, rect(0., top + 2., wide, 15.), l.text(title));
        // Name, number and coolant wait for commands of the client.
        let fields = [
            (
                "operation-name",
                "Nome da operação",
                0.,
                wide - 89.,
                &self.form.name,
            ),
            (
                "tool-number",
                "Ferramenta nº",
                wide - 82.,
                82.,
                &self.form.number,
            ),
        ];
        for (id, key, x, w, value) in fields {
            let name = l.text(key);
            let high = small().height(&p, name, w + super::SLACK);
            small().block(&p, rect(x, field_y - 2., w, high), name);
            let field = rect(x, field_y + labels, w, tall);
            page::entry(ui, hits, id, field, name, value);
            let size = if touch { 16. } else { 12. };
            let ink = Ink::new(regular(size), FIELD_TEXT);
            let text = field.shrink2(vec2(if touch { 9. } else { 7. }, 0.));
            if value.is_empty() && id == "operation-name" {
                let hint = Ink::new(regular(size), rgb(117, 117, 117));
                hint.line(&p, text, l.text("Ex.: Acabamento final"));
            } else {
                ink.faded(page::WAITING).line(&p, text, value);
            }
        }
        let y = coolant + labels;
        let name = l.text("Refrigeração");
        let middle = y + tall / 2. - 7.;
        let width = small().line(&p, rect(0., middle, 150., 14.), name).width();
        let field = rect(width + 8., y, wide - width - 8., tall);
        let text = format!("○ {}", l.text("Desligada"));
        let spot = Spot {
            id: "operation-coolant",
            rect: field,
            enabled: false,
            name,
            tip: "",
        };
        spot.add(ui, hits);
        let skin = Skin::flat(rgb(16, 24, 27), rgb(52, 66, 70), 4.);
        skin.paint(&p, field, false, page::WAITING);
        let ink = Ink::new(regular(12.), rgb(226, 232, 231)).faded(page::WAITING);
        ink.line(&p, field.shrink2(vec2(11., 0.)), &text);
        super::chevron(&p, field, ink.color);
        if short {
            self.notes(&p, rect(0., coolant + labels + tall + 6., wide, button));
        } else {
            let first = rect(0., commands + labels, wide, button);
            let below = self.commands(ui, first, hits);
            self.notes(&p, first.translate(vec2(0., below)));
        }
    }

    // Order of the page: calculate, save, cancel and discard, in two columns.
    /// Returns the height the buttons took.
    fn commands(&self, ui: &mut Ui, first: Rect, hits: &mut Hits) -> f32 {
        let l = self.lang;
        let width = (first.width() - 6.) / 2.;
        let cell = |column: usize, y: f32, height: f32| {
            let at = first.min + vec2((width + 6.) * column as f32, y);
            Rect::from_min_size(at, vec2(width, height))
        };
        let calculate = if self.running {
            "Calculando…"
        } else {
            "Calcular percurso →"
        };
        let save = if self.editing {
            "✓ Atualizar operação"
        } else {
            "+ Adicionar operação"
        };
        let blue = Skin::flat(rgb(128, 197, 244), NONE, 3.);
        let ink = Ink::new(bold(12.), rgb(20, 45, 64));
        let high = first.height();
        let rect = cell(0, 0., high);
        push(
            ui,
            hits,
            ("calculate", rect, self.idle),
            l.text(calculate),
            blue,
            ink,
        );
        let add = Skin::flat(rgb(61, 89, 112), rgb(117, 178, 220), 3.);
        let ink = Ink::new(regular(12.), rgb(212, 238, 255));
        let rect = cell(1, 0., high);
        push(
            ui,
            hits,
            ("commit", rect, self.commit),
            l.text(save),
            add,
            ink,
        );
        let mut column = 0;
        let ink = Ink::new(regular(12.), TEXT);
        if self.running {
            let skin = Skin::flat(DARK.fill, rgb(155, 124, 85), 3.);
            let rect = cell(0, high + 6., 28.);
            let text = l.text("Cancelar cálculo");
            push(ui, hits, ("cancel", rect, true), text, skin, ink.clone());
            column = 1;
        }
        let discard = self.touched || self.editing;
        if discard {
            let rect = cell(column, high + 6., 28.);
            let text = l.text("Descartar edição");
            push(ui, hits, ("discard", rect, self.idle), text, DARK, ink);
        }
        high + if discard || self.running { 40. } else { 6. }
    }

    // The message and the cutting range, after the buttons or the fields.
    fn notes(&self, p: &egui::Painter, first: Rect) {
        let l = self.lang;
        let note = Rect::from_min_size(first.min, vec2(first.width(), 33.6));
        let ink = |color| Ink::new(regular(12.), color).lines(16.8);
        match self.note {
            Note::None => {}
            Note::Busy(text) => lead(p, note, &ink(rgb(242, 215, 151)), text),
            Note::Error(text) => lead(p, note, &ink(rgb(255, 213, 196)), text),
        }
        if self.calculated {
            let rect =
                Rect::from_min_size(note.left_bottom() + vec2(0., 6.), vec2(note.width(), 30.8));
            let skin = Skin::flat(rgb(28, 44, 50), rgb(69, 97, 106), 5.);
            skin.paint(p, rect, false, 1.);
            let [low, high] = self.limits;
            let text = l.text("Faixa de corte · G54 Z");
            let text = format!("{text}{low:.3} → Z{high:.3} mm");
            let ink = Ink::new(regular(12.), rgb(197, 226, 232));
            ink.line(p, rect.shrink2(vec2(7., 0.)), &text);
        }
    }
}

fn small() -> Ink {
    Ink::new(regular(11.), rgb(164, 177, 180)).lines(14.)
}

/// Text from the top of the box, at most three lines.
fn lead(p: &egui::Painter, rect: Rect, ink: &Ink, text: &str) {
    let high = ink.height(p, text, rect.width() + super::SLACK).min(50.4);
    let rect = rect.with_max_y(rect.top() + high);
    ink.block(&p.with_clip_rect(rect.expand(2.)), rect, text);
}

fn push(
    ui: &mut Ui,
    hits: &mut Hits,
    (id, rect, enabled): (&str, Rect, bool),
    text: &str,
    skin: Skin,
    ink: Ink,
) {
    let spot = Spot {
        id,
        rect,
        enabled,
        name: text,
        tip: "",
    };
    let r = spot.add(ui, hits);
    let fade = super::fade(enabled);
    skin.paint(ui.painter(), rect, r.hovered(), fade);
    let inner = rect.shrink2(vec2(5., 0.));
    ink.centred().faded(fade).block(ui.painter(), inner, text);
}
