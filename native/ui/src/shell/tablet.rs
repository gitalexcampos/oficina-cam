//! Tablet chrome of src/ui/tablet.js and tablet.css at fe9df17: the one row
//! ribbon, its drop down panels, the shortcut editor and the scene extras.
//! Measured at 1024×768 and 1280×800. Like the rest of `shell`, it receives
//! ready data and returns the controls drawn.
mod menus;

use super::{fade, icons, medium, regular, rgb, ribbon, svg, Hits, Ink, Skin, Spot, NONE};
use crate::localization::Language;
use egui::{pos2, vec2, Color32, Rect, Response, Stroke, Ui};
pub use menus::{Menus, Panel};

pub const BAR: f32 = 56.;
pub const TABS: f32 = 44.;
const HIGH: f32 = 44.;
const GAP: f32 = 5.;
const INK: Color32 = rgb(228, 239, 248);

/// A command that can be pinned: every entry of the operations menu.
#[derive(Clone, Copy)]
pub struct Operation {
    /// Hit of the command, the same the classic ribbon sends.
    pub id: &'static str,
    /// Identifier of the pin, `data-cam-help` of the page.
    pub pin: &'static str,
    pub label: &'static str,
    pub icon: &'static str,
}

fn group(title: &str) -> &'static [ribbon::Command] {
    let found = ribbon::GROUPS.iter().find(|g| g.0 == title);
    found.map_or(&[], |g| g.1)
}

/// The commands of a group, each followed by the ones of its arrow menu.
fn flat(title: &str) -> Vec<Operation> {
    let mut list = Vec::new();
    for command in group(title) {
        let pin = if command.id == "zlevel" {
            "zContour"
        } else {
            command.id
        };
        list.push(Operation {
            id: command.id,
            pin,
            label: command.label,
            icon: command.icon,
        });
        for &(label, icon) in command.menu.map_or(&[][..], |m| m.1) {
            list.push(Operation {
                id: label,
                pin: label,
                label,
                icon,
            });
        }
    }
    list
}

pub struct Ribbon<'a> {
    pub lang: Language,
    /// Commands that work in this state. Any other one is drawn disabled.
    pub ready: &'a [&'a str],
    pub xyz: bool,
    pub pins: &'a [&'static str],
}

/// Boxes of the bar, computed before the selector is drawn.
pub struct Plan {
    pub bar: Rect,
    pub bench: Rect,
    setup: Rect,
    quick: Rect,
    shortcuts: Vec<(Operation, Rect)>,
    operations: Rect,
    pencil: Rect,
    simulate: Rect,
    post: Rect,
    more: Rect,
    column: bool,
    pub narrow: bool,
    pub small: bool,
}

