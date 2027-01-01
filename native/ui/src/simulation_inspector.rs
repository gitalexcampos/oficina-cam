//! Classic and tablet simulation settings in the paused whole-assembly view.
//! Controls only emit presentation commands. The host owns CAM and clock state.
mod close;
pub use close::close_button;
mod end;
mod finish;
mod layout;
mod lighting;
use layout::Layout;
mod machine;
mod material;
pub use machine::Machine;
mod paint;
mod view;
pub use lighting::Lighting;
pub use material::Material;
use oficina_parity::editor::assembly_region::Display;
pub use view::ViewPicker;

use crate::panel_scroll::Scroll;
use egui::{
    pos2, vec2, Align2, Color32, Event, FontId, Key, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};
use oficina_parity::editor::detail_readout::DetailReadout;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Change {
    Machine,
    Display(Display),
    Paths,
    Tool,
    Holder,
}

#[derive(Clone, Copy)]
pub struct Visibility {
    pub paths: bool,
    pub tool: bool,
    pub transparent: bool,
}
impl Default for Visibility {
    fn default() -> Self {
        Self {
            paths: false,
            tool: true,
            transparent: false,
        }
    }
}

#[derive(Default)]
pub struct Inspector {
    pub open: bool,
    pub machine: Machine,
    pub finish: finish::Finish,
    pub end: end::End,
    pub view: ViewPicker,
    pub lighting: Lighting,
    pub material: Material,
    pub material_inputs: u32,
    pub light_inputs: u32,
    pub focused: u8,
    pub ring: bool,
    /// Scroll port, active tab, paths checkbox/label, lighting, tool checkbox/label.
    pub boxes: [Option<Rect>; 7],
    pub holder: [Option<Rect>; 2],
    keyboard: bool,
    scroll: Scroll,
    layout: Layout,
    pub unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
}

impl Inspector {
    pub fn new(tablet: bool) -> Self {
        Self {
            layout: Layout {
                tablet,
                ..Default::default()
            },
            ..Self::default()
        }
    }

    pub fn show_end(&mut self, ui: &mut Ui, crop: Rect, top: f64) -> bool {
        self.end.show(
            ui,
            crop,
            self.scroll.top,
            self.open,
            self.lighting.language,
            top,
            self.layout,
        )
    }
    pub fn scroll(&self) -> [f32; 3] {
        [self.scroll.top, self.scroll.height, self.scroll.client]
    }

    /// scrollIntoView({block: "nearest"}) for the fixed shank alert.
    /// Resolve against the live scroll port, including the inset on tablet.
    pub fn reveal_warning(&mut self, warning: Rect) {
        let Some(crop) = self.boxes[0] else { return };
        let visible = crop.shrink(self.layout.size(0., 8.));
        // Scope and holder toggle are part of the same safety group.
        let mut warning = warning;
        warning.set_height(warning.height() + self.layout.size(60.578125, 97.171875));
        let delta = if warning.top() < visible.top() {
            warning.top() - visible.top()
        } else if warning.bottom() > visible.bottom() {
            warning.bottom() - visible.bottom()
        } else {
            0.
        };
        self.scroll.top =
            (self.scroll.top + delta.round()).clamp(0., self.scroll.height - self.scroll.client);
    }

