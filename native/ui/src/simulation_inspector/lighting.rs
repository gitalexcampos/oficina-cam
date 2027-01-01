//! Presentation-only controls from the shared simulation inspector.

use crate::localization::Language;
use egui::{
    accesskit::{Action, ActionData},
    pos2, vec2, Align2, Color32, Event, EventFilter, FontId, Frame, Key, Painter, PointerButton,
    Popup, Rect, Response, Role, Sense, Shape, Stroke, StrokeKind, Ui, WidgetInfo,
};
use oficina_parity::editor::touch_navigation::{Input, Phase};

const IDS: [&str; 3] = ["sim-lighting", "sim-light-angle", "sim-contrast"];
const OPTIONS: [&str; 2] = ["Estúdio", "Luz rasante · realçar marcas"];
const INK: Color32 = Color32::from_rgb(216, 234, 250);
const FILL: Color32 = Color32::from_rgb(36, 43, 53);
const LINE: Color32 = Color32::from_rgb(83, 98, 115);
const ACCENT: Color32 = Color32::from_rgb(146, 208, 250);
const THUMB: f32 = 7.5;
const STEP: u16 = 5;

pub struct Lighting {
    pub language: Language,
    pub grazing: bool,
    pub angle: u16,
    pub contrast: u8,
    pub boxes: [Option<Rect>; 3],
    pub focused: u8,
    pub ring: bool,
    pending: Option<bool>,
    captured: [bool; 2],
    finger: [Option<u64>; 2],
    keyboard: bool,
}

impl Default for Lighting {
    fn default() -> Self {
        Self {
            language: Language::default(),
            grazing: false,
            angle: 315,
            contrast: 60,
            boxes: [None; 3],
            focused: 0,
            ring: false,
            pending: None,
            captured: [false; 2],
            finger: [None; 2],
            keyboard: false,
        }
    }
}

