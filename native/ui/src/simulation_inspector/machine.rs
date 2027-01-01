//! Machine display is independent of the travel and structure inspection.
use crate::localization::Language;
use egui::{vec2, Align2, FontId, Painter, Rect};

#[derive(Default)]
pub struct Machine {
    pub checked: bool,
    pub failure: Option<&'static str>,
    pub label: &'static str,
    pub notice: &'static str,
    pub rects: [Option<Rect>; 3],
}
impl Machine {
    pub(super) fn update(&mut self, l: Language) {
        self.label = l.machine_text("show");
        self.notice = match self.failure {
            Some(key) => l.machine_text(key),
            None if self.checked => l.machine_text("notice"),
            None => "",
        }
    }
    pub(super) fn enabled(&self) -> bool {
        !matches!(self.failure, Some("diameter" | "holder" | "reach" | "xyz"))
    }
    pub fn offset(&self) -> f32 {
        if self.notice.is_empty() {
            0.
        } else {
            6. + 15.9375
        }
    }
    pub(super) fn paint(&mut self, p: &Painter, row: Rect, check: Rect) {
        self.rects = [Some(check), Some(row), None];
        if !self.notice.is_empty() {
            let r =
                Rect::from_min_size(row.left_bottom() + vec2(0., 6.), vec2(row.width(), 15.9375));
            p.text(
                r.left_center(),
                Align2::LEFT_CENTER,
                self.notice,
                FontId::proportional(11.),
                super::paint::MUTED,
            );
            self.rects[2] = Some(r);
        }
    }
}
