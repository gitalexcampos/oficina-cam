//! Compose the XYZ editor preview from the current result after leaving playback.
use super::{
    annotations::{Annotations, Labels, Playback},
    background::gradient,
    detail::DetailView,
    guides::Guides,
    simulation_model::SimulationModel,
    simulation_paths::SimulationPaths,
};
use egui::{pos2, Color32, Painter, Rect, TextureHandle, TextureOptions};
use oficina_parity::render::guides::{Frame, Framing};

pub struct EditorPreview {
    model: SimulationModel,
    paths: Option<SimulationPaths>,
    backdrop: Option<([u32; 2], TextureHandle)>,
}

impl EditorPreview {
    pub fn new(model: SimulationModel, paths: SimulationPaths) -> Self {
        Self {
            model,
            paths: Some(paths),
            backdrop: None,
        }
    }

    /// Paint the editor and its stock-origin picking view with the current G54.
    /// Planes are resolved world Z values for upper, lower and safe, in that order.
    /// The caller places interactive origin targets using the returned frame.
    pub fn paint(
        &mut self,
        p: &Painter,
        rect: Rect,
        view: &DetailView,
        planes: [f64; 3],
        origin: [f64; 3],
        labels: Labels<'_>,
        picking: bool,
        limits: bool,
        show_paths: bool,
        under_axes: impl FnOnce(&Frame),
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
        let limits = limits && !picking;
        let frame = editor_frame(view, planes, origin, picking, limits)?;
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
        if let Some(paths) = self.paths.as_mut().filter(|_| show_paths && !picking) {
            paths.paint(&painter, rect, &frame)?;
        }
        under_axes(&frame);
        let mut annotations =
            Annotations::xyz(&painter, &frame, &view.block, view.viewport, planes, labels);
        if origin != [0.; 3] {
            // Keep the editor label layout and use the shared explicit-origin axes.
            let axes = Annotations::simulation(
                &painter,
                &frame,
                &view.block,
                view.viewport,
                [f64::NAN; 3],
                Labels {
                    heights: [""; 3],
                    origin: &annotations.name,
                },
                Playback {
                    region: [0., view.block.size[0], 0., view.block.size[1]],
                    origin,
                    tool: None,
                },
            );
            annotations.axes = axes.axes;
            annotations.origin = axes.origin;
        }
        if limits {
            annotations.paint(&painter, rect.min);
        } else {
            annotations.paint_axes(&painter, rect.min);
        }
        Ok(frame)
    }

    /// Transfer the same calculated buffers back to a fresh simulation.
    pub fn into_parts(self) -> (SimulationModel, Option<SimulationPaths>) {
        (self.model, self.paths)
    }

    pub fn model(&self) -> &SimulationModel {
        &self.model
    }

    pub fn paths(&self) -> Option<&SimulationPaths> {
        self.paths.as_ref()
    }

    pub fn has_paths(&self) -> bool {
        self.paths.is_some()
    }

    /// A new work origin invalidates the calculated result. Keep the original STL.
    pub fn invalidate_paths(&mut self) {
        self.paths = None;
    }
}

fn editor_frame(
    view: &DetailView,
    [top, bottom, safe]: [f64; 3],
    origin: [f64; 3],
    picking: bool,
    limits: bool,
) -> Result<Frame, &'static str> {
    let stock = view.block;
    let [w, d, height] = stock.size;
    if ![w, d, height, stock.bottom, top, bottom, safe]
        .into_iter()
        .chain(origin)
        .all(f64::is_finite)
        || w <= 0.
        || d <= 0.
        || height < 0.
        || stock.top != 0.
        || stock.margin != [0.; 2]
    {
        return Err("invalid fixed XYZ editor stock or work origin");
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
    let axis_ends = std::array::from_fn::<_, 3, _>(|i| {
        let mut p = origin;
        p[i] += arm;
        p
    });
    let framing = if picking {
        Framing::StockOrigin
    } else {
        Framing::Standard
    };
    Frame::fit_for(
        stock.size,
        view.viewport,
        view.rotation,
        view.pan,
        view.zoom,
        box_points.chain([origin]).chain(axis_ends),
        framing,
    )
}