impl Ribbon<'_> {
    fn width(&self, ui: &Ui, text: &str, size: f32) -> f32 {
        Ink::new(medium(size), INK).width(ui.painter(), text)
    }

    pub fn plan(&self, ui: &Ui, top: f32, editing: bool) -> Plan {
        let screen = ui.ctx().content_rect();
        let width = screen.width();
        let bar = Rect::from_min_size(pos2(screen.left(), top), vec2(width, BAR));
        let y = top + 5.5;
        let column = width <= 1080.;
        // `.touch-narrow` below 940 px and the rules of `max-width:700px`.
        let narrow = width < 940.;
        let small = width <= 700.;
        let bench = if small {
            78_f32.min(width * 0.22)
        } else if width <= 860. {
            124.
        } else if column {
            154.
        } else {
            152_f32.min(width * 0.18)
        };
        let bench = Rect::from_min_size(pos2(bar.left() + 8., y), vec2(bench, HIGH));
        let after = |left: f32, w: f32| Rect::from_min_size(pos2(left, y), vec2(w, HIGH));
        let icon_label = |key| {
            if small {
                HIGH
            } else if narrow {
                (8. + self.width(ui, self.lang.text(key), 11.)).max(HIGH)
            } else {
                2. + 18. + 22. + 6. + self.width(ui, self.lang.text(key), 13.)
            }
        };
        let size = if narrow { 11. } else { 13. };
        let trigger = |name: String| {
            if small {
                HIGH
            } else {
                self.width(ui, &name, size) + if narrow { 8. } else { 20. }
            }
        };
        let setup = after(bench.right() + GAP, icon_label("Configuração"));
        let more = after(bar.right() - 8. - HIGH, HIGH);
        let post = icon_label("Pós-processar");
        let post = after(more.left() - GAP - post, post);
        let simulate = trigger(format!("▷ {}", self.lang.text("Simular")));
        let simulate = after(post.left() - GAP - simulate, simulate);
        let operations = trigger(format!("+ {}", self.lang.text("Operações")));
        let all = flat("OPERAÇÕES");
        let pinned: Vec<Operation> = self
            .pins
            .iter()
            .filter_map(|pin| all.iter().find(|o| o.pin == *pin).copied())
            .filter(|_| self.xyz)
            .collect();
        let start = setup.right() + GAP;
        let room = (simulate.left() - 3. * GAP - operations - HIGH - start).max(0.);
        let mut x = start + 7.;
        let mut shortcuts = Vec::new();
        for item in pinned {
            let label = self.lang.text(item.label);
            let w = if small {
                HIGH
            } else if column {
                let limit = if width <= 940. { 78. } else { 106. };
                let pad = if width <= 940. { 8. } else { 10. };
                self.width(ui, label, 11.).min(limit).max(20.) + pad
            } else {
                2. + 14. + 24. + 6. + self.width(ui, label, 12.).min(106.)
            };
            shortcuts.push((item, after(x, w)));
            x += w + 3.;
        }
        let content = if !shortcuts.is_empty() {
            x - 3. - start
        } else if editing {
            73.
        } else {
            0.
        };
        let quick = after(start, content.min(room));
        let next = if content > 0. {
            quick.right() + GAP
        } else {
            start
        };
        let operations = after(next, operations);
        let pencil = after(operations.right() + GAP, HIGH);
        Plan {
            bar,
            bench,
            setup,
            quick,
            shortcuts,
            operations,
            pencil,
            simulate,
            post,
            more,
            column,
            narrow,
            small,
        }
    }

    pub fn background(&self, ui: &Ui, plan: &Plan) {
        let p = ui.painter();
        p.rect_filled(plan.bar, 0., rgb(46, 55, 69));
        p.hline(
            plan.bar.x_range(),
            plan.bar.bottom() - 0.5,
            Stroke::new(1., rgb(82, 97, 115)),
        );
    }

    /// Call after the selector, which comes first in the Tab order.
    pub fn show(&self, ui: &mut Ui, plan: &Plan, menus: &mut Menus, hits: &mut Hits) {
        let l = self.lang;
        self.command(
            ui,
            plan,
            ("setup", plan.setup, false),
            l.text("Configuração"),
            "setup",
            hits,
        );
        if plan.quick.width() > 0. {
            self.quick(ui, plan, menus, hits);
        }
        // The 4-axis workbenches hide the whole operations group, as in the classic ribbon.
        if self.xyz {
            let name = format!("+ {}", l.text("Operações"));
            let on = menus.shows(menus::Panel::Operations);
            let face = plan.face(&name, "+", 25.);
            let r = trigger(ui, "operations", plan.operations, face, on, true, hits);
            menus.toggle(&r, menus::Panel::Operations);
            let name = l.text("Editar atalhos de operações");
            let editing = menus.shows(menus::Panel::Shortcuts);
            let spot = Spot {
                id: "shortcuts",
                rect: plan.pencil,
                enabled: true,
                name,
                tip: name,
            };
            let r = spot.add(ui, hits);
            let p = ui.painter();
            if editing {
                Skin::flat(rgb(133, 206, 251), NONE, 6.).paint(p, plan.pencil, false, 1.);
            } else {
                Skin::flat(NONE, NONE, 6.)
                    .hover(rgb(64, 81, 102), NONE)
                    .paint(p, plan.pencil, r.hovered(), 1.);
            }
            let icon = Rect::from_center_size(plan.pencil.center(), vec2(19., 19.));
            let (path, color) = if editing {
                ("M4 12l5 5L20 6", rgb(17, 39, 56))
            } else {
                (
                    "M4 16L16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1z M14 6l4 4",
                    rgb(171, 194, 214),
                )
            };
            svg::paint(p, icon, vec2(24., 24.), path, Stroke::new(1.8, color), NONE);
            menus.toggle(&r, menus::Panel::Shortcuts);
        } else if menus.shows(menus::Panel::Operations) || menus.shows(menus::Panel::Shortcuts) {
            menus.close();
        }
        let name = format!("▷ {}", l.text("Simular"));
        let on = menus.shows(menus::Panel::Simulate);
        let face = plan.face(&name, "▷", 22.);
        let r = trigger(ui, "simulate-menu", plan.simulate, face, on, false, hits);
        menus.toggle(&r, menus::Panel::Simulate);
        let name = l.text("Pós-processar");
        self.command(ui, plan, ("post", plan.post, false), name, "export", hits);
        let on = menus.shows(menus::Panel::More);
        let spot = Spot {
            id: "more",
            rect: plan.more,
            enabled: true,
            name: l.text("Mais opções"),
            tip: "",
        };
        let r = spot.add(ui, hits);
        let p = ui.painter();
        let color = if on {
            Skin::flat(rgb(133, 206, 251), NONE, 5.).paint(p, plan.more, false, 1.);
            rgb(17, 39, 56)
        } else {
            INK
        };
        Ink::new(medium(13.), color)
            .centred()
            .line(p, plan.more, "•••");
        menus.toggle(&r, menus::Panel::More);
    }

    fn quick(&self, ui: &mut Ui, plan: &Plan, menus: &mut Menus, hits: &mut Hits) {
        let l = self.lang;
        let p = ui.painter().clone();
        p.vline(
            plan.quick.left() + 0.5,
            plan.quick.y_range(),
            Stroke::new(1., rgb(82, 97, 115)),
        );
        if plan.shortcuts.is_empty() {
            let box_ = Rect::from_min_size(plan.quick.min + vec2(7., 0.), vec2(66., HIGH));
            Skin::flat(NONE, rgb(126, 172, 202), 6.).paint(&p, box_, false, 1.);
            Ink::new(regular(19.), rgb(159, 207, 242))
                .centred()
                .line(&p, box_, "+");
            return;
        }
        let clip = ui.clip_rect();
        ui.set_clip_rect(plan.quick.intersect(clip));
        let editing = menus.shows(menus::Panel::Shortcuts);
        for (item, rect) in &plan.shortcuts {
            // While editing, a tap removes the shortcut and a drag moves it.
            let enabled = editing || self.ready.contains(&item.id);
            let name = l.text(item.label);
            let id = if item.id == "zlevel" {
                "quick-z".to_owned()
            } else {
                format!("quick-{}", item.id)
            };
            let spot = Spot {
                id: &id,
                rect: *rect,
                enabled,
                name,
                tip: name,
            };
            let mut r = spot.add(ui, hits);
            if editing {
                r = menus.drag(r, item.pin);
            }
            let p = ui.painter();
            Skin::flat(NONE, NONE, 5.)
                .hover(rgb(64, 86, 107), rgb(99, 132, 161))
                .paint(p, *rect, enabled && r.hovered(), 1.);
            let mut fade = if enabled { 1. } else { 0.43 };
            if menus::dragged(ui) == Some(item.pin) {
                fade = 0.45;
            }
            let ink = Ink::new(medium(if plan.column { 11. } else { 12. }), INK).faded(fade);
            if plan.small {
                let icon = Rect::from_center_size(rect.center(), vec2(24., 25.));
                ribbon::picture(p, icon, item.icon, fade);
            } else if plan.column {
                // `.touch-shortcut>svg` grows again below 860 px.
                let size = if plan.bar.width() <= 860. {
                    vec2(24., 25.)
                } else {
                    vec2(20., 20.)
                };
                let icon =
                    Rect::from_min_size(pos2(rect.center().x - size.x / 2., rect.top() + 3.), size);
                ribbon::picture(p, icon, item.icon, fade);
                let text = Rect::from_min_max(
                    pos2(rect.left() + 3., rect.top() + 26.),
                    pos2(rect.right() - 3., rect.bottom() - 4.),
                );
                ink.centred().line(p, text, name);
            } else {
                let icon = Rect::from_min_size(rect.min + vec2(8., 9.), vec2(24., 26.));
                ribbon::picture(p, icon, item.icon, fade);
                let text = Rect::from_min_max(
                    pos2(rect.left() + 38., rect.top()),
                    pos2(rect.right() - 6., rect.bottom()),
                );
                ink.line(p, text, name);
            }
        }
        ui.set_clip_rect(clip);
    }

    // Icon and label side by side, stacked on a narrow window.
    fn command(
        &self,
        ui: &mut Ui,
        plan: &Plan,
        (id, rect, enabled): (&str, Rect, bool),
        label: &str,
        icon: &str,
        hits: &mut Hits,
    ) {
        let spot = Spot {
            id,
            rect,
            enabled,
            name: label,
            tip: "",
        };
        let r = spot.add(ui, hits);
        let p = ui.painter();
        Skin::flat(NONE, NONE, 5.)
            .hover(rgb(64, 86, 107), rgb(99, 132, 161))
            .paint(p, rect, enabled && r.hovered(), 1.);
        let fade = fade(enabled);
        let name = icon;
        if plan.small {
            let icon = Rect::from_center_size(rect.center(), vec2(23., 24.));
            ribbon::picture(p, icon, name, fade);
            return;
        }
        if plan.narrow {
            let at = pos2(rect.center().x - 9., rect.top() + 6.);
            ribbon::picture(p, Rect::from_min_size(at, vec2(18., 18.)), name, fade);
            let text = Rect::from_min_max(
                pos2(rect.left() + 3., rect.top() + 26.),
                pos2(rect.right() - 3., rect.bottom() - 4.),
            );
            Ink::new(medium(11.), INK)
                .faded(fade)
                .centred()
                .line(p, text, label);
            return;
        }
        let at = pos2(rect.left() + 10., rect.center().y - 11.);
        ribbon::picture(p, Rect::from_min_size(at, vec2(22., 22.)), icon, fade);
        let text = Rect::from_min_max(
            pos2(rect.left() + 38., rect.top()),
            pos2(rect.right() - 9., rect.bottom()),
        );
        Ink::new(medium(13.), INK).faded(fade).line(p, text, label);
    }
}

