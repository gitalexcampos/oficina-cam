//! Compose the XYZ editor preview from the current result after leaving playback.
use super::{
    annotations::{Annotations, Labels},
    background::gradient,
    detail::DetailView,
    guides::Guides,
    simulation_model::SimulationModel,
    simulation_paths::SimulationPaths,
};
use egui::{pos2, Color32, Painter, Rect, TextureHandle, TextureOptions};
use oficina_parity::render::guides::Frame;

pub struct EditorPreview {
    model: SimulationModel,
    paths: SimulationPaths,
    backdrop: Option<([u32; 2], TextureHandle)>,
}

impl EditorPreview {
    pub fn new(model: SimulationModel, paths: SimulationPaths) -> Self {
        Self {
            model,
            paths,
            backdrop: None,
        }
    }

    /// Fixed XYZ Parallel 3D, zero margins, G54 at [0, 0, 0], X+.
    /// Planes are resolved world Z values for upper, lower and safe, in that order.
    /// Paths come from the editor's result display, independently of playback.
    pub fn paint(
        &mut self,
        p: &Painter,
        rect: Rect,
        view: &DetailView,
        planes: [f64; 3],
        limits: bool,
        show_paths: bool,
        labels: Labels<'_>,
    ) -> Result<Frame, &'static str> {
        let dims = [rect.width(), rect.height()];
        let size = dims.map(|v| v.round() as u32);
        if !rect.is_finite()
            || !size.into_iter().all(|n| (1..=4096).contains(&n))
            || p.pixels_per_point() != 1.
            || view.viewport.map(|n| n as f32) != dims
        {
            return Err("invalid XYZ editor viewport");
        }
        let frame = editor_frame(view, planes, limits)?;
        let painter = p.with_clip_rect(rect);
        let guides = Guides::xyz(&view.block, &frame);
        if self.backdrop.as_ref().is_none_or(|(dims, _)| *dims != size) {
            let texture = painter.ctx().load_texture(
                "editor viewport",
                gradient(size),
                TextureOptions::NEAREST,
            );
            self.backdrop = Some((size, texture));
        }
        let (_, backdrop) = self
            .backdrop
            .as_ref()
            .expect("editor viewport texture prepared");
        let uv = Rect::from_min_max(pos2(0., 0.), pos2(1., 1.));
        painter.image(backdrop.id(), rect, uv, Color32::WHITE);
        for line in &guides.grid {
            line.paint(&painter, rect.min);
        }
        self.model.paint(&painter, rect, &frame)?;
        for edge in &guides.edges {
            edge.paint(&painter, rect.min);
        }
        if show_paths {
            self.paths.paint(&painter, rect, &frame)?;
        }
        let annotations =
            Annotations::xyz(&painter, &frame, &view.block, view.viewport, planes, labels);
        if limits {
            annotations.paint(&painter, rect.min);
        } else {
            annotations.paint_axes(&painter, rect.min);
        }
        Ok(frame)
    }

    pub fn model(&self) -> &SimulationModel {
        &self.model
    }

    pub fn paths(&self) -> &SimulationPaths {
        &self.paths
    }
}

fn editor_frame(
    view: &DetailView,
    [top, bottom, safe]: [f64; 3],
    limits: bool,
) -> Result<Frame, &'static str> {
    let stock = view.block;
    let [w, d, height] = stock.size;
    if ![w, d, height, stock.bottom, top, bottom, safe]
        .into_iter()
        .all(f64::is_finite)
        || w <= 0.
        || d <= 0.
        || height < 0.
        || stock.top != 0.
        || stock.margin != [0.; 2]
    {
        return Err("expected the fixed XYZ editor stock at G54 Z0");
    }

    // app.js:2697-2713 and viewport-layers.js:84-106. The machining-limit
    // box stays in the fit if hidden. Clearance only contributes if shown.
    // Parallel 3D has no overrun and this setup has no leads or fixtures.
    let upper = if limits {
        safe.max(stock.top)
    } else {
        stock.top
    };
    let box_points = [0., w].into_iter().flat_map(|x| {
        [0., d]
            .into_iter()
            .flat_map(move |y| [bottom, top, stock.bottom, upper].map(|z| [x, y, z]))
    });
    // The fit uses 16% axis extensions, the drawn arrows 12%.
    let arm = w.max(d) * 0.16;
    let zero = [[0.; 3], [arm, 0., 0.], [0., arm, 0.], [0., 0., arm]];
    Frame::fit(
        stock.size,
        view.viewport,
        view.rotation,
        view.pan,
        view.zoom,
        box_points.chain(zero),
    )
}
