//! Panels that drop from the tablet ribbon: operations, simulation, more
//! options and the shortcut editor. `.touch-expanded` of tablet.css.
use super::{flat, Operation, Plan, BAR};
use crate::localization::Language;
use crate::shell::{
    fade, header, icons, medium, regular, rgb, ribbon, svg, Hits, Ink, Select, Skin, Spot, NONE,
    TEXT,
};
use egui::{pos2, vec2, Area, Color32, Id, Key, Order, Rect, Response, Sense, Ui, UiKind};
use oficina_parity::editor::preferences::Language as Locale;

const INK: Color32 = rgb(228, 239, 248);
const PANEL: Color32 = rgb(41, 51, 64);
const ITEM: Color32 = rgb(52, 65, 81);

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Panel {
    Operations,
    Simulate,
    More,
    Shortcuts,
}

#[derive(Clone, Copy)]
struct Drag(&'static str);

/// A pin to add or remove, before another one when dropped on it.
pub struct Pin {
    pub id: &'static str,
    pub pin: bool,
    pub before: Option<&'static str>,
}

#[derive(Default)]
pub struct Menus {
    open: Option<Panel>,
    frame: Option<Rect>,
    /// A change made on the shortcuts of the ribbon, applied with the panel.
    ribbon: Option<Pin>,
}

/// The pin being dragged, if any.
pub(super) fn dragged(ui: &Ui) -> Option<&'static str> {
    egui::DragAndDrop::payload::<Drag>(ui.ctx()).map(|d| d.0)
}

/// `.touch-drop`: outline of the area a dragged shortcut would land on.
fn target(ui: &Ui, rect: Rect) {
    if dragged(ui).is_some() && ui.rect_contains_pointer(rect) {
        let stroke = egui::Stroke::new(2., rgb(140, 213, 255));
        ui.painter()
            .rect_stroke(rect, 6., stroke, egui::StrokeKind::Inside);
    }
}

impl Menus {
    /// A tap on a shortcut of the ribbon removes it, a drag moves it.
    pub(super) fn drag(&mut self, r: Response, pin: &'static str) -> Response {
        let r = r.interact(Sense::click_and_drag());
        r.dnd_set_drag_payload(Drag(pin));
        if let Some(dropped) = r.dnd_release_payload::<Drag>() {
            self.ribbon = Some(Pin {
                id: dropped.0,
                pin: true,
                before: Some(pin),
            });
        } else if r.clicked() {
            self.ribbon = Some(Pin {
                id: pin,
                pin: false,
                before: None,
            });
        }
        r
    }

    pub fn is_open(&self) -> bool {
        self.open.is_some()
    }

    /// Area of the open panel, drawn over the scene.
    pub fn area(&self) -> Option<Rect> {
        self.frame
    }

    pub fn shows(&self, panel: Panel) -> bool {
        self.open == Some(panel)
    }

    pub fn close(&mut self) {
        *self = Self::default();
    }

    pub(super) fn toggle(&mut self, trigger: &Response, panel: Panel) {
        if trigger.clicked() {
            self.open = (self.open != Some(panel)).then_some(panel);
            self.frame = None;
        }
    }

