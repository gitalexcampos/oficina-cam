//! P02 · workspace.js switcher. This is a choice of command group only.
//! A mode never transforms the loaded model, reinterprets stored paths,
//! registers an extension, or grants access to an unqualified operation.
use crate::{
    localization::Language,
    shell::{self, icons, ribbon, svg, Ink, Skin, Spot},
};
use egui::{
    vec2, Area, Button, FocusDirection, Frame, Key, Modifiers, Order, Rect, Response, Ui, UiKind,
};

// workbenchText in src/app/app.js, in the same language order as Language.
// These strings are outside I18N_CATALOG. The native test checks the snapshot.
const XYZ: [&str; 10] = [
    "3 eixos", "3 axes", "3 ejes", "3 Achsen", "3 assi", "3 axes", "3 оси", "3 eksen", "3 osie",
    "3 軸",
];

const XYZ_HINT: [&str; 10] = [
    "Usine em X, Y e Z, sem eixo rotativo.",
    "Machine in X, Y and Z without a rotary axis.",
    "Mecanice en X, Y y Z sin eje rotativo.",
    "In X, Y und Z ohne Drehachse fräsen.",
    "Lavora in X, Y e Z senza asse rotativo.",
    "Usinez en X, Y et Z sans axe rotatif.",
    "Обработка по X, Y и Z без поворотной оси.",
    "Döner eksen olmadan X, Y ve Z eksenlerinde işleme yapın.",
    "Obrabiaj w X, Y i Z, bez osi obrotowej.",
    "以 X、Y、Z 加工，不使用旋轉軸。",
];

const INDEXED: [&str; 10] = [
    "4 eixos indexado",
    "4-axis indexed",
    "4 ejes indexados",
    "4 Achsen indexiert",
    "4 assi indicizzati",
    "4 axes indexés",
    "4 оси с индексацией",
    "4 eksen indeksli",
    "4 osie, indeksowana",
    "4 軸分度",
];

const CONTINUOUS: [&str; 10] = [
    "4 eixos rotativo",
    "4-axis rotary",
    "4 ejes rotativos",
    "4 Achsen rotierend",
    "4 assi rotativi",
    "4 axes rotatifs",
    "4 оси с вращением",
    "4 eksen döner",
    "4 osie, obrotowa",
    "4 軸連續",
];

const INDEXED_HINT: [&str; 10] = [
    "3+1 · Gire até um ângulo e usine com a peça parada. Para faces, rasgos e furos.",
    "3+1 · Turn to an angle and cut with the part stationary. For faces, slots and holes.",
    "3+1 · Gire a un ángulo y mecanice con la pieza fija. Para caras, ranuras y agujeros.",
    "3+1 · Winkel einstellen und bei stehender Drehachse fräsen. Für Flächen, Nuten und Bohrungen.",
    "3+1 · Ruota a un angolo e lavora con il pezzo fermo. Per facce, cave e fori.",
    "3+1 · Orientez la pièce puis usinez à angle fixe. Pour faces, rainures et trous.",
    "3+1 · Поверните деталь на нужный угол и обрабатывайте без вращения. Для граней, пазов и отверстий.",
    "3+1 · Belirli bir açıya döndürün ve parça sabitken işleyin. Yüzey, kanal ve delikler için uygundur.",
    "3+1 · Obróć do zadanego kąta i obrabiaj przy nieruchomej części. Do ścian, rowków i otworów.",
    "3+1 · 轉到指定角度，在工件靜止時切削。適用於平面、槽與孔。",
];

const CONTINUOUS_HINT: [&str; 10] = [
    "A peça gira durante o corte. Para cabos, relevos e gravações em cilindros.",
    "The part rotates during the cut. For handles, reliefs and cylindrical engraving.",
    "La pieza gira durante el corte. Para mangos, relieves y grabados cilíndricos.",
    "Das Werkstück dreht sich beim Fräsen. Für Griffe, Reliefs und Zylindergravuren.",
    "Il pezzo ruota durante il taglio. Per manici, rilievi e incisioni cilindriche.",
    "La pièce tourne pendant la coupe. Pour manches, reliefs et gravures cylindriques.",
    "Деталь вращается во время резания. Для рукояток, рельефов и гравировки на цилиндре.",
    "Parça kesim sırasında döner. Sap, rölyef ve silindirik yüzeylere kazıma için uygundur.",
    "Część obraca się podczas skrawania. Do rękojeści, reliefów i grawerowania na walcach.",
    "工件在切削時旋轉。適用於把手、浮雕與圓柱雕刻。",
];

// Existing "unavailable" label, src/plugins/plugin-setup-labels.js. No plugin host.
const UNAVAILABLE: [&str; 10] = [
    "Indisponível",
    "Not available",
    "No disponible",
    "Nicht verfügbar",
    "Non disponibile",
    "Indisponible",
    "Недоступно",
    "Kullanılamıyor",
    "Niedostępne",
    "無法使用",
];

