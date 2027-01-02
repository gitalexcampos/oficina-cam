//! Commands of src/ui/workspace.js in their original groups and order. The
//! widths follow the clamp() rules of workspace.css. Whole groups wrap to
//! another line when a translated label needs more room.
use super::{
    fade, icons, medium, regular, rgb, svg, Hits, Ink, Skin, Spot, DISABLED, NONE, SLACK, TEXT,
};
use crate::localization::Language;
use egui::{
    pos2, vec2, Area, Color32, Frame, Id, Key, Margin, Order, Rect, Response, Stroke, Ui, UiKind,
};

pub(super) struct Command {
    pub id: &'static str,
    pub label: &'static str,
    pub icon: &'static str,
    /// min-width on top of --ribbon-command-width.
    extra: f32,
    /// Name of the arrow and the commands of its menu.
    pub menu: Option<(&'static str, &'static [(&'static str, &'static str)])>,
}

const fn command(id: &'static str, label: &'static str, icon: &'static str, extra: f32) -> Command {
    Command {
        id,
        label,
        icon,
        extra,
        menu: None,
    }
}

const fn split(
    mut base: Command,
    name: &'static str,
    items: &'static [(&'static str, &'static str)],
) -> Command {
    base.menu = Some((name, items));
    base
}

pub(super) const GROUPS: [(&str, &[Command]); 6] = [
    (
        "ARQUIVO",
        &[
            command("open", "Abrir projeto", "open", 0.),
            command("save", "Salvar projeto", "save", 0.),
            command("import", "Importar modelo", "file", 0.),
        ],
    ),
    (
        "PREPARAÇÃO",
        &[command("setup", "Configuração", "setup", 8.)],
    ),
    (
        "BIBLIOTECA",
        &[split(
            command("library", "Ferramentas", "tool", 8.),
            "Agrupamento de ferramentas",
            &[("Presets", "calc"), ("Máquinas", "setup")],
        )],
    ),
    (
        "OPERAÇÕES",
        &[
            command("face", "Faceamento", "face", 0.),
            command("contours2d", "Desbaste 2D", "flatFinish", 8.),
            command("trace", "Gravação em Linha", "trace", 0.),
            split(
                command("profile2d", "Contorno 2D", "profile", 0.),
                "Agrupamento de contornos",
                &[("Chanfro 2D", "chamfer")],
            ),
            command("adaptive3d", "Desbaste 3D", "adaptive3d", 14.),
            command("parallel", "Paralelo 3D", "parallel", 0.),
            command("zlevel", "Contorno 3D em Z", "zContour", 8.),
            command("scallop", "Crista Constante", "scallop", 0.),
            split(
                command("drill", "Furação", "tool", 0.),
                "Agrupamento de furação",
                &[
                    ("Fresamento de furos", "bore"),
                    ("Alojamentos de parafusos", "screwSeat"),
                    ("Rosqueamento com fresa", "tool"),
                    ("Rosqueamento com macho", "tap"),
                ],
            ),
        ],
    ),
    (
        "AÇÕES",
        &[split(
            command("simulate", "Simular", "play", 0.),
            SIMULATION,
            &[
                ("Analisar alcance", "tool"),
                ("Calcular", "calc"),
                ("Visualizar NC rotativo", "play"),
            ],
        )],
    ),
    (
        "PROGRAMA NC",
        &[command("post", "Pós-processar", "export", 0.)],
    ),
];
const SIMULATION: &str = "Agrupamento de simulação";
const ARROW: f32 = 24.;

/// The open arrow menu, kept between passes.
#[derive(Default)]
pub struct Menu {
    open: Option<&'static str>,
    pinned: bool,
    frame: Option<Rect>,
}

impl Menu {
    pub fn is_open(&self) -> bool {
        self.open.is_some()
    }

    pub fn close(&mut self) {
        *self = Self::default();
    }
}

