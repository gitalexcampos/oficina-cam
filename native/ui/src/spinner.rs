//! Numeric arrows are part of the field and never take a separate Tab stop.
use egui::{pos2, vec2, Color32, Id, Key, Pos2, Rect, Sense, Stroke, Ui};
/// A short touch in the Edge reference leaves the last number input hovered
/// across Tab. eframe sends PointerGone before Touch::End, so hover alone
/// loses the arrows. Remember the last contact on this field, never focus.
pub(crate) fn touch_hover(ui: &Ui, id: Id, rect: Rect) -> bool {
    use egui::{Event, TouchPhase};
    let key = id.with("last-number-tap");
    let update = ui.input(|input| {
        input.events.iter().rev().find_map(|event| match event {
            Event::Touch {
                phase: TouchPhase::End,
                pos,
                ..
            } => Some(rect.contains(*pos)),
            Event::Touch { .. }
            | Event::PointerMoved(_)
            | Event::PointerButton { .. }
            | Event::WindowFocused(false) => Some(false),
            _ => None,
        })
    });
    ui.data_mut(|data| {
        if let Some(active) = update {
            data.insert_temp(key, active);
        }
        data.get_temp::<bool>(key).unwrap_or(false)
    })
}

pub(crate) fn spinner(ui: &mut Ui, id: Id, rect: Rect, size: f32, focused: bool) -> i8 {
    // Edge numeric input on the three measured layouts at scale 1.
    let center = pos2(rect.max.x.round() - 16.5, rect.center().y.round());
    let half = if size == 16. { 10. } else { 8. };
    let bounds = Rect::from_center_size(center, vec2(15., half * 2.));
    let mut value = 0;
    ui.painter().rect_filled(bounds, 0., Color32::from_gray(44));
    for (dir, key) in [(1_i8, Key::ArrowUp), (-1, Key::ArrowDown)] {
        let sign = dir as f32;
        let c = center - vec2(0., half / 2. * sign);
        let area = Rect::from_center_size(c, vec2(15., half));
        let hit = ui.interact(area, id.with(dir), Sense::CLICK);
        if hit.clicked() || (focused && ui.input(|input| input.key_pressed(key))) {
            ui.memory_mut(|m| m.request_focus(id));
            value = dir;
        }
        let triangle: Vec<Pos2> = vec![
            c + vec2(-3.5, sign * 2.),
            c + vec2(3.5, sign * 2.),
            c - vec2(0., sign * 2.5),
        ];
        ui.painter().add(egui::Shape::convex_polygon(
            triangle,
            Color32::from_gray(164),
            Stroke::NONE,
        ));
    }
    value
}
