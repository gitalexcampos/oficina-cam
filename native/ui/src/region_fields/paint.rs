//! Closed controls measured in region-style/reference and region-switch/reference.
use egui::{
    vec2, Align2, Color32 as C, FontFamily, FontId, Frame, Popup, Rect, Response, Role, Sense,
    Shape, Stroke, StrokeKind, Ui, WidgetInfo,
};

const BORDER: C = C::from_rgb(89, 102, 119);
const FILL: C = C::from_rgb(36, 43, 53);
const INK: C = C::from_rgb(236, 240, 246);

fn font(px: f32) -> FontId {
    FontId::new(px, FontFamily::Name("Segoe UI".into()))
}

pub(super) fn field(ui: &Ui, rect: Rect, title: &str, text: &str) {
    let p = ui.painter();
    p.text(
        rect.left_top() - vec2(0., 15.),
        Align2::LEFT_CENTER,
        title,
        font(12.),
        C::from_rgb(198, 207, 219),
    );
    p.rect(rect, 4., FILL, Stroke::new(1., BORDER), StrokeKind::Inside);
    let caption = Rect::from_min_max(rect.min, rect.max - vec2(20., 0.));
    ui.painter_at(caption).text(
        rect.left_center() + vec2(13., 0.),
        Align2::LEFT_CENTER,
        text,
        font(13.),
        INK,
    );
    let center = rect.right_center() - vec2(9., 0.);
    p.add(Shape::line(
        vec![
            center - vec2(4., 2.),
            center + vec2(0., 2.),
            center + vec2(4., -2.),
        ],
        Stroke::new(1.5, INK),
    ));
}

pub(super) fn ring(ui: &Ui, rect: Rect) {
    ui.painter().rect_stroke(
        rect.expand(5.),
        9.,
        Stroke::new(3., C::from_gray(16)),
        StrokeKind::Inside,
    );
}

pub(super) fn hint(ui: &Ui, rect: Rect, text: &str) {
    ui.interact(
        rect,
        ui.make_persistent_id("sim-region-hint"),
        Sense::hover(),
    )
    .widget_info(|| WidgetInfo::labeled(Role::Label, true, text));
    // Use the actual pt-BR line breaks at 265 and 303 CSS px. Keep the
    // selector as the sole source of the text, including its second line.
    let split = if rect.width() >= 303. {
        "tempo é do programa inteiro."
    } else {
        "local e o tempo é do programa inteiro."
    };
    let p = ui.painter_at(rect);
    let ink = C::from_rgb(171, 191, 208);
    if let Some(first) = text.strip_suffix(split) {
        let second = &text[first.len()..];
        for (line, y) in [(first, 7.), (second, 21.)] {
            p.text(
                rect.min + vec2(0., y),
                Align2::LEFT_CENTER,
                line,
                font(10.),
                ink,
            );
        }
    } else {
        let text = p.layout(text.to_owned(), font(10.), ink, rect.width());
        p.galley(rect.min, text, ink);
    }
}

// The browser delegates open selects to the platform. Use the timeline's
// egui popup behavior; native picker appearance needs separate qualification.
pub(super) fn options(
    response: &Response,
    items: &[&str],
    cursor: usize,
    open: &mut bool,
) -> Option<usize> {
    let width = response.rect.width();
    Popup::from_response(response)
        .open_bool(open)
        .width(width)
        .frame(Frame::NONE.fill(FILL).stroke(Stroke::new(1., BORDER)))
        .show(|ui| {
            ui.spacing_mut().item_spacing = egui::Vec2::ZERO;
            let size = vec2(width - 2., response.rect.height());
            let sense = Sense::click() - Sense::focusable_noninteractive();
            let entries = |ui: &mut Ui| {
                let mut choice = None;
                for (index, &text) in items.iter().enumerate() {
                    let (row, option) = ui.allocate_exact_size(size, sense);
                    option.widget_info(|| WidgetInfo::labeled(Role::ListBoxOption, true, text));
                    ui.ctx().accesskit_node_builder(option.id, |node| {
                        node.set_selected(index == cursor);
                    });
                    if option.hovered() || index == cursor {
                        ui.painter().rect_filled(row, 0., BORDER);
                    }
                    ui.painter_at(row).text(
                        row.left_center() + vec2(12., 0.),
                        Align2::LEFT_CENTER,
                        text,
                        font(13.),
                        INK,
                    );
                    if option.clicked() {
                        choice = Some(index);
                    }
                }
                choice
            };
            // A native picker can extend past the window. An egui popup
            // stays in the canvas, so long lists need a scrollable area.
            let viewport = ui.ctx().content_rect();
            let available = (response.rect.top() - viewport.top())
                .max(viewport.bottom() - response.rect.bottom())
                - 12.;
            if items.len() as f32 * size.y > available {
                egui::ScrollArea::vertical()
                    .max_height(available.max(size.y))
                    .auto_shrink([false, true])
                    .show(ui, entries)
                    .inner
            } else {
                entries(ui)
            }
        })
        .and_then(|popup| popup.inner)
}
