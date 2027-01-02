//! Navigator of the tablet drawer. src/ui/tablet.css and tablet.js at fe9df17,
//! measured at 1024×768 by tests/parity/tela/reference.cjs with touch.
use super::{badge, dashed, marker, waves, Folds, Row, Tree, LINE, LIST, PALE, SUMMARY};
use crate::shell::{self, bold, medium, regular, rgb, Hits, Ink, Skin, Spot, NONE, TEXT};
use egui::{pos2, vec2, Rect, Role, ScrollArea, Stroke, Ui, UiBuilder};

/// Title and the three file commands, fixed above the list.
const TOP: f32 = 121.;
const FOOTER: f32 = 64.;
const CONTEXT: f32 = 44.;

impl Tree<'_> {
    pub fn show_touch(&self, ui: &mut Ui, area: Rect, folds: &mut Folds, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().with_clip_rect(area);
        p.rect_filled(area, 0., rgb(48, 54, 64));
        p.vline(
            area.right() - 0.5,
            area.y_range(),
            Stroke::new(1., rgb(81, 89, 102)),
        );
        let inner = area.with_max_x(area.right() - 1.);
        let top = Rect::from_min_size(inner.min, vec2(inner.width(), TOP));
        p.rect_filled(top, 0., rgb(39, 51, 65));
        p.hline(
            top.x_range(),
            top.bottom() - 0.5,
            Stroke::new(1., rgb(73, 88, 101)),
        );
        let title = Rect::from_min_size(top.min + vec2(14., 12.5), vec2(inner.width() - 62., 19.));
        Ink::new(bold(14.), rgb(222, 235, 250)).line(&p, title, l.text("Projeto"));
        let fold = Rect::from_min_size(pos2(inner.right() - 48., top.top()), vec2(44., 44.));
        let name = l.text("Recolher painel");
        self.spot("fold", fold, name).add(ui, hits);
        Ink::new(regular(23.), rgb(185, 222, 248))
            .centred()
            .line(&p, fold, "‹");
        self.files(ui, top, hits);
        let foot = inner.with_min_y(inner.bottom() - FOOTER);
        let list = Rect::from_min_max(top.left_bottom(), foot.right_top());
        let mut child = ui.new_child(UiBuilder::new().id_salt("tree-scroll").max_rect(list));
        child.set_clip_rect(list);
        ScrollArea::vertical()
            .id_salt("tree-list")
            .auto_shrink(false)
            .show(&mut child, |ui| self.touch_list(ui, folds, hits));
        p.rect_filled(foot, 0., rgb(44, 50, 59));
        p.hline(
            foot.x_range(),
            foot.top() + 0.5,
            Stroke::new(1., rgb(80, 89, 102)),
        );
        let note = Ink::new(regular(11.), rgb(158, 174, 190)).lines(16.5);
        let wide = inner.width() - 20.;
        let height = note.height(&p, self.footer, wide);
        let at = foot.left_top() + vec2(10., 21.);
        note.block(&p, Rect::from_min_size(at, vec2(wide, height)), self.footer);
    }

    // `.touch-files`: the file commands of the ribbon move into the drawer.
    fn files(&self, ui: &mut Ui, top: Rect, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().clone();
        let width = (top.width() - 29.) / 3.;
        for (i, (id, key, icon)) in [
            ("open", "Abrir projeto", "open"),
            ("save", "Salvar projeto", "save"),
            ("import", "Importar modelo", "file"),
        ]
        .into_iter()
        .enumerate()
        {
            let at = top.min + vec2(10. + (width + 6.) * i as f32, 48.);
            let rect = Rect::from_min_size(at, vec2(width, 64.));
            let enabled = self.files.contains(&id);
            let name = l.text(key);
            let spot = Spot {
                enabled,
                ..self.spot(id, rect, name)
            };
            let r = spot.add(ui, hits);
            let fade = shell::fade(enabled);
            Skin::flat(rgb(52, 77, 100), rgb(95, 147, 188), 5.)
                .hover(rgb(64, 98, 125), rgb(137, 188, 226))
                .paint(&p, rect, enabled && r.hovered(), fade);
            let icon_rect =
                Rect::from_min_size(pos2(rect.center().x - 11., rect.top() + 7.), vec2(22., 22.));
            shell::ribbon::picture(&p, icon_rect, icon, fade);
            let text = Rect::from_min_max(
                pos2(rect.left() + 4., rect.top() + 31.),
                pos2(rect.right() - 4., rect.bottom() - 2.),
            );
            Ink::new(medium(11.), rgb(228, 239, 248))
                .lines(12.65)
                .centred()
                .faded(fade)
                .block(&p, text, name);
        }
    }

    fn touch_list(&self, ui: &mut Ui, folds: &mut Folds, hits: &mut Hits) {
        let l = self.lang;
        let origin = ui.max_rect().min;
        let p = ui.painter().clone();
        let at =
            |x: f32, y: f32, w: f32, h: f32| Rect::from_min_size(origin + vec2(x, y), vec2(w, h));
        let end = |ui: &mut Ui, y: f32| {
            ui.expand_to_include_rect(at(0., 0., 1., y));
        };
        let head = at(10., 9., 307., 44.);
        let skin = Skin::flat(rgb(58, 69, 84), NONE, 3.).hover(rgb(64, 76, 92), NONE);
        let r = self.spot("tree-project", head, self.project).add(ui, hits);
        skin.paint(&p, head, r.hovered(), 1.);
        folds.project ^= r.clicked();
        marker(&p, head.left() + 8., head.center().y, folds.project);
        let ink = Ink::new(medium(12.), TEXT);
        ink.line(&p, head.with_min_x(head.left() + 18.), "▣");
        let label = Rect::from_min_max(head.min + vec2(37.6, 0.), head.max - vec2(4., 0.));
        ink.line(&p, label, self.project);
        if folds.project {
            return end(ui, 63.);
        }
        Ink::new(regular(12.), rgb(204, 218, 232)).line(
            &p,
            at(20., 61., 220., 44.),
            l.text("Unidades do projeto"),
        );
        let unit = at(248., 61., 64., 44.);
        let spot = Spot {
            enabled: false,
            ..self.spot("project-unit", unit, l.text("Unidades do projeto"))
        };
        spot.add(ui, hits);
        Skin::flat(rgb(36, 53, 69), rgb(83, 112, 138), 4.).paint(&p, unit, false, 0.35);
        let blue = rgb(185, 228, 255);
        let ink = Ink::new(regular(12.), blue).faded(0.35);
        ink.line(&p, unit.shrink2(vec2(12., 0.)), self.units);
        shell::chevron(&p, unit, ink.color);
        Ink::new(bold(10.), rgb(196, 210, 224)).spaced(0.2).line(
            &p,
            at(22., 129., 190., 14.),
            l.text("Configurações"),
        );
        let text = format!("{}…", l.text("Importar"));
        let ink = Ink::new(regular(11.), rgb(198, 230, 254)).centred();
        let width = (ink.width(&p, &text) + 14.).max(44.);
        let button = at(284. - width, 114., width, 44.);
        let spot = Spot {
            enabled: false,
            tip: l.text("Importar configurações de outro projeto"),
            ..self.spot("configuration-import", button, &text)
        };
        spot.add(ui, hits);
        Skin::flat(rgb(53, 70, 88), rgb(83, 110, 133), 3.).paint(&p, button, false, PALE);
        ink.faded(PALE).line(&p, button, &text);
        let button = at(289., 123., 28., 26.);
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
        self.touch_setup(ui, at(22., 162., 295., 46.), hits);
        let dim = Ink::new(regular(12.), rgb(188, 198, 210));
        dim.line(&p, at(30., 211., 20., 27.), "▧");
        dim.line(&p, at(50., 211., 260., 27.), self.processor);
        let mut y = 241.;
        let head = at(26., y, 241., CONTEXT);
        self.touch_summary(ui, "tree-models", head, "◈", "Modelos", folds, hits);
        self.context(ui, "models-more", at(273., y, CONTEXT, CONTEXT), hits);
        y += CONTEXT;
        if !folds.models {
            let link = at(26., y, 241., 45.);
            let tip = self.model;
            self.touch_link(
                ui, "model", link, "◈", 20., self.model, self.idle, tip, hits,
            );
            self.context(ui, "model-more", at(267., y, CONTEXT, CONTEXT), hits);
            let add = at(26., y + 49., 291., 45.);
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
            y += 103.;
        }
        for (id, icon, label) in [
            ("tree-setup", "▧", "Bloco e orientação"),
            ("tree-origin", "⊙", "Origem G54"),
            ("tree-fixtures", "▣", "Fixadores"),
        ] {
            let link = at(26., y, 291., 45.);
            self.touch_link(ui, id, link, icon, 38., l.text(label), false, "", hits);
            y += 45.;
        }
        y += 3.;
        let head = at(26., y, 291., CONTEXT);
        self.touch_summary(ui, "tree-operations", head, "≋", "Operações", folds, hits);
        let count = self.rows.len().to_string();
        let ink = Ink::new(regular(11.), TEXT).centred();
        let width = ink.width(&p, &count) + 12.;
        let tag = at(313. - width, y + 7., width, 17.);
        Skin::flat(NONE, rgb(92, 106, 123), 4.).paint(&p, tag, false, 1.);
        ink.line(&p, tag, &count);
        y += CONTEXT;
        if !folds.operations {
            y = self.touch_operations(ui, &at, y, folds, hits);
        }
        let side = origin.x + 23.5;
        p.vline(side, origin.y + 211.0..=origin.y + y, Stroke::new(1., LINE));
        end(ui, y + 17.);
    }

    /// `.touch-context`, the "more" button beside a node.
    fn context(&self, ui: &mut Ui, id: &str, rect: Rect, hits: &mut Hits) {
        let name = self.lang.text("Mais opções");
        let spot = Spot {
            enabled: false,
            ..self.spot(id, rect, name)
        };
        spot.add(ui, hits);
        let p = ui.painter();
        Skin::flat(rgb(56, 69, 84), NONE, 6.).paint(p, rect, false, 1.);
        Ink::new(regular(13.), TEXT)
            .centred()
            .faded(PALE)
            .line(p, rect, "•••");
    }

    fn touch_setup(&self, ui: &mut Ui, row: Rect, hits: &mut Hits) {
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
        let select = row.shrink(1.).with_max_x(row.right() - 45.);
        let spot = Spot {
            tip: &tip,
            ..self.spot("configuration", select, &tip)
        };
        spot.add(ui, hits);
        Ink::new(regular(12.), rgb(156, 196, 221)).line(&p, row.with_min_x(row.left() + 5.), "▾");
        let label = Rect::from_min_max(row.min + vec2(19., 0.), row.min + vec2(200., row.height()));
        Ink::new(medium(11.), rgb(228, 244, 255)).line(&p, label, name);
        Ink::new(medium(10.), rgb(171, 219, 252)).line(
            &p,
            row.with_min_x(row.left() + 207.),
            "G54",
        );
        let tag = Rect::from_min_size(row.min + vec2(229., 15.5), vec2(18., 15.));
        p.rect_filled(tag, 4., rgb(35, 51, 67));
        Ink::new(medium(10.), rgb(189, 210, 226))
            .centred()
            .line(&p, tag, &count);
        let more = Rect::from_min_size(row.min + vec2(250., 1.), vec2(44., 44.));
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
    fn touch_summary(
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
    fn touch_link(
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
        let hover = Skin::flat(NONE, NONE, 3.).hover(rgb(64, 82, 104), NONE);
        hover.paint(p, rect, enabled && r.hovered(), 1.);
        let ink = Ink::new(regular(12.), TEXT).faded(shell::fade(enabled));
        let pad = if left > 30. { 18. } else { 3. };
        ink.line(p, rect.with_min_x(rect.left() + pad), icon);
        let text = Rect::from_min_max(rect.min + vec2(left, 0.), rect.max - vec2(6., 0.));
        ink.line(p, text, label);
    }

    fn touch_operations(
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
            let height = ink.height(&p, text, 270.);
            ink.block(&p, at(40., y + 8., 270., height), text);
            y += 20. + height;
        }
        let first = y;
        y += 4.;
        let chosen = self.rows.iter().find(|r| r.highlighted).map(|r| r.id);
        for (index, row) in self.rows.iter().enumerate() {
            let card = self.touch_card(ui, at(40., y, 277., 0.), index, row, hits);
            if row.highlighted && folds.shown != chosen {
                ui.scroll_to_rect(card, None);
            }
            y += card.height() + 4.;
        }
        folds.shown = chosen;
        if !self.rows.is_empty() {
            p.vline(
                at(31.5, 0., 0., 0.).left(),
                at(0., first, 0., 0.).top()..=at(0., y, 0., 0.).top(),
                Stroke::new(1., LIST),
            );
        }
        if self.draft {
            y = self.pending(ui, at, y + 4., folds, hits);
        } else {
            folds.more = false;
        }
        y += 12.;
        p.hline(
            at(26., 0., 291., 0.).x_range(),
            at(0., y, 0., 0.).top() + 0.5,
            Stroke::new(1., rgb(91, 104, 119)),
        );
        y += 11.;
        if self.rows.is_empty() {
            return y;
        }
        // The page hides it with everything calculated. The F3 runs need it.
        let name = l.text("Recalcular operações");
        let button = at(26., y, 291., 44.);
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot("recalc", button, name)
        };
        let r = spot.add(ui, hits);
        let fade = shell::fade(self.enabled);
        let edge = rgb(123, 173, 205);
        Skin::flat(rgb(53, 82, 105), edge, 4.)
            .hover(rgb(64, 98, 125), edge)
            .paint(&p, button, self.enabled && r.hovered(), fade);
        Ink::new(regular(12.), rgb(226, 243, 255))
            .centred()
            .faded(fade)
            .line(&p, button, name);
        y + 50.
    }

    fn touch_card(
        &self,
        ui: &mut Ui,
        start: Rect,
        index: usize,
        row: &Row,
        hits: &mut Hits,
    ) -> Rect {
        let l = self.lang;
        let p = ui.painter().clone();
        let id = row.id;
        let (symbol, state, color) = badge(row.state);
        let detail = Ink::new(regular(11.), rgb(167, 184, 203)).lines(15.4);
        let high = detail.height(&p, &row.detail, 200. + shell::SLACK);
        let body = 9. + 17.4 + 3. + high + 3. + 16.9 + 3. + 15.4 + 8.;
        let card = Rect::from_min_size(start.min, vec2(start.width(), body + 50.));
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
        let check = Rect::from_min_size(card.min + vec2(6., 11.), vec2(22., 22.));
        let name = l.text("Selecionar Faceamento");
        let key = format!("select{id}");
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot(&key, check, name)
        };
        let r = spot.sense(ui, Role::CheckBox, Some(row.selected));
        hits.push(&key, &r);
        crate::legend::checkbox_mark(&p, check, row.selected, r.hovered(), false, 22. / 13.);
        let node = Rect::from_min_size(card.min + vec2(26., 1.), vec2(206., body - 2.));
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
        let fade = shell::fade(self.enabled);
        let mut line = Rect::from_min_size(card.min + vec2(29., 9.), vec2(200., 17.4));
        let mark = Ink::new(medium(12.), rgb(141, 209, 255)).faded(fade);
        waves(&p, line, mark.color);
        let title = if row.highlighted && row.state == "stale" {
            rgb(255, 224, 173)
        } else {
            rgb(226, 235, 245)
        };
        Ink::new(medium(12.), title).faded(fade).line(
            &p,
            line.with_min_x(line.left() + 12.),
            &row.title,
        );
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(200., high));
        detail.faded(fade).block(&p, line, &row.detail);
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(200., 16.9));
        Ink::new(regular(13.), color)
            .faded(fade)
            .line(&p, line, symbol);
        Ink::new(medium(11.), color).faded(fade).line(
            &p,
            line.with_min_x(line.left() + 13.),
            l.text(state),
        );
        line = Rect::from_min_size(pos2(line.left(), line.bottom() + 3.), vec2(200., 15.4));
        if let Some(time) = &row.time {
            Ink::new(regular(11.), rgb(196, 228, 250))
                .faded(fade)
                .line(&p, line, time);
        }
        let more = Rect::from_min_size(card.min + vec2(232., 24.), vec2(CONTEXT, CONTEXT));
        let key = format!("more{id}");
        let spot = Spot {
            enabled: self.enabled,
            ..self.spot(&key, more, l.text("Mais opções"))
        };
        let r = spot.add(ui, hits);
        Skin::flat(rgb(56, 69, 84), NONE, 6.).paint(&p, more, self.enabled && r.hovered(), fade);
        Ink::new(regular(13.), TEXT)
            .centred()
            .faded(fade)
            .line(&p, more, "•••");
        self.touch_actions(ui, card, index, id, hits);
        card
    }

    fn touch_actions(&self, ui: &mut Ui, card: Rect, index: usize, id: u64, hits: &mut Hits) {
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
        let widths = list.map(|(_, label, ..)| (ink.width(&p, label) + 16.).max(44.));
        let total = widths.iter().sum::<f32>() + 9.;
        let mut x = card.right() - 4. - total;
        for ((key, label, tip, allowed), width) in list.into_iter().zip(widths) {
            let rect = Rect::from_min_size(pos2(x, card.bottom() - 50.), vec2(width, 44.));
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
}
