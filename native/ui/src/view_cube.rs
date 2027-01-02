//! Interaction with the SVG-equivalent orientation control in the XYZ view.
//! Only the visible polygons and Home receive input. The rest of the square
//! remains part of the drawing surface. These are the DPR 1 reference layouts.
mod paint;
use egui::{pos2, vec2, Event, Key, PointerButton, Pos2, Rect, Role, Sense, Ui, WidgetInfo};
use oficina_parity::render::{
    guides::Rotation,
    view_cube::{self, Cube},
};
const NAMES: [&str; 6] = [
    "superior",
    "frontal",
    "direita",
    "traseira",
    "esquerda",
    "isométrica",
];

#[derive(Default)]
pub struct Orientation {
    down: Option<usize>,
    keyboard: bool,
}
pub struct Display {
    pub rect: Rect,
    pub home: Rect,
    pub cube: Cube,
    pub focus: Option<usize>,
    pub ring: bool,
    pub selected: Option<[f64; 2]>,
}
fn layout(view: Rect, tablet: bool, short: bool) -> (Rect, Rect) {
    let (width, right, bottom, button, offset, y) = if tablet && short {
        (74., 3., 10., 44., 70., 14.)
    } else if tablet {
        (112., 3., 10., 44., 98., 40.)
    } else {
        (176., 12., 12., 24., 3., 4.)
    };
    let rect = Rect::from_min_size(
        view.max - vec2(width + right, width + bottom),
        vec2(width, width),
    );
    let home = Rect::from_min_size(
        pos2(rect.right() - offset - button, rect.top() + y),
        vec2(button, button),
    );
    (rect, home)
}
// Math.hypot for two finite projected vector components, avoiding a
// platform-dependent intermediate overflow or underflow.
fn hypot(x: f64, y: f64) -> f64 {
    let m = x.abs().max(y.abs());
    if m == 0. {
        return 0.;
    }
    let (x, y) = (x / m, y / m);
    m * (x * x + y * y).sqrt()
}
fn hit(cube: &Cube, rect: Rect, home: Rect, covered: &[Rect], p: Pos2) -> Option<usize> {
    if covered.iter().any(|b| b.contains(p)) {
        return None;
    }
    if home.contains(p) {
        return Some(5);
    }
    if !rect.contains(p) {
        return None;
    }
    let point = [p.x - rect.left(), p.y - rect.top()]
        .map(|v| f64::from(v) * 176. / f64::from(rect.width()));
    cube.faces.iter().rposition(|f| {
        f.as_ref()
            .is_some_and(|f| view_cube::contains(&f.vertices, point))
    })
}
impl Display {
    pub fn captures(&self, point: Pos2) -> bool {
        hit(&self.cube, self.rect, self.home, &[], point).is_some()
    }
}

impl Orientation {
    pub fn show(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        rotation: Rotation,
        covered: Option<Rect>,
    ) -> Display {
        self.show_below(ui, view, tablet, rotation, covered.as_slice())
    }