impl Plan {
    /// Text and size of a trigger: below 700 px only its sign is left.
    fn face<'a>(&self, name: &'a str, sign: &'a str, size: f32) -> (&'a str, &'a str, f32) {
        if self.small {
            (name, sign, size)
        } else {
            (name, name, if self.narrow { 11. } else { 13. })
        }
    }
}

/// `.touch-trigger`: light blue while its panel is open.
fn trigger(
    ui: &mut Ui,
    id: &str,
    rect: Rect,
    (label, text, size): (&str, &str, f32),
    open: bool,
    framed: bool,
    hits: &mut Hits,
) -> Response {
    let spot = Spot {
        id,
        rect,
        enabled: true,
        name: label,
        tip: "",
    };
    let r = spot.add(ui, hits);
    let p = ui.painter();
    let mut color = INK;
    if open {
        Skin::flat(rgb(133, 206, 251), NONE, 5.).paint(p, rect, false, 1.);
        color = rgb(17, 39, 56);
    } else if framed {
        Skin::flat(rgb(52, 77, 100), rgb(95, 147, 188), 5.).paint(p, rect, false, 1.);
    }
    Ink::new(medium(size), color).centred().line(p, rect, text);
    r
}

/// The closed manufacturing selector, with the icon of the mode.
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
    let fill = if open {
        rgb(133, 206, 251)
    } else {
        rgb(48, 67, 87)
    };
    Skin::flat(fill, rgb(97, 123, 148), 5.).paint(p, rect, false, 1.);
    let ink = |color| if open { rgb(17, 39, 56) } else { color };
    let mut left = rect.left() + 9.;
    if rect.width() > 124. {
        let icon = Rect::from_min_size(pos2(left, rect.center().y - 14.), vec2(28., 28.));
        ribbon::picture(p, icon, "setup", 1.);
        left += 36.;
    }
    let text = Rect::from_min_max(
        pos2(left, rect.top()),
        pos2(rect.right() - 23., rect.bottom()),
    );
    let titled = ui.ctx().content_rect().width() > 700.;
    if titled {
        let title = Ink::new(medium(9.), ink(rgb(177, 202, 223))).spaced(0.45);
        let line = Rect::from_min_size(pos2(left, rect.top() + 9.), vec2(text.width(), 10.));
        title.line(p, line, lang.text("MANUFATURA"));
    }
    let top = if titled { 21. } else { 15. };
    let line = Rect::from_min_size(pos2(left, rect.top() + top), vec2(text.width(), 14.));
    Ink::new(super::bold(12.), ink(rgb(228, 239, 248))).line(p, line, mode);
    let arrow = Rect::from_center_size(pos2(rect.right() - 16., rect.center().y), vec2(14., 14.));
    let stroke = Stroke::new(2., ink(rgb(180, 220, 255)));
    svg::paint(p, arrow, vec2(16., 16.), icons::CHEVRON, stroke, NONE);
    r
}

