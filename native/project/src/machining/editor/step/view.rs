//! Current frame inputs used by viewportBounds and drawDrillHoles.
//! Loaded mesh data stays in the editor. No picked point enters from a file.
use super::*;
use oficina_parity::render::guides::{Point, Stock};

const ALIGN: &str = "Não foi possível alinhar as arestas CAD à peça.";

pub struct StepView {
    pub stock: Stock,
    pub axis_angle: f64,
    pub bounds: Vec<Point>,
    pub markers: Vec<Point>,
}

impl Editor {
    pub fn step_vertices(&self) -> Result<Vec<f64>, String> {
        if !self.step_available() {
            return Err(MISSING.into());
        }
        StepView::vertices(&self.source["model"])
    }

    pub fn step_view(&self) -> Result<StepView, String> {
        let p = self
            .parameters()
            .filter(|_| self.step_available())
            .ok_or(MISSING)?;
        StepView::from_model(&self.source["model"], p)
    }
}

impl StepView {
    pub fn vertices(model: &Value) -> Result<Vec<f64>, String> {
        let rows = model["triangles"].as_array().ok_or(ALIGN)?;
        let mut positions = Vec::new();
        for row in rows {
            let triangle: [f64; 9] = serde_json::from_value(row.clone()).map_err(|_| ALIGN)?;
            positions.extend(triangle);
        }
        Ok(positions)
    }

    pub fn from_model(model: &Value, p: &Value) -> Result<Self, String> {
        Self::for_view(model, p, p["drillHoles"].as_array().map(Vec::as_slice))
    }

    pub(in crate::machining::editor) fn mapped(model: &Value, p: &Value) -> Result<Self, String> {
        Self::for_view(model, p, Some(&[]))
    }

    fn for_view(model: &Value, p: &Value, holes: Option<&[Value]>) -> Result<Self, String> {
        let (origin, size) = setup::reference(model, p)?;
        let [w, d, h] = size;
        let axis = origin.axes[0];
        let value = |key: &str| p[key].as_f64().unwrap_or_default();
        let top = value("top");
        let bottom = -h - value("bottomMargin").max(0.);
        let margin = [value("marginX"), value("marginY")];
        let stock = Stock {
            size,
            top,
            bottom,
            margin,
        };
        let extent = margin[0].max(margin[1]);
        // No fixture, simulation, leads or cylinder in this draft viewport.
        let mut bounds = Vec::new();
        let mut add_box = |zs: [f64; 2]| {
            for x in [-extent, w + extent] {
                for y in [-extent, d + extent] {
                    for z in zs {
                        bounds.push([x, y, z]);
                    }
                }
            }
        };
        let mut marker_top = top;
        let input = json!({"model":{"size":size},"p":p});
        if let Ok((_, limits)) = setup::setup(&input) {
            marker_top = limits["top"].as_f64().ok_or(ALIGN)?;
            add_box([limits["bottom"].as_f64().ok_or(ALIGN)?, marker_top]);
        }
        add_box([bottom, top.max(0.)]);
        bounds.push(origin.position);
        for dir in origin.axes {
            bounds.push(std::array::from_fn(|i| {
                origin.position[i] + dir[i] * w.max(d) * 0.16
            }));
        }
        let mut markers = Vec::new();
        for hole in holes.ok_or(MISSING)? {
            let [x, y] = xy(hole).ok_or(MISSING)?;
            markers.push([x, y, marker_top]);
        }
        Ok(StepView {
            stock,
            axis_angle: axis[1].atan2(axis[0]),
            bounds,
            markers,
        })
    }
}
