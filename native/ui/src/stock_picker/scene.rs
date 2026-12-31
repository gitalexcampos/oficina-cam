//! A single frozen material publication. Rebuild on a new camera or stock.
//! Only the canvas shrinks for tablet selection. Controls use outer bounds.
use super::Targets;
use crate::{
    render::{
        annotations::{Annotations, Labels, Playback},
        detail::{DetailLayer, DetailView},
    },
    timeline::BODY,
    view_buttons,
};
use egui::{
    pos2, vec2, Align2, Color32, FontFamily, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui,
    WidgetInfo,
};
use egui_wgpu::RenderState;
use oficina_parity::{
    cam::region_playback::DetailPlayback,
    render::{
        guides::{Frame, Framing},
        stock_handles::Plane,
    },
};

pub struct StockScene {
    pub targets: Targets,
    pub canvas: Rect,
    material: DetailLayer,
    axes: Annotations,
    frame: Frame,
}

impl StockScene {
    /// Fixed XYZ, X+, mm. The caller retains the live playback and chooses
    /// the same stock binding as the draft. Never seek merely to reframe.
    pub fn prepare(
        ui: &Ui,
        renderer: &RenderState,
        mut view: DetailView,
        material: &DetailPlayback,
        outer: Rect,
        tablet: bool,
        zero: [f64; 3],
        selection: Option<(Plane, u8)>,
        heights: [f64; 3],
    ) -> Result<Self, &'static str> {
        let mut canvas = outer;
        if tablet {
            canvas.max.y -= 84.;
        }
        view.viewport = [canvas.width().into(), canvas.height().into()];
        let frame = view.camera_for(Framing::StockOrigin)?;
        let layer =
            DetailLayer::prepare_in_frame(ui.ctx(), &view, material, Some(renderer), &frame)?;
        let targets = Targets::project(&view.block, &frame, Some(view.region), canvas, selection);
        let axes = Annotations::simulation(
            ui.painter(),
            &frame,
            &view.block,
            view.viewport,
            heights,
            Labels {
                heights: ["Superior", "Inferior", "Segurança"],
                origin: "G54 · ZERO",
            },
            Playback {
                region: view.region,
                origin: zero,
                tool: None,
            },
        );
        Ok(Self {
            targets,
            canvas,
            material: layer,
            axes,
            frame,
        })
    }

    /// Coordinates in the actual picker projection, before viewport offsets.
    pub fn project(&self, xyz: [f64; 3]) -> [f64; 3] {
        self.frame.project(xyz)
    }

    /// app.js:2775–2784. Markers are a separate interactive layer above
    /// these axes. No tool, cutting paths, height labels or legend here.
    pub fn paint(&self, ui: &Ui) {
        let rect = Rect::from_min_size(self.canvas.min, self.canvas.size().round());
        let p = ui.painter_at(rect);
        self.material.paint(&p, rect);
        self.targets.paint_canvas(ui);
        self.axes.paint_axes(&p, self.canvas.min);
    }
}

/// Button immediately before the four view presets. Widths are the pt-BR
/// advances plus border and padding in the sealed portable profiles.
pub fn toggle_rect(view: Rect, tablet: bool, picking: bool) -> Rect {
    let first = view_buttons::layout(view, tablet)[0];
    let width = match (tablet, picking) {
        (false, false) => 83.875,
        (false, true) => 68.6875,
        (true, false) => 84.265625,
        (true, true) => 67.5625,
    };
    let right = first.left() - if tablet { 2. } else { 4. };
    Rect::from_min_size(
        pos2(right - width, first.top()),
        vec2(width, first.height()),
    )
}

pub fn toggle(ui: &mut Ui, view: Rect, tablet: bool, picking: bool) -> egui::Response {
    let rect = toggle_rect(view, tablet, picking);
    let r = ui.interact(rect, ui.make_persistent_id("pick-zero"), Sense::click());
    let (label, fg, bg) = if picking {
        (
            "✕ Cancelar",
            Color32::from_rgb(20, 37, 20),
            Color32::from_rgb(185, 237, 131),
        )
    } else {
        (
            "⊙ Definir zero",
            Color32::from_rgb(201, 237, 171),
            Color32::from_rgba_unmultiplied(52, 60, 71, 232),
        )
    };
    r.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), label));
    if r.clicked() {
        r.request_focus();
    }
    let p = ui.painter();
    p.rect(
        rect,
        3.,
        bg,
        Stroke::new(1., Color32::from_rgb(124, 156, 103)),
        StrokeKind::Inside,
    );
    let font = FontId::new(
        if tablet { 11. } else { 10. },
        FontFamily::Name(BODY.into()),
    );
    p.text(rect.center(), Align2::CENTER_CENTER, label, font, fg);
    if r.has_focus() && view_buttons::keyboard_input(ui) {
        p.rect_stroke(
            rect.expand(3.),
            6.,
            Stroke::new(2., Color32::from_rgb(155, 211, 255)),
            StrokeKind::Inside,
        );
    }
    r.on_hover_cursor(egui::CursorIcon::PointingHand)
}
