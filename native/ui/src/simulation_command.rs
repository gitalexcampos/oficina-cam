//! Simulation command in the qualified ribbon crop (1440, 1024 and 768 px).
//! The other ribbon groups and tablet items have no controls or tab stops
//! here. The host decides whether to open, restore or close the inspector.
use crate::{localization::Language, render::contact::FACE, timeline::BODY, view_buttons};
use egui::{
    vec2, Align2, Area, Color32 as C, FontFamily, FontId, Key, Modifiers, Order, Painter, Pos2,
    Rect, Response, Role, Sense, Shape, Stroke, StrokeKind, Ui, WidgetInfo,
};

#[derive(Default)]
pub struct Command {
    pub trigger: Option<Rect>,
    pub button: Option<Rect>,
    pub expanded: bool,
    /// 0 = outside this group, 1 = command, 2 = tablet trigger.
    pub focused: u8,
    pub ring: bool,
}

const INK: C = C::from_rgb(228, 239, 248);
const SELECTED: C = C::from_rgb(133, 206, 251);
const DARK: C = C::from_rgb(17, 39, 56);

impl Command {
    /// Call before workspace keyboard handling. Escape belongs to an open
    /// tablet menu. return_focus is the close event, not the closed state.
    /// Returns a real activation even if the host already has the panel open.
    pub fn show(
        &mut self,
        ui: &mut Ui,
        tablet: bool,
        language: Language,
        return_focus: bool,
        active: bool,
    ) -> bool {
        let band = ribbon(ui, tablet);
        let label = language.text("Simular");
        let keyboard = view_buttons::keyboard_input(ui);
        let id = ui.make_persistent_id("ribbon-simulate");
        if !tablet {
            self.expanded = false;
            self.trigger = None;
            // workspace.css: --ribbon-command-width after the preceding groups.
            let width = ((band.width() - 370.) / 20.).clamp(48., 68.);
            let rect =
                Rect::from_min_size(band.min + vec2(1069.578125, 4.), vec2(width, 59.296875));
            self.button = Some(rect);
            let command = control(ui, rect, id, label);
            if return_focus {
                command.request_focus();
            }
            self.observe(&command, 1, keyboard);
            classic(ui.painter(), &command, active, label);
            if self.ring {
                outline(ui.painter(), rect, 3.);
            }
            return command.clicked();
        }

        // tablet.js: touch-narrow changes font, gaps and the preceding buttons.
        let narrow = band.width() < 940.;
        let (left, width) = if narrow {
            (570.78125, 57.9375)
        } else {
            (752.984375, 79.140625)
        };
        let rect = Rect::from_min_size(band.min + vec2(left, 5.5), vec2(width, 44.));
        self.trigger = Some(rect);
        let trigger = control(ui, rect, ui.make_persistent_id("touch-sim"), label);
        let menu = Rect::from_min_size(band.right_bottom() + vec2(-318., 2.), vec2(310., 232.));
        let outside = ui.input(|input| {
            input.events.iter().any(|e| match e {
                egui::Event::PointerButton {
                    pressed: true, pos, ..
                }
                | egui::Event::Touch {
                    phase: egui::TouchPhase::Start,
                    pos,
                    ..
                } => !menu.contains(*pos) && !rect.contains(*pos),
                _ => false,
            })
        });
        if return_focus {
            self.expanded = false;
            trigger.surrender_focus();
        } else if self.expanded && ui.input_mut(|i| i.consume_key(Modifiers::NONE, Key::Escape)) {
            self.expanded = false;
            if self.focused == 2 {
                trigger.request_focus();
            }
        } else if trigger.clicked() {
            self.expanded = !self.expanded;
        } else if outside {
            self.expanded = false;
        }

        self.button = None;
        let mut clicked = false;
        if self.expanded {
            let item =
                Rect::from_min_size(menu.min + vec2(10., 10.), vec2(menu.width() - 20., 50.));
            self.button = Some(item);
            clicked = Area::new(id.with("menu"))
                .order(Order::Foreground)
                .fixed_pos(menu.min)
                .default_size(menu.size())
                .constrain(false)
                .fade_in(false)
                .sense(Sense::click() & !Sense::focusable_noninteractive())
                .show(ui.ctx(), |layer| {
                    layer.set_min_size(menu.size());
                    let command = control(layer, item, id, label);
                    if command.clicked() {
                        command.surrender_focus();
                        return true;
                    }
                    popup(layer.painter(), menu, &command, narrow, active, label);
                    if command.has_focus() {
                        self.observe(&command, 1, keyboard);
                        if self.ring {
                            outline(layer.painter(), item, 5.);
                        }
                    }
                    false
                })
                .inner;
            if clicked {
                self.expanded = false;
                self.button = None;
                trigger.surrender_focus();
            }
        }
        if self.button.is_none() || !ui.memory(|m| m.has_focus(id)) {
            self.observe(&trigger, 2, keyboard);
        }
        let p = ui.painter();
        let selected = self.expanded || trigger.is_pointer_button_down_on();
        let ink = if selected {
            p.rect_filled(rect, 5., SELECTED);
            DARK
        } else {
            INK
        };
        let font = FontId::new(
            if narrow { 11. } else { 13. },
            FontFamily::Name(FACE.into()),
        );
        p.text(
            rect.center(),
            Align2::CENTER_CENTER,
            format!("▷ {label}"),
            font,
            ink,
        );
        if self.focused == 2 && self.ring {
            outline(p, rect, 5.);
        }
        clicked
    }