    /// scrollIntoView(nearest) has brought the warning into view before
    /// the first pointer input. Opening the disclosure adds content below it.
    fn bounds(&mut self, ui: &Ui, frame: Rect, initial_scroll: f32) -> (Rect, Rect) {
        let l = self.layout;
        let tab = Rect::from_min_max(
            frame.left_top() + vec2(l.size(8., 1.), l.size(43., 44.)),
            frame.right_top() + vec2(l.size(-7., 0.), l.size(77.390625, 88.)),
        );
        let crop = Rect::from_min_max(
            pos2(frame.left() + 1., tab.bottom() + 1.),
            frame.right_bottom(),
        );
        let top = if self.scroll.client == 0. {
            initial_scroll
        } else {
            self.scroll.top
        };
        self.scroll
            .layout(crop.height().round(), l.scroll_height(self.open));
        self.scroll.top = top.clamp(0., self.scroll.height - self.scroll.client);
        self.scroll
            .input_except(ui, Some(crop), &self.lighting.boxes[1..]);
        (tab, crop)
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        frame: Option<Rect>,
        initial_scroll: f32,
        text: &DetailReadout,
        state: Visibility,
        display: Option<Display>,
        holder_label: &str,
        contacts: &[oficina_parity::editor::touch_navigation::Input],
    ) -> Option<Change> {
        let ids = [
            "sim-show-paths",
            "sim-lighting-group",
            "sim-show-tool",
            "sim-transparent",
            "sim-machine",
        ]
        .map(|s| ui.make_persistent_id(s));
        self.boxes = [None; 7];
        self.holder = [None; 2];
        self.machine.rects = [None; 3];
        self.focused = 0;
        self.light_inputs = 0;
        self.material_inputs = 0;
        self.ring = false;
        let Some(frame) = frame else {
            self.finish.hide(ui);
            self.end.hide(ui);
            self.view.show(ui, None, self.lighting.language);
            self.scroll.input(ui, None);
            self.lighting.show(ui, None, 0., contacts, self.layout);
            self.material.show(ui, None, self.lighting.language);
            for id in ids {
                ui.memory_mut(|m| m.surrender_focus(id));
            }
            return None;
        };
        self.layout.unit = self.unit;
        let width = frame.width() - 1. - 2. * self.layout.padding();
        self.machine.update(self.lighting.language);
        self.layout.extra = self.machine.offset()
            + crate::safety_message::inspector_delta(ui, width, &text.alert_hit);
        let (tab, crop) = self.bounds(ui, frame, initial_scroll);
        let l = self.layout;
        paint::background(
            ui,
            l,
            frame,
            tab,
            crop,
            self.scroll.top,
            text,
            self.open,
            self.lighting.language,
        );
        let base = crop.min - vec2(0., self.scroll.top);
        let label = |x, y, height| {
            Rect::from_min_size(base + vec2(x, y), vec2(crop.width() - 2. * x, height))
        };
        let paths = label(l.padding(), l.padding(), l.size(22., 38.));
        let machine = label(l.padding(), l.size(186., 206.), paths.height());
        let lighting = label(l.inset(), l.lighting(), l.size(14., 44.));
        let tool = label(
            l.inset(),
            lighting.bottom() - base.y + l.size(196., 217.),
            l.size(19., 38.),
        );
        let check = |r: Rect, classic: f32| {
            Rect::from_min_size(
                r.min + vec2(4., l.size(3., 9.)),
                egui::Vec2::splat(l.size(classic, 20.)),
            )
        };
        self.boxes = [
            Some(crop),
            Some(tab),
            Some(check(paths, 16.)),
            Some(paths),
            Some(lighting),
            self.open.then_some(check(tool, 13.)),
            self.open.then_some(tool),
        ];
        let holder = label(
            l.padding(),
            l.extra + l.size(282.59375, 318.59375),
            l.size(16.796875, 38.),
        );
        let holder_box = Rect::from_min_size(
            holder.min + vec2(0., l.size(1.890625, 9.)),
            egui::Vec2::splat(l.size(13., 20.)),
        );
        self.holder = [Some(holder_box), Some(holder)];
        let p = ui.painter_at(crop);
        self.machine.paint(&p, machine, check(machine, 16.));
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
        for (index, r, name, checked) in [
            (
                0,
                paths,
                self.lighting.language.text("Mostrar percursos"),
                Some(state.paths),
            ),
            (4, machine, self.machine.label, Some(self.machine.checked)),
            (3, holder, holder_label, Some(state.transparent)),
            (
                1,
                lighting,
                self.lighting.language.text("Luz e visualização"),
                None,
            ),
            (
                2,
                tool,
                self.lighting.language.text("Mostrar ferramenta"),
                Some(state.tool),
            ),
        ] {
            let id = ids[index];
            // Immediately after paths in both pointer and keyboard order.
            if index == 4 {
                let field =
                    display.map(|d| (crop, label(l.padding(), l.size(133., 146.), l.control()), d));
                if let Some(d) = self.view.show(ui, field, self.lighting.language) {
                    change = Some(Change::Display(d));
                    ui.ctx().request_repaint();
                }
            }
            if index == 1 {
                self.material_inputs = self.material.show(
                    ui,
                    Some((
                        crop,
                        label(
                            l.inset(),
                            l.extra + l.size(412.171875, 484.765625),
                            l.control(),
                        ),
                    )),
                    self.lighting.language,
                );
            }
            // Register the fields after their summary and before the tool.
            if index == 2 {
                self.light_inputs =
                    self.lighting
                        .show(ui, self.open.then_some(crop), base.y, contacts, l);
            }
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
            let enabled = match index {
                3 => state.tool,
                4 => self.machine.enabled(),
                _ => true,
            };
            if !enabled {
                ui.memory_mut(|m| m.surrender_focus(id));
            }
            let mut response = ui.interact(
                r.intersect(crop),
                id,
                if enabled {
                    Sense::click()
                } else {
                    Sense::hover()
                },
            );
            if enabled && response.clicked() {
                response.request_focus();
                match index {
                    0 => change = Some(Change::Paths),
                    1 => self.open = !self.open,
                    2 => change = Some(Change::Tool),
                    4 => change = Some(Change::Machine),
                    _ => change = Some(Change::Holder),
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
                    WidgetInfo::selected(Role::CheckBox, ui.is_enabled() && enabled, on, name)
                });
                let box_rect = match index {
                    3 => holder_box,
                    0 | 4 => check(r, 16.),
                    _ => check(r, 13.),
                };
                let ink = if enabled {
                    Color32::from_rgb(198, 207, 219)
                } else {
                    Color32::from_rgb(162, 177, 193)
                };
                let mut check_painter = p.clone();
                if !enabled {
                    check_painter.set_opacity(0.52);
                }
                crate::legend::paint_checkbox(
                    &check_painter,
                    box_rect,
                    on,
                    enabled && response.hovered(),
                    ring,
                );
                p.text(
                    pos2(
                        box_rect.right() + if index == 3 { 7. } else { 10. },
                        r.center().y,
                    ),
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
