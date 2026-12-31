//! Stock-only picking while the XYZ simulation is open. The caller supplies
//! the actual canvas, the outer viewport and higher hit layers separately.
//! Geometry markers have a different precedence and are not painted here.
pub mod hint;
mod paint;
pub mod scene;
#[cfg(test)]
mod tests;

use crate::view_buttons::keyboard_input;
use egui::{vec2, Pos2, Rect, Role, Sense, Ui, WidgetInfo};
use oficina_parity::{
    editor::stock_origin::point_name,
    render::{
        guides::{Frame, Stock},
        stock_handles::{handles, Handle, Plane},
    },
};

/// Indices retain DOM order (top 0..8, then bottom 0..8). Bind button
/// actions by (plane, point), never by the visible subset's position.
pub struct Targets {
    polygons: [[[f64; 2]; 4]; 2],
    handles: [Handle; 18],
    canvas: Rect,
}

#[derive(Default)]
pub struct Response {
    pub focus: Option<usize>,
    pub hovered: Option<usize>,
    pub chosen: Option<(Plane, u8)>,
}

fn circle(origin: Pos2, h: &Handle) -> Rect {
    // Chromium layout units precede translate(-50%, -50%). Retain the
    // original f64 anchor for the leader endpoint drawn on the canvas.
    let [x, y] = h.anchor.map(|v| ((v * 64.).floor() / 64.) as f32);
    Rect::from_center_size(origin + vec2(x, y), vec2(30., 30.))
}

fn label(h: &Handle) -> (String, String) {
    let face = match h.plane {
        Plane::Top => "Topo do bloco",
        Plane::Bottom => "Base do bloco",
    };
    let name = point_name(h.point).expect("nine stock positions");
    (
        format!("{face}: definir zero no {name}"),
        format!("{face} · {name}"),
    )
}

impl Targets {
    pub fn project(
        stock: &Stock,
        frame: &Frame,
        region: Option<[f64; 4]>,
        canvas: Rect,
        selected: Option<(Plane, u8)>,
    ) -> Self {
        let corners = stock.corners(region);
        let polygons = [stock.bottom, stock.top].map(|z| {
            corners.map(|[x, y]| {
                let [u, v, _] = frame.project([x, y, z]);
                [u, v]
            })
        });
        let size = [f64::from(canvas.width()), f64::from(canvas.height())];
        Self {
            canvas,
            polygons,
            handles: handles(stock, frame, size, selected),
        }
    }

    /// Planes and leaders belong under the coordinate axes. Button shadows
    /// use the viewport clip, which can extend below the tablet canvas.
    pub fn paint_canvas(&self, ui: &Ui) {
        paint::planes(
            &ui.painter_at(self.canvas),
            self.canvas.min,
            self.polygons,
            &self.handles,
        );
    }

    pub fn bounds(&self, i: usize) -> Option<Rect> {
        let h = self.handles.get(i)?;
        (!h.hidden).then(|| circle(self.canvas.min, h))
    }

    /// Test the point, not just the centre. A timeline can cover part of
    /// a circle while leaving a cap exposed. Ignore the halo for clicks.
    pub fn hit(
        &self,
        point: Pos2,
        viewport: Rect,
        above: &[Rect],
        ring: Option<usize>,
    ) -> Option<usize> {
        if !viewport.contains(point) || above.iter().any(|r| r.contains(point)) {
            return None;
        }
        self.handles
            .iter()
            .enumerate()
            .filter(|(i, _)| {
                self.bounds(*i)
                    .is_some_and(|r| r.center().distance_sq(point) <= 225.)
            })
            .max_by_key(|(i, h)| (h.pressed || ring == Some(*i), *i))
            .map(|(i, _)| i)
    }

    pub fn show_buttons(&self, ui: &mut Ui, viewport: Rect, above: &[Rect]) -> Response {
        let keyboard = keyboard_input(ui);
        let id = |i: usize| ui.make_persistent_id(("stock-zero", i));
        let focus =
            (0..18).find(|&i| self.bounds(i).is_some() && ui.memory(|m| m.has_focus(id(i))));
        let ring = focus.filter(|_| keyboard);
        let target = |p| self.hit(p, viewport, above, ring);
        // egui forgets press_origin on release. A rectangular Response can
        // report a click which began in a transparent corner. Remember the
        // actual circle at press time, including when it was occluded.
        let (hover, down, release) = ui.input(|input| {
            let down = input.events.iter().rev().find_map(|event| match event {
                egui::Event::PointerButton {
                    pos,
                    button: egui::PointerButton::Primary,
                    pressed: true,
                    ..
                } => Some(*pos),
                _ => None,
            });
            (
                input.pointer.hover_pos(),
                down,
                input.pointer.button_released(egui::PointerButton::Primary),
            )
        });
        let key = ui.make_persistent_id("stock-zero-press");
        let pressed = ui.data_mut(|data| {
            if let Some(p) = down {
                data.insert_temp(key, target(p));
            }
            let press = data.get_temp::<Option<usize>>(key).flatten();
            if release {
                data.remove::<Option<usize>>(key);
            }
            press
        });
        let hovered = hover.and_then(target);
        let mut response = Response {
            hovered,
            focus,
            chosen: None,
        };
        let painter = ui.painter_at(viewport);
        // Keep keyboard traversal independent of the visual stacking order.
        for (i, h) in self.handles.iter().enumerate() {
            let Some(rect) = self.bounds(i) else { continue };
            let r = ui.interact(rect, id(i), Sense::click());
            let (aria, title) = label(h);
            r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), aria.as_str()));
            let pointer = r.clicked_by(egui::PointerButton::Primary);
            if r.clicked()
                && (!pointer
                    || (r.interact_pointer_pos().and_then(target) == Some(i) && pressed == Some(i)))
            {
                response.chosen = Some((h.plane, h.point));
                r.request_focus();
            }
            if r.has_focus() {
                response.focus = Some(i);
            }
            if hovered == Some(i) {
                r.on_hover_cursor(egui::CursorIcon::PointingHand)
                    .on_hover_text(title);
            }
        }
        for raised in [false, true] {
            for (i, h) in self.handles.iter().enumerate() {
                let over = hovered == Some(i);
                let outline = keyboard && response.focus == Some(i);
                if h.hidden || raised != (over || outline || h.pressed) {
                    continue;
                }
                paint::button(
                    &painter,
                    circle(self.canvas.min, h).center(),
                    h,
                    over,
                    outline,
                );
            }
        }
        response
    }
}
