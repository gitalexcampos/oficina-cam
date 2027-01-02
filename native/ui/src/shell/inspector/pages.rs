//! Pages Ferramenta, Geometria and Alturas of Faceamento.
use super::super::{medium, regular, rgb, Ink, Skin, Spot, TEXT};
use super::{
    decimal,
    page::{Button, Page, Value},
    passes::reference,
    Inspector,
};
use crate::{FacingEditor, RowResponse};

// Hints of src/index.html. Each one is a single key of the catalog.
#[rustfmt::skip]
mod hints {
    pub const FACE: &str = "Sem seleção de área, faceia o bloco com as margens externas e entradas por fora. Com uma área selecionada, respeita esse limite e entra verticalmente. Fresa de fundo plano, sem sobremetal.";
    pub const HOLDER: &str = "Cadastre o porta-ferramenta em Máquinas. O diâmetro da haste e o comprimento livre pertencem à fresa; medidas em branco são desconhecidas.";
    pub const REACH: &str = "Corte útil: comprimento das arestas. Comprimento livre: da ponta até a face inferior da pinça ou porta-ferramenta, na montagem real. Vazio usa o corte útil como limite conservador. Confira também a folga lateral da haste e da fixação.";
    pub const VALUES: &str = "Valores iniciais são exemplos. Ajuste à ferramenta, material e máquina. Entradas verticais exigem fresa com corte ao centro.";
    pub const SCOPE: &str = "Os limites pertencem somente a esta operação. Ao adicionar ou descartar, a próxima começa sem seleções.";
    pub const AREA: &str = "Use Limitar por faces nesta aba e clique nas superfícies desejadas na vista 3D. O contorno rosa é o limite XY da operação. A fresa inteira fica dentro dele. Resolução menor aproxima mais a borda. O mesmo comando seleciona faces planas e curvas, seguindo os triângulos conectados até as quinas. Clique em várias superfícies para incluir; clique novamente para retirar. Concluir faces ou Esc encerra a seleção. As regiões ficam salvas em cada operação e reaparecem ao editá-la. O limite é a projeção XY: superfícies ocultas e reentrâncias continuam sujeitas ao acesso por cima em 3 eixos. Use Limitar por cavidade para selecionar as aberturas em cadeia, inclusive com fundo curvo ou furo passante. As entradas seguem a estratégia escolhida: no Desbaste 3D, cavidades recebem hélice; nas demais operações, confira os mergulhos verticais.";
    pub const SAFE: &str = "Z medido acima do topo do modelo. O plano de segurança deve ficar acima do bloco e da fixação.";
    pub const LIMITS: &str = "A ponta da fresa corta somente entre as duas alturas. Retrações e aproximações usam o Z seguro. Deslocamentos positivos sobem a linha; negativos descem.";
}
pub(super) use hints::FACE;
use hints::*;

