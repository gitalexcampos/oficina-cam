//! Stock hint at the three checked pt-BR profile sizes. In classic this
//! overlay never intercepts events. Tablet has a separate Cancel action.
use crate::{timeline::BODY, view_buttons::keyboard_input};
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};

pub const HINT: &str =
    "Escolha o zero no topo (●) ou na base (◆) do bloco. XY e Z serão atualizados.";

#[derive(Clone, Copy)]
pub struct Hint {
    pub panel: Rect,
    pub summary: Rect,
    pub finish: Option<Rect>,
}

fn font(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(BODY.into()))
}

impl Hint {
    pub fn layout(outer: Rect, tablet: bool) -> Self {
        if !tablet {
            // Segoe UI 11 px, measured advance plus 10 px padding and border.
            let panel = Rect::from_min_size(
                pos2(outer.left() + 20., outer.bottom() - 72.5),
                vec2(396.0625, 32.5),
            );
            return Self {
                panel,
                summary: panel.shrink2(vec2(11., 8.)),
                finish: None,
            };
        }
        let panel = Rect::from_min_size(
            pos2(outer.left() + 10., outer.bottom() - 70.),
            vec2(outer.width() - 20., 58.),
        );
        let finish = Rect::from_min_size(
            pos2(panel.right() - 11. - 79.109375, panel.top() + 7.),
            vec2(79.109375, 44.),
        );
        let summary = Rect::from_min_max(
            pos2(panel.left() + 11., panel.center().y - 8.5),
            pos2(finish.left() - 12., panel.center().y + 8.5),
        );
        Self {
            panel,
            summary,
            finish: Some(finish),
        }
    }

    /// Return only a request to cancel the current picker. Escape follows
    /// the separate workspace key handler. Neither path confirms a point.
    pub fn show(&self, ui: &mut Ui) -> bool {
        let tablet = self.finish.is_some();
        let (fg, bg, border, radius, px) = if tablet {
            (
                Color32::from_rgb(225, 229, 234),
                Color32::from_rgba_unmultiplied(32, 50, 69, 245),
                Color32::from_rgb(98, 147, 179),
                8.,
                12.,
            )
        } else {
            (
                Color32::from_rgb(217, 237, 200),
                Color32::from_rgba_unmultiplied(21, 34, 25, 237),
                Color32::from_rgb(72, 100, 62),
                5.,
                11.,
            )
        };
        let p = ui.painter();
        p.rect(
            self.panel,
            radius,
            bg,
            Stroke::new(1., border),
            StrokeKind::Inside,
        );
        p.text(
            self.summary.left_center(),
            Align2::LEFT_CENTER,
            HINT,
            font(px),
            fg,
        );
        let Some(rect) = self.finish else {
            return false;
        };
        // The tablet summary intercepts taps on the range behind it, but
        // adds no tab stop. The range remains accessible from the keyboard.
        ui.interact(
            self.panel,
            ui.make_persistent_id("touch-picking"),
            Sense::click() & !Sense::focusable_noninteractive(),
        );
        let response = ui.interact(rect, ui.make_persistent_id("touch-finish"), Sense::click());
        response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), "Cancelar"));
        p.rect(
            rect,
            6.,
            Color32::from_rgb(35, 46, 50),
            Stroke::new(1., Color32::from_rgb(53, 67, 71)),
            StrokeKind::Inside,
        );
        p.text(
            rect.center(),
            Align2::CENTER_CENTER,
            "Cancelar",
            font(13.),
            fg,
        );
        if response.has_focus() && keyboard_input(ui) {
            p.rect_stroke(
                rect.expand(3.),
                9.,
                Stroke::new(2., Color32::from_rgb(155, 211, 255)),
                StrokeKind::Inside,
            );
        }
        // On both tablets the projected right face is 2 px above the
        // button. The bar owns that touch; neither Cancel nor the cube does.
        let inside =
            |p: egui::Pos2| rect.contains(p) && rect.shrink(6.).distance_sq_to_pos(p) <= 36.;
        let began = super::press::released(ui, "footer", |p| inside(p).then_some(0));
        let pointer = response.clicked_by(egui::PointerButton::Primary);
        let clicked = response.clicked()
            && (!pointer
                || (began.is_some() && response.interact_pointer_pos().is_some_and(inside)));
        if response.clicked() {
            response.surrender_focus();
        }
        response.on_hover_cursor(egui::CursorIcon::PointingHand);
        clicked
    }
}
