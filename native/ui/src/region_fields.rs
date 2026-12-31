//! pt-BR assembly selectors. The caller owns the current simulation and applies
//! a request only after the corresponding stock has been rebuilt successfully.
mod paint;

pub(crate) fn focus_ring(ui: &Ui, rect: Rect) {
    paint::ring(ui, rect)
}

use egui::{vec2, Event, EventFilter, Key, Pos2, Rect, Response, Role, Sense, Ui, WidgetInfo};
use oficina_parity::{cam::whole_grid::Quality, editor::assembly_region::Selector};

const QUALITY: [(Quality, &str); 3] = [
    (Quality::Standard, "Rápida"),
    (Quality::Detail, "Detalhada"),
    (Quality::Finish, "Acabamento · mais detalhe"),
];

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Choice {
    Region(String),
    Quality(Quality),
}

#[derive(Debug, Default)]
pub struct FieldsResponse {
    /// Region group, title, select, hint, quality label and quality select.
    pub boxes: [Option<Rect>; 6],
    pub action: Option<Choice>,
    /// 0 = neither, 1 = region, 2 = quality.
    pub focus: u8,
    pub ring: bool,
}

#[derive(Default)]
pub struct RegionFields {
    region: Picker,
    quality: Picker,
}

impl RegionFields {
    pub fn is_open(&self) -> bool {
        self.region.pending.is_some() || self.quality.pending.is_some()
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        origin: Pos2,
        width: f32,
        tablet: bool,
        selector: &Selector<'_>,
        quality: Quality,
    ) -> FieldsResponse {
        // region-switch/reference, DPR 1. Each wrapping label is one Tab stop.
        let height = if tablet { 44. } else { 37. };
        let select = Rect::from_min_size(origin + vec2(0., 23.), vec2(width, height));
        let title = Rect::from_min_size(origin, vec2(99.234375, 16.));
        let mut out = FieldsResponse::default();
        out.boxes[0] = Some(Rect::from_min_max(origin, select.max));
        out.boxes[1] = Some(title);
        out.boxes[2] = Some(select);
        let items: Vec<_> = selector.options.iter().map(|(_, s)| s.as_str()).collect();
        let selected = selector
            .options
            .iter()
            .position(|(id, _)| *id == selector.selected);
        let region = self
            .region
            .show(ui, "sim-region", select, selector.title, &items, selected);
        if let Some(index) = region.choice {
            out.action = Some(Choice::Region(selector.options[index].0.to_owned()));
        }

        let mut second = None;
        if selector.hint_hidden {
            let top = select.left_bottom() + vec2(0., 10.);
            let field = Rect::from_min_size(top + vec2(0., 23.), select.size());
            out.boxes[4] = Some(Rect::from_min_max(top, field.max));
            out.boxes[5] = Some(field);
            let selected = QUALITY.iter().position(|(q, _)| *q == quality);
            let picker = self.quality.show(
                ui,
                "sim-quality",
                field,
                "Qualidade da remoção",
                &QUALITY.map(|(_, text)| text),
                selected,
            );
            if let Some(index) = picker.choice {
                out.action = Some(Choice::Quality(QUALITY[index].0));
            }
            second = Some(picker);
        } else {
            self.quality.pending = None;
            let id = ui.make_persistent_id("sim-quality");
            ui.memory_mut(|memory| memory.surrender_focus(id));
            let hint = Rect::from_min_size(select.left_bottom() + vec2(0., 7.), vec2(width, 28.));
            out.boxes[0] = Some(Rect::from_min_max(origin, hint.max));
            out.boxes[3] = Some(hint);
            paint::hint(ui, hint, selector.hint);
        }
        let focused = if region.response.has_focus() {
            out.focus = 1;
            Some(select)
        } else if let Some(picker) = second.filter(|p| p.response.has_focus()) {
            out.focus = 2;
            Some(picker.response.rect)
        } else {
            None
        };
        // Both selectors kept :focus-visible throughout all 48 observations
        // in the Edge reference, including taps while the popup was open.
        if let Some(rect) = focused {
            out.ring = true;
            paint::ring(ui, rect);
        }
        if out.action.is_some() {
            ui.ctx().request_repaint();
        }
        out
    }
}

