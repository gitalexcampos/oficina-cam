//! Browser pointerup has subpixel client coordinates, while web-sys MouseEvent
//! exposes i32 coordinates. Preserve position only, never fabricate an egui click.
use egui::{pos2, Context, Id, Pos2};
use wasm_bindgen::{closure::Closure, JsCast};
use web_sys::{HtmlCanvasElement, PointerEvent};

pub(crate) struct Capture {
    canvas: HtmlCanvasElement,
    listener: Closure<dyn FnMut(PointerEvent)>,
}

fn slot() -> Id {
    Id::new("view-pointerup-xy")
}

impl Capture {
    pub(crate) fn bind(canvas: HtmlCanvasElement, ctx: Context) -> Result<Self, &'static str> {
        let element = canvas.clone();
        let listener = Closure::new(move |event: PointerEvent| {
            ctx.data_mut(|d| d.remove::<Pos2>(slot()));
            if event.type_() != "pointerup" || !event.is_primary() || event.button() != 0 {
                return;
            }
            let coordinate = |name: &str| {
                web_sys::js_sys::Reflect::get(&event, &name.into())
                    .ok()?
                    .as_f64()
            };
            let (Some(x), Some(y)) = (coordinate("clientX"), coordinate("clientY")) else {
                return;
            };
            let rect = element.get_bounding_client_rect();
            let zoom = f64::from(ctx.zoom_factor());
            let p = pos2(
                ((x - rect.left()) / zoom) as f32,
                ((y - rect.top()) / zoom) as f32,
            );
            if p.is_finite() {
                ctx.data_mut(|d| d.insert_temp(slot(), p));
            }
        });
        let capture = Self { canvas, listener };
        for event in ["pointerdown", "pointerup", "pointercancel"] {
            capture
                .canvas
                .add_event_listener_with_callback(event, capture.listener.as_ref().unchecked_ref())
                .map_err(|_| "unable to capture XY coordinates")?;
        }
        Ok(capture)
    }
}

impl Drop for Capture {
    fn drop(&mut self) {
        for event in ["pointerdown", "pointerup", "pointercancel"] {
            let _ = self
                .canvas
                .remove_event_listener_with_callback(event, self.listener.as_ref().unchecked_ref());
        }
    }
}

pub(super) fn released(ctx: &Context, current: Pos2) -> Pos2 {
    let captured = ctx.data_mut(|data| data.remove_temp::<Pos2>(slot()));
    captured
        .filter(|p| (p.x - current.x).abs() < 1. && (p.y - current.y).abs() < 1.)
        .unwrap_or(current)
}