/// Sizes that depend on the window, in the order of the media queries.
struct Metrics {
    command: f32,
    text: f32,
    caption: f32,
    pad: egui::Vec2,
    gap: f32,
    icon: egui::Vec2,
    minimum: f32,
    row: f32,
    column: f32,
    edge: f32,
    bench: f32,
    bench_pad: f32,
    top: f32,
    between: f32,
    under: f32,
}

impl Metrics {
    fn new(width: f32) -> Self {
        let narrow = width < 1240.;
        let middle = (1240. ..1400.).contains(&width);
        let wide = width >= 1500.;
        let fixed = if width <= 1400. { 285. } else { 370. };
        let tight = if middle { 1. } else { 2. };
        Self {
            command: if narrow {
                (0.07 * width).clamp(56., 80.)
            } else {
                ((width - fixed) / 20.).clamp(48., 68.)
            },
            text: if wide { 12. } else { 11. },
            caption: if wide { 11. } else { 10. },
            pad: vec2(tight, if narrow { 1. } else { 2. }),
            gap: if narrow { 1. } else { 2. },
            icon: if narrow {
                vec2(20., 20.)
            } else {
                vec2(24., 26.)
            },
            minimum: if narrow { 46. } else { 52. },
            row: tight,
            column: if middle { 3. } else { 4. },
            edge: if middle { 3. } else { 4. },
            bench: if middle {
                128.
            } else {
                (0.115 * width).clamp(152., 170.)
            },
            bench_pad: if middle { 3. } else { 7. },
            top: if narrow { 3. } else { 4. },
            between: if narrow { 3. } else { 4. },
            under: if narrow { 1. } else { 2. },
        }
    }
}

pub struct Ribbon<'a> {
    pub lang: Language,
    /// Commands that work in this state. Any other one is drawn disabled.
    pub ready: &'a [&'a str],
    pub xyz: bool,
}

/// What the ribbon needs before its controls are created.
pub struct Plan {
    metrics: Metrics,
    /// Manufacturing selector.
    pub bench: Rect,
    /// Left of the selector border, for the separator.
    bench_edge: f32,
    groups: Vec<(usize, Rect, f32)>,
    widths: Vec<Vec<f32>>,
    command: f32,
    pub bar: Rect,
}