#[derive(Clone, Copy, PartialEq, Eq, Default)]
enum Mode {
    #[default]
    Xyz,
    Indexed,
    Rotary,
}

const ORDER: [Mode; 3] = [Mode::Xyz, Mode::Indexed, Mode::Rotary];

impl Mode {
    fn title(self, index: usize) -> &'static str {
        match self {
            Self::Xyz => XYZ[index],
            Self::Indexed => INDEXED[index],
            Self::Rotary => CONTINUOUS[index],
        }
    }

    fn hint(self, index: usize) -> &'static str {
        match self {
            Self::Xyz => XYZ_HINT[index],
            Self::Indexed => INDEXED_HINT[index],
            Self::Rotary => CONTINUOUS_HINT[index],
        }
    }

    /// .workbench-option of workspace.css.
    fn option(self, ui: &mut Ui, index: usize, active: bool, enabled: bool) -> Response {
        let p = ui.painter().clone();
        let title = Ink::new(shell::bold(13.), shell::rgb(231, 243, 255)).lines(15.6);
        let hint = Ink::new(shell::regular(11.5), shell::rgb(202, 215, 228)).lines(15.64);
        const TEXT: f32 = 242.;
        let high = hint.height(&p, self.hint(index), TEXT);
        let (_, rect) = ui.allocate_space(vec2(331., (high + 18.6).max(38.) + 22.));
        let spot = Spot {
            id: ["mode-xyz", "mode-indexed", "mode-continuous"][self as usize],
            rect,
            enabled,
            name: self.title(index),
            tip: if enabled { "" } else { UNAVAILABLE[index] },
        };
        let r = spot.sense(ui, egui::Role::Button, Some(active));
        let fade = if enabled { 1. } else { 0.48 };
        let skin = if active {
            Skin::flat(shell::rgb(52, 78, 105), shell::rgb(137, 188, 226), 6.)
        } else {
            Skin::flat(shell::NONE, shell::NONE, 6.)
        };
        skin.hover(shell::rgb(53, 73, 95), skin.border).paint(
            &p,
            rect,
            enabled && r.hovered(),
            fade,
        );
        let icon = Rect::from_center_size(
            egui::pos2(rect.left() + 28.5, rect.center().y),
            vec2(35., 31.7),
        );
        let path = [icons::MODE_XYZ, icons::MODE_INDEXED, icons::MODE_CONTINUOUS][self as usize];
        let ink = if active {
            shell::rgb(224, 242, 255)
        } else {
            shell::rgb(161, 207, 244)
        };
        let stroke = egui::Stroke::new(1.7, ink.gamma_multiply(fade));
        svg::paint(&p, icon, vec2(42., 38.), path, stroke, shell::NONE);
        let left = rect.left() + 56.;
        let top = rect.center().y - (high + 18.6) / 2.;
        let at = |y, h| Rect::from_min_size(egui::pos2(left, y), vec2(TEXT, h));
        title.faded(fade).line(&p, at(top, 15.6), self.title(index));
        hint.faded(fade)
            .block(&p, at(top + 18.6, high), self.hint(index));
        if active {
            let mark = Rect::from_min_max(egui::pos2(rect.right() - 25., rect.top()), rect.max);
            Ink::new(shell::regular(15.), ink).line(&p, mark, "✓");
        }
        r
    }
}

#[derive(Default)]
pub(super) struct Switcher {
    pub(super) touch: bool,
    current: Mode,
    cursor: Mode,
    frame: Option<Rect>,
    pub(super) controls: Vec<(&'static str, Rect)>,
}

impl Switcher {
    pub(super) fn open(&self) -> bool {
        self.frame.is_some()
    }

    pub(super) fn xyz(&self) -> bool {
        self.current == Mode::Xyz
    }

