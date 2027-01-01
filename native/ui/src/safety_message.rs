//! First shank warning of the fixed assembly. The host supplies the initial
//! inspector allocation and scroll position. workspace.css:464-473.
use egui::{pos2, vec2, Align2, Color32, FontFamily, FontId, Rect, Role, Sense, Ui, WidgetInfo};
use oficina_parity::editor::detail_readout::DetailReadout;

const LINE: f32 = 16.796875; // 12px × 1.4 in 1/64 CSS px
const GAP: f32 = 3.;

/// The alert and the controls below it share the increment of a wrapped line.
pub(crate) fn wrapped_extra(ui: &Ui, width: f32, hit: &str) -> f32 {
    if hit.is_empty() {
        return 0.;
    }
    let galley = ui.painter().layout(
        hit.to_owned(),
        FontId::new(12., FontFamily::Name("Segoe UI".into())),
        Color32::WHITE,
        (width - 23.).max(1.),
    );
    galley.rows.len().saturating_sub(1) as f32 * LINE
}
/// Inspector rows below the alert were measured with one contact line.
pub(crate) fn inspector_delta(ui: &Ui, width: f32, hit: &str) -> f32 {
    if hit.is_empty() {
        -(LINE + GAP)
    } else {
        wrapped_extra(ui, width, hit)
    }
}

pub struct Message {
    clip_top: f32,
    padding: f32,
    initial_top: f32,
    offset: f32,
    pub rect: Rect,
}
impl Message {
    pub fn new(clip_top: f32, padding: f32, initial_top: f32) -> Self {
        Self {
            clip_top,
            padding,
            initial_top,
            offset: 0.,
            rect: Rect::NOTHING,
        }
    }

    // app.js:3048, scrollIntoView({block:'nearest'}). In these three
    // allocations the lower edge always fits. Reset keeps the actual scroll.
    fn layout(&mut self, x: f32, width: f32, hit: bool, paused: bool) -> f32 {
        if paused {
            self.offset = self
                .offset
                .max((self.clip_top + self.padding - self.initial_top).round());
        }
        let extra = if hit { LINE + GAP } else { 0. };
        self.rect = Rect::from_min_size(
            pos2(x, self.initial_top + self.offset),
            vec2(width, 16. + LINE + extra),
        );
        self.offset + extra
    }

    /// The integrated inspector starts with its own scroll position. Reuse
    /// the fixed panel coordinates without requiring a collision to align them.
    pub fn use_inspector_anchor(&mut self) {
        self.offset = (self.clip_top + self.padding - self.initial_top)
            .round()
            .max(0.);
    }

    pub fn first_stop_top(&self) -> f32 {
        self.initial_top
            + (self.clip_top + self.padding - self.initial_top)
                .round()
                .max(0.)
    }

    pub fn show(&mut self, ui: &Ui, x: f32, width: f32, text: &DetailReadout, paused: bool) -> f32 {
        self.show_scrolled(ui, x, width, text, paused, 0.)
    }

    /// The host owns the scroll offset after the automatic stop.
    pub fn show_scrolled(
        &mut self,
        ui: &Ui,
        x: f32,
        width: f32,
        text: &DetailReadout,
        paused: bool,
        shift: f32,
    ) -> f32 {
        let hit = !text.alert_hit.is_empty();
        let wrap = wrapped_extra(ui, width, &text.alert_hit);
        let delta = self.layout(x, width, hit, paused) + shift + wrap;
        self.rect.max.y += wrap;
        self.rect = self.rect.translate(vec2(0., shift));
        let signal = if text.collision {
            Color32::from_rgb(255, 130, 123)
        } else if hit {
            Color32::from_rgb(255, 183, 93)
        } else {
            Color32::from_rgb(109, 217, 171)
        };
        let r = self.rect;
        let clip = Rect::from_min_max(pos2(r.left(), self.clip_top), r.right_bottom());
        let painter = ui.painter_at(clip);
        painter.rect_filled(r, 3., Color32::from_rgb(32, 44, 56));
        painter
            .with_clip_rect(Rect::from_min_size(r.min, vec2(3., r.height())))
            .rect_filled(r, 3., signal);
        let line = |y, face: &'static str, words: &str, color| {
            painter.text(
                r.min + vec2(13., 8. + LINE / 2. + y),
                Align2::LEFT_CENTER,
                words,
                FontId::new(12., FontFamily::Name(face.into())),
                color,
            );
        };
        line(0., "Segoe UI Bold", text.alert_title, signal);
        if wrap > 0. {
            let ink = Color32::from_rgb(242, 246, 250);
            let galley = painter.layout(
                text.alert_hit.clone(),
                FontId::new(12., FontFamily::Name("Segoe UI".into())),
                ink,
                width - 23.,
            );
            painter.galley(r.min + vec2(13., 8. + LINE + GAP), galley, ink);
        } else if hit {
            line(
                LINE + GAP,
                "Segoe UI",
                &text.alert_hit,
                Color32::from_rgb(242, 246, 250),
            );
        }
        if clip.is_positive() {
            let label = format!("{} {}", text.alert_title, text.alert_hit);
            ui.interact(
                r.intersect(clip),
                ui.make_persistent_id("sim-alert-message"),
                Sense::hover(),
            )
            .widget_info(|| WidgetInfo::labeled(Role::Label, true, label.trim()));
        }
        delta
    }
}

#[test]
fn first_stop_scrolls_only_if_needed_and_reset_keeps_scroll() {
    let mut landscape = Message::new(89., 8., 33.);
    assert_eq!(landscape.layout(721., 291., false, false), 0.);
    assert_eq!(landscape.layout(721., 291., true, true), 83.796875);
    assert_eq!(landscape.rect.top(), 97.);
    assert_eq!(landscape.layout(721., 291., true, true), 83.796875);
    assert_eq!(landscape.layout(721., 291., false, false), 64.);
    let mut portrait = Message::new(89., 8., 347.);
    assert_eq!(portrait.layout(465., 291., true, true), 19.796875);
    assert_eq!(portrait.layout(465., 291., false, false), 0.);
}
