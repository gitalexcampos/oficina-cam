//! Navigator. src/ui/workspace.js, configuration-tree.js, operation-state.js
//! and draft-tree.js. Receives the rows ready and returns the controls drawn.
use super::{bold, medium, regular, rgb, Hits, Ink, Skin, Spot, NONE, TEXT};
use crate::localization::Language;
use egui::{pos2, vec2, Color32, Painter, Rect, Role, ScrollArea, Shape, Stroke, Ui, UiBuilder};

mod touch;

pub const WIDTH: f32 = 260.;
const HEADING: f32 = 37.;
const FOOTER: f32 = 64.;
/// `#configuration-tree button:disabled` and the program list.
const PALE: f32 = 0.64;
const LINE: Color32 = rgb(83, 105, 125);
const LIST: Color32 = rgb(86, 98, 116);
const LINK: Skin = Skin::flat(NONE, NONE, 3.).hover(rgb(64, 82, 104), NONE);
const SUMMARY: Skin = Skin::flat(NONE, NONE, 3.).hover(rgb(64, 76, 92), NONE);

pub struct Row {
    pub id: u64,
    pub title: String,
    pub detail: String,
    /// None while the host does not have the time of this result.
    pub time: Option<String>,
    /// Key of operation-state.js.
    pub state: &'static str,
    pub selected: bool,
    pub highlighted: bool,
}

pub struct Tree<'a> {
    pub lang: Language,
    pub project: &'a str,
    pub units: &'a str,
    pub processor: &'a str,
    pub model: &'a str,
    pub enabled: bool,
    /// The model link only fits the view, so it also works with a panel open.
    pub idle: bool,
    pub rows: &'a [Row],
    /// A new operation with changes, still out of the sequence.
    pub draft: bool,
    pub footer: &'a str,
    /// File commands that work now. The tablet keeps them in the drawer.
    pub files: &'a [&'a str],
}

/// What the operator folded, and the card last brought into view.
#[derive(Default)]
pub struct Folds {
    project: bool,
    models: bool,
    operations: bool,
    more: bool,
    shown: Option<u64>,
}

/// Symbol, text and colour of each state.
fn badge(state: &str) -> (&'static str, &'static str, Color32) {
    let pending = rgb(255, 206, 137);
    match state {
        "ready" => ("✓", "Calculada", rgb(146, 220, 191)),
        "calculating" => ("◷", "Calculando…", rgb(148, 217, 255)),
        "dirty" => ("✎", "Alterada", pending),
        "stale" => ("↻", "Desatualizada", pending),
        _ => ("○", "Falta calcular", pending),
    }
}

/// Marker of a `details` element.
fn marker(p: &Painter, x: f32, y: f32, closed: bool) {
    let points = if closed {
        [vec2(-3., -4.), vec2(4., 0.), vec2(-3., 4.)]
    } else {
        [vec2(-4., -3.), vec2(4., -3.), vec2(0., 4.)]
    };
    let points = points.map(|d| pos2(x, y) + d).to_vec();
    p.add(Shape::convex_polygon(points, TEXT, Stroke::NONE));
}

fn dashed(p: &Painter, rect: Rect, stroke: Stroke, dash: f32) {
    let rect = rect.shrink(stroke.width / 2.);
    let points = [
        rect.left_top(),
        rect.right_top(),
        rect.right_bottom(),
        rect.left_bottom(),
        rect.left_top(),
    ];
    p.extend(Shape::dashed_line(&points, stroke, dash, dash));
}