    // A second tap on the focused trigger retains :focus-visible after Escape.
    fn observe(&mut self, r: &Response, which: u8, keyboard: bool) {
        let retain = self.focused == which && self.ring;
        self.focused = if r.has_focus() { which } else { 0 };
        self.ring = self.focused != 0 && (keyboard || retain);
    }
}

fn control(ui: &Ui, rect: Rect, id: egui::Id, label: &str) -> Response {
    let r = ui.interact(rect, id, Sense::click());
    r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    if r.clicked() {
        r.request_focus();
    }
    r.on_hover_cursor(egui::CursorIcon::PointingHand)
}

fn ribbon(ui: &Ui, tablet: bool) -> Rect {
    let (height, fill, edge) = if tablet {
        (56., C::from_rgb(46, 55, 69), C::from_rgb(82, 97, 115))
    } else {
        (82.296875, C::from_rgb(57, 66, 80), C::from_rgb(88, 99, 115))
    };
    let root = ui.ctx().content_rect();
    let rect = Rect::from_min_size(root.min, vec2(root.width(), height));
    let p = ui.painter();
    p.rect_filled(rect, 0., fill);
    p.rect_filled(
        Rect::from_min_size(rect.left_bottom() - vec2(0., 1.), vec2(rect.width(), 1.)),
        0.,
        edge,
    );
    rect
}

fn outline(p: &Painter, rect: Rect, radius: f32) {
    p.rect_stroke(
        rect.expand(3.),
        radius + 3.,
        Stroke::new(2., C::from_rgb(155, 211, 255)),
        StrokeKind::Inside,
    );
}

// workspace.js, play path M10 5 27 17 10 29z, viewBox 0 0 32 34.
fn play(p: &Painter, center: Pos2, scale: f32, ink: C) {
    let points = [vec2(-6., -12.), vec2(11., 0.), vec2(-6., 12.)];
    p.add(Shape::convex_polygon(
        points.map(|v| center + v * scale).to_vec(),
        C::from_rgba_unmultiplied(107, 185, 242, 43),
        Stroke::new(1.65 * scale, ink),
    ));
}

fn classic(p: &Painter, command: &Response, active: bool, label: &str) {
    let r = command.rect;
    if active || command.hovered() {
        p.rect(
            r,
            3.,
            C::from_rgb(80, 96, 120),
            Stroke::new(1., C::from_rgb(137, 188, 226)),
            StrokeKind::Inside,
        );
    }
    play(
        p,
        r.center_top() + vec2(0., 16.),
        24. / 32.,
        C::from_rgb(164, 217, 255),
    );
    p.text(
        r.center_top() + vec2(0., 43.6484375),
        Align2::CENTER_CENTER,
        label,
        FontId::new(11., FontFamily::Name(BODY.into())),
        C::from_rgb(225, 229, 234),
    );
}

fn popup(p: &Painter, menu: Rect, command: &Response, narrow: bool, active: bool, label: &str) {
    let shadow = egui::epaint::Shadow {
        offset: [0, 14],
        blur: 28,
        spread: 0,
        color: C::from_black_alpha(119),
    };
    p.add(shadow.as_shape(menu, 8));
    p.rect(
        menu,
        8.,
        C::from_rgb(41, 51, 64),
        Stroke::new(1., C::from_rgb(97, 116, 139)),
        StrokeKind::Inside,
    );
    let selected = active || command.is_pointer_button_down_on();
    let (bg, fg) = if selected {
        (SELECTED, DARK)
    } else {
        (C::from_rgb(52, 65, 81), INK)
    };
    let item = command.rect;
    p.rect_filled(item, 5., bg);
    let (icon, gap, px) = if narrow {
        (18., 8., 11.)
    } else {
        (22., 12., 13.)
    };
    let left = item.left_center() + vec2(10., 0.);
    play(
        p,
        left + vec2(icon / 2., 0.),
        icon / 34.,
        if active {
            DARK
        } else {
            C::from_rgb(161, 215, 255)
        },
    );
    p.text(
        left + vec2(icon + gap, 0.),
        Align2::LEFT_CENTER,
        label,
        FontId::new(px, FontFamily::Name(FACE.into())),
        fg,
    );
}
