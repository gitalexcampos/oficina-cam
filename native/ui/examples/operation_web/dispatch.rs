//! Same worker entry point as the public calculator. The worker receives no
//! choices, no job tickets and no mutable editor. Cancelling drops the worker.
use super::*;
use oficina_project_probe::machining::editor::OrdinaryJob;
use std::cell::Cell;
use web_sys::{js_sys::Reflect, Event};

#[wasm_bindgen]
extern "C" {
    type Worker;
    #[wasm_bindgen(constructor, catch)]
    fn new(url: &str) -> Result<Worker, JsValue>;
    #[wasm_bindgen(method,catch,js_name=postMessage)]
    fn send(this: &Worker, raw: &str) -> Result<(), JsValue>;
    #[wasm_bindgen(method, setter)]
    fn set_onmessage(this: &Worker, f: &JsValue);
    #[wasm_bindgen(method, setter)]
    fn set_onmessageerror(this: &Worker, f: &JsValue);
    #[wasm_bindgen(method, setter)]
    fn set_onerror(this: &Worker, f: &JsValue);
    #[wasm_bindgen(method)]
    fn terminate(this: &Worker);
}

#[derive(Default)]
pub(super) struct Stats {
    pub(super) polls: Cell<u32>,
    pub(super) cancelled: Cell<u32>,
}
pub(super) struct Running {
    worker: Worker,
    _listener: Closure<dyn Fn(Event)>,
    answer: Rc<RefCell<Option<Result<String, String>>>>,
}
impl Running {
    fn start(input: &str, ctx: egui::Context, stats: Rc<Stats>) -> Result<Self, JsValue> {
        let worker = Worker::new("./operation_worker.js")?;
        let answer = Rc::new(RefCell::new(None));
        let out = answer.clone();
        let listener = Closure::new(move |e: Event| {
            if !e.is_trusted() || out.borrow().is_some() {
                return;
            }
            let value = Reflect::get(&e, &"data".into()).unwrap_or_default();
            if e.type_() == "message" {
                if let Some(polls) = value.as_f64() {
                    stats.polls.set(polls as u32);
                    return;
                }
            }
            let result = match value.as_string() {
                Some(v) if v.starts_with('=') => Ok(v[1..].to_owned()),
                Some(v) if v.starts_with('!') => Err(v[1..].to_owned()),
                _ => Err("WORKER_FAILED".into()),
            };
            out.replace(Some(result));
            ctx.request_repaint();
        });
        worker.set_onmessage(listener.as_ref());
        worker.set_onerror(listener.as_ref());
        worker.set_onmessageerror(listener.as_ref());
        let active = Self {
            worker,
            _listener: listener,
            answer,
        };
        active.worker.send(input)?;
        Ok(active)
    }
}
impl Drop for Running {
    fn drop(&mut self) {
        self.worker.set_onmessage(&JsValue::NULL);
        self.worker.set_onerror(&JsValue::NULL);
        self.worker.set_onmessageerror(&JsValue::NULL);
        self.worker.terminate();
    }
}

pub(super) struct Flight(Kind);

/// The view owns one batch. Invalidating its selection drops the worker
/// together with the reply slot, even if the final message was already queued.
pub(super) fn indexed(
    active: &mut Option<Running>,
    screen: &mut Placement,
    ctx: &egui::Context,
    stats: &Rc<Stats>,
) {
    let Placement::Rotary(panel) = screen else {
        return;
    };
    if !panel.calculating() {
        if active.take().is_some() {
            stats.cancelled.set(stats.cancelled.get() + 1);
            ctx.request_repaint();
        }
        return;
    }
    if let Some(request) = panel.take_indexed() {
        stats.polls.set(0);
        *active = None;
        if request["probe"] != "poses"
            || request["p"]["operation"] != "drill"
            || request["p"]["tool"] != "drill"
            || !matches!(request["action"].as_str(), Some("drill" | "batch"))
        {
            panel.finish_indexed(Err("invalid".into()));
        } else {
            match Running::start(&request.to_string(), ctx.clone(), stats.clone()) {
                Ok(work) => *active = Some(work),
                Err(_) => panel.finish_indexed(Err("WORKER_FAILED".into())),
            }
        }
        ctx.request_repaint();
    } else if let Some(reply) = active.as_mut().and_then(|w| w.answer.take()) {
        *active = None;
        panel.finish_indexed(reply.and_then(|v| read_input(v.as_bytes())));
        ctx.request_repaint();
    }
}

enum Kind {
    Local(Pending),
    Remote(OrdinaryJob, Running),
}

impl Flight {
    pub(super) fn start(
        work: Pending,
        panel: &mut OperationPanel,
        ctx: &egui::Context,
        stats: Rc<Stats>,
    ) -> Option<Self> {
        stats.polls.set(0);
        let job = match OrdinaryJob::separate(work) {
            Ok(job) => job,
            Err(reviewed) => return Some(Self(Kind::Local(reviewed))),
        };
        let start = job.request().and_then(|v| {
            Running::start(&v, ctx.clone(), stats).map_err(|_| "WORKER_FAILED".to_owned())
        });
        match start {
            Ok(running) => Some(Self(Kind::Remote(job, running))),
            Err(e) => {
                panel.receive(job.complete(Err(e)));
                None
            }
        }
    }
    pub(super) fn poll(
        self,
        panel: &mut OperationPanel,
        ctx: &egui::Context,
        stats: &Stats,
    ) -> Option<Self> {
        if !panel.editor().busy() {
            if matches!(&self.0, Kind::Remote(..)) {
                stats.cancelled.set(stats.cancelled.get() + 1)
            }
            ctx.request_repaint();
            return None;
        }
        let reply = match self.0 {
            Kind::Local(reviewed) => reviewed.run(|| false),
            Kind::Remote(job, running) => {
                let answer = running.answer.take();
                let Some(answer) = answer else {
                    return Some(Self(Kind::Remote(job, running)));
                };
                job.complete(answer)
            }
        };
        panel.receive(reply);
        ctx.request_repaint();
        None
    }
}
