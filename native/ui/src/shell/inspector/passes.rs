//! Page Passadas: strategy, library, presets and the fields of Faceamento.
use super::super::{medium, regular, rgb, ribbon, Ink, Skin, Spot, DISABLED, SLACK, TEXT};
use super::{
    page::{Button, Page, Value, LABEL, WAITING},
    Inspector,
};
use egui::{pos2, vec2, Rect, Role, Stroke, StrokeKind};

/// Mark, name and description, in the order of `.operation-picker`.
const STRATEGIES: [(&str, &str, &str, &str); 14] = [
    ("face", "▰", "Faceamento", "Passagem no topo do bloco"),
    ("parallel", "≋", "Paralelo 3D", "Acabamento da superfície"),
    (
        "scallop",
        "",
        "Crista Constante",
        "Experimental · acabamento de superfícies suaves",
    ),
    (
        "zContour",
        "",
        "Contorno 3D em Z",
        "Experimental · acabamento de paredes",
    ),
    (
        "bore",
        "",
        "Fresamento de furos",
        "Furos com fresa de topo reto",
    ),
    (
        "screwSeat",
        "",
        "Alojamentos de parafusos",
        "Escareamento, rebaixo e faceamento localizado",
    ),
    (
        "thread",
        "",
        "Rosqueamento com fresa",
        "Experimental · roscas internas e externas",
    ),
    ("tap", "", "Rosqueamento com macho", "LinuxCNC · G33.1"),
    ("drill", "", "Furação", "Furação simples ou por incrementos"),
    (
        "trace",
        "",
        "Gravação em Linha",
        "Segue o centro dos traços",
    ),
    ("chamfer", "", "Chanfro 2D", "Acabamento de arestas"),
    (
        "profile2d",
        "▢",
        "Contorno 2D",
        "Contorno com rampa e guias",
    ),
    (
        "flat",
        "flat",
        "Desbaste 2D",
        "Cobertura em XY na altura escolhida",
    ),
    (
        "adaptive3d",
        "◉",
        "Desbaste 3D",
        "Contornos em camadas e subida nas paredes",
    ),
];

/// First tool of the library that comes with the application.
const LIBRARY: &str = "default-flat-4-15";

pub(super) fn reference(value: &str) -> &'static str {
    match value {
        "stock-top" => "Topo do bloco",
        "model-top" => "Topo do modelo STL",
        "model-bottom" => "Base do modelo",
        "stock-bottom" => "Base do bloco",
        "spoilboard" => "Placa de sacrifício",
        "custom" => "Z personalizado (G54)",
        _ => "",
    }
}