impl Lighting {
    /// `top` is the unpadded scroll origin. A closed disclosure has no clip.
    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        clip: Option<Rect>,
        top: f32,
        contacts: &[Input],
        layout: super::Layout,
    ) -> u32 {
        let ids = IDS.map(|id| ui.make_persistent_id(id));
        self.boxes = [None; 3];
        self.focused = 0;
        self.ring = false;
        let Some(clip) = clip.filter(|r| r.width() > 50. && r.height() > 0.) else {
            self.pending = None;
            self.captured = [false; 2];
            self.finger = [None; 2];
            for id in ids {
                ui.memory_mut(|m| m.surrender_focus(id));
            }
            return 0;
        };

        ui.input(|i| {
            for event in &i.events {
                match event {
                    Event::Key { pressed: true, .. } => self.keyboard = true,
                    // Edge retains :focus-visible on the already focused
                    // range when a finger changes it after keyboard navigation.
                    Event::PointerButton { .. }
                        if contacts.is_empty()
                            && !i.events.iter().any(|e| matches!(e, Event::Touch { .. })) =>
                    {
                        self.keyboard = false
                    }
                    _ => {}
                }
            }
        });
        let row = |y, height| {
            Rect::from_min_size(
                pos2(clip.left() + layout.inset(), top + y),
                vec2(clip.width() - 2. * layout.inset(), height),
            )
        };
        let select_top = layout.lighting() + layout.size(55., 85.);
        let angle_top = select_top + layout.size(71., 92.);
        let fields = [
            row(select_top, layout.control()),
            row(angle_top, 16.),
            row(angle_top + 54., 16.),
        ];
        self.boxes = fields.map(Some);
        let painter = ui.painter_at(clip);
        let select = fields[0];
        let select_label = row(select_top - 26., 18.);
        caption(&painter, select_label, self.language.text("Iluminação"), "");
        let select_hit = select.union(select_label).intersect(clip);
        let mut count = 0;
        if select_hit.is_positive() {
            let mut response = ui.interact(select_hit, ids[0], Sense::click());
            response.rect = select;
            count += self.select(ui, &response);
            if count > 0 {
                response.mark_changed();
            }
            let focus = self.observe_focus(&response, 1);
            paint_select(
                &painter,
                select,
                self.language.text(OPTIONS[usize::from(self.grazing)]),
                focus,
            );
        } else {
            ui.memory_mut(|m| m.surrender_focus(ids[0]));
            self.pending = None;
        }

        for (i, (label, suffix, value, max)) in [
            (self.language.text("Direção da luz"), "°", self.angle, 360),
            (
                self.language.text("Contraste"),
                "%",
                u16::from(self.contrast),
                100,
            ),
        ]
        .into_iter()
        .enumerate()
        {
            let rect = fields[i + 1];
            let id = ids[i + 1];
            let hit = rect.intersect(clip);
            let label_rect = rect.translate(vec2(0., -24.));
            let mut value = value.min(max);
            if hit.is_positive() {
                let mut response = ui.interact(hit, id, Sense::click_and_drag());
                let label_hit = label_rect.intersect(clip);
                if label_hit.is_positive()
                    && ui
                        .interact(
                            label_hit,
                            id.with("caption"),
                            Sense::click() - Sense::focusable_noninteractive(),
                        )
                        .clicked()
                {
                    response.request_focus();
                }
                let edits = range_input(
                    ui,
                    &response,
                    rect,
                    &mut self.captured[i],
                    &mut value,
                    max,
                    contacts,
                    &mut self.finger[i],
                );
                count += edits;
                if edits > 0 {
                    response.mark_changed();
                    if i == 0 {
                        self.angle = value;
                    } else {
                        self.contrast = value as u8;
                    }
                }
                range_accessibility(ui, &response, label, value, max);
                let focus = self.observe_focus(&response, i as u8 + 2);
                paint_range(&painter, rect, value, max, focus);
            } else {
                ui.memory_mut(|m| m.surrender_focus(id));
                self.captured[i] = false;
                self.finger[i] = None;
            }
            caption(&painter, label_rect, label, &format!("{value}{suffix}"));
        }
        if count > 0 {
            ui.ctx().request_repaint();
        }
        count
    }

    fn observe_focus(&mut self, response: &Response, index: u8) -> bool {
        let focus = response.has_focus() && self.keyboard;
        if response.has_focus() {
            self.focused = index;
            self.ring = focus;
        }
        focus
    }

    fn select(&mut self, ui: &Ui, response: &Response) -> u32 {
        let mut edits = 0;
        if response.has_focus() || self.pending.is_some() {
            let mut refocus = false;
            ui.input_mut(|i| {
                i.events.retain(|event| {
                    let Some(key) = plain_key(event) else {
                        return true;
                    };
                    let next = match key {
                        Key::ArrowLeft | Key::ArrowUp | Key::Home => false,
                        Key::ArrowRight | Key::ArrowDown | Key::End => true,
                        Key::Escape | Key::Tab if self.pending.is_some() => {
                            let next = self.pending.take().unwrap();
                            edits += update(&mut self.grazing, next);
                            refocus = key == Key::Escape;
                            return !refocus;
                        }
                        _ => return true,
                    };
                    if let Some(cursor) = &mut self.pending {
                        *cursor = next;
                    } else {
                        edits += update(&mut self.grazing, next);
                    }
                    false
                });
            });
            if refocus {
                response.request_focus();
            }
        }
        if response.clicked() {
            response.request_focus();
            if let Some(next) = self.pending.take() {
                edits += update(&mut self.grazing, next);
            } else {
                self.pending = Some(self.grazing);
            }
        }
        if let Some(cursor) = self.pending {
            let mut open = true;
            if let Some(next) = options(response, cursor, &mut open, self.language) {
                self.pending = None;
                edits += update(&mut self.grazing, next);
                response.request_focus();
            } else if !open {
                self.pending = None;
            }
        }
        focus_keys(ui, response, self.pending.is_some());
        response.widget_info(|| {
            let mut info = WidgetInfo::labeled(
                Role::ComboBox,
                ui.is_enabled(),
                self.language.text("Iluminação"),
            );
            info.current_text_value = Some(
                self.language
                    .text(OPTIONS[usize::from(self.grazing)])
                    .into(),
            );
            info
        });
        ui.ctx().accesskit_node_builder(response.id, |node| {
            node.set_expanded(self.pending.is_some());
        });
        edits
    }
}

fn plain_key(event: &Event) -> Option<Key> {
    let Event::Key {
        pressed: true,
        key,
        modifiers: m,
        ..
    } = event
    else {
        return None;
    };
    (!m.alt && !m.ctrl && !m.command && !m.mac_cmd).then_some(*key)
}

