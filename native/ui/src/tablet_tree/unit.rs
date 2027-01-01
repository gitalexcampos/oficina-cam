//! View-unit selector. Return changes to the host, never rescale simulation inputs here.
use crate::localization::Language;
use egui::{
    pos2, vec2, Align2, Color32, FontId, Frame, Id, Key, Popup, Rect, Role, Sense, Stroke,
    StrokeKind, Ui, WidgetInfo,
};
use oficina_parity::editor::detail_readout::display_unit::DisplayUnit;

pub(super) fn selector(
    ui: &mut Ui,
    id: Id,
    r: Rect,
    crop: Rect,
    current: DisplayUnit,
    open: &mut bool,
    l: Language,
    keyboard: bool,
) -> (bool, Option<DisplayUnit>) {
    let p = ui.painter_at(crop);
    let response = ui.interact(r.intersect(crop), id, Sense::click());
    response
        .widget_info(|| WidgetInfo::labeled(Role::ComboBox, true, l.text("Unidades do projeto")));
    ui.ctx().accesskit_node_builder(id, |n| {
        n.set_value(current.suffix());
        n.set_expanded(*open);
    });
    let mut choice = None;
    if response.clicked() {
        response.request_focus();
        *open = !*open;
    }
    if response.has_focus() {
        // Keep arrow selection on the project unit, not the next disclosure.
        ui.memory_mut(|m| {
            m.set_focus_lock_filter(
                id,
                egui::EventFilter {
                    horizontal_arrows: true,
                    vertical_arrows: true,
                    escape: *open,
                    ..Default::default()
                },
            )
        });
        ui.input_mut(|i| {
            i.events.retain(|e| {
                let egui::Event::Key {
                    pressed: true,
                    key,
                    modifiers,
                    ..
                } = e
                else {
                    return true;
                };
                if modifiers.any() {
                    return true;
                }
                match key {
                    Key::ArrowDown | Key::ArrowRight | Key::End => choice = Some(DisplayUnit::In),
                    Key::ArrowUp | Key::ArrowLeft | Key::Home => choice = Some(DisplayUnit::Mm),
                    Key::Escape if *open => *open = false,
                    _ => return true,
                }
                false
            })
        });
    }
    let rgb = Color32::from_rgb;
    let ink = rgb(185, 228, 255);
    p.rect(
        r,
        3.,
        rgb(36, 53, 69),
        Stroke::new(1., rgb(83, 112, 138)),
        StrokeKind::Inside,
    );
    p.text(
        r.left_center() + vec2(11., 0.),
        Align2::LEFT_CENTER,
        current.suffix(),
        FontId::proportional(12.),
        ink,
    );
    p.text(
        pos2(r.right() - 9., r.center().y),
        Align2::CENTER_CENTER,
        "▾",
        FontId::proportional(12.),
        ink,
    );
    if response.has_focus() && keyboard {
        p.rect_stroke(r.expand(3.), 5., Stroke::new(2., ink), StrokeKind::Middle);
    }
    let selected = Popup::from_response(&response)
        .open_bool(open)
        .width(r.width())
        .frame(Frame::NONE.fill(rgb(36, 53, 69)))
        .show(|ui| {
            let mut selected = None;
            for v in [DisplayUnit::Mm, DisplayUnit::In] {
                if ui.selectable_label(v == current, v.suffix()).clicked() {
                    selected = Some(v)
                }
            }
            selected
        })
        .and_then(|v| v.inner);
    if selected.is_some() {
        response.request_focus();
        *open = false;
        choice = selected;
    }
    if choice.is_some() {
        ui.ctx().request_repaint();
    }
    (response.has_focus(), choice.filter(|u| *u != current))
}