impl Ribbon<'_> {
    fn ink(&self, m: &Metrics) -> Ink {
        Ink::new(regular(m.text), TEXT)
            .lines(m.text * 1.15)
            .centred()
    }

    pub fn plan(&self, ui: &Ui, top: f32) -> Plan {
        let screen = ui.ctx().content_rect();
        let m = Metrics::new(screen.width());
        let p = ui.painter();
        let ink = self.ink(&m);
        let caption = Ink::new(regular(m.caption), TEXT).spaced(0.35);
        let mut rows = 2.3 * m.text;
        let mut widths = Vec::new();
        let mut sizes = Vec::new();
        for (title, commands) in &GROUPS {
            let mut list = Vec::new();
            let mut total = 0.;
            for item in *commands {
                let label = self.lang.text(item.label);
                let word = label
                    .split([' ', '-'])
                    .map(|w| ink.width(p, w))
                    .fold(0., f32::max);
                let hyphen = if label.contains('-') { 4.5 } else { 0. };
                let chrome = 2. * m.pad.x + 2.;
                let width = (m.command + item.extra).max(word + hyphen + chrome);
                // Whole lines of 1.15 em. The layout rounds each line to a pixel.
                let high = ink.height(p, label, width - chrome + SLACK);
                let line = 1.15 * m.text;
                rows = rows.max((high / line).round() * line);
                total += width + if item.menu.is_some() { ARROW } else { 0. };
                list.push(width);
            }
            total += m.row * (commands.len() - 1) as f32;
            let title = caption.width(p, self.lang.text(title));
            widths.push(list);
            sizes.push(total.max(title) + m.edge + 1.);
        }
        let command = (rows + m.icon.y + m.gap + 2. * m.pad.y + 2.).max(m.minimum);
        let tall = command + m.under + 1.2 * m.caption;
        let origin = pos2(screen.left() + 6., top + m.top);
        let bench = Rect::from_min_size(origin, vec2(m.bench, tall));
        let mut at = pos2(bench.right() + m.column, origin.y);
        let mut groups = Vec::new();
        for (i, width) in sizes.into_iter().enumerate() {
            if at.x + width > screen.right() - 6. && at.x > origin.x {
                at = pos2(origin.x, at.y + tall + m.between);
            }
            groups.push((i, Rect::from_min_size(at, vec2(width, tall)), command));
            at.x += width + m.column;
        }
        let bar = Rect::from_min_max(
            pos2(screen.left(), top),
            pos2(screen.right(), at.y + tall + m.top + 1.),
        );
        Plan {
            bench: bench.with_max_x(bench.right() - m.bench_pad - 1.),
            bench_edge: bench.right() - 0.5,
            metrics: m,
            groups,
            widths,
            command,
            bar,
        }
    }

    pub fn background(&self, ui: &Ui, plan: &Plan) {
        let p = ui.painter();
        let bar = plan.bar;
        p.rect_filled(bar, 0., rgb(57, 66, 80));
        p.hline(
            bar.x_range(),
            bar.bottom() - 0.5,
            Stroke::new(1., rgb(88, 99, 115)),
        );
        let edge = Stroke::new(1., rgb(90, 99, 113));
        p.vline(plan.bench_edge, plan.bench.y_range(), edge);
    }

    /// Call after the selector, which comes first in the Tab order.
    pub fn show(&self, ui: &mut Ui, plan: &Plan, menu: &mut Menu, hits: &mut Hits) {
        let m = &plan.metrics;
        let mut seen = false;
        for (index, rect, _) in &plan.groups {
            let (title, commands) = &GROUPS[*index];
            let p = ui.painter().clone();
            if index + 1 < GROUPS.len() {
                let edge = Stroke::new(1., rgb(89, 98, 112));
                p.vline(rect.right() - 0.5, rect.y_range(), edge);
            }
            let mut x = rect.left();
            for (item, width) in commands.iter().zip(&plan.widths[*index]) {
                let area = Rect::from_min_size(pos2(x, rect.top()), vec2(*width, plan.command));
                x = area.right() + m.row;
                let hidden = !self.xyz && *title == "OPERAÇÕES";
                if hidden {
                    continue;
                }
                let primary = self.command(ui, m, item, area, hits);
                if item.menu.is_some() {
                    x += ARROW;
                    let arrow = Rect::from_min_size(area.right_top(), vec2(ARROW, area.height()));
                    seen |= self.arrow(ui, item, &primary, arrow, menu, hits);
                }
            }
            let inner = Rect::from_min_max(
                pos2(rect.left(), rect.bottom() - 1.2 * m.caption),
                pos2(rect.right() - m.edge - 1., rect.bottom()),
            );
            let ink = Ink::new(regular(m.caption), rgb(209, 220, 232)).spaced(0.35);
            let drawn = ink.centred().line(&p, inner, self.lang.text(title));
            if *title == "OPERAÇÕES" {
                // The caption closes what covers the workspace. It is not a button.
                let id = Id::unique("shell-operations");
                hits.push("operations", &ui.interact(drawn, id, egui::Sense::CLICK));
            }
        }
        if !seen {
            menu.close();
        }
    }

    fn command(
        &self,
        ui: &mut Ui,
        m: &Metrics,
        item: &Command,
        rect: Rect,
        hits: &mut Hits,
    ) -> Response {
        let label = self.lang.text(item.label);
        let enabled = self.ready.contains(&item.id);
        let spot = Spot {
            id: item.id,
            rect,
            enabled,
            name: label,
            tip: "",
        };
        let r = spot.add(ui, hits);
        let p = ui.painter();
        face(p, rect, enabled && r.hovered(), 1.);
        let fade = fade(enabled);
        let inside = rect.shrink2(m.pad + vec2(1., 1.));
        let icon = Rect::from_min_size(pos2(rect.center().x - m.icon.x / 2., inside.top()), m.icon);
        picture(p, icon, item.icon, fade);
        let text = Rect::from_min_max(pos2(inside.left(), icon.bottom() + m.gap), inside.max);
        self.ink(m).faded(fade).block(p, text, label);
        r
    }

    fn arrow(
        &self,
        ui: &mut Ui,
        item: &Command,
        primary: &Response,
        rect: Rect,
        menu: &mut Menu,
        hits: &mut Hits,
    ) -> bool {
        let (name, items) = item.menu.unwrap();
        let id = format!("{}-menu", item.id);
        let spot = Spot {
            id: &id,
            rect,
            enabled: true,
            name: self.lang.text(name),
            tip: "",
        };
        let r = spot.add(ui, hits);
        let was = menu.open == Some(item.id);
        let group = primary.rect.union(rect);
        let pointer = ui
            .ctx()
            .pointer_hover_pos()
            .filter(|_| !ui.input(|i| i.any_touches()));
        let inside = pointer.is_some_and(|at| {
            group.contains(at)
                && ui
                    .ctx()
                    .layer_id_at(at)
                    .is_none_or(|layer| layer == ui.layer_id())
                || was && menu.frame.is_some_and(|f| f.contains(at))
        });
        let down =
            (r.has_focus() || primary.has_focus()) && ui.input(|i| i.key_pressed(Key::ArrowDown));
        let pressed = ui.input(|i| i.pointer.any_pressed());
        let mut open = was;
        if r.clicked() || down {
            menu.pinned = down || !(was && menu.pinned);
            open = menu.pinned;
        } else if was && ui.input(|i| i.key_pressed(Key::Escape)) {
            open = false;
            r.request_focus();
        } else if inside {
            open = true;
        } else if was && (pressed || !menu.pinned) {
            open = false;
        }
        if open && !was {
            menu.open = Some(item.id);
            menu.frame = None;
        } else if !open && was {
            menu.close();
        }
        let p = ui.painter();
        face(p, rect, r.hovered() || open, 1.);
        if !(r.hovered() || open) {
            let edge = Stroke::new(1., rgb(89, 98, 112));
            p.vline(rect.left() + 0.5, rect.y_range(), edge);
        }
        Ink::new(regular(13.), rgb(184, 217, 238))
            .centred()
            .line(p, rect, "▾");
        if !open {
            return menu.open == Some(item.id);
        }
        let screen = ui.ctx().content_rect();
        let width = 226_f32.min(screen.width() - 16.);
        let corner = pos2(
            group.left().min(screen.right() - 8. - width),
            group.bottom(),
        );
        let shown = Area::new(Id::unique(("ribbon-menu", item.id)))
            .kind(UiKind::Menu)
            .order(Order::Foreground)
            .fixed_pos(corner)
            .fade_in(false)
            .show(ui.ctx(), |ui| self.items(ui, width, items));
        menu.frame = Some(shown.response.rect);
        true
    }

    // None of these commands has a port yet. They stay in place, disabled.
    fn items(&self, ui: &mut Ui, width: f32, items: &[(&'static str, &'static str)]) {
        popup(rgb(41, 51, 63), rgb(130, 152, 170), 4., 4).show(ui, |ui| {
            ui.spacing_mut().item_spacing.y = 0.;
            for (label, icon) in items {
                let (_, rect) = ui.allocate_space(vec2(width - 10., 36.));
                let label = self.lang.text(label);
                let spot = Spot {
                    id: label,
                    rect,
                    enabled: false,
                    name: label,
                    tip: "",
                };
                spot.add(ui, &mut Hits::default());
                let p = ui.painter();
                let at = pos2(rect.left() + 9., rect.center().y - 10.5);
                picture(p, Rect::from_min_size(at, vec2(20., 21.)), icon, DISABLED);
                let text = Rect::from_min_max(pos2(rect.left() + 37., rect.top()), rect.max);
                Ink::new(regular(12.), TEXT)
                    .faded(DISABLED)
                    .line(p, text, label);
            }
        });
    }
}

