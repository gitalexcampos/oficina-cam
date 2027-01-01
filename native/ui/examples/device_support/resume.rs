//! Couple the real editor camera to two successive, in-memory controller clients.
use super::{json, Action, Callback, Checked, Controller, Effect, Focus, Session, Value, BAD};
use oficina_parity::editor::{gestures::Projection, space_mouse::Change, view_preset::Camera};
use oficina_ui::navigation::{Navigation, Viewport};
#[path = "../shared/rotation.rs"]
#[allow(dead_code)]
mod rotation;

fn numbers<const N: usize>(input: &Value) -> Checked<[f64; N]> {
    let values = input.as_array().ok_or(BAD)?;
    if values.len() != N {
        return Err(BAD);
    }
    let mut out = [0.; N];
    for (component, n) in out.iter_mut().zip(values) {
        *component = n.as_f64().ok_or(BAD)?;
    }
    Ok(out)
}

pub(super) fn run(data: &Value) -> Checked<String> {
    let [yaw, pitch, roll, zoom, pan_x, pan_y] = numbers(&data["view"])?;
    let mut nav = Navigation::new(Camera {
        angles: [yaw, pitch, roll],
        projection: Projection { zoom, pan_x, pan_y },
    });
    let bounds = data["bounds"]
        .as_array()
        .ok_or(BAD)?
        .iter()
        .map(numbers)
        .collect::<Checked<Vec<_>>>()?;
    let viewport = Viewport {
        size: numbers(&data["size"])?,
        bounds: &bounds,
        pixels: numbers(&data["viewport"])?,
        trig: rotation::host_trig,
    };
    let mut focus = Focus {
        document_focused: true,
        ..Default::default()
    };
    let mut c = Controller::new(Session::new(true, 15000., focus), true, None);
    let mut clients = vec![];
    let mut frames = vec![];
    let mut draws = 0;
    let mut changes = 0;
    for event in data["events"].as_array().ok_or(BAD)? {
        let op = event["op"].as_str().ok_or(BAD)?;
        match op {
            "connect" => {
                c.connect(nav.device_frame(viewport)?.preflight());
                let id = c
                    .actions()
                    .into_iter()
                    .find_map(|a| match a {
                        Action::Driver(Effect::Connect(id, _)) => Some(id),
                        _ => None,
                    })
                    .ok_or(BAD)?;
                clients.push(id);
            }
            "ready" => {
                let id = clients.last().ok_or(BAD)?;
                c.callback(id, Callback::Opened);
                c.callback(id, Callback::Created);
                c.callback(id, Callback::Start);
            }
            "disconnect" => c.disconnect(),
            "modal" | "allow" => {
                focus.dialog = op == "modal";
                c.refresh(focus, None);
            }
            "matrix" | "stale" => {
                let id = clients
                    .iter()
                    .rev()
                    .nth(usize::from(op == "stale"))
                    .ok_or(BAD)?;
                let matrix = numbers::<16>(&event["values"])?;
                if let Some(n) = nav.device_input(viewport, &c, id, Change::Matrix(&matrix))? {
                    draws += n;
                    changes += 1;
                }
            }
            _ => return Err(BAD),
        }
        let _ = c.actions();
        let scene = nav.scene(viewport)?;
        let [a, b, r] = scene.view.angles;
        let p = scene.view.projection;
        let [x, y, _] = scene.frame.project([50., 12., -6.]);
        frames.push(json!({
            "changes":changes,"draws":draws,"view":[a,b,r,p.zoom,p.pan_x,p.pan_y],
            "matrix":nav.matrix(&scene)?,"extents":scene.extents()?,"pivot":nav.pivot(&scene),"pixel":[x,y]
        }));
    }
    Ok(Value::Array(frames).to_string())
}