/// `#pick-zero` before the views, and the gesture hint at the bottom.
pub fn scene(ui: &mut Ui, view: Rect, lang: Language, first_view: Rect, hits: &mut Hits) {
    let name = lang.text("Definir zero");
    let label = format!("⊙ {name}");
    let ink = Ink::new(regular(11.), rgb(201, 237, 171)).centred();
    let width = ink.width(ui.painter(), &label) + 14.;
    let zero = Rect::from_min_size(
        pos2(first_view.left() - 2. - width, first_view.top()),
        vec2(width, HIGH),
    );
    let spot = Spot {
        id: "pick-zero",
        rect: zero,
        enabled: false,
        name,
        tip: lang.text("Escolher o zero no topo ou na base do bloco"),
    };
    spot.add(ui, hits);
    let p = ui.painter().with_clip_rect(view);
    let fill = Color32::from_rgba_unmultiplied(52, 60, 71, 232);
    let faded = super::DISABLED;
    Skin::flat(fill, rgb(124, 156, 103), 3.).paint(&p, zero, false, faded);
    ink.faded(faded).line(&p, zero, &label);
    let line = Rect::from_min_size(
        view.left_bottom() + vec2(12., -24.),
        vec2((view.width() - 125.).max(0.), 15.),
    );
    let hint = lang.text("Um dedo: girar · Dois dedos: mover · Pinça: zoom");
    Ink::new(regular(11.), rgb(165, 175, 187)).line(&p, line, hint);
}
