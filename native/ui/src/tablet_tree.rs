//! Project disclosures in a single active XYZ configuration.
//! Mirrors the tablet tree, not file operations or the configuration menu.
mod paint;

use crate::panel_scroll::Scroll;
use egui::{pos2, Rect, Role, Sense, Ui, WidgetInfo};

/// Presentation data from the owner of the assembly. No copied CAM state.
pub struct Contents<'a> {
    pub project: &'a str,
    pub unit: &'a str,
    pub configuration: &'a str,
    pub offset: &'a str,
    pub post: &'a str,
    pub model: &'a str,
    pub operations: usize,
    pub draft: Option<(&'a str, &'a str)>,
    pub file_status: &'a str,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Section {
    Project,
    Configuration,
    Models,
    Operations,
}
use Section::*;
const ORDER: [Section; 4] = [Project, Configuration, Models, Operations];

#[derive(Clone, Copy)]
struct Layout {
    crop: Rect,
    buttons: [Option<Rect>; 4],
}

pub struct Tree {
    expanded: [bool; 4],
    scroll: Scroll,
    layout: Option<Layout>,
    focused: Option<Section>,
    keyboard: bool,
    touch: Option<egui::Pos2>,
}

impl Default for Tree {
    fn default() -> Self {
        Self {
            expanded: [true; 4],
            scroll: Scroll::default(),
            layout: None,
            focused: None,
            keyboard: false,
            touch: None,
        }
    }
}

// CSS flow in src/ui/tablet.css at the measured Segoe UI scale.
// The file strip and project status remain fixed during scrolling.
const FILES: f32 = 121.;
const STATUS: f32 = 64.;
const HIT: f32 = 44.;

impl Tree {
    fn arrange(&mut self, ui: &Ui, frame: Rect, shown: bool, draft: bool) -> Layout {
        let crop = Rect::from_min_max(
            pos2(frame.left(), frame.top() + FILES),
            pos2(frame.right() - 1., frame.bottom() - STATUS),
        );
        let [root, config, models, ops] = self.expanded;
        let mut buttons = [None; 4];
        let mut y = crop.top() + 9.;
        let mut add = |section: Section, left: f32, right: f32, top: f32| {
            buttons[section as usize] = Some(Rect::from_min_max(
                pos2(crop.left() + left, top),
                pos2(crop.right() - right, top + HIT),
            ));
        };
        add(Project, 10., 10., y);
        y += HIT;
        if root {
            y += 6. + 48. + 7. + HIT + 4.; // units and Configurações
            add(Configuration, 23., 55., y + 1.);
            y += HIT + 2.;
            if config {
                y += 3. + 30.; // active row gap and post
                add(Models, 26., 60., y);
                y += HIT;
                if models {
                    y += 45. + 4. + 45. + 6.; // one instance and add row
                }
                y += 3. + 3. * 45. + 3.; // stock, G54, fixtures
                add(Operations, 26., 10., y);
                y += HIT;
                if ops {
                    y += 8. + 4. + if draft { 54. } else { 0. } + 23.;
                }
            }
        }
        self.scroll.layout(crop.height(), y - crop.top() + 13.);
        self.scroll.input(ui, shown.then_some(crop));
        for r in buttons.iter_mut().flatten() {
            *r = r.translate(egui::vec2(0., -self.scroll.top));
        }
        Layout { crop, buttons }
    }

    pub fn show(&mut self, ui: &mut Ui, frame: Rect, shown: bool, data: &Contents<'_>) {
        let layout = self.arrange(ui, frame, shown, data.draft.is_some());
        self.layout = shown.then_some(layout);
        self.focused = None;
        if !shown {
            self.touch = None;
        }
        ui.input(|i| {
            for event in &i.events {
                match *event {
                    egui::Event::Key { pressed: true, .. } => self.keyboard = true,
                    egui::Event::PointerButton { pressed: true, .. } => self.keyboard = false,
                    egui::Event::Touch {
                        pos,
                        phase: egui::TouchPhase::End,
                        ..
                    } if shown => self.touch = Some(pos),
                    egui::Event::MouseWheel { .. } => self.touch = None,
                    _ => {}
                }
            }
        });
        if shown {
            paint::frame(ui, frame, layout.crop, data);
        }
        let labels = [data.project, data.configuration, "Modelos", "Operações"];
        for section in ORDER {
            let index = section as usize;
            let id = ui.make_persistent_id(("project-tree", index));
            let Some(r) = layout.buttons[index].filter(|_| shown) else {
                ui.memory_mut(|m| m.surrender_focus(id));
                continue;
            };
            let hit = r.intersect(layout.crop);
            let response = ui.interact(hit, id, Sense::click());
            response
                .widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), labels[index]));
            if response.clicked() {
                response.request_focus();
                self.expanded[index] = !self.expanded[index];
                ui.ctx().request_repaint();
            }
            if response.has_focus() {
                self.focused = Some(section);
            }
            let hover = response.hovered() || self.touch.is_some_and(|p| hit.contains(p));
            paint::section(
                &ui.painter_at(layout.crop),
                section,
                r,
                data,
                self.expanded[index],
                hover,
                self.keyboard && response.has_focus(),
            );
        }
    }

    pub fn disclosures(&self) -> [bool; 4] {
        self.expanded
    }
    pub fn focus(&self) -> (Option<Section>, bool) {
        (self.focused, self.focused.is_some() && self.keyboard)
    }
    pub fn scroll(&self) -> [f32; 3] {
        [self.scroll.top, self.scroll.height, self.scroll.client]
    }
    pub fn bounds(&self) -> [Option<Rect>; 5] {
        let Some(layout) = self.layout else {
            return [None; 5];
        };
        let [a, b, c, d] = layout.buttons;
        [Some(layout.crop), a, b, c, d]
    }
}