pub(crate) fn popup(fill: Color32, border: Color32, radius: f32, margin: i8) -> Frame {
    Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1., border))
        .corner_radius(radius)
        .inner_margin(Margin::same(margin))
        .shadow(egui::Shadow {
            offset: [0, 8],
            blur: 24,
            spread: 0,
            color: Color32::from_black_alpha(136),
        })
}

fn face(p: &egui::Painter, rect: Rect, active: bool, fade: f32) {
    Skin::flat(NONE, NONE, 3.)
        .hover(rgb(80, 96, 120), rgb(137, 188, 226))
        .paint(p, rect, active, fade);
}

pub(super) fn picture(p: &egui::Painter, rect: Rect, name: &str, fade: f32) {
    let view = vec2(32., 34.);
    let line = rgb(164, 217, 255).gamma_multiply(fade);
    if name == "flatFinish" {
        let shade = TEXT.gamma_multiply(0.08 * fade);
        for (i, path) in icons::FLAT_FINISH.into_iter().enumerate() {
            let stroke = Stroke::new(if i == 3 { 2. } else { 1.65 }, line);
            svg::paint(
                p,
                rect,
                view,
                path,
                stroke,
                if i == 0 { shade } else { NONE },
            );
        }
        return;
    }
    let Some((_, path)) = icons::COMMANDS.iter().find(|(key, _)| *key == name) else {
        return;
    };
    let shade = Color32::from_rgba_unmultiplied(107, 185, 242, 43).gamma_multiply(fade);
    svg::paint(p, rect, view, path, Stroke::new(1.65, line), shade);
}

