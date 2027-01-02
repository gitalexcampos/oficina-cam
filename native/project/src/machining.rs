//! Isolated calculations on resolved editor inputs. No simulation or NC authority.
//! The coordinator owns the identity and the cancellation signal. Workers never
//! receive a mutable document or decide whether their output is still current.
mod assembly;
mod cutter;
pub mod editor;
mod form_profile;
pub mod holes;
mod indexed;
pub use indexed::hypot as indexed_hypot;
pub use indexed::{indexed_access, indexed_stock, machine_differs, Position, Progress, Sequence};
mod planar;
#[cfg(feature = "geometry-review")]
pub use planar::selection_rings::review_rings;
mod pockets;
mod rotary;
mod selection;
mod setup;
mod standards;
mod surface;
#[cfg(feature = "geometry-review")]
pub use surface::rough_queries::review_surface;
use self::setup::{origin_json, setup};
use self::surface::links;
use crate::face_host::{with_fields, Failure};
use oficina_parity::{
    cam::{face::generate_face_until, face_validation::validate_stock_mill},
    editor::{
        calculation::Target,
        commands::{Ticket, FAMILIES},
    },
};
pub use serde_json::{json, Value};

pub fn read_input(bytes: &[u8]) -> Result<Value, String> {
    serde_json::from_slice(bytes).map_err(|_| "INVALID_ARGUMENT".into())
}
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};

#[derive(Clone, Debug)]
pub struct Selection {
    pub session: Ticket,
    pub target: Target,
    pub operation: u64,
    pub draft_revision: u64,
    pub tool: String,
}

impl Selection {
    fn matches(&self, now: &Self) -> bool {
        self.session.matches(&now.session)
            && self.target == now.target
            && self.operation == now.operation
            && self.draft_revision == now.draft_revision
            && self.tool == now.tool
    }
}

#[derive(Default)]
pub struct Executor {
    active: Option<Arc<AtomicBool>>,
}

pub struct Work {
    selection: Selection,
    signal: Arc<AtomicBool>,
    input: Value,
    authority: Option<editor::CutterChoice>,
}

pub struct Delivery {
    selection: Selection,
    signal: Arc<AtomicBool>,
    result: Result<Value, String>,
}

impl Executor {
    pub fn begin(&mut self, selection: Selection, input: Value) -> Result<Work, String> {
        let p = &input["p"];
        let family = p["operation"].as_str().ok_or("INVALID_ARGUMENT")?;
        if !FAMILIES.contains(&family)
            || selection.operation == 0
            || !input["model"].is_object()
            || p.get("libraryToolId")
                .is_some_and(|id| id != &selection.tool)
        {
            return Err("INVALID_ARGUMENT".into());
        }
        if input
            .get("needsAreaReview")
            .is_some_and(|flag| flag != false)
        {
            return Err("GEOMETRY_REVIEW_REQUIRED".into());
        }
        self.cancel();
        let signal = Arc::new(AtomicBool::new(false));
        self.active = Some(signal.clone());
        Ok(Work {
            selection,
            signal,
            input,
            authority: None,
        })
    }

    pub fn cancel(&mut self) {
        if let Some(signal) = self.active.take() {
            signal.store(true, Ordering::Release);
        }
    }

    /// Consume stale successes and failures identically. Do not disturb a newer attempt.
    pub fn deliver(
        &mut self,
        current: &Selection,
        reply: Delivery,
    ) -> Option<Result<Value, String>> {
        if !self
            .active
            .as_ref()
            .is_some_and(|s| Arc::ptr_eq(s, &reply.signal))
        {
            return None;
        }
        self.active = None;
        reply.selection.matches(current).then_some(reply.result)
    }
}

impl Drop for Executor {
    fn drop(&mut self) {
        self.cancel();
    }
}