impl Inspector<'_> {
    /// Diameter and number of flutes are the two fields the client changes.
    pub(super) fn cutter(&self, page: &mut Page, editor: &mut FacingEditor) -> RowResponse {
        let l = self.lang;
        let form = self.form;
        let number = |key| Value::Text(form.number(key));
        page.title("Ferramenta e corte");
        let shape = match form.get("tool") {
            "flat" => l.text("Fresa de topo reto"),
            _ => "",
        };
        page.wide(("cutter-shape", "Geometria", Value::Choice(shape)));
        page.skip(13.);
        let touch = page.touch;
        let grid = page.rect(0., 0., page.width, if touch { 66.2 } else { 58. });
        let names = [l.text("Diâmetro · mm"), l.text("Número de cortes")];
        let idle = self.idle;
        let row = page
            .ui
            .add_enabled_ui(idle, |ui| crate::tool_row(editor, ui, grid, touch, names));
        page.skip(if touch { 80.2 } else { 71. });
        page.pair([
            ("flute", "Corte útil · mm", number("flute")),
            ("reach", "Comprimento livre · mm", number("reach")),
        ]);
        page.skip(13.);
        // The cutting data follow the diameter and the flutes being edited.
        let live = editor.values();
        let text = |value: &str| Value::Text(decimal(value));
        page.pair([
            ("shankDiameter", "Ø haste · mm", number("shankDiameter")),
            ("feed", "Avanço · mm/min", text(&live.feed)),
        ]);
        page.skip(13.);
        page.pair([
            (
                "feedPerTooth",
                "Avanço por dente · mm/dente",
                text(&live.tooth),
            ),
            ("plunge", "Mergulho · mm/min", number("plunge")),
        ]);
        page.skip(13.);
        page.pair([
            ("rpm", "Rotação · rpm", text(&live.rpm)),
            (
                "cuttingSpeed",
                "Velocidade de corte Vc · m/min",
                text(&live.vc),
            ),
        ]);
        for hint in [HOLDER, REACH, VALUES] {
            page.skip(12.);
            page.hint(l.text(hint));
        }
        row.inner
    }

    pub(super) fn area(&self, page: &mut Page) {
        let l = self.lang;
        page.skip(12.);
        let rect = page.rect(0., 0., page.width, 21.);
        let ink = Ink::new(medium(16.), rgb(225, 185, 231));
        ink.line(&page.p, rect, l.text("Área de usinagem · XY"));
        page.skip(33.);
        page.hint(l.text(SCOPE));
        page.skip(14.);
        let fill = rgb(52, 72, 91);
        let pink = Skin::flat(fill, rgb(182, 129, 183), 4.);
        let button = |id, (mark, text), tip| Button {
            id,
            mark,
            text,
            tip,
            skin: pink,
            color: rgb(241, 201, 240),
        };
        let first = [
            button(
                "pick-curved-boundary",
                ("◒", l.text("Limitar por faces")),
                l.text("Selecionar faces planas ou curvas conectadas até as quinas"),
            ),
            button(
                "pick-cavity",
                ("◎", l.text("Limitar por cavidade")),
                l.text("Selecionar em cadeia os contornos de várias cavidades"),
            ),
        ];
        let high = page.buttons(8., 22.4, first.map(Some));
        page.skip(high + 8.);
        let whole = Button {
            skin: Skin::flat(fill, rgb(100, 131, 160), 4.),
            color: TEXT,
            ..button(
                "pick-silhouette",
                ("▢", l.text("Usar silhueta inteira")),
                "",
            )
        };
        let high = page.buttons(8., 22.4, [Some(whole), None]);
        page.skip(high + 8.);
        // Without a selection there is nothing to clear.
        let rect = page.rect(0., 0., page.width, 35.4);
        let name = l.text("Limpar todas as seleções");
        let spot = Spot {
            id: "area-clear",
            rect,
            enabled: false,
            name,
            tip: "",
        };
        spot.add(page.ui, page.hits);
        let ink = Ink::new(regular(11.), rgb(198, 217, 232)).centred();
        ink.faded(0.45).line(&page.p, rect, name);
        page.skip(49.4);
        let stock = self.form.get("areaMode") == "stock";
        let mode = if stock { l.text("Bloco inteiro") } else { "" };
        page.wide(("areaMode", "Limitar pela área", Value::Choice(mode)));
        page.skip(13.);
        if stock {
            page.summary(l.text("Área completa do bloco."));
            page.skip(12.);
        }
        page.hint(l.text(AREA));
    }

    pub(super) fn heights(&self, page: &mut Page) {
        let l = self.lang;
        let green = Skin::flat(rgb(24, 40, 46), rgb(59, 100, 110), 5.);
        let sand = Skin::flat(rgb(42, 37, 30), rgb(117, 96, 68), 5.);
        let safe = Value::Text(self.form.number("safe"));
        page.framed(green, Some(rgb(128, 223, 184)), 14., |page| {
            page.wide(("safe", "Altura de segurança · mm", safe));
            page.skip(6.);
            page.hint(l.text(SAFE));
        });
        page.skip(12.);
        page.title("Limites de usinagem");
        let sides = [
            (
                "Linha superior",
                ("limitTopRef", "Referência do limite superior"),
                "limitTopOffset",
                (green, rgb(124, 215, 239)),
            ),
            (
                "Linha inferior",
                ("limitBottomRef", "Referência do limite inferior"),
                "limitBottomOffset",
                (sand, rgb(241, 179, 108)),
            ),
        ];
        for (title, (from, label), offset, (skin, color)) in sides {
            page.framed(skin, Some(color), 14., |page| {
                let rect = page.rect(0., 0., page.width, 17.);
                let ink = Ink::new(medium(13.), color);
                ink.line(&page.p, rect, l.text(title));
                page.skip(31.);
                let value = l.text(reference(self.form.get(from)));
                page.wide((from, label, Value::Choice(value)));
                page.skip(10.);
                let value = Value::Text(self.form.number(offset));
                page.wide((offset, "Deslocamento · mm", value));
            });
            page.skip(12.);
        }
        let [low, high] = self.limits;
        page.summary(&format!(
            "{}{high:.3} mm\n{}{low:.3} mm",
            l.text("Superior: G54 Z"),
            l.text("Inferior: G54 Z"),
        ));
        page.skip(12.);
        page.hint(l.text(LIMITS));
        let name = l.text("Ver linhas na vista lateral ↗");
        let ink = Ink::new(regular(11.), rgb(182, 213, 237));
        let width = ink.width(&page.p, name);
        let rect = page.rect(0., 0., width, 33.);
        let spot = Spot {
            id: "view-limits",
            rect,
            enabled: true,
            name,
            tip: "",
        };
        spot.add(page.ui, page.hits);
        ink.line(&page.p, rect, name);
        page.skip(33.);
    }
}
