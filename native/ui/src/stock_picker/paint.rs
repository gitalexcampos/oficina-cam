//! Canvas layers from src/ui/origin-picker.js:165–206 and the DOM buttons
//! styled in style.css:5 and workspace.css:12,162–163. Coordinates are CSS px.
use crate::timeline::BODY;
use egui::{vec2, Align2, Color32, FontFamily, FontId, Painter, Pos2, Shape, Stroke};
use oficina_parity::render::stock_handles::{Handle, Plane};

const GREEN: Color32 = Color32::from_rgb(0xb9, 0xed, 0x83);
const BLUE: Color32 = Color32::from_rgb(0x8b, 0xcf, 0xff);
const ICE: Color32 = Color32::from_rgb(0xa5, 0xdd, 0xff);

fn alpha(color: Color32, a: u8) -> Color32 {
    Color32::from_rgba_unmultiplied(color.r(), color.g(), color.b(), a)
}

pub(super) fn planes(
    p: &Painter,
    origin: Pos2,
    polygons: [[[f64; 2]; 4]; 2],
    handles: &[Handle; 18],
) {
    let at = |[x, y]: [f64; 2]| origin + vec2(x as f32, y as f32);
    let base = Color32::from_rgb(0x8b, 0xc9, 0xff);
    for (polygon, color) in polygons.into_iter().zip([base, GREEN]) {
        p.add(Shape::convex_polygon(
            polygon.map(at).to_vec(),
            alpha(color, 0x15),
            Stroke::new(1.5, alpha(color, 0xbb)),
        ));
    }

    // Canvas leaders precede DOM clipping, even when the button is hidden.
    for h in handles {
        let [x, y, _] = h.projection;
        if h.anchor != [x, y] {
            let color = match h.plane {
                Plane::Top => GREEN,
                Plane::Bottom => BLUE,
            };
            p.line_segment([at([x, y]), at(h.anchor)], Stroke::new(1.5, color));
        }
    }
}

pub(super) fn button(
    p: &Painter,
    center: Pos2,
    handle: &Handle,
    hovered: bool,
    focus_visible: bool,
) {
    if handle.hidden {
        return;
    }
    let hot = hovered || focus_visible || handle.pressed;
    let (border, fill, text, halo, glyph) = match handle.plane {
        Plane::Top => {
            // button:hover overrides the plain top border only.
            let border = if hovered {
                Color32::from_rgb(0x72, 0xbd, 0xf0)
            } else {
                Color32::from_rgb(0xd9, 0xff, 0xae)
            };
            let (fill, text) = if hot {
                (GREEN, Color32::from_rgb(0x14, 0x25, 0x14))
            } else {
                (
                    Color32::from_rgba_unmultiplied(0x1b, 0x30, 0x25, 0xe8),
                    Color32::from_rgb(0xc8, 0xfa, 0x9b),
                )
            };
            (border, fill, text, GREEN, "●")
        }
        Plane::Bottom => {
            let (fill, text) = if hot {
                (ICE, Color32::from_rgb(0x14, 0x2e, 0x42))
            } else {
                (Color32::from_rgba_unmultiplied(0x19, 0x35, 0x49, 0xed), ICE)
            };
            (ICE, fill, text, BLUE, "◆")
        }
    };

    // epaint 0.38 strokes circles outwards. The 2 px border ends at r=15.
    let (spread, opacity) = if hot { (5., 0x50) } else { (4., 0x1b) };
    p.circle_stroke(center, 15., Stroke::new(spread, alpha(halo, opacity)));
    p.circle(center, 13., fill, Stroke::new(2., border));
    if focus_visible {
        p.circle_stroke(
            center,
            16.,
            Stroke::new(2., Color32::from_rgb(0x9b, 0xd3, 0xff)),
        );
    }
    p.text(
        center,
        Align2::CENTER_CENTER,
        if handle.point == 4 { "◎" } else { glyph },
        FontId::new(16., FontFamily::Name(BODY.into())),
        text,
    );
}
