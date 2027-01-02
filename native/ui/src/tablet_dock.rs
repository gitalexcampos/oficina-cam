//! Edge tabs and drawer headers for the measured pt-BR tablet layouts.
//! Host effects and the logical panel belong to the simulation workspace.
use crate::generate::BUTTON_FACE;
use egui::{
    pos2, vec2, Align2, Color32, CornerRadius, FontFamily, FontId, Painter, Rect, Response, Role,
    Sense, Stroke, StrokeKind, Ui, WidgetInfo,
};

const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const HIT: f32 = 44.;
const INK: Color32 = Color32::from_rgb(225, 229, 234);

#[derive(Clone, Copy, Default, Debug)]
pub struct PanelRects {
    pub project: Option<Rect>,
    pub restore: Option<Rect>,
    pub collapse: Option<Rect>,
    pub fold: Option<Rect>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Project,
    Restore,
    Collapse,
    Fold,
}

/// The untrimmed viewport keeps its height when entering the picker.
/// This workspace has a logical inspector even when it is folded.
pub fn rects(outer: Rect, tree: Option<Rect>, inspector: Option<Rect>) -> PanelRects {
    let y = outer.top() + (outer.height() * 0.45 * 64.).floor() / 64.;
    let restore_height = 153.828125_f32.min(outer.height() * 0.42).max(HIT);
    PanelRects {
        project: tree
            .is_none()
            .then(|| Rect::from_min_size(pos2(outer.left(), y), vec2(HIT, 59.390625))),
        restore: inspector
            .is_none()
            .then(|| Rect::from_min_size(pos2(outer.right() - HIT, y), vec2(HIT, restore_height))),
        // 1 px tree border + 4 px right padding.
        collapse: tree
            .map(|r| Rect::from_min_size(pos2(r.right() - 5. - HIT, r.top()), vec2(HIT, HIT))),
        // Leave the slot of the separate close command free.
        fold: inspector
            .map(|r| Rect::from_min_size(pos2(r.right() - 2. * HIT, r.top()), vec2(HIT, HIT))),
    }
}

fn button(ui: &mut Ui, r: Rect, id: &str, label: &str) -> Response {
    let response = ui.interact(r, ui.make_persistent_id(id), Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    if response.clicked() {
        response.request_focus();
    }
    response
}

fn ring(ui: &Ui, p: &Painter, response: &Response, corners: CornerRadius) {
    if response.has_focus() && !ui.input(|i| i.pointer.any_down()) && !response.clicked() {
        p.rect_stroke(
            response.rect.expand(3.),
            corners,
            Stroke::new(2., RGB(155, 211, 255)),
            StrokeKind::Inside,
        );
    }
}

fn tab(ui: &mut Ui, r: Rect, id: &str, label: &str, left: bool) -> Response {
    let response = button(ui, r, id, label);
    let p = ui.painter_at(r.expand(3.));
    let corners = if left {
        CornerRadius {
            nw: 0,
            sw: 0,
            ne: 8,
            se: 8,
        }
    } else {
        CornerRadius {
            nw: 8,
            sw: 8,
            ne: 0,
            se: 0,
        }
    };
    p.rect(
        r,
        corners,
        RGB(53, 71, 91),
        Stroke::new(1., RGB(113, 138, 170)),
        StrokeKind::Inside,
    );
    let galley = p.layout_no_wrap(label.to_owned(), FontId::proportional(13.), INK);
    let text = egui::epaint::TextShape::new(r.center() - galley.size() * 0.5, galley, INK);
    let angle = if left {
        -std::f32::consts::FRAC_PI_2
    } else {
        std::f32::consts::FRAC_PI_2
    };
    p.add(text.with_angle_and_anchor(angle, Align2::CENTER_CENTER));
    response
}

pub fn restore_tab(ui: &mut Ui, r: Rect, label: &str) -> Response {
    tab(ui, r, "touch-restore", label, false)
}

pub fn project_tab(ui: &mut Ui, r: Rect, label: &str) -> Response {
    tab(ui, r, "touch-project", label, true)
}

fn chevron(ui: &mut Ui, r: Rect, id: &str, label: &str, glyph: &str) -> Response {
    let response = button(ui, r, id, label);
    ui.painter_at(r).text(
        r.center(),
        Align2::CENTER_CENTER,
        glyph,
        FontId::proportional(23.),
        RGB(185, 222, 248),
    );
    response
}

pub fn show(
    ui: &mut Ui,
    rects: PanelRects,
    project_label: &str,
    inspector_label: &str,
    fold_label: &str,
) -> Option<Action> {
    let mut action = None;
    for (area, id, target) in [
        (rects.collapse, "touch-collapse", Action::Collapse),
        (rects.project, "touch-project", Action::Project),
        (rects.restore, "touch-restore", Action::Restore),
        (rects.fold, "touch-fold", Action::Fold),
    ] {
        let Some(r) = area else {
            let id = ui.make_persistent_id(id);
            ui.memory_mut(|m| m.surrender_focus(id));
            continue;
        };
        let response = match target {
            Action::Project => project_tab(ui, r, project_label),
            Action::Restore => tab(ui, r, id, inspector_label, false),
            Action::Collapse => chevron(ui, r, id, fold_label, "‹"),
            Action::Fold => chevron(ui, r, id, fold_label, "›"),
        };
        ring(ui, ui.painter(), &response, CornerRadius::same(6));
        if response.clicked() {
            response.surrender_focus();
            action = action.or(Some(target));
        }
    }
    action
}

/// Paint the titles over the visible drawer headers.
pub fn panel_titles(
    ui: &mut Ui,
    tree: Option<Rect>,
    inspector: Option<Rect>,
    project_label: &str,
    inspector_label: &str,
) {
    if let Some(r) = tree {
        let min = r.left_top() + vec2(14., 0.);
        let max = pos2(r.right() - 5. - HIT, r.top() + HIT);
        title(
            ui,
            Rect::from_min_max(min, max),
            "touch-tree-title",
            project_label,
            14.,
            RGB(222, 235, 250),
        );
    }
    if let Some(r) = inspector {
        let min = r.left_top() + vec2(13., 0.);
        let max = pos2(r.right() - 2. * HIT, r.top() + HIT);
        title(
            ui,
            Rect::from_min_max(min, max),
            "inspector-title",
            inspector_label,
            13.,
            INK,
        );
    }
}

fn title(ui: &mut Ui, r: Rect, id: &str, label: &str, size: f32, ink: Color32) {
    if r.width() <= 0. {
        return;
    }
    let painter = ui.painter_at(r);
    let font = FontId::new(size, FontFamily::Name(BUTTON_FACE.into()));
    let galley = painter.layout(label.to_owned(), font, ink, r.width());
    let pos = pos2(r.left(), r.center().y - galley.size().y * 0.5);
    painter.galley(pos, galley, ink);
    ui.interact(r, ui.make_persistent_id(id), Sense::hover())
        .widget_info(|| WidgetInfo::labeled(Role::Label, true, label));
}