/// The closed manufacturing selector. Its state and list belong to the app.
pub fn bench(
    ui: &mut Ui,
    rect: Rect,
    lang: Language,
    mode: &str,
    tip: &str,
    open: bool,
) -> Response {
    let spot = Spot {
        id: "bench",
        rect,
        enabled: ui.is_enabled(),
        name: mode,
        tip: if open { "" } else { tip },
    };
    let r = spot.sense(ui, egui::Role::Button, None);
    let p = ui.painter();
    Skin::flat(rgb(48, 67, 87), rgb(101, 126, 152), 6.)
        .hover(rgb(58, 85, 110), rgb(138, 199, 251))
        .paint(p, rect, r.hovered() || open, 1.);
    let pad = if rect.width() < 130. { 5. } else { 9. };
    let inner = Rect::from_min_max(
        pos2(rect.left() + pad, rect.top()),
        pos2(rect.right() - pad - 20., rect.bottom()),
    );
    let middle = rect.center().y;
    let top = Rect::from_min_max(
        inner.left_top(),
        pos2(inner.right(), 2. * (middle - 9.) - inner.top()),
    );
    let title = Ink::new(medium(10.), rgb(177, 202, 223)).spaced(0.45);
    title.line(p, top, lang.text("MANUFATURA"));
    let value = Ink::new(super::bold(12.), rgb(231, 243, 255)).lines(13.92);
    let high = value.height(p, mode, inner.width()).min(27.9);
    let bottom = Rect::from_min_max(
        pos2(inner.left(), middle + 1.),
        pos2(inner.right(), middle + 1. + high),
    );
    value.block(p, bottom, mode);
    let arrow = Rect::from_center_size(pos2(rect.right() - pad - 7., middle), vec2(14., 14.));
    let stroke = Stroke::new(2., rgb(180, 220, 255));
    svg::paint(p, arrow, vec2(16., 16.), icons::CHEVRON, stroke, NONE);
    r
}
