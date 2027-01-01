//! Non-modal completion panel for the calculated XYZ project operation.
use crate::{generate::BUTTON_FACE, localization::Language, panel_scroll::Scroll};
use egui::{
    accesskit::Live, pos2, text::LayoutJob, vec2, Align2, Area, Color32, Context, Event,
    EventFilter, FontId, Galley, Id, Key, Order, Painter, Rect, Role, Sense, Stroke, StrokeKind,
    Ui, WidgetInfo,
};
use std::sync::Arc;

const PADDING: f32 = 15.;
const GAP: f32 = 8.;
const TEXT_LINE: f32 = 16.796875;
const TITLE_LINE: f32 = 20.25;

pub struct Content<'a> {
    /// Localized processed/total count calculated by the host.
    pub count: &'a str,
    /// Localized status message, also the label of the progress indicator.
    pub status: &'a str,
    /// A fraction in [0, 1] supplied by the host.
    pub progress: f32,
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Display {
    pub panel: Option<Rect>,
    pub close_button: Option<Rect>,
    pub progress: Option<Rect>,
    pub status: Option<Rect>,
    /// Scroll offset, full content height, and client height in points.
    pub panel_scroll: [f32; 3],
    pub status_scroll: [f32; 3],
    pub focused: bool,
    pub ring: bool,
    /// The caller closes its presentation and restores the initiating focus.
    pub close: bool,
}

#[derive(Default)]
pub struct Dialog {
    visible: bool,
    keyboard: bool,
    panel_scroll: Scroll,
    status_scroll: Scroll,
}

