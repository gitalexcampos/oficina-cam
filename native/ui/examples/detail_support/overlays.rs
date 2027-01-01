//! Acceptance harness for opaque XYZ tool + planes. The fixture supplies
//! resolved assembly and work limits. Never supply the paused position,
//! projected vertices, measured labels, palette or canvas pixels.
use super::DetailView;
use egui::{Context, FontData, FontDefinitions, FontFamily, Painter, Pos2};
use oficina_ui::render::{
    annotations::{self, Annotations, Labels, Playback, ToolBounds},
    sim_tool::{self, MountedTool, ToolLayer},
};

/// Use the reference system fonts for this local probe only. Do not embed
/// them in the product or distribute platform fonts in evidence.
pub fn fonts(ctx: &Context, normal: Vec<u8>, bold: Vec<u8>, semibold: Vec<u8>) {
    let mut defs = FontDefinitions::default();
    for (name, data) in [(sim_tool::FACE, normal), (annotations::FACE, bold)] {
        defs.font_data
            .insert(name.into(), FontData::from_owned(data).into());
        defs.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    if !semibold.is_empty() {
        let name = oficina_ui::render::contact::FACE;
        defs.font_data
            .insert(name.into(), FontData::from_owned(semibold).into());
        defs.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    ctx.set_fonts(defs);
}

// The host that projected the view also evaluates the ring tangents.
#[cfg(target_arch = "wasm32")]
fn host_asin(x: f64) -> f64 {
    use wasm_bindgen::prelude::wasm_bindgen;
    #[wasm_bindgen]
    extern "C" {
        #[wasm_bindgen(js_namespace=Math)]
        fn asin(x: f64) -> f64;
    }
    asin(x)
}
#[cfg(not(target_arch = "wasm32"))]
fn host_asin(x: f64) -> f64 {
    x.asin()
}

pub struct Overlays {
    tool: ToolLayer,
    pub(super) label: &'static str,
    bounds: ToolBounds,
    planes: [f64; 3],
    pub(super) view: DetailView,
    unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
    labels: std::cell::OnceCell<Annotations>,
    shown_planes: std::cell::Cell<usize>,
}

impl Overlays {
    pub fn new(view: DetailView, assembly: &[f64], contact: Option<[f64; 6]>, ball: bool) -> Self {
        let [a, b, c, d, e, f, g, h, i, x, y, z, top, bottom, safe, height, radius] = *assembly
        else {
            panic!("incomplete mounting dimensions")
        };
        let position = contact.map_or([x, y, z], |p| [p[3], p[4], p[5]]);
        let mount = MountedTool {
            ball,
            components: [[a, b, c], [d, e, f], [g, h, i]],
            shank_collision: contact.is_some(),
        };
        let tool = ToolLayer::project(&view.camera().unwrap(), position, mount, host_asin).unwrap();
        Self {
            tool,
            label: if contact.is_some() {
                "G1 · corte"
            } else {
                "Ponta da fresa"
            },
            bounds: ToolBounds {
                position,
                height,
                radius,
            },
            planes: [top, bottom, safe],
            view,
            unit: Default::default(),
            labels: std::cell::OnceCell::new(),
            shown_planes: std::cell::Cell::default(),
        }
    }

    pub fn set_unit(
        &mut self,
        unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
    ) {
        if self.unit != unit {
            self.labels.take();
            self.unit = unit;
        }
    }
    /// A proximity warning uses the current position, not a paused contact.
    pub fn set_near(&mut self, near: bool) {
        self.tool.set_near(near);
    }

    pub fn paint(&self, p: &Painter, base: Pos2, show_planes: bool) {
        self.paint_visible(p, base, show_planes, true, false);
    }

    // Framing changes rebuild this overlay and invalidate label placement.
    pub(super) fn paint_visible(
        &self,
        p: &Painter,
        base: Pos2,
        show_planes: bool,
        show_tool: bool,
        transparent: bool,
    ) -> [bool; 2] {
        // The machine pass already depth-tested the assembly with the stock.
        let translucent = show_tool
            && if self.view.machine_bounds.is_some() {
                transparent
            } else {
                self.tool.paint_holder(p, base, self.label, transparent)
            };
        let annotations = self.labels.get_or_init(|| {
            // The view stays in G54 millimetres, only the caption changes.
            let names = ["Superior", "Inferior", "Segurança"];
            let words: [String; 3] = std::array::from_fn(|i| {
                format!(
                    "{} · G54 Z{}",
                    names[i],
                    self.unit.length(self.planes[i], 3)
                )
            });
            let frame = self.view.camera().unwrap();
            let labels = Labels {
                heights: words.each_ref().map(String::as_str),
                origin: "G54 · ZERO",
            };
            let setup = Playback {
                region: self.view.region,
                origin: [0.; 3],
                tool: show_tool.then_some(self.bounds),
            };
            Annotations::simulation(
                p,
                &frame,
                &self.view.block,
                self.view.viewport,
                self.planes,
                labels,
                setup,
            )
        });
        if show_planes {
            annotations.paint(p, base)
        } else {
            annotations.paint_axes(p, base)
        }
        self.shown_planes.set(if show_planes {
            annotations.planes.len()
        } else {
            0
        });
        [show_tool, translucent]
    }
    pub(super) fn plane_boxes(&self) -> Vec<f64> {
        let n = self.shown_planes.get();
        let mut values = vec![n as f64];
        if let Some(a) = self.labels.get() {
            for plane in a.planes.iter().take(n) {
                values.extend(plane.label);
            }
        }
        values
    }
    pub fn trace(&self) -> Vec<f64> {
        let mut values = self.tool.trace();
        let labels = self.labels.get().expect("no overlay frame");
        for plane in labels.planes.iter().take(self.shown_planes.get()) {
            values.extend(plane.label);
        }
        for axis in &labels.axes {
            values.extend(axis.tip);
        }
        values.extend(labels.origin);
        values
    }
}
