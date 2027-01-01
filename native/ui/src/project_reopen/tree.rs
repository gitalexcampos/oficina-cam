use super::{open_button, Entry, RGB};
use crate::{
    localization::Language,
    project_save,
    tablet_tree::{Contents, Tree},
};
use egui::{
    pos2, vec2, Align2, Color32, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};

#[derive(Default)]
pub struct Navigator {
    tree: Tree,
    expanded: bool,
    keyboard: bool,
    return_to_model: bool,
}

#[derive(Default)]
pub struct Browse {
    pub open: bool,
    pub calculate: bool,
    pub toggle: bool,
    pub project_tab: Option<Rect>,
    pub opener: Option<Rect>,
    pub frame: Option<Rect>,
    pub clip: Option<Rect>,
    pub model: Option<Rect>,
    pub row: Option<Rect>,
    pub recalc: Option<Rect>,
    pub footer: Option<Rect>,
    pub scroll: [f32; 3],
    pub focus: u8,
    pub ring: bool,
    pub reachable: bool,
}

impl Navigator {
    pub fn width(&self, tablet: bool, screen: f32) -> f32 {
        if !tablet {
            260.
        } else if self.expanded {
            project_save::panel_width(screen)
        } else {
            0.
        }
    }

    pub fn restore_focus(&mut self) {
        self.return_to_model = true;
    }

    pub fn show(
        &mut self,
        ui: &mut Ui,
        tablet: bool,
        language: Language,
        data: &Contents<'_>,
        entry: Option<&Entry>,
    ) -> Browse {
        let mut out = Browse::default();
        let screen = ui.ctx().content_rect();
        let shown = !tablet || self.expanded;
        let width = if shown {
            self.width(tablet, screen.width())
        } else {
            316.
        };
        let frame = Rect::from_min_max(
            pos2(0., if tablet { 100. } else { 153.296875 }),
            pos2(width, screen.bottom() - if tablet { 30. } else { 29. }),
        );
        let pending = entry.is_some_and(|e| e.pending);
        let footer = match (tablet, entry.is_some(), pending) {
            (false, _, true) => 80.5,
            (true, true, false) => 47.5,
            _ => 64.,
        };
        // Active program row in the single-operation edition. The compact
        // ready subtitle uses one line on a tablet, two on classic.
        let row_height = match (tablet, pending) {
            (false, _) => 134.453125,
            (true, true) => 156.453125,
            (true, false) => 141.0625,
        };
        let button_height = if tablet { 44. } else { 36. };
        let extra = match entry {
            None => {
                if tablet {
                    34.
                } else {
                    0.
                }
            }
            Some(_) => {
                row_height + if pending { button_height } else { 0. } - if tablet { 4. } else { 0. }
            }
        };
        if tablet && shown {
            project_save::project_panel(ui, language.text("Projeto"));
        }
        self.tree
            .document(ui, frame, shown, data, tablet, language, footer, extra);
        out.scroll = self.tree.scroll().map(f32::round);
        if !shown {
            let tab = project_save::project_tab(ui, language.text("Projeto"));
            out.project_tab = Some(tab.rect);
            if tab.clicked() {
                tab.surrender_focus();
                self.expanded = true;
                ui.ctx().request_repaint();
            }
            return out;
        }
        ui.input(|i| {
            for e in &i.events {
                match e {
                    egui::Event::Key { pressed: true, .. } => self.keyboard = true,
                    egui::Event::PointerButton { .. } | egui::Event::Touch { .. } => {
                        self.keyboard = false
                    }
                    _ => {}
                }
            }
        });
        if tablet {
            let fold = project_save::collapse(ui, language.text("Recolher painel"));
            if fold.clicked() {
                fold.surrender_focus();
                self.expanded = false;
                ui.ctx().request_repaint();
            }
        }
        // Only the first document can be opened in this host. A second
        // tab needs its own session, prompt and recovery slot.
        let open = open_button(ui, tablet, language, entry.is_none());
        out.opener = Some(open.rect);
        out.open = open.clicked();
        out.frame = Some(frame);
        if open.has_focus() {
            out.focus = 1;
            out.ring = self.keyboard;
            if out.ring {
                crate::region_fields::focus_ring(ui, open.rect);
            }
        }
        let [Some(clip), _, _, models, operations] = self.tree.bounds() else {
            return out;
        };
        out.clip = Some(clip);
        out.footer = Some(Rect::from_min_max(
            clip.left_bottom(),
            pos2(clip.right(), frame.bottom()),
        ));
        let p = ui.painter_at(clip);
        let [_, _, models_open, ops_open] = self.tree.disclosures();
        if let Some(r) = models.filter(|_| models_open) {
            let model = Rect::from_min_size(
                r.left_bottom(),
                vec2(r.width(), if tablet { 45. } else { 33. }),
            );
            out.model = Some(model);
            let response = ui.interact(
                model.intersect(clip),
                ui.make_persistent_id("tree-model"),
                Sense::focusable_noninteractive(),
            );
            response.widget_info(|| WidgetInfo::labeled(Role::Label, true, data.model));
            if self.return_to_model {
                response.request_focus();
                self.return_to_model = false;
            }
            if response.has_focus() {
                out.focus = 3;
                out.ring = self.keyboard;
                if out.ring {
                    p.rect_stroke(
                        model,
                        3.,
                        Stroke::new(1.5, RGB(155, 211, 255)),
                        StrokeKind::Inside,
                    );
                }
            }
        }
        let (Some(ops), Some(entry)) = (operations.filter(|_| ops_open), entry) else {
            return out;
        };
        let row = Rect::from_min_size(
            ops.left_bottom() + vec2(14., 4.),
            vec2(ops.width() - 14., row_height),
        );
        out.row = Some(row);
        paint_row(ui, clip, row, entry, tablet);
        let (offset, side) = if tablet {
            (vec2(17., 22.), 18.)
        } else {
            (vec2(13.5, 18.5), 13.)
        };
        let check = Rect::from_center_size(row.min + offset, vec2(side, side));
        let hit = check.expand(if tablet { 4. } else { 3. }).intersect(clip);
        if hit.is_positive() {
            let mut response = ui.interact(
                hit,
                ui.make_persistent_id("operation-selection"),
                Sense::click(),
            );
            if response.clicked() {
                response.request_focus();
                response.mark_changed();
                out.toggle = true;
            }
            let label = language.text("Selecionar Faceamento");
            response.widget_info(|| {
                WidgetInfo::selected(Role::CheckBox, ui.is_enabled(), entry.selected, label)
            });
            crate::legend::checkbox_mark(
                &p,
                check,
                entry.selected,
                response.hovered(),
                self.keyboard && response.has_focus(),
                side / 13.,
            );
        }
        if pending {
            let r = Rect::from_min_size(
                pos2(ops.left(), row.bottom() + 27.),
                vec2(ops.width(), button_height),
            );
            let label = language.text("Recalcular operações");
            out.recalc = Some(r);
            out.reachable = clip.contains(r.center());
            if r.intersects(clip) {
                let response = ui.interact(
                    r.intersect(clip),
                    ui.make_persistent_id("program-recalculate"),
                    Sense::click(),
                );
                response.widget_info(|| WidgetInfo::labeled(Role::Button, true, label));
                out.calculate = response.clicked();
                p.rect(
                    r,
                    5.,
                    if response.hovered() {
                        RGB(62, 98, 127)
                    } else {
                        RGB(49, 78, 103)
                    },
                    Stroke::new(1., RGB(112, 159, 194)),
                    StrokeKind::Inside,
                );
                p.text(
                    r.center(),
                    Align2::CENTER_CENTER,
                    label,
                    FontId::proportional(12.),
                    Color32::WHITE,
                );
                if response.has_focus() && self.keyboard {
                    p.rect_stroke(
                        r.expand(2.),
                        5.,
                        Stroke::new(2., RGB(155, 211, 255)),
                        StrokeKind::Inside,
                    );
                }
            }
        }
        out
    }
}

