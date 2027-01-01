//! Project disclosures in a single active XYZ configuration.
//! Shared mouse, keyboard and touch behavior for the two workspace layouts.
mod classic;
mod paint;
mod unit;
use crate::localization::Language;
use oficina_parity::editor::detail_readout::display_unit::DisplayUnit;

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
    unit_focus: bool,
    unit_open: bool,
    touch: Option<egui::Pos2>,
}

#[derive(Clone, Copy)]
enum Presentation {
    Tablet,
    Classic(Option<DisplayUnit>),
    #[cfg(feature = "inspector-reopen")]
    TabletDocument,
}

impl Default for Tree {
    fn default() -> Self {
        Self {
            expanded: [true; 4],
            scroll: Scroll::default(),
            layout: None,
            focused: None,
            keyboard: false,
            unit_focus: false,
            unit_open: false,
            touch: None,
        }
    }
}

// CSS flow in src/ui/tablet.css at the measured Segoe UI scale.
// The file strip and project status remain fixed during scrolling.
#[derive(Clone, Copy)]
struct Extent {
    footer: f32,
    entries: f32,
    document: bool,
}
impl Extent {
    fn editor(draft: bool) -> Self {
        Self {
            document: false,
            footer: STATUS,
            entries: if draft { 54. } else { 0. },
        }
    }
}

const FILES: f32 = 121.;
const STATUS: f32 = 64.;
const HIT: f32 = 44.;

impl Tree {
    fn arrange(&mut self, ui: &Ui, frame: Rect, shown: bool, extent: Extent) -> Layout {
        let crop = Rect::from_min_max(
            pos2(frame.left(), frame.top() + FILES),
            pos2(frame.right() - 1., frame.bottom() - extent.footer),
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
                    y += 8. + 4. + extent.entries + 23.;
                }
            }
        }
        let content = y - crop.top() + 13.;
        if !extent.document {
            self.scroll.layout(crop.height(), content);
        } else {
            self.scroll.layout(crop.height().round(), content.round());
        }
        self.scroll.input(ui, shown.then_some(crop));
        for r in buttons.iter_mut().flatten() {
            *r = r.translate(egui::vec2(0., -self.scroll.top));
        }
        Layout { crop, buttons }
    }

    pub fn show(&mut self, ui: &mut Ui, frame: Rect, shown: bool, data: &Contents<'_>) {
        let layout = self.arrange(ui, frame, shown, Extent::editor(data.draft.is_some()));
        self.sections(
            ui,
            frame,
            shown,
            data,
            layout,
            Presentation::Tablet,
            Language::default(),
        );
    }

    pub fn show_classic(
        &mut self,
        ui: &mut Ui,
        frame: Rect,
        data: &Contents<'_>,
        current: DisplayUnit,
        language: Language,
    ) -> Option<DisplayUnit> {
        let layout = classic::arrange(
            ui,
            frame,
            self.expanded,
            &mut self.scroll,
            Extent::editor(data.draft.is_some()),
        );
        self.sections(
            ui,
            frame,
            true,
            data,
            layout,
            Presentation::Classic(Some(current)),
            language,
        )
    }
    /// A single committed operation reserves room for the card and, only
    /// while pending, its recalculate command. The document owns the unit.
    #[cfg(feature = "inspector-reopen")]
    pub(crate) fn document(
        &mut self,
        ui: &mut Ui,
        frame: Rect,
        shown: bool,
        data: &Contents<'_>,
        tablet: bool,
        language: Language,
        footer: f32,
        entries: f32,
    ) {
        let extent = Extent {
            footer,
            entries,
            document: true,
        };
        let layout = if tablet {
            self.arrange(ui, frame, shown, extent)
        } else {
            classic::arrange(ui, frame, self.expanded, &mut self.scroll, extent)
        };
        self.sections(
            ui,
            frame,
            shown,
            data,
            layout,
            if tablet {
                Presentation::TabletDocument
            } else {
                Presentation::Classic(None)
            },
            language,
        );
    }

    pub fn unit_focus(&self) -> (bool, bool) {
        (self.unit_focus, self.unit_focus && self.keyboard)
    }
    fn sections(
        &mut self,
        ui: &mut Ui,
        frame: Rect,
        shown: bool,
        data: &Contents<'_>,
        layout: Layout,
        presentation: Presentation,
        language: Language,
    ) -> Option<DisplayUnit> {
        self.layout = shown.then_some(layout);
        self.unit_focus = false;
        let mut changed = None;
        let document_header = match presentation {
            #[cfg(feature = "inspector-reopen")]
            Presentation::TabletDocument => true,
            _ => false,
        };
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
            paint::frame(ui, frame, layout.crop, data, document_header);
        }
        if matches!(presentation, Presentation::Classic(_)) {
            classic::heading(ui, frame, data.unit, language);
        }
        let labels = [
            data.project,
            data.configuration,
            language.text("Modelos"),
            language.text("Operações"),
        ];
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
            if let Presentation::Classic(unit) = presentation {
                let painter = ui.painter_at(layout.crop);
                classic::section(
                    &painter,
                    section,
                    r,
                    data,
                    self.expanded[index],
                    hover,
                    self.keyboard && response.has_focus(),
                    language,
                );
                if let Some(unit) = unit.filter(|_| section == Project) {
                    let id = ui.make_persistent_id("project-unit");
                    if self.expanded[index] {
                        let unit_rect = Rect::from_min_size(
                            r.right_top() + egui::vec2(-69., 39.),
                            egui::vec2(64., 28.),
                        );
                        (self.unit_focus, changed) = unit::selector(
                            ui,
                            id,
                            unit_rect,
                            layout.crop,
                            unit,
                            &mut self.unit_open,
                            language,
                            self.keyboard,
                        );
                    } else {
                        ui.memory_mut(|m| m.surrender_focus(id));
                        self.unit_open = false;
                    }
                }
                continue;
            }
            paint::section(
                &ui.painter_at(layout.crop),
                section,
                r,
                data,
                self.expanded[index],
                hover,
                self.keyboard && response.has_focus(),
                language,
                document_header,
            );
        }
        changed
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
