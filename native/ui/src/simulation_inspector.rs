//! Tablet simulation settings in the paused whole-assembly view.
//! Controls only emit presentation commands. The host owns CAM and clock state.
mod paint;

use crate::panel_scroll::Scroll;
use egui::{
    pos2, vec2, Align2, Color32, Event, FontId, Key, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};
use oficina_parity::editor::detail_readout::DetailReadout;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Change {
    Paths,
    Tool,
}

#[derive(Clone, Copy)]
pub struct Visibility {
    pub paths: bool,
    pub tool: bool,
}
impl Default for Visibility {
    fn default() -> Self {
        Self {
            paths: false,
            tool: true,
        }
    }
}

#[derive(Default)]
pub struct Inspector {
    pub open: bool,
    pub focused: u8,
    pub ring: bool,
    /// Scroll port, active tab, paths checkbox/label, lighting, tool checkbox/label.
    pub boxes: [Option<Rect>; 7],
    keyboard: bool,
    scroll: Scroll,
}

impl Inspector {
    pub fn scroll(&self) -> [f32; 3] {
        [self.scroll.top, self.scroll.height, self.scroll.client]
    }

    /// scrollIntoView(nearest) has brought the warning into view before
    /// the first pointer input. Opening the disclosure adds content below it.
    fn bounds(&mut self, ui: &Ui, frame: Rect, initial_scroll: f32) -> (Rect, Rect) {
        let tab = Rect::from_min_max(
            frame.left_top() + vec2(1., 44.),
            frame.right_top() + vec2(0., 88.),
        );
        let crop = Rect::from_min_max(tab.left_bottom() + vec2(0., 1.), frame.right_bottom());
        let top = if self.scroll.client == 0. {
            initial_scroll
        } else {
            self.scroll.top
        };
        self.scroll
            .layout(crop.height(), 1126. + if self.open { 302. } else { 0. });
        self.scroll.top = top.clamp(0., self.scroll.height - self.scroll.client);
        self.scroll.input(ui, Some(crop));
        (tab, crop)
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        frame: Option<Rect>,
        initial_scroll: f32,
        text: &DetailReadout,
        state: Visibility,
    ) -> Option<Change> {
        let ids = ["sim-show-paths", "sim-lighting-group", "sim-show-tool"]
            .map(|s| ui.make_persistent_id(s));
        self.boxes = [None; 7];
        self.focused = 0;
        self.ring = false;
        let Some(frame) = frame else {
            self.scroll.input(ui, None);
            for id in ids {
                ui.memory_mut(|m| m.surrender_focus(id));
            }
            return None;
        };
        let (tab, crop) = self.bounds(ui, frame, initial_scroll);
        paint::background(ui, frame, tab, crop, self.scroll.top, text, self.open);
        let base = crop.min - vec2(0., self.scroll.top);
        let label = |x, y, height| {
            Rect::from_min_size(base + vec2(x, y), vec2(crop.width() - 2. * x, height))
        };
        let paths = label(12., 12., 38.);
        // pt-BR at DPR 1. The scope wraps to three lines above the card.
        let lighting = label(25., 839.765625, 44.);
        let tool = label(25., lighting.bottom() - base.y + 217., 38.);
        let check = |r: Rect| Rect::from_min_size(r.min + vec2(4., 9.), vec2(20., 20.));
        self.boxes = [
            Some(crop),
            Some(tab),
            Some(check(paths)),
            Some(paths),
            Some(lighting),
            self.open.then_some(check(tool)),
            self.open.then_some(tool),
        ];
        let p = ui.painter_at(crop);
        ui.input(|i| {
            for event in &i.events {
                match event {
                    Event::Key { pressed: true, .. } => self.keyboard = true,
                    Event::PointerButton { .. } | Event::Touch { .. } => self.keyboard = false,
                    _ => {}
                }
            }
        });
        let mut change = None;
        for (index, (r, name, checked)) in [
            (paths, "Mostrar percursos", Some(state.paths)),
            (lighting, "Luz e visualização", None),
            (tool, "Mostrar ferramenta", Some(state.tool)),
        ]
        .into_iter()
        .enumerate()
        {
            let id = ids[index];
            if index == 2 && self.boxes[5].is_none() {
                ui.memory_mut(|m| m.surrender_focus(id));
                continue;
            }
            if checked.is_some() && ui.memory(|m| m.has_focus(id)) {
                // A native HTML checkbox ignores Enter. egui normally clicks it.
                ui.input_mut(|i| {
                    i.events.retain(|e| {
                        !matches!(
                            e,
                            Event::Key {
                                key: Key::Enter,
                                pressed: true,
                                ..
                            }
                        )
                    })
                });
            }
            let mut response = ui.interact(r.intersect(crop), id, Sense::click());
            if response.clicked() {
                response.request_focus();
                match index {
                    0 => change = Some(Change::Paths),
                    1 => self.open = !self.open,
                    _ => change = Some(Change::Tool),
                }
                response.mark_changed();
                ui.ctx().request_repaint();
            }
            let ring = response.has_focus() && self.keyboard;
            if response.has_focus() {
                self.focused = index as u8 + 1;
                self.ring = ring;
            }
            if let Some(on) = checked {
                response.widget_info(|| {
                    WidgetInfo::selected(Role::CheckBox, ui.is_enabled(), on, name)
                });
                let box_rect = check(r);
                let ink = Color32::from_rgb(198, 207, 219);
                crate::legend::paint_checkbox(&p, box_rect, on, response.hovered(), ring);
                p.text(
                    pos2(box_rect.right() + 10., r.center().y),
                    Align2::LEFT_CENTER,
                    name,
                    FontId::proportional(12.),
                    ink,
                );
            } else {
                response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
                let ink = Color32::from_rgb(197, 217, 232);
                p.hline(
                    r.x_range(),
                    r.top() - 0.5,
                    Stroke::new(1., Color32::from_rgb(68, 84, 99)),
                );
                let arrow = if self.open { "▾" } else { "▸" };
                p.text(
                    r.left_center(),
                    Align2::LEFT_CENTER,
                    format!("{arrow} {name}"),
                    FontId::proportional(10.),
                    ink,
                );
                if ring {
                    p.rect_stroke(r, 3., Stroke::new(2., ink), StrokeKind::Inside);
                }
            }
        }
        change
    }
}