fn paint_row(ui: &Ui, clip: Rect, r: Rect, entry: &Entry, tablet: bool) {
    let p = ui.painter_at(clip.intersect(r));
    let color = if entry.pending {
        RGB(245, 198, 114)
    } else {
        RGB(123, 217, 178)
    };
    p.rect(
        r,
        4.,
        RGB(42, 51, 63),
        if entry.highlighted {
            Stroke::new(1.5, RGB(155, 211, 255))
        } else {
            Stroke::new(1., RGB(85, 107, 125))
        },
        StrokeKind::Inside,
    );
    let left = r.left() + if tablet { 29. } else { 31. };
    let width = r.width() - if tablet { 77. } else { 37. };
    let mut y = r.top() + 9.;
    let labels = [
        (&*entry.title, 13., Color32::WHITE),
        (&*entry.detail, 11., RGB(215, 224, 234)),
        (entry.badge, 12., color),
        (&*entry.timing, 11., RGB(189, 205, 222)),
    ];
    for (text, size, ink) in labels {
        let galley = p.layout(text.to_owned(), FontId::proportional(size), ink, width);
        let line = Rect::from_min_size(pos2(left, y), galley.size());
        y += galley.size().y + 4.;
        p.galley(line.min, galley, ink);
        if line.intersects(clip) {
            ui.interact(
                line.intersect(clip),
                ui.make_persistent_id(("program-line", text)),
                Sense::hover(),
            )
            .widget_info(|| WidgetInfo::labeled(Role::Label, true, text));
        }
    }
}