impl Tree<'_> {
    pub fn show(&self, ui: &mut Ui, area: Rect, folds: &mut Folds, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().with_clip_rect(area);
        p.rect_filled(area, 0., rgb(48, 54, 64));
        p.vline(
            area.right() - 0.5,
            area.y_range(),
            Stroke::new(1., rgb(81, 89, 102)),
        );
        let inner = area.with_max_x(area.right() - 1.);
        let bar = Rect::from_min_size(inner.min, vec2(inner.width(), HEADING));
        p.rect_filled(bar, 0., rgb(60, 70, 84));
        p.hline(
            bar.x_range(),
            bar.bottom() - 0.5,
            Stroke::new(1., rgb(90, 99, 112)),
        );
        let text = bar.shrink2(vec2(12., 0.));
        Ink::new(bold(12.), TEXT)
            .spaced(1.)
            .line(&p, text, l.text("NAVEGADOR"));
        let units = Ink::new(regular(11.), rgb(185, 199, 214)).spaced(1.);
        let width = units.width(&p, self.units);
        units.line(&p, text.with_min_x(text.right() - width), self.units);
        let foot = inner.with_min_y(inner.bottom() - FOOTER);
        let list = Rect::from_min_max(bar.left_bottom(), foot.right_top());
        let mut child = ui.new_child(UiBuilder::new().id_salt("tree-scroll").max_rect(list));
        child.set_clip_rect(list);
        ScrollArea::vertical()
            .id_salt("tree-list")
            .auto_shrink(false)
            .show(&mut child, |ui| self.list(ui, folds, hits));
        p.rect_filled(foot, 0., rgb(44, 50, 59));
        p.hline(
            foot.x_range(),
            foot.top() + 0.5,
            Stroke::new(1., rgb(80, 89, 102)),
        );
        let note = Ink::new(regular(11.), rgb(158, 174, 190)).lines(16.5);
        let at = foot.left_top() + vec2(10., 21.);
        let height = note.height(&p, self.footer, 239.);
        note.block(&p, Rect::from_min_size(at, vec2(239., height)), self.footer);
    }

    fn list(&self, ui: &mut Ui, folds: &mut Folds, hits: &mut Hits) {
        let l = self.lang;
        let origin = ui.max_rect().min;
        let p = ui.painter().clone();
        let at =
            |x: f32, y: f32, w: f32, h: f32| Rect::from_min_size(origin + vec2(x, y), vec2(w, h));
        let end = |ui: &mut Ui, y: f32| {
            ui.expand_to_include_rect(at(0., 0., 1., y));
        };
        // Project.
        let head = at(7., 13., 245., 31.);
        let skin = Skin::flat(rgb(58, 69, 84), NONE, 3.).hover(rgb(64, 76, 92), NONE);
        let r = self.spot("tree-project", head, self.project).add(ui, hits);
        skin.paint(&p, head, r.hovered(), 1.);
        folds.project ^= r.clicked();
        marker(&p, head.left() + 8., head.center().y, folds.project);
        let ink = Ink::new(medium(12.), TEXT);
        ink.line(&p, head.with_min_x(head.left() + 18.), "▣");
        ink.line(
            &p,
            Rect::from_min_max(head.min + vec2(37.6, 0.), head.max - vec2(4., 0.)),
            self.project,
        );
        if folds.project {
            return end(ui, 54.);
        }
        // Units of the project, still read only.
        Ink::new(regular(12.), rgb(204, 218, 232)).line(
            &p,
            at(17., 52., 160., 28.),
            l.text("Unidades do projeto"),
        );
        let unit = at(183., 52., 64., 28.);
        let spot = Spot {
            enabled: false,
            ..self.spot("project-unit", unit, l.text("Unidades do projeto"))
        };
        spot.add(ui, hits);
        Skin::flat(rgb(36, 53, 69), rgb(83, 112, 138), 4.).paint(&p, unit, false, 0.35);
        let blue = rgb(185, 228, 255);
        let ink = Ink::new(regular(12.), blue).faded(0.35);
        ink.line(&p, unit.shrink2(vec2(12., 0.)), self.units);
        super::chevron(&p, unit, ink.color);
        // Setups. The client holds one, so the commands wait for T5.
        Ink::new(bold(11.), rgb(196, 210, 224)).spaced(0.2).line(
            &p,
            at(19., 89., 131., 26.),
            l.text("Configurações"),
        );
        let text = format!("{}…", l.text("Importar"));
        let ink = Ink::new(regular(11.), rgb(198, 230, 254)).centred();
        let width = ink.width(&p, &text) + 14.;
        let button = at(219. - width, 89.2, width, 25.8);
        let spot = Spot {
            enabled: false,
            tip: l.text("Importar configurações de outro projeto"),
            ..self.spot("configuration-import", button, &text)
        };
        spot.add(ui, hits);
        Skin::flat(rgb(53, 70, 88), rgb(83, 110, 133), 3.).paint(&p, button, false, PALE);
        ink.faded(PALE).line(&p, button, &text);
        let button = at(224., 89., 28., 26.);
        let name = l.text("Nova configuração");
        let spot = Spot {
            enabled: false,
            tip: name,
            ..self.spot("configuration-new", button, name)
        };
        spot.add(ui, hits);
        Skin::flat(rgb(57, 78, 98), rgb(88, 117, 141), 3.).paint(&p, button, false, PALE);
        Ink::new(regular(18.), blue)
            .centred()
            .faded(PALE)
            .line(&p, button, "+");
        self.setup(ui, at(19., 119., 233., 32.2), hits);
        // Contents of the active setup.
        let top = 154.2;
        let x = 31.;
        let wide = 221.;
        let dim = Ink::new(regular(12.), rgb(188, 198, 210));
        let text = at(x + 4., top, wide - 8., 27.);
        dim.line(&p, text, "▧");
        dim.line(&p, text.with_min_x(text.left() + 19.9), self.processor);
        let mut y = top + 30.;
        let head = at(x, y, wide, 31.);
        self.summary(ui, "tree-models", head, "◈", "Modelos", folds, hits);
        y += 31.;
        if !folds.models {
            let link = at(x, y, wide, 33.);
            let tip = self.model;
            self.link(
                ui, "model", link, "◈", 30., self.model, self.idle, tip, hits,
            );
            let add = at(x, y + 37., wide, 32.);
            let name = l.text("Adicionar modelos");
            let spot = Spot {
                enabled: false,
                ..self.spot("asm-add", add, name)
            };
            spot.add(ui, hits);
            dashed(
                &p,
                add,
                Stroke::new(1., rgb(83, 107, 128).gamma_multiply(0.35)),
                3.,
            );
            let ink = Ink::new(regular(12.), rgb(142, 214, 255)).faded(0.35);
            ink.line(&p, add.with_min_x(add.left() + 18.), "＋");
            ink.line(&p, add.with_min_x(add.left() + 33.3), name);
            y += 78.;
        } else {
            y += 3.;
        }
        for (id, icon, label, left) in [
            ("tree-setup", "▧", "Bloco e orientação", 37.),
            ("tree-origin", "⊙", "Origem G54", 39.),
            ("tree-fixtures", "▣", "Fixadores", 31.),
        ] {
            let link = at(x, y, wide, 33.);
            self.link(ui, id, link, icon, left, l.text(label), false, "", hits);
            y += 33.;
        }
        y += 3.;
        let head = at(x, y, wide, 31.);
        self.summary(ui, "tree-operations", head, "≋", "Operações", folds, hits);
        let count = self.rows.len().to_string();
        let ink = Ink::new(regular(11.), TEXT).centred();
        let width = ink.width(&p, &count) + 12.;
        let tag = Rect::from_min_size(
            pos2(head.right() - 4. - width, head.top() + 7.),
            vec2(width, 17.),
        );
        Skin::flat(NONE, rgb(92, 106, 123), 4.).paint(&p, tag, false, 1.);
        ink.line(&p, tag, &count);
        y += 31.;
        if !folds.operations {
            y = self.operations(ui, &at, y, folds, hits);
        }
        let side = origin.x + 24.5;
        p.vline(side, origin.y + top..=origin.y + y, Stroke::new(1., LINE));
        end(ui, y + 17.);
    }

    /// The active setup: name, work offset and number of operations.
    fn setup(&self, ui: &mut Ui, row: Rect, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().clone();
        let name = l.text("Configuração 1");
        Skin::flat(rgb(52, 79, 103), rgb(96, 151, 189), 4.).paint(&p, row, false, 1.);
        let accent = Rect::from_min_size(row.min + vec2(1., 1.), vec2(3., row.height() - 2.));
        p.rect_filled(accent, 2., rgb(139, 212, 255));
        let count = self.rows.len().to_string();
        let tip = format!(
            "{name} · {} · {} {count}",
            l.text("Ativa"),
            l.text("Operações")
        );
        let select = row.shrink(1.).with_max_x(row.right() - 29.);
        let spot = Spot {
            tip: &tip,
            ..self.spot("configuration", select, &tip)
        };
        spot.add(ui, hits);
        let mark = Ink::new(regular(12.), rgb(156, 196, 221));
        mark.line(&p, row.with_min_x(row.left() + 8.), "▾");
        let label = Rect::from_min_max(row.min + vec2(24., 0.), row.min + vec2(153., 32.2));
        Ink::new(medium(12.), rgb(228, 244, 255)).line(&p, label, name);
        let offset = Ink::new(medium(10.), rgb(171, 219, 252));
        offset.line(&p, row.with_min_x(row.left() + 158.9), "G54");
        let tag = Rect::from_min_size(row.min + vec2(183., 8.6), vec2(18., 15.));
        p.rect_filled(tag, 4., rgb(35, 51, 67));
        Ink::new(medium(10.), rgb(189, 210, 226))
            .centred()
            .line(&p, tag, &count);
        let more = Rect::from_min_size(row.min + vec2(204., 3.1), vec2(28., 26.));
        let tip = format!("{} · {name}", l.text("Ações da configuração"));
        let spot = Spot {
            enabled: false,
            tip: &tip,
            ..self.spot("configuration-more", more, &tip)
        };
        spot.add(ui, hits);
        Ink::new(regular(17.), rgb(207, 231, 250))
            .centred()
            .faded(PALE)
            .line(&p, more, "⋯");
    }

    #[allow(clippy::too_many_arguments)]
    fn summary(
        &self,
        ui: &mut Ui,
        id: &str,
        rect: Rect,
        icon: &str,
        label: &'static str,
        folds: &mut Folds,
        hits: &mut Hits,
    ) {
        let label = self.lang.text(label);
        let closed = if id == "tree-models" {
            &mut folds.models
        } else {
            &mut folds.operations
        };
        let r = self.spot(id, rect, label).add(ui, hits);
        let p = ui.painter();
        SUMMARY.paint(p, rect, r.hovered(), 1.);
        *closed ^= r.clicked();
        marker(p, rect.left() + 8., rect.center().y, *closed);
        let ink = Ink::new(regular(12.), TEXT);
        let place = rect.with_min_x(rect.left() + 18.);
        if icon == "≋" {
            waves(p, place, TEXT);
        } else {
            ink.line(p, place, icon);
        }
        ink.line(p, rect.with_min_x(rect.left() + 36.), label);
    }

    #[allow(clippy::too_many_arguments)]
    fn link(
        &self,
        ui: &mut Ui,
        id: &str,
        rect: Rect,
        icon: &str,
        left: f32,
        label: &str,
        enabled: bool,
        tip: &str,
        hits: &mut Hits,
    ) {
        let spot = Spot {
            enabled,
            tip,
            ..self.spot(id, rect, label)
        };
        let r = spot.add(ui, hits);
        let p = ui.painter();
        LINK.paint(p, rect, enabled && r.hovered(), 1.);
        let ink = Ink::new(regular(12.), TEXT).faded(super::fade(enabled));
        ink.line(p, rect.with_min_x(rect.left() + 18.), icon);
        let text = Rect::from_min_max(rect.min + vec2(left, 0.), rect.max - vec2(6., 0.));
        ink.line(p, text, label);
    }

    fn operations(
        &self,
        ui: &mut Ui,
        at: &impl Fn(f32, f32, f32, f32) -> Rect,
        mut y: f32,
        folds: &mut Folds,
        hits: &mut Hits,
    ) -> f32 {
        let l = self.lang;
        let p = ui.painter().clone();
        if self.rows.is_empty() && !self.draft {
            let text = l.text("Sua sequência aparecerá aqui, na ordem de execução.");
            let ink = Ink::new(regular(11.), rgb(172, 182, 196)).lines(17.6);
            let height = ink.height(&p, text, 209.);
            ink.block(&p, at(37., y + 8., 209., height), text);
            y += 20. + height;
        }
        let first = y;
        y += 4.;
        let chosen = self.rows.iter().find(|r| r.highlighted).map(|r| r.id);
        for (index, row) in self.rows.iter().enumerate() {
            let card = self.card(ui, at(45., y, 207., 0.), index, row, hits);
            if row.highlighted && folds.shown != chosen {
                ui.scroll_to_rect(card, None);
            }
            y += card.height() + 3.;
        }
        folds.shown = chosen;
        y = if self.rows.is_empty() {
            first + 8.
        } else {
            y + 1.
        };
        p.vline(
            at(36.5, 0., 0., 0.).left(),
            at(0., first, 0., 0.).top()..=at(0., y, 0., 0.).top(),
            Stroke::new(1., LIST),
        );
        if self.draft {
            y = self.pending(ui, at, y + 4., folds, hits);
        } else {
            folds.more = false;
        }
        y += 12.;
        p.hline(
            at(31., 0., 221., 0.).x_range(),
            at(0., y, 0., 0.).top() + 0.5,
            Stroke::new(1., rgb(91, 104, 119)),
        );
        y += 11.;
        if self.rows.is_empty() {
            return y;
        }
        // The page hides it with everything calculated. The F3 runs need it.
        let name = l.text("Recalcular operações");
        let button = at(31., y, 221., 35.);
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot("recalc", button, name)
        };
        let r = spot.add(ui, hits);
        let fade = super::fade(self.enabled);
        let edge = rgb(123, 173, 205);
        Skin::flat(rgb(53, 82, 105), edge, 4.)
            .hover(rgb(64, 98, 125), edge)
            .paint(&p, button, self.enabled && r.hovered(), fade);
        Ink::new(regular(12.), rgb(226, 243, 255))
            .centred()
            .faded(fade)
            .line(&p, button, name);
        y + 41.
    }

    /// One operation of the sequence. Returns the whole card.
    fn card(&self, ui: &mut Ui, start: Rect, index: usize, row: &Row, hits: &mut Hits) -> Rect {
        let l = self.lang;
        let p = ui.painter().clone();
        let id = row.id;
        let (symbol, state, color) = badge(row.state);
        let detail = Ink::new(regular(11.), rgb(167, 184, 203)).lines(15.4);
        let high = detail.height(&p, &row.detail, 170. + super::SLACK);
        let body = 9. + 17.4 + 3. + high + 3. + 16.9 + 3. + 15.4 + 8.;
        let card = Rect::from_min_size(start.min, vec2(start.width(), body + 28.));
        // workspace.css:756. Only the selected card keeps the state frame.
        if row.highlighted {
            match row.state {
                "stale" => {
                    p.rect_filled(card, 3., rgb(66, 60, 48));
                    dashed(&p, card, Stroke::new(2., rgb(231, 174, 87)), 6.);
                }
                "calculating" => {
                    Skin::flat(rgb(48, 72, 92), rgb(139, 211, 250), 3.).paint(&p, card, false, 1.)
                }
                _ => Skin::flat(rgb(54, 75, 97), rgb(120, 189, 240), 3.).paint(&p, card, false, 1.),
            }
        }
        let check = Rect::from_min_size(card.min + vec2(6., 11.), vec2(15., 15.));
        let name = l.text("Selecionar Faceamento");
        let key = format!("select{id}");
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot(&key, check, name)
        };
        let r = spot.sense(ui, Role::CheckBox, Some(row.selected));
        hits.push(&key, &r);
        crate::legend::checkbox_mark(&p, check, row.selected, r.hovered(), false, 15. / 13.);
        let node = Rect::from_min_size(card.min + vec2(26., 1.), vec2(180., body - 2.));
        let name = l.text("Editar Faceamento");
        let key = format!("row{id}");
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot(&key, node, name)
        };
        let r = spot.add(ui, hits);
        if self.enabled && r.hovered() {
            p.rect_filled(node, 2., rgb(67, 83, 106));
        }
        let fade = super::fade(self.enabled);
        let mut line = Rect::from_min_size(card.min + vec2(31., 9.), vec2(170., 17.4));
        let mark = Ink::new(medium(12.), rgb(141, 209, 255)).faded(fade);
        waves(&p, line, mark.color);
        let title = if row.highlighted && row.state == "stale" {
            rgb(255, 224, 173)
        } else {
            rgb(226, 235, 245)
        };
        let text = line.with_min_x(line.left() + 12.);
        Ink::new(medium(12.), title)
            .faded(fade)
            .line(&p, text, &row.title);
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(170., high));
        detail.faded(fade).block(&p, line, &row.detail);
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(170., 16.9));
        Ink::new(regular(13.), color)
            .faded(fade)
            .line(&p, line, symbol);
        let text = line.with_min_x(line.left() + 13.);
        Ink::new(medium(11.), color)
            .faded(fade)
            .line(&p, text, l.text(state));
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(170., 15.4));
        if let Some(time) = &row.time {
            Ink::new(regular(11.), rgb(196, 228, 250))
                .faded(fade)
                .line(&p, line, time);
        }
        self.actions(ui, card, index, id, hits);
        card
    }

    fn actions(&self, ui: &mut Ui, card: Rect, index: usize, id: u64, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().clone();
        let last = index + 1 == self.rows.len();
        let ink = Ink::new(regular(10.), TEXT).centred();
        let list = [
            ("up", "↑", "Subir Faceamento", index > 0),
            ("down", "↓", "Descer Faceamento", !last),
            ("edit", l.text("Editar"), "Editar Faceamento", true),
            ("remove", "×", "Remover Faceamento", true),
        ];
        let widths = list.map(|(_, label, ..)| (ink.width(&p, label) + 16.).max(20.7));
        let total = widths.iter().sum::<f32>() + 9.;
        let mut x = card.right() - 4. - total;
        for ((key, label, tip, allowed), width) in list.into_iter().zip(widths) {
            let rect = Rect::from_min_size(pos2(x, card.bottom() - 28.), vec2(width, 22.));
            x += width + 3.;
            let enabled = allowed && self.enabled;
            let key = format!("{key}{id}");
            let tip = l.text(tip);
            let spot = Spot {
                enabled,
                tip,
                ..self.spot(&key, rect, tip)
            };
            let r = spot.add(ui, hits);
            let fade = if enabled { 1. } else { PALE };
            Skin::flat(rgb(57, 67, 81), rgb(80, 93, 109), 3.)
                .hover(rgb(70, 84, 102), rgb(114, 189, 240))
                .paint(&p, rect, enabled && r.hovered(), fade);
            ink.clone().faded(fade).line(&p, rect, label);
        }
    }

    /// Draft of a new operation, with the command that discards it.
    fn pending(
        &self,
        ui: &mut Ui,
        at: &impl Fn(f32, f32, f32, f32) -> Rect,
        y: f32,
        folds: &mut Folds,
        hits: &mut Hits,
    ) -> f32 {
        let l = self.lang;
        let p = ui.painter().clone();
        let row = at(31., y, 171.2, 54.);
        let title = l.text("Faceamento");
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot("draft-open", row, title)
        };
        spot.add(ui, hits);
        let edge = rgb(53, 67, 71);
        dashed(&p, row, Stroke::new(1., edge), 3.);
        let text = Rect::from_min_size(row.min + vec2(15., 10.), vec2(141., 17.));
        Ink::new(regular(13.), TEXT).line(&p, text, title);
        let note = format!("{} · T1", l.text("Rascunho"));
        Ink::new(regular(10.83), TEXT)
            .faded(0.85)
            .line(&p, text.translate(vec2(0., 18.)), &note);
        let more = at(206.2, y + 7.5, 45.8, 39.);
        let skin = Skin::flat(rgb(35, 46, 50), edge, 6.).hover(rgb(35, 46, 50), rgb(114, 189, 240));
        let name = format!("{} · {title}", l.text("Mais opções"));
        let r = self.spot("draft-more", more, &name).add(ui, hits);
        skin.paint(&p, more, r.hovered(), 1.);
        folds.more ^= r.clicked();
        Ink::new(regular(13.), TEXT).centred().line(&p, more, "•••");
        if !folds.more {
            return y + 57.;
        }
        let drop = at(31., y + 58., 221., 39.);
        let name = l.text("Descartar alterações");
        let r = self.spot("draft-discard", drop, name).add(ui, hits);
        skin.paint(&p, drop, r.hovered(), 1.);
        Ink::new(regular(13.), TEXT).centred().line(&p, drop, name);
        y + 100.
    }

    fn spot<'b>(&self, id: &'b str, rect: Rect, name: &'b str) -> Spot<'b> {
        Spot {
            id,
            rect,
            enabled: true,
            name,
            tip: "",
        }
    }
}

/// `≋`, which neither face of the screen has, at the left of a line.
fn waves(p: &egui::Painter, line: Rect, color: egui::Color32) {
    let stroke = Stroke::new(1., color);
    for row in [-3.5, 0., 3.5] {
        let points = (0..=8).map(|i| {
            let x = f32::from(i as u8);
            let y = line.center().y + row - (x * std::f32::consts::FRAC_PI_4).sin() * 1.3;
            pos2(line.left() + 1. + x, y)
        });
        p.add(egui::Shape::line(points.collect(), stroke));
    }
}