impl Dialog {
    /// The full viewport anchors the floating panel above the bottom status area.
    pub fn show(
        &mut self,
        ctx: &Context,
        viewport: Rect,
        tablet: bool,
        language: Language,
        content: Option<Content<'_>>,
    ) -> Display {
        if let Some(keyboard) = ctx.input(|input| {
            input.events.iter().rev().find_map(|event| match event {
                Event::Key { pressed: true, .. } => Some(true),
                Event::PointerButton { pressed: true, .. } | Event::Touch { .. } => Some(false),
                _ => None,
            })
        }) {
            self.keyboard = keyboard;
        }
        let Some(content) = content else {
            self.visible = false;
            return Display::default();
        };
        if !viewport.is_finite()
            || viewport.width() <= 28. + 2. * PADDING
            || viewport.height() <= 60.
            || !content.progress.is_finite()
        {
            return Display::default();
        }

        let opening = !self.visible;
        self.visible = true;
        if opening {
            self.panel_scroll = Scroll::default();
            self.status_scroll = Scroll::default();
        }
        let title = language.text("Percursos atualizados");
        let close = language.text("Fechar");
        let area = Area::new(Id::unique("recalc-dialog"))
            .order(Order::Foreground)
            .role(Role::Dialog)
            .accessible_name(title)
            .sense(Sense::hover())
            .constrain(false)
            .fade_in(false);
        let width = (viewport.width() - 28.).min(330.);
        let inner_width = width - 2. * PADDING;
        let painter = ctx.layer_painter(area.layer());
        let title_galley = lines(
            &painter,
            title,
            15.,
            TITLE_LINE,
            inner_width,
            true,
            rgb(226, 243, 255),
        );
        let count_galley = lines(
            &painter,
            content.count,
            12.,
            TEXT_LINE,
            inner_width,
            false,
            rgb(196, 217, 234),
        );
        let status_galley = lines(
            &painter,
            content.status,
            12.,
            TEXT_LINE,
            inner_width,
            false,
            rgb(201, 225, 238),
        );
        let title_height = title_galley.rows.len() as f32 * TITLE_LINE;
        let count_height = count_galley.rows.len() as f32 * TEXT_LINE;
        let status_height = status_galley.rows.len() as f32 * TEXT_LINE;
        let status_client = status_height.min(viewport.height() * 0.4);
        let button_height = if tablet { 44. } else { 39. };
        let button_width = if close == "Fechar" {
            75.65625
        } else {
            painter
                .layout_no_wrap(close.into(), FontId::proportional(13.), rgb(24, 43, 60))
                .size()
                .x
                .ceil()
                + 38.
        }
        .min(inner_width);
        let count_top = PADDING + title_height + 4.;
        let progress_top = count_top + count_height + GAP;
        let status_top = progress_top + 10. + GAP;
        let button_top = status_top + status_client + GAP;
        let full_height = button_top + button_height + PADDING;
        let height = full_height.min(viewport.height() - 60.);
        let size = vec2(width, height);
        let panel = Rect::from_min_size(
            viewport.right_bottom() - vec2(14. + width, 40. + height),
            size,
        );
        let progress = content.progress.clamp(0., 1.);

        area.fixed_pos(panel.min)
            .default_size(size)
            .show(ctx, |ui| {
                ui.set_min_size(size);
                ui.set_clip_rect(viewport);
                self.panel_scroll.layout(height, full_height);
                self.status_scroll.layout(status_client, status_height);

                let title_id = ui.make_persistent_id("recalc-dialog-title");
                let status_id = ui.make_persistent_id("recalc-progress-label");
                let button_id = ui.make_persistent_id("recalc-dialog-close");
                let rect_at = |y, h, offset| {
                    Rect::from_min_size(panel.min + vec2(PADDING, y - offset), vec2(inner_width, h))
                };
                let status_rect = rect_at(status_top, status_client, self.panel_scroll.top);
                let over_status = ui.input(|i| {
                    i.pointer
                        .hover_pos()
                        .is_some_and(|p| panel.intersect(status_rect).contains(p))
                });
                if over_status && status_height > status_client {
                    let previous = self.status_scroll.top;
                    self.status_scroll
                        .input(ui, Some(panel.intersect(status_rect)));
                    self.panel_scroll
                        .input(ui, (previous == self.status_scroll.top).then_some(panel));
                } else {
                    self.panel_scroll.input(ui, Some(panel));
                    self.status_scroll.input(ui, None);
                }

                paint_panel(ui.painter(), panel);
                ui.set_clip_rect(viewport.intersect(panel));
                let offset = self.panel_scroll.top;
                let heading = rect_at(PADDING, title_height, offset);
                let count = rect_at(count_top, count_height, offset);
                let progress_rect = rect_at(progress_top, 10., offset);
                let status_rect = rect_at(status_top, status_client, offset);
                let button = Rect::from_min_size(
                    pos2(
                        panel.right() - PADDING - button_width,
                        panel.top() + button_top - offset,
                    ),
                    vec2(button_width, button_height),
                );

                ui.interact(heading, title_id, Sense::hover())
                    .widget_info(|| WidgetInfo::labeled(Role::Heading, true, title));
                ctx.accesskit_node_builder(title_id, |node| node.set_level(2));
                ui.interact(
                    count,
                    ui.make_persistent_id("recalc-dialog-count"),
                    Sense::hover(),
                )
                .widget_info(|| WidgetInfo::labeled(Role::Paragraph, true, content.count));
                ui.painter()
                    .galley(heading.min, title_galley, rgb(226, 243, 255));
                ui.painter()
                    .galley(count.min, count_galley, rgb(196, 217, 234));
                progress_bar(ui, progress_rect, progress, content.status);
                ui.interact(status_rect, status_id, Sense::hover())
                    .widget_info(|| WidgetInfo::labeled(Role::Status, true, content.status));
                ctx.accesskit_node_builder(status_id, |node| node.set_live(Live::Polite));
                ui.painter()
                    .with_clip_rect(panel.intersect(status_rect))
                    .galley(
                        status_rect.min - vec2(0., self.status_scroll.top),
                        status_galley,
                        rgb(201, 225, 238),
                    );

                let response = ui.interact(button, button_id, Sense::click());
                response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), close));
                if opening {
                    response.request_focus();
                }
                let focused = response.has_focus();
                let mut escape = false;
                if focused {
                    ctx.memory_mut(|memory| {
                        memory.set_focus_lock_filter(
                            button_id,
                            EventFilter {
                                escape: true,
                                ..Default::default()
                            },
                        )
                    });
                    ctx.input_mut(|input| {
                        input.events.retain(|event| {
                            let closes = matches!(
                                event,
                                Event::Key {
                                    key: Key::Escape,
                                    pressed: true,
                                    ..
                                }
                            );
                            escape |= closes;
                            !closes
                        })
                    });
                }
                let fill = rgb(142, 208, 250);
                let p = ui.painter();
                p.rect_filled(button, 4., fill);
                p.text(
                    button.center(),
                    Align2::CENTER_CENTER,
                    close,
                    FontId::proportional(13.),
                    rgb(24, 43, 60),
                );
                let ring = focused && self.keyboard;
                if ring {
                    p.rect_stroke(
                        button.expand(4.),
                        5.,
                        Stroke::new(2., rgb(158, 216, 255)),
                        StrokeKind::Inside,
                    );
                }
                let close = response.clicked() || escape;
                response.on_hover_cursor(egui::CursorIcon::PointingHand);
                Display {
                    panel: Some(panel),
                    close_button: Some(button),
                    progress: Some(progress_rect.intersect(panel)),
                    status: Some(status_rect.intersect(panel)),
                    panel_scroll: scroll_values(&self.panel_scroll),
                    status_scroll: scroll_values(&self.status_scroll),
                    focused,
                    ring,
                    close,
                }
            })
            .inner
    }
}

