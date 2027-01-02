//! Passive surfaces from the portable XYZ workspace, pt-BR. There are no
//! placeholder actions. The scene, form controls and status are separate layers.
pub mod dimensions;
use crate::generate::BUTTON_FACE;
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Pos2, Rect, Role, Sense, Shape, Stroke,
    StrokeKind, Ui, WidgetInfo,
};

pub struct Identity {
    pub title: String,
    pub name: String,
    pub processor: String,
    pub units: String,
}

#[derive(Clone, Copy, PartialEq)]
pub enum Stage {
    Initial,
    Editing,
    Calculated,
    Closed,
}

const RGB: fn(u8, u8, u8) -> Color32 = Color32::from_rgb;
const TEXT: Color32 = Color32::from_rgb(225, 229, 234);
const MUTED: Color32 = Color32::from_rgb(172, 182, 196);
const SEMIBOLD: &str = "Segoe UI Semibold";

fn band(ui: &Ui, x: f32, y: f32, width: f32, height: f32, color: Color32) {
    ui.painter().rect_filled(
        Rect::from_min_size(pos2(x, y), vec2(width, height)),
        0.,
        color,
    );
}

fn label(ui: &Ui, at: Pos2, text: &str, font: FontId, color: Color32, spacing: f32) {
    let mut job = egui::text::LayoutJob::simple_singleline(text.to_owned(), font, color);
    job.sections[0].format.extra_letter_spacing = spacing;
    let galley = ui.painter().layout_job(job);
    let rect = Align2::LEFT_CENTER.anchor_size(at, galley.size());
    ui.painter().galley(rect.min, galley, color);
    ui.interact(
        rect,
        ui.make_persistent_id(("workspace-label", at.x.to_bits(), at.y.to_bits())),
        Sense::hover(),
    )
    .widget_info(|| WidgetInfo::labeled(Role::Label, true, text));
}

fn bold(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(BUTTON_FACE.into()))
}
fn medium(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(SEMIBOLD.into()))
}

// src/app/brand.js, BRAND_ICON_SVG. Coordinates and stroke widths are in
// the original 64 x 64 viewBox. In the portable, the brand is not a link.
pub(crate) fn mark(ui: &Ui) {
    let scale = 24. / 64.;
    let point = |(x, y): (f32, f32)| pos2(10. + x * scale, 7. + y * scale);
    let ink = RGB(20, 38, 56);
    let p = ui.painter();
    p.rect_filled(
        Rect::from_min_max(point((0., 0.)), point((64., 64.))),
        14. * scale,
        ink,
    );
    p.rect_stroke(
        Rect::from_min_max(point((13., 15.)), point((51., 51.))),
        15. * scale,
        Stroke::new(6. * scale, RGB(183, 231, 245)),
        StrokeKind::Middle,
    );
    let mill = [(39., 8.), (49., 8.), (49., 29.), (44., 36.), (39., 29.)].map(point);
    p.add(Shape::convex_polygon(
        mill.to_vec(),
        RGB(77, 217, 234),
        Stroke::new(3. * scale, ink),
    ));
}

fn header(ui: &Ui, width: f32, id: &Identity) {
    band(ui, 0., 0., width, 38., RGB(48, 55, 68));
    band(ui, 0., 38., width, 1., RGB(72, 81, 96));
    mark(ui);
    label(
        ui,
        pos2(43., 19.),
        "OFICINA",
        medium(13.),
        RGB(236, 241, 239),
        1.,
    );
    label(ui, pos2(104.71875, 19.), "CAM", medium(13.), MUTED, 1.);
    label(
        ui,
        pos2(144.546875, 19.),
        "MANUFATURA",
        FontId::proportional(10.),
        MUTED,
        1.,
    );
    // Header space reserved by the measured pt-BR language and action group.
    let title = ui.painter().text(
        pos2(561.8671875, 19.),
        Align2::CENTER_CENTER,
        &id.title,
        FontId::proportional(12.),
        RGB(210, 217, 227),
    );
    ui.interact(
        title,
        ui.make_persistent_id("document-title"),
        Sense::hover(),
    )
    .widget_info(|| WidgetInfo::labeled(Role::Label, true, &id.title));
}

fn navigator(ui: &Ui, id: &Identity, y: f32, bottom: f32) {
    band(ui, 0., y, 259., bottom - y, RGB(48, 54, 64));
    band(ui, 259., y, 1., bottom - y, RGB(81, 89, 102));
    band(ui, 0., y, 259., 36., RGB(60, 70, 84));
    band(ui, 0., y + 36., 259., 1., RGB(90, 99, 112));
    label(ui, pos2(12., y + 18.), "NAVEGADOR", bold(12.), TEXT, 1.);
    label(
        ui,
        pos2(226.046875, y + 17.5),
        &id.units,
        FontId::proportional(11.),
        RGB(185, 199, 214),
        1.,
    );
}