    pub(super) fn close(&mut self) {
        self.frame = None;
    }

    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        locked: bool,
        classic: Option<Rect>,
    ) -> bool {
        self.controls.clear();
        let i = lang as usize;
        let title = self.current.title(i);
        let caption = if self.xyz() {
            title.to_owned()
        } else {
            format!("{title} · {}", UNAVAILABLE[i])
        };
        let hint = self.current.hint(i);
        let trigger = match classic {
            Some(rect) if self.touch => {
                crate::shell::tablet::bench(ui, rect, lang, &caption, hint, self.open())
            }
            Some(rect) => ribbon::bench(ui, rect, lang, &caption, hint, self.open()),
            None => ui
                .add(Button::new(caption).min_size(vec2(44., 44.)))
                .on_hover_text(hint),
        };
        self.controls.push(("bench", trigger.interact_rect));
        let ctx = ui.ctx();
        let open = self.frame.is_some();
        let outside = ctx.input(|input| {
            !input.focused
                || input.key_pressed(Key::Tab)
                || self.frame.is_some_and(|frame| {
                    input.pointer.any_pressed()
                        && input
                            .pointer
                            .interact_pos()
                            .is_some_and(|p| !frame.contains(p) && !trigger.rect.contains(p))
                })
        });
        if outside || !trigger.enabled() {
            self.close();
            return self.xyz();
        }
        let direction = if (open || trigger.has_focus()) && !ctx.text_edit_focused() {
            ctx.input_mut(|input| {
                if input.consume_key(Modifiers::NONE, Key::ArrowDown) {
                    Some(1)
                } else if input.consume_key(Modifiers::NONE, Key::ArrowUp) {
                    Some(2)
                } else {
                    None
                }
            })
        } else {
            None
        };
        if open {
            if trigger.clicked()
                || ctx.input_mut(|input| input.consume_key(Modifiers::NONE, Key::Escape))
            {
                self.close();
                trigger.request_focus();
                return self.xyz();
            }
            if let Some(step) = direction {
                self.cursor = ORDER[(self.cursor as usize + step) % ORDER.len()];
            }
        } else if trigger.clicked() || direction.is_some() {
            self.cursor = self.current;
        } else {
            return self.xyz();
        }
        if locked {
            self.cursor = Mode::Xyz;
        }
        if direction.is_some() {
            ctx.memory_mut(|m| m.move_focus(FocusDirection::None));
        }
        let area = Area::new(trigger.id.with("workbench-options"))
            .kind(UiKind::Menu)
            .order(Order::Foreground)
            .accessible_name(lang.text("MANUFATURA"))
            .fixed_pos(
                trigger.rect.left_bottom() + vec2(0., if classic.is_some() { 6. } else { 0. }),
            )
            .default_width(280.)
            .constrain_to(ctx.content_rect().shrink(4.))
            .fade_in(false)
            .show(ctx, |ui| {
                let frame = if classic.is_some() {
                    ribbon::popup(shell::rgb(34, 44, 56), shell::rgb(98, 115, 135), 9., 6)
                } else {
                    Frame::menu(ui.style())
                };
                frame
                    .show(ui, |ui| {
                        if classic.is_some() {
                            ui.spacing_mut().item_spacing.y = 4.;
                        }
                        let mut selected = None;
                        for mode in ORDER {
                            let enabled = !locked || mode == Mode::Xyz;
                            let choice = if classic.is_some() {
                                mode.option(ui, i, mode == self.current, enabled)
                            } else {
                                let active = mode == self.current;
                                let button = Button::selectable(active, mode.title(i))
                                    .min_size(vec2(224., 44.))
                                    .wrap();
                                ui.add_enabled(enabled, button)
                                    .on_hover_text(mode.hint(i))
                                    .on_disabled_hover_text(UNAVAILABLE[i])
                            };
                            let id = ["xyz", "indexed", "continuous"][mode as usize];
                            self.controls.push((id, choice.interact_rect));
                            if mode == self.cursor
                                && (!open || direction.is_some() || !choice.has_focus())
                            {
                                choice.request_focus();
                            }
                            if enabled && choice.clicked() {
                                selected = Some(mode);
                            }
                        }
                        // Plugins append their own workbenches only after registration.
                        // The isolated client has none and must not expose fake commands.
                        if classic.is_none() {
                            ui.weak(format!("{} · {}", lang.text("Plugins"), UNAVAILABLE[i]));
                        }
                        selected
                    })
                    .inner
            });
        self.frame = Some(area.response.rect);
        if let Some(selected) = area.inner {
            self.current = selected;
            self.close();
            trigger.request_focus();
            ctx.request_repaint();
        }
        self.xyz()
    }
}

#[cfg(test)]
#[test]
fn workbench_strings_match_the_reference() {
    let source = include_str!("../../../../../src/app/app.js");
    let plugin_labels = include_str!("../../../../../src/plugins/plugin-setup-labels.js");
    for (key, row) in [
        ("xyz", XYZ),
        ("indexed", INDEXED),
        ("continuous", CONTINUOUS),
        ("xyzHint", XYZ_HINT),
        ("indexedHint", INDEXED_HINT),
        ("continuousHint", CONTINUOUS_HINT),
    ] {
        let prefix = format!("{key}:[");
        let line = source
            .lines()
            .find(|line| line.trim_start().starts_with(&prefix))
            .unwrap();
        let mut rest = line;
        for label in row {
            rest = rest.split_once(label).expect("workbench translation").1;
        }
    }
    for label in UNAVAILABLE {
        assert!(plugin_labels.contains(&format!("unavailable:\"{label}\"")));
    }
}