fn focus_keys(ui: &Ui, response: &Response, escape: bool) {
    if response.has_focus() {
        ui.memory_mut(|m| {
            m.set_focus_lock_filter(
                response.id,
                EventFilter {
                    horizontal_arrows: true,
                    vertical_arrows: true,
                    escape,
                    ..Default::default()
                },
            );
        });
    }
}

fn update<T: PartialEq>(current: &mut T, next: T) -> u32 {
    let changed = u32::from(*current != next);
    *current = next;
    changed
}

fn options(response: &Response, cursor: bool, open: &mut bool, language: Language) -> Option<bool> {
    let width = response.rect.width();
    Popup::from_response(response)
        .open_bool(open)
        .width(width)
        .frame(Frame::NONE.fill(FILL).stroke(Stroke::new(1., LINE)))
        .show(|ui| {
            ui.spacing_mut().item_spacing = egui::Vec2::ZERO;
            let mut chosen = None;
            for (i, text) in OPTIONS.into_iter().enumerate() {
                let text = language.text(text);
                let (row, option) = ui.allocate_exact_size(
                    vec2(width - 2., response.rect.height()),
                    Sense::click() - Sense::focusable_noninteractive(),
                );
                let grazing = i == 1;
                option.widget_info(|| WidgetInfo::labeled(Role::ListBoxOption, true, text));
                ui.ctx().accesskit_node_builder(option.id, |node| {
                    node.set_selected(grazing == cursor);
                });
                if option.hovered() || grazing == cursor {
                    ui.painter().rect_filled(row, 0., LINE);
                }
                field_text(ui.painter(), row, text);
                if option.clicked() {
                    chosen = Some(grazing);
                }
            }
            chosen
        })
        .and_then(|r| r.inner)
}

fn range_input(
    ui: &Ui,
    response: &Response,
    rect: Rect,
    captured: &mut bool,
    value: &mut u16,
    max: u16,
    contacts: &[Input],
    finger: &mut Option<u64>,
) -> u32 {
    let travel = rect.width() - 2. * THUMB;
    if !response.enabled() || travel <= 0. {
        *captured = false;
        *finger = None;
        return 0;
    }
    let mut edits = 0;
    let from_x = |x: f32| {
        let fraction = ((x - rect.left() - THUMB) / travel).clamp(0., 1.);
        snap(f64::from(fraction) * f64::from(max), max)
    };
    let hit = response.contains_pointer()
        || response.is_pointer_button_down_on()
        || response.drag_stopped_by(PointerButton::Primary)
        || response.clicked_by(PointerButton::Primary);
    // Chromium sends fractional CSS coordinates in PointerEvent. Do not
    // replay eframe's integer compatibility pointer over the same contact.
    let mut handled = finger.is_some();
    for event in contacts {
        let [x, y] = event.point.map(|v| v as f32);
        if event.phase == Phase::Start
            && finger.is_none()
            && response.interact_rect.contains(pos2(x, y))
        {
            *finger = Some(event.id);
        }
        if *finger != Some(event.id) {
            continue;
        }
        handled = true;
        match event.phase {
            Phase::Start | Phase::Move => edits += update(value, from_x(x)),
            Phase::End | Phase::Cancel => *finger = None,
        }
    }
    let focus = ui.input(|i| {
        if handled {
            *captured = false;
            if !i.focused {
                *finger = None
            }
            return false;
        }
        let mut focus = false;
        let direct = i.events.iter().any(|e| matches!(e, Event::Touch { .. }));
        for event in &i.events {
            match *event {
                Event::PointerButton {
                    button: PointerButton::Primary,
                    pos,
                    pressed: true,
                    ..
                } => {
                    *captured = hit && response.rect.contains(pos);
                    if *captured && (direct || (pos.x - thumb_x(rect, *value, max)).abs() > THUMB) {
                        edits += update(value, from_x(pos.x));
                    }
                }
                Event::PointerMoved(pos) if *captured => {
                    edits += update(value, from_x(pos.x));
                }
                Event::PointerButton {
                    button: PointerButton::Primary,
                    pressed: false,
                    ..
                } => {
                    focus |= *captured && !direct;
                    *captured = false;
                }
                Event::PointerGone | Event::WindowFocused(false) => *captured = false,
                _ => {}
            }
        }
        focus
    });
    if focus {
        response.request_focus();
    }
    focus_keys(ui, response, false);
    if response.has_focus() {
        ui.input_mut(|i| {
            i.events.retain(|event| {
                let next = match plain_key(event) {
                    Some(Key::ArrowLeft | Key::ArrowDown) => value.saturating_sub(STEP),
                    Some(Key::ArrowRight | Key::ArrowUp) => (*value + STEP).min(max),
                    Some(Key::Home) => 0,
                    Some(Key::End) => max,
                    Some(Key::PageDown) => snap(f64::from(*value) - f64::from(max) / 10., max),
                    Some(Key::PageUp) => snap(f64::from(*value) + f64::from(max) / 10., max),
                    _ => return true,
                };
                edits += update(value, next);
                false
            });
        });
    }
    ui.input(|i| {
        let id = response.id;
        let up = i.num_accesskit_action_requests(id, Action::Increment);
        let down = i.num_accesskit_action_requests(id, Action::Decrement);
        for _ in 0..up {
            let next = (*value + STEP).min(max);
            edits += update(value, next);
        }
        for _ in 0..down {
            let next = value.saturating_sub(STEP);
            edits += update(value, next);
        }
        for request in i.accesskit_action_requests(id, Action::SetValue) {
            if let Some(ActionData::NumericValue(next)) = request.data {
                if next.is_finite() {
                    edits += update(value, snap(next, max));
                }
            }
        }
    });
    edits
}