fn scene_title(ui: &Ui, id: &Identity, y: f32, right: f32) {
    band(ui, 260., y, right - 260., 35., RGB(41, 46, 53));
    ui.painter()
        .circle_filled(pos2(278., y + 19.), 3., RGB(130, 196, 240));
    label(ui, pos2(290., y + 17.5), &id.name, medium(11.), TEXT, 0.);
    label(
        ui,
        pos2(401.140625, y + 17.5),
        " / Vista 3D",
        FontId::proportional(11.),
        MUTED,
        0.,
    );
    let units = id.units.to_uppercase();
    for (offset, text) in [
        (138.546875, "XYZ"),
        (108.65625, "•"),
        (92.53125, id.processor.as_str()),
        (49.296875, "•"),
        (33.171875, units.as_str()),
    ] {
        let color = if text == "•" {
            RGB(82, 100, 102)
        } else {
            RGB(188, 198, 212)
        };
        label(
            ui,
            pos2(right - offset, y + 17.5),
            text,
            FontId::proportional(9.),
            color,
            1.,
        );
    }
}

// Observed distribution of space in the measured tool page. The reference
// footer grows after generating a path and clips its own content on landscape.
fn inspector(ui: &Ui, tablet: bool, stage: Stage, panel: Rect) {
    let x = panel.left() + 1.;
    let w = panel.width() - 1.;
    let top = panel.top();
    let (heading, tabs, padding, footer_pad, top_pad) = if tablet {
        (44., 45., 12., 8., 6.)
    } else {
        (43., 35.390625, 15., 10., 8.)
    };
    band(ui, x - 1., top, 1., panel.height(), RGB(100, 114, 134));
    band(ui, x, top, w, panel.height(), RGB(48, 56, 68));
    band(ui, x, top, w, heading, RGB(67, 79, 96));
    label(
        ui,
        pos2(x + 12., top + heading / 2.),
        "Operação de usinagem",
        bold(13.),
        TEXT,
        0.,
    );
    let content_y = top + heading + tabs;
    band(ui, x, content_y - 1., w, 1., RGB(86, 97, 113));
    label(
        ui,
        pos2(x + padding, content_y + padding + 8.5),
        "Ferramenta e corte",
        medium(13.),
        TEXT,
        0.,
    );
    let height = match stage {
        Stage::Initial | Stage::Editing => {
            let h = if tablet { 247.59375 } else { 207.59375 };
            h + if stage == Stage::Editing { 34. } else { 0. }
        }
        Stage::Calculated if !tablet => 315.78125,
        Stage::Calculated if panel.height() == 638. => 287.09375,
        Stage::Calculated => 371.984375,
        Stage::Closed => return,
    };
    let y = panel.bottom() - height;
    band(ui, x, y, w, height, RGB(44, 52, 64));
    band(ui, x, y, w, 1., RGB(91, 103, 118));
    label(
        ui,
        pos2(x + footer_pad, y + top_pad + 7.5),
        "Operação atual · nova",
        medium(11.),
        RGB(177, 213, 239),
        0.,
    );
}

/// The same composition is used for the native and browser hosts. Only the
/// three measured content sizes are admitted by the surrounding inspector.
pub fn draw(ui: &Ui, tablet: bool, id: &Identity, stage: Stage) {
    let screen = ui.ctx().content_rect();
    let width = screen.width();
    let (tabs, bar, top, bottom, editor) = match (width as u32, screen.height() as u32, tablet) {
        (1440, 900, false) => (39., 71., 153.296875, 871., 360.),
        (1024, 768, true) | (768, 1024, true) => (0., 44., 100., screen.height() - 30., 316.),
        _ => return,
    };
    let left = if stage == Stage::Closed {
        width
    } else {
        width - editor
    };
    if !tablet {
        header(ui, width, id);
        navigator(ui, id, top, bottom);
        scene_title(ui, id, top, left);
    }
    band(ui, 0., tabs, width, bar - tabs, RGB(38, 46, 56));
    band(ui, 0., bar - 1., width, 1., RGB(82, 97, 116));
    band(
        ui,
        0.,
        bar,
        width,
        top - bar,
        if tablet {
            RGB(46, 55, 69)
        } else {
            RGB(57, 66, 80)
        },
    );
    band(
        ui,
        0.,
        top - 1.,
        width,
        1.,
        if tablet {
            RGB(82, 97, 115)
        } else {
            RGB(88, 99, 115)
        },
    );
    // Non-interactive group headings in src/ui/workspace.js. The empty
    // ribbon space above them belongs to commands still outside this slice.
    if !tablet {
        band(ui, 171., bar + 4., 1., 73., RGB(90, 99, 113));
        for x in [344., 424., 523., 1120., 1207.] {
            band(ui, x, bar + 4., 1., 73., RGB(89, 98, 112));
        }
        for (x, text) in [
            (235., "ARQUIVO"),
            (354., "PREPARAÇÃO"),
            (447., "BIBLIOTECA"),
            (794., "OPERAÇÕES"),
            (1148., "AÇÕES"),
            (1213., "PROGRAMA NC"),
        ] {
            label(
                ui,
                pos2(x, 142.296875),
                text,
                FontId::proportional(10.),
                RGB(209, 220, 232),
                0.35,
            );
        }
    }
    if stage != Stage::Closed {
        inspector(
            ui,
            tablet,
            stage,
            Rect::from_min_max(pos2(left, top), pos2(width, bottom)),
        );
    }
}