impl Inspector<'_> {
    pub(super) fn strategy(&self, page: &mut Page) {
        let l = self.lang;
        page.title("Estratégia");
        if self.editing {
            let rect = page.rect(0., 0., page.width, 39.5);
            page.p.rect_filled(rect, 3., rgb(41, 59, 76));
            let edge = rect.with_max_x(rect.left() + 3.);
            page.p.rect_filled(edge, 3., rgb(134, 200, 237));
            let ink = Ink::new(medium(13.), rgb(225, 241, 252));
            let name = l.text("Faceamento");
            ink.line(&page.p, rect.with_min_x(rect.left() + 15.), name);
            page.skip(57.5);
        } else {
            for (i, row) in STRATEGIES.iter().enumerate() {
                self.card(page, i == 0, *row);
            }
            page.skip(9.);
        }
        self.library(page);
        self.presets(page);
        self.cuts(page);
    }

    fn card(&self, page: &mut Page, chosen: bool, row: (&str, &str, &str, &str)) {
        let (id, mark, name, detail) = row;
        let name = self.lang.translated(name);
        let detail = self.lang.translated(detail);
        let drawn = mark == "flat";
        let small = Ink::new(regular(11.), rgb(190, 208, 226));
        let wide = page.width - 42.;
        let text = small.height(&page.p, detail, wide + SLACK).round();
        let head = if drawn {
            24.
        } else if mark.is_empty() {
            16.
        } else {
            17.
        };
        let rect = page.rect(0., 0., page.width, 25. + head + text);
        // The draft is always a Faceamento. The other cards wait for the
        // client to change the strategy of an open edit.
        let spot = Spot {
            id: &format!("strategy-{id}"),
            rect,
            enabled: chosen && self.idle,
            name,
            tip: "",
        };
        let r = spot.sense(page.ui, Role::Button, Some(chosen));
        page.hits.push(spot.id, &r);
        let (skin, color, fade) = if chosen {
            let skin = Skin::flat(rgb(56, 79, 103), rgb(130, 200, 255), 6.);
            (skin, rgb(180, 226, 255), 1.)
        } else {
            let skin = Skin::flat(rgb(52, 62, 75), rgb(82, 96, 113), 6.);
            (skin, TEXT, DISABLED)
        };
        skin.paint(&page.p, rect, false, fade);
        let ink = Ink::new(medium(12.), color).faded(fade);
        let mut line = page.rect(10., 10., page.width - 20., head);
        if drawn {
            let icon = Rect::from_min_size(line.min, vec2(22., 24.));
            ribbon::picture(&page.p, icon, "flatFinish", fade);
            line.min.x += 25.3;
        } else if !mark.is_empty() {
            let end = ink.line(&page.p, line, mark).right();
            line.min.x = end + 9.8;
        }
        ink.line(&page.p, line, name);
        let at = page.rect(32., 15. + head, wide, text);
        small.faded(fade).block(&page.p, at, detail);
        let height = rect.height();
        page.skip(height + 6.);
    }

    fn library(&self, page: &mut Page) {
        let l = self.lang;
        let skin = Skin::flat(rgb(58, 75, 96), rgb(97, 119, 145), 3.);
        let button = |id, text| Button {
            id,
            mark: "",
            text,
            tip: "",
            skin,
            color: TEXT,
        };
        let chosen = if self.form.get("libraryToolId") == LIBRARY {
            "T1 · Topo reto Ø4 · corte 15 mm · Ø4"
        } else {
            "Selecione uma ferramenta"
        };
        let frame = Skin::flat(rgb(43, 61, 80), rgb(91, 114, 137), 5.);
        page.framed(frame, None, 11., |page| {
            page.slim((
                "operation-library-select",
                "Escolher da biblioteca",
                Value::Choice(l.text(chosen)),
            ));
            page.skip(8.);
            let list = [
                button("operation-library-use", l.text("Aplicar ferramenta")),
                button("operation-library-open", l.text("Gerenciar biblioteca")),
            ];
            let high = page.buttons(7., 15.3, list.map(Some));
            page.skip(high);
        });
        page.skip(12.);
    }

    fn presets(&self, page: &mut Page) {
        let l = self.lang;
        let frame = Skin::flat(rgb(38, 50, 61), rgb(83, 104, 121), 5.);
        page.framed(frame, None, 11., |page| {
            let rect = page.rect(0., 0., page.width, 16.);
            let ink = Ink::new(medium(12.), rgb(198, 232, 255));
            ink.line(&page.p, rect, l.text("Presets para esta operação"));
            page.skip(25.);
            page.slim((
                "material-preset-select",
                "Material",
                Value::Choice(l.text("Selecione um material")),
            ));
            page.skip(19.);
            let fill = rgb(35, 46, 50);
            let list = [
                Button {
                    id: "material-preset-apply",
                    mark: "",
                    text: l.text("Aplicar nesta operação"),
                    tip: "",
                    skin: Skin::flat(fill, rgb(111, 156, 185), 6.),
                    color: rgb(196, 231, 255),
                },
                Button {
                    id: "material-preset-library",
                    mark: "",
                    text: l.text("Biblioteca de presets"),
                    tip: "",
                    skin: Skin::flat(fill, rgb(53, 67, 71), 6.),
                    color: TEXT,
                },
            ];
            let high = page.buttons(7., 15.3, list.map(Some));
            page.skip(high + 10.);
        });
        page.skip(12.);
    }

    fn cuts(&self, page: &mut Page) {
        let l = self.lang;
        let form = self.form;
        let number = |key| Value::Text(form.number(key));
        page.wide((
            "meshTolerance",
            "Tolerância do percurso · mm",
            number("meshTolerance"),
        ));
        page.skip(14.);
        let axis = match form.get("direction") {
            "x" => l.text("Eixo X"),
            "y" => l.text("Eixo Y"),
            _ => "",
        };
        page.pair([
            ("direction", "Direção", Value::Choice(axis)),
            ("step", "Passo lateral · mm", number("step")),
        ]);
        page.skip(28.);
        let line = page.rect(0., 0., page.width, 0.);
        let stroke = Stroke::new(1., rgb(65, 73, 86));
        page.p.hline(line.x_range(), line.top() + 0.5, stroke);
        page.skip(15.);
        page.pair([
            (
                "faceMarginX",
                "Margem externa X · mm",
                number("faceMarginX"),
            ),
            (
                "faceMarginY",
                "Margem externa Y · mm",
                number("faceMarginY"),
            ),
        ]);
        page.skip(12.);
        self.passes(page);
        page.skip(30.);
        page.wide((
            "faceExtension",
            "Extensão além da fresa · mm",
            number("faceExtension"),
        ));
        page.skip(12.);
        let pattern = match form.get("facePattern") {
            "zigzag" => l.text("Zigue-zague contínuo"),
            "oneway" => l.text("Sentido único com retração"),
            _ => "",
        };
        page.wide((
            "facePattern",
            "Padrão de faceamento",
            Value::Choice(pattern),
        ));
        page.skip(13.);
        // A single pass stays on the upper plane.
        if form.get("faceMultiPass") == "false" {
            page.summary(&format!(
                "{}: G54 Z{:.3} {}",
                l.text("Passagem no topo do bloco"),
                self.limits[1],
                l.text("mm. Sem descida, remoção de espessura ou sobremetal."),
            ));
            page.skip(12.);
        }
        page.hint(l.text(super::pages::FACE));
    }

    /// `#faceMultiPass`.
    fn passes(&self, page: &mut Page) {
        let name = self.lang.text("Múltiplas passagens");
        let on = self.form.get("faceMultiPass") == "true";
        let rect = page.rect(0., 0., page.width, 16.);
        let spot = Spot {
            id: "faceMultiPass",
            rect,
            enabled: false,
            name,
            tip: "",
        };
        let r = spot.sense(page.ui, Role::CheckBox, Some(on));
        page.hits.push(spot.id, &r);
        let square = page.rect(0., 1.5, 13., 13.);
        let border = Stroke::new(1., rgb(133, 133, 133).gamma_multiply(WAITING));
        let fill = if on {
            rgb(153, 200, 255)
        } else {
            rgb(59, 59, 59)
        };
        let fill = fill.gamma_multiply(WAITING);
        page.p.rect(square, 2.5, fill, border, StrokeKind::Inside);
        if on {
            let c = square.center();
            let tick = [vec2(-3.5, 0.), vec2(-1., 2.5), vec2(3.5, -2.5)];
            let tick = tick.map(|d| pos2(c.x, c.y) + d).to_vec();
            page.p.line(tick, Stroke::new(1.8, rgb(30, 30, 30)));
        }
        let ink = Ink::new(regular(12.), LABEL);
        ink.line(&page.p, rect.with_min_x(rect.left() + 20.), name);
    }
}