impl Work {
    pub fn run(mut self, interrupted: impl Fn() -> bool) -> Delivery {
        let cancelled = || self.signal.load(Ordering::Acquire) || interrupted();
        let result = if cancelled() {
            Err("cancelled".into())
        } else {
            // The choice to plunge is bound to the parameters as they were sent.
            if self.authority.is_none() {
                drop_disabled_leads(&mut self.input);
            }
            calculate(&self.input, &cancelled, self.authority.as_mut())
        };
        let result = if cancelled() {
            Err("cancelled".into())
        } else {
            result
        };
        Delivery {
            selection: self.selection,
            signal: self.signal,
            result,
        }
    }
}

fn active(value: &Value) -> bool {
    match value {
        Value::Null => false,
        Value::Bool(v) => *v,
        Value::Number(n) => n.as_f64() != Some(0.),
        Value::String(s) => !s.is_empty(),
        _ => true,
    }
}

fn calculate(
    input: &Value,
    cancelled: &dyn Fn() -> bool,
    authority: Option<&mut editor::CutterChoice>,
) -> Result<Value, String> {
    let p = &input["p"];
    if active(&p["rotaryFinish"]) {
        return Err("X/Z/A · Mach3 · G93".into());
    }
    let holes = matches!(
        p["operation"].as_str(),
        Some("drill" | "bore" | "thread" | "screwSeat" | "tap")
    );
    if !holes
        && [input, &input["job"], &input["jobContext"]]
            .iter()
            .any(|job| {
                [
                    "machine",
                    "rotaryRange",
                    "futureDrills",
                    "previousOperations",
                    "parallelCAD",
                ]
                .iter()
                .any(|&key| job.get(key).is_some())
            })
    {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    // Worker requests may carry either the resolved job or its fields. Never
    // ignore fixtures simply because they came from the other representation.
    if [input, &input["job"], &input["jobContext"]]
        .into_iter()
        .any(|job| {
            job.get("fixtures")
                .is_some_and(|v| v.as_array().is_none_or(|a| !a.is_empty()))
        })
    {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    match p["operation"].as_str() {
        Some("drill" | "profile2d") if authority.is_some() => {
            let approved = authority.ok_or("INVALID_ARGUMENT")?;
            let run = if p["operation"] == "drill" {
                holes::calculate_with_choice
            } else {
                planar::calculate_with_choice
            };
            run(
                input,
                cancelled,
                &mut approved.choices,
                approved.number,
                approved.operation,
            )
        }
        Some("rough" | "parallel" | "zContour" | "scallop" | "photo" | "adaptive3d") => {
            surface::calculate(input, cancelled)
        }
        Some("drill" | "bore" | "thread" | "screwSeat" | "tap") => {
            holes::calculate(input, cancelled)
        }
        Some("trace" | "profile2d" | "chamfer" | "vcarve") => planar::calculate(input, cancelled),
        Some("contours2d" | "adaptive2d") => pockets::calculate(input, cancelled),
        Some("face") => {
            if ["dxf", "assemblyParts", "assemblyIssues", "photo"]
                .iter()
                .any(|k| input["model"].get(k).is_some())
            {
                return Err("UNSUPPORTED_OPERATION".into());
            }
            let fields = p.as_object().ok_or("INVALID_ARGUMENT")?;
            let diameter = p["diameter"].as_f64().ok_or("INVALID_ARGUMENT")?;
            let face = with_fields(&input["model"], fields, diameter, |req| {
                validate_stock_mill(req, holes::slope_for_angle)
            })
            .map_err(|e| match e {
                Failure::OutsideFixture => "UNSUPPORTED_OPERATION",
                Failure::Rejected(reason) => reason,
            })?;
            let (origin, limits) = setup(input)?;
            let result = generate_face_until(&face, cancelled)?;
            let f = result.passes;
            let mut output = json!({"origin":origin_json(&origin),"limits":limits,"paths":result.paths,
            "modelSize":input["model"]["size"],"face":{
                "top":f.top,"target":f.target,"levels":f.levels,"layers":f.levels.len(),
                "extraPasses":f.extra_passes,"stepdown":f.stepdown,"removed":f.removed,
                "marginX":f.margin[0],"marginY":f.margin[1],"roundingLift":f.rounding_lift,
                "reference":"stock-top","offset":result.offset,"lanes":result.lanes,
                "cutPasses":result.cut_passes,"extension":result.extension
            }});
            planar::check_reach(p, &output, cancelled)?;
            // engine.js keeps the safe height for the mills of isSpecialMill.
            if p["tool"] == "flat" {
                let heights = links::planar(
                    &input["model"],
                    p,
                    &origin,
                    &output["limits"],
                    &result.paths,
                    &[],
                    cancelled,
                )?;
                links::record(&mut output, &heights);
            }
            Ok(output)
        }
        _ => Err("UNSUPPORTED_OPERATION".into()),
    }
}

/// lead-motion.js::checkedLeadParameters removes the disabled option before
/// any planner reads the parameters. Anything else stays, to be refused there.
fn drop_disabled_leads(input: &mut Value) {
    if input["p"]["leads"]["enabled"] == false {
        if let Some(p) = input["p"].as_object_mut() {
            p.shift_remove("leads");
        }
    }
}

/// Differential probe for directed geometry queries and resolved worker requests.
/// No proof data is accepted as a calculation input.
pub fn compare(mut input: Value, interrupted: impl Fn() -> bool) -> Result<Value, String> {
    let delivery = input["probe"] == "delivery";
    match input["probe"].as_str() {
        Some("delivery") => input = input["request"].take(),
        Some("pocket") => return planar::pocket(&input),
        Some("height") => return pockets::height(&input),
        Some("trim") => return rotary::trim(&input, &interrupted),
        Some("link") => return rotary::air_link(&input, &interrupted),
        Some("assembly") => return assembly::place(&input),
        Some("instances") => return assembly::edit(&input),
        Some("poses") => return indexed::poses(&input, &interrupted),
        Some("editor") => return editor::compare(&input, &interrupted),
        Some("pose") => return indexed::pose(&input),
        Some("grip") => return indexed::grip(&input),
        Some("holes") => return holes::probe(&input, &interrupted),
        Some("edges") => {
            return selection::chain(input["edges"].as_array().ok_or("INVALID_ARGUMENT")?)
                .map(Value::Array)
        }
        Some("faces") => return selection::cad_faces(&input),
        Some("pick") => return selection::pick(&input),
        Some("sides") => return selection::sides(&input),
        Some("step") => return selection::step(&input, &interrupted),
        Some("setup") => {
            let (origin, limits) = setup(&input)?;
            return Ok(json!({"origin":origin_json(&origin),"limits":limits}));
        }
        None => (),
        _ => return Err("INVALID_ARGUMENT".into()),
    }
    let mut jobs = Executor::default();
    let selection = Selection {
        session: Ticket::issue(),
        target: Target {
            project: "F5".into(),
            setup: "1".into(),
            revision: 1,
        },
        operation: 1,
        draft_revision: 0,
        tool: input["p"]["libraryToolId"]
            .as_str()
            .unwrap_or("")
            .to_owned(),
    };
    if delivery {
        let old = jobs.begin(selection.clone(), input.clone())?.run(|| false);
        jobs.cancel();
        let active = jobs.begin(selection.clone(), input)?;
        let stale = jobs.deliver(&selection, old).is_some();
        let reply = active.run(interrupted);
        let result = jobs
            .deliver(&selection, reply)
            .ok_or("REVISION_CONFLICT")??;
        return Ok(json!({"stale":stale,"current":result}));
    }
    let work = jobs.begin(selection.clone(), input)?;
    let reply = work.run(interrupted);
    jobs.deliver(&selection, reply).ok_or("REVISION_CONFLICT")?
}