    /// The timeline and the touch bar may obscure different parts of one
    /// polygon. Do not use their bounding union: the strip between is live.
    pub fn show_below(
        &mut self,
        ui: &Ui,
        view: Rect,
        tablet: bool,
        rotation: Rotation,
        covered: &[Rect],
    ) -> Display {
        let short = ui.ctx().content_rect().height() < 530.;
        let (rect, home) = layout(view, tablet, short);
        let cube = view_cube::project(rotation, hypot);
        let pick = |p| hit(&cube, rect, home, covered, p);
        let mut choose = None;
        for event in ui.input(|i| i.events.clone()) {
            match event {
                Event::Key { pressed: true, .. } => self.keyboard = true,
                Event::PointerButton {
                    pos,
                    button: PointerButton::Primary,
                    pressed,
                    ..
                } => {
                    self.keyboard = false;
                    if pressed {
                        self.down = pick(pos)
                    } else {
                        let released = pick(pos);
                        if released == self.down.take() {
                            choose = released
                        }
                    }
                }
                Event::PointerGone | Event::WindowFocused(false) => self.down = None,
                _ => {}
            }
        }
        let hover = ui.input(|i| i.pointer.hover_pos()).and_then(pick);
        if hover.is_some() {
            ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
        }
        let mut focus = None;
        let mut targets = [None; 6];
        targets[5] = Some(home);
        for (i, f) in cube.faces.iter().enumerate() {
            if let Some(f) = f {
                let points = f
                    .vertices
                    .map(|[x, y]| rect.min + vec2(x as f32, y as f32) * (rect.width() / 176.));
                targets[i] = Some(Rect::from_points(&points));
            }
        }
        // Match the tab order in src/ui/view-cube.js. Each visible face has
        // its own focus and accesskit node. Its bounding box is not a hit test.
        for i in [5, 0, 1, 2, 3, 4] {
            let id = ui.make_persistent_id(("view-cube", i));
            let Some(bounds) = targets[i] else {
                ui.memory_mut(|m| m.surrender_focus(id));
                continue;
            };
            let r = ui.interact(bounds, id, Sense::focusable_noninteractive());
            r.widget_info(|| {
                let name = format!("Cubo: vista {}", NAMES[i]);
                if i == 5 {
                    WidgetInfo::labeled(Role::Button, ui.is_enabled(), name)
                } else {
                    WidgetInfo::selected(
                        Role::Button,
                        ui.is_enabled(),
                        cube.faces[i].unwrap().pressed,
                        name,
                    )
                }
            });
            if r.has_focus()
                && ui.input(|input| input.key_pressed(Key::Enter) || input.key_pressed(Key::Space))
            {
                choose = Some(i);
            }
            if ui.input(|input| {
                input.has_accesskit_action_request(id, egui::accesskit::Action::Click)
            }) {
                choose = Some(i);
            }
            if choose == Some(i) {
                r.request_focus();
            }
            if r.has_focus() {
                focus = Some(i);
            }
        }
        let ring = self.keyboard && focus.is_some();
        paint::paint(
            ui,
            rect,
            home,
            &cube,
            if ring { focus } else { hover },
            tablet,
        );
        Display {
            rect,
            home,
            cube,
            focus,
            ring,
            selected: choose.and_then(view_cube::angles),
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn occlusion_and_blank_corners_do_not_select_a_face() {
        let (rect, home) = layout(Rect::from_min_size(Pos2::ZERO, vec2(452., 894.)), true, false);
        let cube = view_cube::project(Rotation::from_angles(0., 0., 0., f64::sin_cos), hypot);
        let point = rect.min + vec2(56., 50.);
        let panel = Some(Rect::from_min_size(pos2(12., 735.), vec2(428., 147.)));
        assert_eq!(hit(&cube, rect, home, &[], point), Some(1));
        assert_eq!(hit(&cube, rect, home, &[], rect.min), None);
        assert_eq!(hit(&cube, rect, home, &[], home.center()), Some(5));
        assert_eq!(hit(&cube, rect, home, panel.as_slice(), point), None);
        assert_eq!(
            hit(&cube, rect, home, panel.as_slice(), home.center()),
            None
        );
    }

    #[test]
    fn footer_blocks_centres_but_keeps_the_exposed_strip_live() {
        let cube = view_cube::project(Rotation::from_angles(-0.65, 0.8, 0., f64::sin_cos), hypot);
        for (w, h) in [(1024., 638.), (768., 894.)] {
            let view = Rect::from_min_size(Pos2::ZERO, vec2(w, h));
            let (rect, home) = layout(view, true, false);
            let footer = crate::stock_picker::hint::Hint::layout(view, true).panel;
            let timeline = Rect::from_min_size(pos2((w - 430.) / 2., h - 159.), vec2(430., 147.));
            let above = &[timeline, footer];
            let right = pos2(w - 45., h - 65.);
            assert_eq!(hit(&cube, rect, home, &[], right), Some(2));
            assert_eq!(hit(&cube, rect, home, above, right), None);
            assert_eq!(hit(&cube, rect, home, above, home.center()), None);
            assert_eq!(
                hit(&cube, rect, home, above, pos2(w - 123., h - 76.)),
                Some(5)
            );
            assert_eq!(
                hit(&cube, rect, home, above, pos2(w - 59., h - 85.)),
                Some(0)
            );
        }
    }
}
