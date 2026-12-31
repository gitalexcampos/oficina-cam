//! Numeric arrows are part of the field and never take a separate Tab stop.
use egui::{pos2, vec2, Color32, Id, Key, Pos2, Rect, Sense, Stroke, Ui};
pub(crate) fn spinner(ui: &mut Ui, id: Id, rect: Rect, size: f32, focused: bool) -> i8 {
    let center = pos2(rect.max.x - 9. - size / 2., rect.center().y);
    let half = (size * 0.67).round();
    let bounds = Rect::from_center_size(center, vec2(size, half * 2.));
    let mut value = 0;
    ui.painter().rect_filled(bounds, 0., Color32::from_gray(44));
    for (dir, key) in [(1_i8, Key::ArrowUp), (-1, Key::ArrowDown)] {
        let sign = dir as f32;
        let c = center - vec2(0., half / 2. * sign);
        let area = Rect::from_center_size(c, vec2(size, half));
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
