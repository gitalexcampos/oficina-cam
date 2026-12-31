//! DOM adapter for the shared viewport camera. No JS decisions or synthetic
//! widget events. Pointer events include motion suppressed from touchmove.
//! eframe continues to own the canvas and its keyboard, buttons and focus.
use oficina_parity::editor::touch_navigation::{Input, Phase, Target};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::{closure::Closure, JsCast, JsValue};
use web_sys::{HtmlCanvasElement, PointerEvent};

const NAMES: [&str; 5] = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
];

pub(super) struct Capture {
    canvas: HtmlCanvasElement,
    listener: Closure<dyn FnMut(PointerEvent)>,
    events: Rc<RefCell<Vec<Input>>>,
}

impl Capture {
    pub fn bind(canvas: HtmlCanvasElement, ctx: egui::Context) -> Result<Self, JsValue> {
        let events = Rc::new(RefCell::new(Vec::new()));
        let queue = events.clone();
        let element = canvas.clone();
        let listener = Closure::new(move |event: PointerEvent| {
            if event.pointer_type() != "touch" {
                return;
            }
            let phase = match event.type_().as_str() {
                "pointerdown" => Phase::Start,
                "pointermove" => Phase::Move,
                "pointerup" => Phase::End,
                "pointercancel" | "lostpointercapture" => Phase::Cancel,
                _ => return,
            };
            // Preserve fractional CSS positions (MouseEvent.client_x is i32
            // in web-sys). The qualified profiles have browser zoom 1.
            let coordinate = |name: &str| {
                web_sys::js_sys::Reflect::get(&event, &name.into())
                    .ok()?
                    .as_f64()
            };
            let (Some(x), Some(y)) = (coordinate("clientX"), coordinate("clientY")) else {
                return;
            };
            let rect = element.get_bounding_client_rect();
            let scale = f64::from(ctx.zoom_factor());
            let point = [(x - rect.left()) / scale, (y - rect.top()) / scale];
            queue.borrow_mut().push(Input {
                id: event.pointer_id() as u64,
                phase,
                point,
                target: Target::Covered,
            });
            ctx.request_repaint();
        });
        let capture = Self {
            canvas,
            listener,
            events,
        };
        for name in NAMES {
            capture.canvas.add_event_listener_with_callback(
                name,
                capture.listener.as_ref().unchecked_ref(),
            )?;
        }
        Ok(capture)
    }
    pub fn take(&self) -> Vec<Input> {
        std::mem::take(&mut *self.events.borrow_mut())
    }
}

impl Drop for Capture {
    fn drop(&mut self) {
        for name in NAMES {
            let _ = self
                .canvas
                .remove_event_listener_with_callback(name, self.listener.as_ref().unchecked_ref());
        }
    }
}