#[derive(Default)]
pub(crate) struct Picker {
    // Only the uncommitted keyboard index while the popup is open.
    pending: Option<usize>,
}

pub(crate) struct Pick {
    pub(crate) response: Response,
    pub(crate) choice: Option<usize>,
}

impl Picker {
    pub(crate) fn show(
        &mut self,
        ui: &Ui,
        name: &str,
        rect: Rect,
        title: &str,
        items: &[&str],
        selected: Option<usize>,
    ) -> Pick {
        let id = ui.make_persistent_id(name);
        let hit = Rect::from_min_max(rect.min - vec2(0., 23.), rect.max);
        let mut response = ui.interact(hit, id, Sense::click());
        response.rect = rect;
        let mut choice = selected;
        self.pending = self.pending.filter(|&i| i < items.len());
        if !items.is_empty() {
            if response.has_focus() || self.pending.is_some() {
                self.keys(ui, &response, &mut choice, items.len() - 1);
            }
            // A primary tap, Space, Enter or accessibility activation.
            if response.clicked() {
                response.request_focus();
                if let Some(index) = self.pending.take() {
                    choice = Some(index);
                } else {
                    self.pending = choice.or(Some(0));
                }
            }
            if let Some(cursor) = self.pending {
                let mut open = true;
                if let Some(index) = paint::options(&response, items, cursor, &mut open) {
                    self.pending = None;
                    choice = Some(index);
                    response.request_focus();
                } else if !open {
                    self.pending = None;
                }
            }
        }
        if response.has_focus() {
            ui.memory_mut(|memory| {
                memory.set_focus_lock_filter(
                    id,
                    EventFilter {
                        horizontal_arrows: true,
                        vertical_arrows: true,
                        escape: self.pending.is_some(),
                        ..Default::default()
                    },
                )
            });
        }
        if choice != selected {
            response.mark_changed();
        }
        let value = selected.map_or("", |i| items[i]);
        response.widget_info(|| {
            let mut info = WidgetInfo::labeled(Role::ComboBox, ui.is_enabled(), title);
            info.current_text_value = Some(value.into());
            info
        });
        ui.ctx().accesskit_node_builder(id, |node| {
            node.set_expanded(self.pending.is_some());
        });
        paint::field(ui, rect, title, value);
        Pick {
            response,
            choice: choice.filter(|i| Some(*i) != selected),
        }
    }

    fn keys(&mut self, ui: &Ui, response: &Response, choice: &mut Option<usize>, last: usize) {
        let mut refocus = false;
        ui.input_mut(|input| {
            input.events.retain(|event| {
                let Event::Key {
                    pressed: true,
                    key,
                    modifiers: m,
                    ..
                } = event
                else {
                    return true;
                };
                if m.ctrl || m.alt || m.command || m.mac_cmd {
                    return true;
                }
                let current = self.pending.or(*choice).unwrap_or(0);
                let next = match key {
                    Key::ArrowLeft | Key::ArrowUp => current.saturating_sub(1),
                    Key::ArrowRight | Key::ArrowDown => (current + 1).min(last),
                    Key::Home => 0,
                    Key::End => last,
                    Key::Escape if self.pending.is_some() => {
                        // Edge 159 in region-pointer/reference commits the
                        // highlighted option on dismissal, including Escape.
                        *choice = self.pending.take();
                        refocus = true;
                        return false;
                    }
                    Key::Tab => {
                        if let Some(index) = self.pending.take() {
                            *choice = Some(index);
                        }
                        return true;
                    }
                    _ => return true,
                };
                if self.pending.is_some() {
                    self.pending = Some(next);
                } else {
                    *choice = Some(next);
                }
                false
            });
        });
        if refocus {
            response.request_focus();
        }
    }
}