const fn rgb(r: u8, g: u8, b: u8) -> Color32 {
    Color32::from_rgb(r, g, b)
}

fn lines(
    p: &Painter,
    text: &str,
    size: f32,
    height: f32,
    width: f32,
    bold: bool,
    color: Color32,
) -> Arc<Galley> {
    let font = if bold {
        FontId::new(size, egui::FontFamily::Name(BUTTON_FACE.into()))
    } else {
        FontId::proportional(size)
    };
    let mut job = LayoutJob::simple(text.to_owned(), font, color, width);
    job.round_output_to_gui = false;
    job.sections[0].format.line_height = Some(height);
    p.layout_job(job)
}

fn scroll_values(scroll: &Scroll) -> [f32; 3] {
    [scroll.top, scroll.height, scroll.client]
}

fn paint_panel(p: &Painter, panel: Rect) {
    let shadow = egui::epaint::Shadow {
        offset: [0, 18],
        blur: 70,
        spread: 0,
        color: Color32::from_black_alpha(136),
    };
    p.add(shadow.as_shape(panel, 10));
    p.rect(
        panel,
        10.,
        rgb(48, 61, 77),
        Stroke::new(1., rgb(139, 201, 167)),
        StrokeKind::Inside,
    );
}

fn progress_bar(ui: &Ui, rect: Rect, progress: f32, status: &str) {
    let id = ui.make_persistent_id("recalc-progress-bar");
    ui.interact(rect, id, Sense::hover())
        .widget_info(|| WidgetInfo::labeled(Role::ProgressIndicator, true, status));
    ui.ctx().accesskit_node_builder(id, |node| {
        node.set_min_numeric_value(0.);
        node.set_max_numeric_value(100.);
        node.set_numeric_value(f64::from(progress) * 100.);
    });
    let p = ui.painter();
    let track = Rect::from_center_size(rect.center(), vec2(rect.width(), 6.));
    p.rect_filled(track, 3., rgb(108, 132, 149));
    if progress > 0. {
        let inner = track.shrink(1.);
        let fill = Rect::from_min_size(inner.min, vec2(inner.width() * progress, inner.height()));
        p.rect_filled(fill, 2., rgb(152, 212, 251));
    }
}