    /// Draw the open panel. Esc and a press outside it, below the ribbon or on
    /// the workbench selector, close it. Returns a change of the pinned shortcuts.
    pub fn show(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        plan: &Plan,
        ready: &[&str],
        pins: &[&'static str],
        hits: &mut Hits,
    ) -> Option<Pin> {
        let panel = self.open?;
        let (bar, bench) = (plan.bar, plan.bench);
        let dropped = self.ribbon.take();
        let mut moved = None;
        if panel == Panel::Shortcuts {
            moved = self.outer(ui, plan);
        }
        let frame = self.frame;
        let (escape, outside) = ui.input(|i| {
            let press = i.pointer.any_pressed();
            let at = i.pointer.interact_pos();
            let outside = press
                && frame.is_some_and(|f| {
                    at.is_some_and(|p| !f.contains(p) && (p.y > bar.bottom() || bench.contains(p)))
                });
            (i.key_pressed(Key::Escape), outside)
        });
        if escape || outside && !egui::Popup::is_any_open(ui.ctx()) {
            self.close();
            return None;
        }
        let screen = ui.ctx().content_rect();
        let (left, width) = match panel {
            Panel::Operations => {
                let w = 685_f32.min(screen.width() * 0.96);
                (screen.center().x - w / 2., w)
            }
            Panel::Simulate => (screen.right() - 8. - 310., 310.),
            Panel::More => {
                let w = 348_f32.min(screen.width() - 12.);
                (screen.right() - 8. - w, w)
            }
            Panel::Shortcuts => {
                let w = 760_f32.min(screen.width() - 12.);
                (screen.center().x - w / 2., w)
            }
        };
        let top = bar.top() + BAR + 3.;
        // `max-height` counts the frame of the editor, unlike the inner height.
        let highest = screen.height() - if panel == Panel::Shortcuts { 140. } else { 88. };
        let mut change = None;
        let mut picked = false;
        // One area per panel: a shared one keeps the height of the panel before.
        let area = Area::new(Id::unique(("tablet-menu", panel as u8)))
            .order(Order::Foreground)
            .kind(UiKind::Menu)
            .fixed_pos(pos2(left, top))
            .fade_in(false)
            .show(ui.ctx(), |ui| {
                let (fill, border) = match panel {
                    Panel::Shortcuts => (rgb(35, 46, 60), rgb(96, 120, 144)),
                    _ => (PANEL, rgb(97, 116, 139)),
                };
                let pad = if panel == Panel::More { 12 } else { 9 };
                ribbon::popup(fill, border, 8., pad).show(ui, |ui| {
                    ui.set_width(width - 2. * f32::from(pad) - 2.);
                    ui.set_max_height(highest);
                    egui::ScrollArea::vertical()
                        .id_salt("tablet-menu-scroll")
                        .max_height(highest)
                        .show(ui, |ui| match panel {
                            Panel::Operations => {
                                picked = operations(ui, lang, ready, hits);
                            }
                            Panel::Simulate => simulation(ui, lang, hits),
                            Panel::More => picked = more(ui, lang, hits),
                            Panel::Shortcuts => {
                                change = self.editor(ui, lang, pins, hits);
                            }
                        });
                });
            });
        if let Some(open) = self.open {
            if open == panel {
                self.frame = Some(area.response.rect);
            }
        }
        if picked {
            self.close();
        }
        if let Some(id) = dragged(ui) {
            ghost(ui, lang, id);
        }
        change.or(dropped).or(moved)
    }

    // Drops on the shortcuts of the ribbon add; on the operations button, remove.
    fn outer(&self, ui: &mut Ui, plan: &Plan) -> Option<Pin> {
        let mut change = None;
        for (name, rect, pin) in [
            ("drop-quick", plan.quick, true),
            ("drop-operations", plan.operations, false),
        ] {
            target(ui, rect);
            let id = ui.make_persistent_id(name);
            let zone = ui.interact(rect, id, Sense::hover());
            if let Some(drag) = zone.dnd_release_payload::<Drag>() {
                change = Some(Pin {
                    id: drag.0,
                    pin,
                    before: None,
                });
            }
        }
        change
    }

    fn editor(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        pins: &[&'static str],
        hits: &mut Hits,
    ) -> Option<Pin> {
        let all = flat("OPERAÇÕES");
        let width = ui.available_width();
        let mut change = None;
        let (head, _) = ui.allocate_exact_size(vec2(width, 44.), Sense::hover());
        let p = ui.painter().clone();
        let title = lang.text("Editar atalhos de operações");
        let line = Rect::from_min_size(head.min + vec2(0., 5.), vec2(width - 110., 18.));
        Ink::new(crate::shell::bold(15.), rgb(224, 234, 243)).line(&p, line, title);
        let help = lang.text("Arraste pelo ícone ou toque para mover.");
        let line = line.translate(vec2(0., 20.));
        Ink::new(regular(12.), rgb(174, 196, 215)).line(&p, line, help);
        let name = lang.text("Concluir");
        let ink = Ink::new(medium(13.), rgb(18, 43, 65));
        let w = ink.width(&p, name) + 32.;
        let done = Rect::from_min_size(pos2(head.right() - w, head.top()), vec2(w, 44.));
        let r = spot(ui, "done-pins", done, true, name, hits);
        Skin::flat(rgb(144, 209, 252), NONE, 5.).paint(&p, done, false, 1.);
        ink.centred().line(&p, done, name);
        if r.clicked() {
            self.close();
        }
        ui.add_space(8.);
        // Two even columns below 700 px, with one tile per row.
        let small = ui.ctx().content_rect().width() <= 700.;
        let gap = if small { 6. } else { 10. };
        let left = (width - gap) / if small { 2. } else { 3. };
        let right = width - gap - left;
        let pinned: Vec<Operation> = pins
            .iter()
            .filter_map(|pin| all.iter().find(|o| o.pin == *pin).copied())
            .collect();
        let rest: Vec<Operation> = all
            .iter()
            .copied()
            .filter(|o| !pins.contains(&o.pin))
            .collect();
        let across = if small { 1 } else { 2 };
        let rows = rest.len().div_ceil(across).max(pinned.len()).max(1);
        let tall = 42. + 54. * rows as f32;
        let (body, _) = ui.allocate_exact_size(vec2(width, tall), Sense::hover());
        let boxes = [
            Rect::from_min_size(body.min, vec2(left, tall)),
            Rect::from_min_size(body.min + vec2(left + gap, 0.), vec2(right, tall)),
        ];
        let p = ui.painter().clone();
        Skin::flat(rgb(39, 60, 80), rgb(80, 116, 147), 7.).paint(&p, boxes[0], false, 1.);
        Skin::flat(rgb(41, 53, 68), rgb(70, 88, 107), 7.).paint(&p, boxes[1], false, 1.);
        let heading = Ink::new(medium(13.), rgb(186, 220, 247));
        let plus = format!("+ {}", lang.text("Operações"));
        for (area, text) in [(boxes[0], lang.text("Atalhos")), (boxes[1], plus.as_str())] {
            let line =
                Rect::from_min_size(area.min + vec2(14., 10.), vec2(area.width() - 20., 18.));
            heading.line(&p, line, text);
        }
        let zones = [
            ui.interact(boxes[0], ui.make_persistent_id("pins-zone"), Sense::hover()),
            ui.interact(
                boxes[1],
                ui.make_persistent_id("catalog-zone"),
                Sense::hover(),
            ),
        ];
        for (side, list) in [pinned.as_slice(), rest.as_slice()].into_iter().enumerate() {
            let area = boxes[side];
            let columns = if side == 0 { 1 } else { across };
            let w = (area.width() - 18. - 6. * (columns - 1) as f32) / columns as f32;
            for (i, item) in list.iter().enumerate() {
                let at = area.min
                    + vec2(
                        9. + (w + 6.) * (i % columns) as f32,
                        36. + 54. * (i / columns) as f32,
                    );
                let rect = Rect::from_min_size(at, vec2(w, 48.));
                change = tile(ui, lang, *item, rect, side == 0, hits).or(change);
            }
        }
        if pinned.is_empty() {
            let rect = Rect::from_min_size(boxes[0].min + vec2(9., 38.), vec2(left - 18., 54.));
            Skin::flat(NONE, rgb(126, 172, 202), 5.).paint(&p, rect, false, 1.);
            Ink::new(regular(12.), rgb(175, 215, 245)).centred().line(
                &p,
                rect,
                lang.text("Arraste para cá"),
            );
        }
        for area in boxes {
            target(ui, area);
        }
        for (side, zone) in zones.into_iter().enumerate() {
            if let Some(drag) = zone.dnd_release_payload::<Drag>() {
                change = change.or(Some(Pin {
                    id: drag.0,
                    pin: side == 0,
                    before: None,
                }));
            }
        }
        change
    }
}

/// `.touch-drag-ghost`: the name of the dragged command above the finger.
fn ghost(ui: &Ui, lang: Language, pin: &str) {
    let Some(at) = ui.input(|i| i.pointer.interact_pos()) else {
        return;
    };
    let Some(item) = flat("OPERAÇÕES").into_iter().find(|o| o.pin == pin) else {
        return;
    };
    let name = lang.text(item.label);
    let layer = egui::LayerId::new(Order::Tooltip, Id::unique("drag-ghost"));
    let p = ui.ctx().layer_painter(layer);
    let ink = Ink::new(medium(13.), rgb(16, 39, 54));
    let size = vec2(ink.width(&p, name) + 28., 36.);
    let min = pos2(at.x - size.x / 2., at.y - size.y * 1.2);
    let rect = Rect::from_min_size(min, size);
    p.rect_filled(rect, 6., rgb(173, 224, 255));
    ink.centred().line(&p, rect, name);
}

fn spot(ui: &mut Ui, id: &str, rect: Rect, enabled: bool, name: &str, hits: &mut Hits) -> Response {
    Spot {
        id,
        rect,
        enabled,
        name,
        tip: "",
    }
    .add(ui, hits)
}

fn tile(
    ui: &mut Ui,
    lang: Language,
    item: Operation,
    rect: Rect,
    pinned: bool,
    hits: &mut Hits,
) -> Option<Pin> {
    let name = lang.text(item.label);
    let (sign, action, prefix) = if pinned {
        ("−", "Remover dos atalhos", "unpin")
    } else {
        ("+", "Adicionar aos atalhos", "pin")
    };
    let id = if item.id == "zlevel" {
        format!("{prefix}-z")
    } else {
        format!("{prefix}-{}", item.id)
    };
    let tip = format!("{} · {name}", lang.text(action));
    // One widget for the tap and the drag: a second one on top takes the tap.
    let r = spot(ui, &id, rect, true, &tip, hits).interact(Sense::click_and_drag());
    r.dnd_set_drag_payload(Drag(item.pin));
    let p = ui.painter().clone();
    let (fill, border) = if pinned {
        (rgb(55, 86, 117), rgb(84, 131, 170))
    } else {
        (rgb(53, 70, 90), rgb(73, 95, 118))
    };
    Skin::flat(fill, border, 6.)
        .hover(rgb(69, 100, 132), rgb(137, 186, 223))
        .paint(&p, rect, r.hovered(), 1.);
    let fade = if dragged(ui) == Some(item.pin) {
        0.45
    } else {
        1.
    };
    let icon = Rect::from_min_size(
        pos2(rect.left() + 9., rect.center().y - 14.),
        vec2(25., 28.),
    );
    ribbon::picture(&p, icon, item.icon, fade);
    let text = Rect::from_min_max(
        pos2(rect.left() + 44., rect.top()),
        pos2(rect.right() - 28., rect.bottom()),
    );
    Ink::new(regular(12.), rgb(240, 246, 251))
        .faded(fade)
        .block(&p, text, name);
    let mark = Rect::from_min_max(pos2(rect.right() - 26., rect.top()), rect.max);
    Ink::new(medium(18.), rgb(169, 218, 250))
        .centred()
        .line(&p, mark, sign);
    if let Some(dropped) = r.dnd_release_payload::<Drag>() {
        return Some(Pin {
            id: dropped.0,
            pin: pinned,
            before: Some(item.pin),
        });
    }
    r.clicked().then_some(Pin {
        id: item.pin,
        pin: !pinned,
        before: None,
    })
}

/// A row of the drop down lists: icon and label.
fn row(
    ui: &mut Ui,
    rect: Rect,
    id: &str,
    label: &str,
    icon: &str,
    on: bool,
    hits: &mut Hits,
) -> bool {
    let r = spot(ui, id, rect, on, label, hits);
    let p = ui.painter();
    Skin::flat(ITEM, NONE, 5.)
        .hover(rgb(64, 86, 107), rgb(99, 132, 161))
        .paint(p, rect, on && r.hovered(), 1.);
    let fade = fade(on);
    let at = pos2(rect.left() + 11., rect.center().y - 11.);
    ribbon::picture(p, Rect::from_min_size(at, vec2(20., 22.)), icon, fade);
    let text = Rect::from_min_max(
        pos2(rect.left() + 43., rect.top()),
        pos2(rect.right() - 6., rect.bottom()),
    );
    Ink::new(medium(13.), INK).faded(fade).block(p, text, label);
    on && r.clicked()
}

// Unlike the page, a command the client cannot run stays in its place.
fn operations(ui: &mut Ui, lang: Language, ready: &[&str], hits: &mut Hits) -> bool {
    let all = flat("OPERAÇÕES");
    let width = ui.available_width();
    let columns = if ui.ctx().content_rect().width() <= 700. {
        2
    } else {
        3
    };
    let w = (width - 4. * (columns - 1) as f32) / columns as f32;
    let tall = 54. * all.len().div_ceil(columns) as f32 - 4.;
    let (area, _) = ui.allocate_exact_size(vec2(width, tall), Sense::hover());
    let mut picked = false;
    for (i, item) in all.into_iter().enumerate() {
        let at = area.min + vec2((w + 4.) * (i % columns) as f32, 54. * (i / columns) as f32);
        let rect = Rect::from_min_size(at, vec2(w, 50.));
        let on = ready.contains(&item.id);
        picked |= row(
            ui,
            rect,
            item.id,
            lang.text(item.label),
            item.icon,
            on,
            hits,
        );
    }
    picked
}

fn simulation(ui: &mut Ui, lang: Language, hits: &mut Hits) {
    let list = flat("AÇÕES");
    let width = ui.available_width();
    let tall = 54. * list.len() as f32 - 4.;
    let (area, _) = ui.allocate_exact_size(vec2(width, tall), Sense::hover());
    for (i, item) in list.into_iter().enumerate() {
        let rect = Rect::from_min_size(area.min + vec2(0., 54. * i as f32), vec2(width, 50.));
        row(
            ui,
            rect,
            item.id,
            lang.text(item.label),
            item.icon,
            false,
            hits,
        );
    }
}

/// `.touch-more-panel`: libraries and what the header holds on the desktop.
fn more(ui: &mut Ui, lang: Language, hits: &mut Hits) -> bool {
    let width = ui.available_width();
    let (area, _) = ui.allocate_exact_size(vec2(width, 326.), Sense::hover());
    let mut picked = false;
    let tile = (width - 12.) / 3.;
    for (i, item) in flat("BIBLIOTECA").into_iter().enumerate() {
        let at = area.min + vec2((tile + 6.) * i as f32, 0.);
        let rect = Rect::from_min_size(at, vec2(tile, 76.));
        let label = lang.text(item.label);
        spot(ui, item.id, rect, false, label, hits);
        let p = ui.painter();
        Skin::flat(ITEM, rgb(73, 92, 113), 7.).paint(p, rect, false, 1.);
        let fade = fade(false);
        let icon = Rect::from_min_size(
            pos2(rect.center().x - 11., rect.top() + 13.),
            vec2(22., 22.),
        );
        ribbon::picture(p, icon, item.icon, fade);
        let text = Rect::from_min_max(
            pos2(rect.left() + 4., rect.top() + 43.),
            pos2(rect.right() - 4., rect.bottom() - 6.),
        );
        Ink::new(medium(12.), INK)
            .faded(fade)
            .centred()
            .line(p, text, label);
    }
    let full = |y: f32| Rect::from_min_size(area.min + vec2(0., y), vec2(width, 44.));
    let wide = |ui: &mut Ui, y, id: &str, label: &str, on: bool, border, hits: &mut Hits| {
        let rect = full(y);
        let r = spot(ui, id, rect, on, label, hits);
        let p = ui.painter();
        Skin::flat(ITEM, border, 6.)
            .hover(rgb(64, 86, 107), rgb(99, 132, 161))
            .paint(p, rect, on && r.hovered(), 1.);
        let ink = Ink::new(regular(13.), TEXT).faded(fade(on));
        if id == "settings" {
            glyph(p, rect, label, ink, Glyph::Gear);
        } else {
            ink.centred().line(p, rect, label);
        }
        on && r.clicked()
    };
    let name = lang.text("Configurações do aplicativo");
    picked |= wide(ui, 82., "settings", name, true, NONE, hits);
    let codes = Locale::ALL.map(Locale::code);
    let options: [(&str, &str); 10] = std::array::from_fn(|i| (codes[i], header::NAMES[i]));
    let rect = full(132.).shrink2(vec2(8., 0.));
    // The options are hits named by language code. The app applies them.
    Select {
        spot: Spot {
            id: "language",
            rect,
            enabled: true,
            name: lang.text("Idioma"),
            tip: "",
        },
        skin: Skin::flat(rgb(36, 43, 53), rgb(89, 102, 119), 3.),
        ink: Ink::new(regular(13.), TEXT),
        padding: 12.,
        options: &options,
        current: lang as usize,
        fade: 1.,
    }
    .show(ui, hits);
    picked |= wide(
        ui,
        182.,
        "help",
        lang.text("Ajuda"),
        false,
        rgb(100, 120, 140),
        hits,
    );
    let name = lang.text("Baixar versão desktop");
    picked |= wide(ui, 232., "download", name, true, rgb(100, 120, 140), hits);
    let half = (width - 6.) / 2.;
    for (i, (id, label)) in [("ebook", "E-book"), ("github", "GitHub")]
        .into_iter()
        .enumerate()
    {
        let at = area.min + vec2((half + 6.) * i as f32, 282.);
        let rect = Rect::from_min_size(at, vec2(half, 44.));
        let r = spot(ui, id, rect, true, label, hits);
        let p = ui.painter();
        Skin::flat(ITEM, NONE, 6.).paint(p, rect, r.hovered(), 1.);
        let color = if i == 0 { rgb(176, 170, 255) } else { TEXT };
        let ink = Ink::new(regular(13.), color);
        let icon = if i == 0 { Glyph::Book } else { Glyph::GitHub };
        glyph(p, rect, label, ink, icon);
        picked |= r.clicked();
    }
    picked
}

enum Glyph {
    Gear,
    Book,
    GitHub,
}

/// Icon and label centred together, with the drawings of the desktop header.
fn glyph(p: &egui::Painter, rect: Rect, label: &str, ink: Ink, icon: Glyph) {
    const SIZE: f32 = 18.;
    let width = ink.width(p, label);
    let left = rect.center().x - (SIZE + 8. + width) / 2.;
    let at = pos2(left, rect.center().y - SIZE / 2.);
    let area = Rect::from_min_size(at, vec2(SIZE, SIZE));
    let color = ink.color;
    let view = vec2(24., 24.);
    match icon {
        Glyph::Gear => {
            // The page writes the `⚙` character, drawn solid by the system font.
            p.circle_filled(area.center(), 6., color);
            for tooth in 0..8 {
                let (sin, cos) = (tooth as f32 * std::f32::consts::FRAC_PI_4).sin_cos();
                p.circle_filled(area.center() + vec2(cos, sin) * 6.2, 2.2, color);
            }
        }
        Glyph::Book => {
            for path in icons::EBOOK {
                svg::paint(p, area, view, path, egui::Stroke::new(1.7, color), NONE);
            }
        }
        Glyph::GitHub => {
            let stroke = egui::Stroke::new(0.5, color);
            svg::paint(p, area, view, icons::GITHUB, stroke, color);
        }
    }
    let text = Rect::from_min_max(pos2(area.right() + 8., rect.top()), rect.max);
    ink.line(p, text, label);
}