fn snap(value: f64, max: u16) -> u16 {
    ((value / f64::from(STEP)).round() * f64::from(STEP)).clamp(0., f64::from(max)) as u16
}

fn range_accessibility(ui: &Ui, response: &Response, label: &str, value: u16, max: u16) {
    let enabled = response.enabled();
    response.widget_info(|| WidgetInfo::slider(enabled, f64::from(value), label));
    ui.ctx().accesskit_node_builder(response.id, |node| {
        node.set_min_numeric_value(0.);
        node.set_max_numeric_value(f64::from(max));
        node.set_numeric_value_step(f64::from(STEP));
        if enabled {
            node.add_action(Action::SetValue);
            if value != 0 {
                node.add_action(Action::Decrement);
            }
            if value < max {
                node.add_action(Action::Increment);
            }
        }
    });
}

fn caption(p: &Painter, rect: Rect, name: &str, value: &str) {
    let font = FontId::proportional(12.);
    p.text(rect.left_top(), Align2::LEFT_TOP, name, font.clone(), INK);
    if !value.is_empty() {
        p.text(rect.right_top(), Align2::RIGHT_TOP, value, font, INK);
    }
}

fn field_text(p: &Painter, rect: Rect, text: &str) {
    p.text(
        rect.left_center() + vec2(12., 0.),
        Align2::LEFT_CENTER,
        text,
        FontId::proportional(13.),
        INK,
    );
}

fn paint_select(p: &Painter, rect: Rect, text: &str, focus: bool) {
    p.rect(rect, 3., FILL, Stroke::new(1., LINE), StrokeKind::Inside);
    field_text(p, rect, text);
    let arrow = rect.right_center() - vec2(10., 0.);
    p.add(Shape::line(
        vec![
            arrow - vec2(4., 2.),
            arrow + vec2(0., 2.),
            arrow + vec2(4., -2.),
        ],
        Stroke::new(1.5, INK),
    ));
    paint_focus(p, rect, focus);
}

fn thumb_x(rect: Rect, value: u16, max: u16) -> f32 {
    rect.left() + THUMB + (rect.width() - 2. * THUMB) * f32::from(value) / f32::from(max)
}

fn paint_range(p: &Painter, rect: Rect, value: u16, max: u16, focus: bool) {
    let track = Rect::from_center_size(rect.center(), vec2(rect.width() - 2., 8.));
    p.rect(
        track,
        4.,
        Color32::from_gray(59),
        Stroke::new(1., Color32::from_gray(133)),
        StrokeKind::Inside,
    );
    let mut fill = track.shrink(1.);
    fill.max.x = thumb_x(rect, value, max);
    p.rect_filled(fill, 3., ACCENT);
    p.circle_filled(pos2(fill.right(), rect.center().y), THUMB, ACCENT);
    paint_focus(p, rect, focus);
}

fn paint_focus(p: &Painter, rect: Rect, focus: bool) {
    if focus {
        p.rect_stroke(
            rect.expand(2.),
            4.,
            Stroke::new(2., ACCENT),
            StrokeKind::Middle,
        );
    }
}
