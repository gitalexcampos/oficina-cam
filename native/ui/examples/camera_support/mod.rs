//! Input-only camera probe. No SDK, physical device or project access.
use oficina_parity::{
    editor::{
        gestures::Projection, preferences::Language, space_mouse::Change, view_preset::Camera,
    },
    render::guides::{Point, Stock},
};
use oficina_project_probe::machining::{json, read_input, Value};
use oficina_ui::{
    navigation::{Focus, Navigation, Viewport},
    render::guides::Guides,
    view_buttons,
};
#[path = "../shared/rotation.rs"]
#[allow(dead_code)]
mod rotation;

type Checked<T> = Result<T, &'static str>;
const INVALID: &str = "invalid camera input";

fn values(value: &Value) -> Checked<Vec<f64>> {
    value
        .as_array()
        .ok_or(INVALID)?
        .iter()
        .map(|n| n.as_f64().ok_or(INVALID))
        .collect()
}
fn fixed<const N: usize>(value: &Value) -> Checked<[f64; N]> {
    values(value)?.try_into().map_err(|_| INVALID)
}

struct Input {
    size: Point,
    pixels: [f64; 2],
    bounds: Vec<Point>,
}
impl Input {
    fn viewport(&self) -> Viewport<'_> {
        Viewport {
            size: self.size,
            pixels: self.pixels,
            bounds: &self.bounds,
            trig: rotation::host_trig,
        }
    }
}
pub struct Panel {
    pub camera: Navigation,
    input: Input,
    changes: u32,
    draws: u32,
    lang: Language,
    tablet: bool,
    pub targets: [egui::Rect; 4],
    pub painted: Option<Camera>,
}

impl Panel {
    pub fn new(data: &Value, code: &str, tablet: bool) -> Checked<Self> {
        let [yaw, pitch, roll, zoom, pan_x, pan_y] = fixed(&data["view"])?;
        let camera = Navigation::new(Camera {
            angles: [yaw, pitch, roll],
            projection: Projection { zoom, pan_x, pan_y },
        });
        let input = Input {
            size: fixed(&data["size"])?,
            pixels: fixed(&data["viewport"])?,
            bounds: data["bounds"]
                .as_array()
                .ok_or(INVALID)?
                .iter()
                .map(fixed)
                .collect::<Checked<_>>()?,
        };
        camera.scene(input.viewport())?;
        Ok(Self {
            camera,
            input,
            lang: Language::parse(code).ok_or(INVALID)?,
            tablet,
            changes: 0,
            draws: 0,
            targets: [egui::Rect::NOTHING; 4],
            painted: None,
        })
    }

    pub fn event(&mut self, event: &Value) -> Checked<Value> {
        let op = event["op"].as_str().ok_or(INVALID)?;
        let data = values(&event["values"])?;
        let focus = Focus {
            current: true,
            ready: true,
            focused: true,
            document_focused: true,
            ..Default::default()
        };
        let change = match op {
            "matrix" => Some(Change::Matrix(&data)),
            "extents" => Some(Change::Extents(&data)),
            "fit" => Some(Change::Fit),
            "pivot" => {
                self.camera.set_pivot(&data, focus);
                None
            }
            "reset" => {
                self.camera.reset();
                None
            }
            "read" => None,
            _ => return Err(INVALID),
        };
        let mut accepted = true;
        if let Some(change) = change {
            if let Some(draws) = self.camera.device(self.input.viewport(), focus, change)? {
                self.changes += 1;
                self.draws += draws;
            } else {
                accepted = false;
            }
        }
        self.state(accepted)
    }

    fn state(&self, accepted: bool) -> Checked<Value> {
        let scene = self.camera.scene(self.input.viewport())?;
        let [x, y, _] = scene.frame.project([50., 12., -6.]);
        let [yaw, pitch, roll] = scene.view.angles;
        let p = scene.view.projection;
        Ok(json!({
            "accepted":accepted,"changes":self.changes,"draws":self.draws,
            "view":[yaw,pitch,roll,p.zoom,p.pan_x,p.pan_y],
            "matrix":self.camera.matrix(&scene)?,"extents":scene.extents()?,
            "pivot":self.camera.pivot(&scene),"pixel":[x,y],
        }))
    }

    pub fn screen(&self) -> Checked<Value> {
        let targets = self
            .targets
            .map(|r| [r.left(), r.top(), r.right(), r.bottom()]);
        Ok(json!({"state":self.state(true)?,"targets":targets,
            "painted":self.painted==Some(self.camera.view),"labels":view_buttons::labels(self.lang.into())}))
    }

    pub fn ui(&mut self, ui: &mut egui::Ui) {
        let rect = ui.max_rect();
        self.input.pixels = [rect.width().into(), rect.height().into()];
        let Ok(scene) = self.camera.scene(self.input.viewport()) else {
            return;
        };
        let stock = Stock {
            size: self.input.size,
            margin: [13., 7.],
            top: 4.,
            bottom: -self.input.size[2] - 4.,
        };
        let guides = Guides::xyz(&stock, &scene.frame);
        for line in guides.grid.iter().chain(&guides.edges) {
            line.paint(ui.painter(), rect.min);
        }
        self.painted = Some(scene.view);
        let buttons = self
            .camera
            .buttons(ui, rect, self.tablet, self.lang.into(), 0.);
        self.targets = buttons.rects;
        if buttons.action.is_some() {
            self.changes += 1;
        }
    }
}

pub fn replay(raw: &[u8]) -> Checked<String> {
    let data = read_input(raw).map_err(|_| INVALID)?;
    let mut panel = Panel::new(&data, "pt", false)?;
    let events = data["events"].as_array().ok_or(INVALID)?;
    let results = events
        .iter()
        .map(|e| panel.event(e))
        .collect::<Checked<Vec<_>>>()?;
    Ok(Value::Array(results).to_string())
}
