//! Adapter from the selected setup operation to the F5 worker. All choices
//! belong to the live Program. No serializable operation can carry authority.
use super::*;
mod centers;
pub use centers::{center_rows, manual_center};
mod cycles;
mod mapped;
pub use mapped::MappedFaces;
mod setup_tools;
mod stock_face;
pub use stock_face::FaceNote;
mod tap_post;
mod switch;
#[cfg(all(test, not(target_arch = "wasm32")))]
mod profile_note;
mod step;
pub use step::{StepEdges, StepList, StepReview, StepRims, StepRow, StepView};
mod tools;
pub use tools::ToolOption;
mod variants;
use crate::{
    drafts::plunge::{Intent, PlungeChoices, Selection as Choice},
    program::{Failure as JobFailure, Guards, Job, Outcome, Program, Refusal},
};
use oficina_parity::editor::{commands::Model, preferences::Language};

pub(super) struct CutterChoice {
    pub choices: PlungeChoices,
    pub number: u64,
    pub operation: Option<u64>,
}

pub struct Editor {
    program: Program<Value>,
    setup: Option<setup_tools::Setup>,
    executor: Executor,
    session: Ticket,
    target: Target,
    source: Value,
    step: Option<step::Source>,
    bound_origin: Option<step::zero::Binding>,
    operation: u64,
    language: Language,
    previous_angle: Option<f64>,
    hidden_cycle: Value,
}

pub struct Pending {
    work: Work,
    job: Job,
}
pub struct Reply {
    output: Delivery,
    job: Job,
}

/// For the existing unprivileged worker only. The local job owns the
/// selection and its cancellation signal. Never send a reviewed plunge.
#[cfg(target_arch = "wasm32")]
pub struct OrdinaryJob(Pending);

#[cfg(target_arch = "wasm32")]
impl OrdinaryJob {
    pub fn separate(job: Pending) -> Result<Self, Pending> {
        if job.work.authority.is_some()
            || Intent::for_parameters(&job.work.input["p"]).is_some()
            || job.work.input.get("probe").is_some()
        {
            return Err(job);
        }
        Ok(Self(job))
    }
    pub fn request(&self) -> Result<String, String> {
        serde_json::to_string(&self.0.work.input).map_err(|_| "INVALID_ARGUMENT".into())
    }
    pub fn complete(self, answer: Result<String, String>) -> Reply {
        let Pending { mut work, job } = self.0;
        // The worker dropped it from its own copy of the request.
        let ready = leads::prepare(&mut work.input);
        let result = if let Err(refused) = ready {
            Err(refused)
        } else if work.signal.load(Ordering::Acquire) {
            Err("cancelled".into())
        } else {
            answer.and_then(|v| {
                let p = &work.input["p"];
                // A worker success cannot substitute for the proof of an
                // adaptive roughing. This request is calculated here again.
                if p["operation"] == "rough" && p["meshMode"] == "adaptive" {
                    return surface::confirm(&work.input, &v).map_err(|_| "INVALID_PATH".into());
                }
                // Only the vector branch is implemented in planar/chamfer.rs.
                if p["operation"] == "chamfer" && p["areaMode"] == "model-lines" {
                    return Err("INVALID_PATH".into());
                }
                // Adaptive and projected parallel paths have no verified calculator.
                if p["operation"] == "parallel"
                    && (p["areaMode"] == "faces" || p["meshMode"] == "adaptive")
                {
                    return Err("INVALID_PATH".into());
                }
                serde_json::from_str(&v).map_err(|_| "INVALID_PATH".to_string())
            })
        };
        Reply {
            output: Delivery {
                selection: work.selection,
                signal: work.signal,
                result,
            },
            job,
        }
    }
}
impl Pending {
    pub fn run(self, interrupted: impl Fn() -> bool) -> Reply {
        Reply {
            output: self.work.run(interrupted),
            job: self.job,
        }
    }
}

fn message(lang: Language, err: Refusal) -> String {
    match err{
        Refusal::Plunge(reason)=>reason.message(lang),
        Refusal::Stale=>"REQUEST_EXPIRED".into(),
        Refusal::Review=>"GEOMETRY_REVIEW_REQUIRED".into(),
        Refusal::Preclear=>lang.text("Na aba Geometria, marque a opção Região já desbastada para acabamento antes de calcular.").into(),
        Refusal::Busy=>"APP_BUSY".into(),
        Refusal::Family=>"UNSUPPORTED_OPERATION".into(),
        _=>"INVALID_ARGUMENT".into(),
    }
}
fn valid_paths(data: &Value) -> bool {
    data["paths"].as_array().is_some_and(|rows| {
        !rows.is_empty()
            && rows.iter().all(|row| {
                row.as_array().is_some_and(|points| {
                    !points.is_empty()
                        && points.iter().all(|pt| {
                            pt.as_array().is_some_and(|v| {
                                v.len() == 3
                                    && v.iter().all(|n| n.as_f64().is_some_and(f64::is_finite))
                            })
                        })
                })
            })
    })
}

impl Editor {
    /// Data adapter for the egui host. Receives the resolved worker request,
    /// never a plug-in command, calculated path, or authorization flag.
    pub fn from_request(
        bytes: &[u8],
        target: Target,
        id: Option<u64>,
        tool_number: u64,
        language: Language,
    ) -> Result<Self, String> {
        let input: Value = serde_json::from_slice(bytes).map_err(|_| "INVALID_ARGUMENT")?;
        Self::open(input, target, id, tool_number, language)
    }
    pub fn result_bytes(&self) -> Option<Vec<u8>> {
        serde_json::to_vec(self.result()?).ok()
    }
    pub fn family_label(&self) -> &str {
        let Some(row) = self.program.active().or_else(|| self.saved()) else {
            return "";
        };
        self.language.text(crate::program::operation_label(
            &row["parameters"]["operation"],
        ))
    }
    pub fn field(&self, key: &str) -> Option<f64> {
        self.parameters()?[key].as_f64()
    }
    pub fn setting(&self, key: &str) -> Option<&str> {
        self.parameters()?[key].as_str()
    }
    /// The ordinary G54 picker requires an independent XYZ setup. Keep
    /// geometry-bound zeros with the original selection and review flow.
    pub fn plain_origin_available(&self) -> bool {
        self.setup_available()
            && (matches!(
                self.setting("operation"),
                Some("face" | "parallel" | "rough" | "adaptive3d" | "zContour" | "scallop")
            ) || self.has_setup_program()
                && self.has_centers()
                && self.setting("workbench").is_none_or(|v| v == "xyz"))
            && self
                .parameters()
                .is_some_and(|p| p.get("originGeometry").is_none())
            && self.source.get("originGeometry").is_none()
            && self.source["setup"].get("originGeometry").is_none()
    }
    pub fn setup_available(&self) -> bool {
        let Some(p) = self
            .parameters()
            .or_else(|| self.saved().map(|r| &r["parameters"]))
        else {
            return false;
        };
        self.source["model"].get("assemblyParts").is_none()
            && self.source["model"].get("assemblyIssues").is_none()
            && p.get("assemblyIds").is_none()
            && p.get("rotaryAngle").is_none()
            && !super::active(&p["rotaryFinish"])
            && !super::active(&p["cylinderTrace"])
    }
    /// Reuse the program-wide update even with just one operation. A stock
    /// edit may revoke finishing clearance. Moving the zero alone does not.
    pub fn update_setup(&mut self, fields: &Value) -> Result<(), String> {
        let patch = fields.as_object().ok_or("INVALID_ARGUMENT")?;
        if !self.setup_available()
            || patch.is_empty()
            || !patch.iter().all(|(key, v)| match key.as_str() {
                "originRef" | "originAxis" | "originZ" => v.is_string(),
                "marginX" | "marginY" | "top" | "bottomMargin" | "originX" | "originY"
                | "originZValue" | "originPoint" => {
                    v.is_null() || v.as_f64().is_some_and(f64::is_finite)
                }
                _ => false,
            })
        {
            return Err("INVALID_ARGUMENT".into());
        }
        self.executor.cancel();
        self.program.setup_changed(fields);
        Ok(())
    }
    fn setup_number(key: &str) -> bool {
        matches!(
            key,
            "marginX" | "marginY" | "top" | "bottomMargin" | "originX" | "originY" | "originZValue"
        )
    }
    /// app.js restores the old direction only if no angle was saved.
    /// Validation of signed turns stays with the surface calculator.
    pub fn stock_pass_angle(&self) -> Option<f64> {
        let p = self.parameters()?;
        if !self.setup_available()
            || p["operation"] != "parallel"
            || p["areaMode"] != "stock"
            || !matches!(p["meshMode"].as_str(), Some("fixed" | "adaptive"))
            || p.get("workbench").is_some_and(|v| v != "xyz")
            || p.get("parallelMultiLayer").is_some_and(|v| v != false)
            || p.get("smoothPath").is_some_and(|v| v != false)
            || p.get("cadFaces").is_some()
            || p.get("cadParallelFaces").is_some()
        {
            return None;
        }
        match p.get("parallelAngle") {
            Some(v) => v.as_f64(),
            None => Some(if p["direction"] == "y" { 90. } else { 0. }),
        }
    }

    pub fn set_number(&mut self, key: &str, value: f64) -> Result<(), String> {
        if key == "parallelAngle" && value.is_finite() && self.stock_pass_angle().is_some() {
            let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
            p[key] = json!(value);
            if let Some(leads) = p.get_mut("leads").and_then(Value::as_object_mut) {
                leads.shift_remove("precleared");
            }
            return self.change(p, None);
        }
        if value.is_finite() && Self::setup_number(key) {
            return self.update_setup(&json!({(key):value}));
        }
        if value.is_finite()
            && matches!(
                key,
                "profileRampStep" | "profileRampFeed" | "profileFinishTurns"
            )
            && self.setting("operation") == Some("profile2d")
            && self.setting("profilePassMode") == Some("continuous")
            && matches!(self.setting("tool"), Some("flat" | "bull" | "tapered-flat"))
            && self.setting("areaMode") != Some("model-lines")
            && self.field(key).is_some()
        {
            let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
            p[key] = json!(value);
            return self.change(p, None);
        }
        let mounting =
            self.setting("operation") == Some("face") && matches!(key, "reach" | "shankDiameter");
        if !value.is_finite()
            || !mounting
                && !matches!(
                    key,
                    "feed" | "plunge" | "rpm" | "depth" | "step" | "diameter" | "flute" | "reach"
                )
        {
            return Err("INVALID_ARGUMENT".into());
        }
        let mut params = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        if !params[key].is_number()
            && !((mounting || key == "plunge") && params.get(key) == Some(&Value::Null))
        {
            return Err("INVALID_ARGUMENT".into());
        }
        params[key] = json!(value);
        self.change(params, Some(key))
    }
    /// Empty or partially typed text must invalidate the preview immediately.
    /// The view retains the text and inhibits submission until it parses.
    pub fn incomplete(&mut self, key: &str) -> Result<(), String> {
        if Self::setup_number(key) {
            return self.update_setup(&json!({(key):null}));
        }
        if key == "profileRampAngle" && self.setting("profilePassMode") == Some("vertical") {
            self.select_pass("multiple")
        } else {
            let p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
            self.change(p, None)
        }
    }
    pub fn vertical_available(&self) -> bool {
        let Some(p) = self.parameters() else {
            return false;
        };
        p["operation"] == "profile2d"
            && p["tool"] == "flat"
            && p.get("rotaryAngle").is_none()
            && !super::active(&p["rotaryFinish"])
            && !super::active(&p["cylinderTrace"])
            && self.source["model"].get("assemblyParts").is_none()
            && self.source["model"].get("assemblyIssues").is_none()
            && p.get("profileLines").is_none()
            && p.get("assemblyIds").is_none()
            && p.get("profileWidth").is_none_or(|v| v.as_f64() == Some(0.))
            && matches!(
                p["areaMode"].as_str(),
                Some("silhouette" | "faces" | "cavity" | "cad-profile" | "dxf-profile")
            )
            && p.get("leads").is_none_or(|leads| leads["enabled"] == false)
    }
    pub fn select_pass(&mut self, mode: &str) -> Result<(), String> {
        if self.setting("operation") != Some("profile2d")
            || !matches!(mode, "multiple" | "single" | "vertical")
            || mode == "vertical" && !self.vertical_available()
        {
            return Err("INVALID_ARGUMENT".into());
        }
        let mut params = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        if mode == "vertical" {
            if let Some(angle) = params["profileRampAngle"].as_f64() {
                self.previous_angle = Some(angle);
            }
            let fields = params.as_object_mut().ok_or("INVALID_ARGUMENT")?;
            for key in [
                "profileRampAngle",
                "profileRampStep",
                "profileRampFeed",
                "profileFinishTurns",
            ] {
                fields.shift_remove(key);
            }
            // app.js clears axial feed even when the cutter is already known.
            params["plunge"] = Value::Null;
        } else if params["profilePassMode"] == "vertical" {
            if let Some(angle) = self.previous_angle.take() {
                params["profileRampAngle"] = json!(angle);
            }
        }
        params["profilePassMode"] = json!(mode);
        self.change(params, None)?;
        self.choose(Choice::PassMode)
    }
    pub fn contour_angle(&mut self, angle: f64) -> Result<(), String> {
        if !angle.is_finite() || self.setting("operation") != Some("profile2d") {
            return Err("INVALID_ARGUMENT".into());
        }
        let mode = self.setting("profilePassMode");
        if angle == 90. && mode == Some("multiple") && self.vertical_available() {
            return self.select_pass("vertical");
        }
        if mode == Some("vertical") {
            if angle == 90. {
                return Ok(());
            }
            self.select_pass("multiple")?;
        }
        let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        p["profileRampAngle"] = json!(angle);
        self.change(p, Some("profileRampAngle"))
    }
    pub fn counts(&self) -> Option<(usize, usize)> {
        let paths = self.result()?["paths"].as_array()?;
        Some((
            paths.len(),
            paths.iter().map(|p| p.as_array().map_or(0, Vec::len)).sum(),
        ))
    }
    /// The setup adapter supplies a current, resolved model, settings and
    /// geometry, independently from the saved operation's parameters.
    pub fn open(
        mut request: Value,
        target: Target,
        operation: Option<u64>,
        number: u64,
        language: Language,
    ) -> Result<Self, String> {
        let fields = request.as_object_mut().ok_or("INVALID_ARGUMENT")?;
        let p = fields.shift_remove("p").ok_or("INVALID_ARGUMENT")?;
        // These immutable snapshots belong to the editor, never to Work.
        let snapshot = fields.shift_remove("editorSetup");
        let declared_step = fields.get("projectSource").is_some_and(|s| s["format"] == "step" || s.get("step").is_some());
        let step = step::Source::take(fields);
        let review = fields
            .shift_remove("needsAreaReview")
            .unwrap_or(json!(false));
        if !request["model"].is_object()
            || !p.is_object()
            || !review.is_boolean()
            || target.project.is_empty()
            || target.setup.is_empty()
            || [
                "result",
                "paths",
                "trajectory",
                "flatDrillAuthorized",
                "verticalProfileAuthorized",
                "editorLibrary",
                "probe",
            ]
            .iter()
            .any(|k| request.get(k).is_some())
        {
            return Err("INVALID_ARGUMENT".into());
        }
        let model = Model {
            dxf: !request["model"]["dxf"].is_null(),
            assembly: request["model"].get("assemblyParts").is_some()
                || request["model"].get("assemblyIssues").is_some(),
            indexed: p.get("rotaryAngle").is_some(),
        };
        let guards = Guards {
            model,
            ..Guards::default()
        };
        let mut input = json!({"parameters":p,"toolNumber":number,"needsAreaReview":review});
        let (setup, rows) = match snapshot.as_ref() {
            Some(value) => {
                let (setup, rows) = setup_tools::Setup::resolve(value, &target)?;
                if input["parameters"]["operation"] == "tap" {
                    tap_post::bind(&mut request, &setup.post)?;
                }
                (Some(setup), rows)
            }
            None => {
                if let Some(id) = operation {
                    input["id"] = json!(id);
                    (None, std::slice::from_ref(&input))
                } else {
                    (None, &[][..])
                }
            }
        };
        let mut program = Program::open(rows, guards).map_err(|e| message(language, e))?;
        let selected = if let Some(id) = operation {
            let row = program.operation(id).ok_or("INVALID_ARGUMENT")?;
            if row["parameters"] != input["parameters"]
                || row["toolNumber"] != number
                || (row["needsAreaReview"] == true) != (input["needsAreaReview"] == true)
            {
                return Err("INVALID_ARGUMENT".into());
            }
            program.edit(id).map_err(|e| message(language, e))?;
            id
        } else {
            let id = program.next_operation_id().map_err(|e| message(language, e))?;
            program.start(input).map_err(|e| message(language, e))?;
            id
        };
        Ok(Self {
            program,
            setup,
            executor: Executor::default(),
            session: Ticket::issue(),
            target,
            bound_origin: step::zero::binding(&request, step.as_ref(), declared_step),
            source: request,
            step,
            operation: selected,
            language,
            previous_angle: None,
            hidden_cycle: json!({}),
        })
    }

    pub fn parameters(&self) -> Option<&Value> {
        self.program.active().map(|row| &row["parameters"])
    }
    pub fn preview(&self) -> Option<&Value> {
        self.program.preview()
    }
    pub fn saved(&self) -> Option<&Value> {
        self.program.operation(self.operation)
    }
    pub fn busy(&self) -> bool {
        self.program.running().is_some()
    }
    pub fn editing_id(&self) -> Option<u64> {
        self.program.editing_id()
    }
    pub fn language(&self) -> Language {
        self.language
    }
    pub fn edit(&mut self) -> Result<(), String> {
        self.program
            .edit(self.operation)
            .map_err(|e| message(self.language, e))
    }
    /// Operator events only. This method is intentionally absent from the
    /// serialized probe and the JS worker input.
    pub fn choose(&mut self, event: Choice) -> Result<(), String> {
        self.program
            .choose(event)
            .map_err(|e| message(self.language, e))
    }
    pub fn change(&mut self, p: Value, trusted: Option<&str>) -> Result<(), String> {
        self.program
            .change(p, trusted)
            .map_err(|e| message(self.language, e))?;
        self.executor.cancel();
        Ok(())
    }
    pub fn metadata(&mut self, name: &str, number: u64) -> Result<(), String> {
        self.program
            .metadata(name, number, None)
            .map_err(|e| message(self.language, e))
    }
    fn selection(&self, row: &Value) -> Selection {
        Selection {
            session: self.session.clone(),
            target: self.target.clone(),
            operation: self.operation,
            draft_revision: self.program.changes().revision,
            tool: row["parameters"]["libraryToolId"]
                .as_str()
                .unwrap_or_default()
                .to_owned(),
        }
    }
    pub fn begin(&mut self) -> Result<Pending, String> {
        if let Some(issue) = self.origin_issue() {
            return Err(issue.into());
        }
        if !self.number_complete() {
            return Err(self.language.text("Número da ferramenta deve ser inteiro de 1 a 999.").into());
        }
        let job = if self.program.active().is_some() {
            self.program.calculate()
        } else {
            self.program.recalculate(Some(self.operation))
        }
        .map_err(|e| message(self.language, e))?;
        let pending = self.dispatch(job);
        if pending.is_err() {
            self.cancel();
        }
        pending
    }
    fn dispatch(&mut self, job: Job) -> Result<Pending, String> {
        let row = job.input().map_err(|e| message(self.language, e))?;
        let mut request = self.source.clone();
        if self.bound_origin.is_some() {
            request.as_object_mut().ok_or("INVALID_ARGUMENT")?.shift_remove("setup");
        }
        request["p"] = row["parameters"].clone();
        if request["p"]["operation"] == "tap" {
            if let Some(post) = self.setup_post() {
                request["postProcessor"] = json!(post);
            }
        }
        let mut work = self.executor.begin(self.selection(row), request)?;
        if Intent::for_parameters(&row["parameters"]).is_some() {
            work.authority = Some(CutterChoice {
                choices: self
                    .program
                    .worker_choices(&job)
                    .map_err(|e| message(self.language, e))?,
                number: row["toolNumber"].as_u64().ok_or("INVALID_ARGUMENT")?,
                operation: job.id(),
            });
        }
        Ok(Pending { work, job })
    }
    pub fn cancel(&mut self) -> bool {
        self.executor.cancel();
        self.program.cancel()
    }
    /// Consume only this session's matching result. Nothing in F5 attests to
    /// the holder, fixtures, stock, or sequence. The output gate remains shut.
    pub fn finish(&mut self, reply: Reply) -> Result<(), String> {
        let row = self
            .program
            .active()
            .or_else(|| self.saved())
            .ok_or("REQUEST_EXPIRED")?;
        let selected = self.selection(row);
        let result = self
            .executor
            .deliver(&selected, reply.output)
            .ok_or("REQUEST_EXPIRED")?;
        let result = result.and_then(|data| {
            if valid_paths(&data) && self.result_origin_matches(&data) {
                Ok(data)
            } else {
                Err("INVALID_PATH".into())
            }
        });
        let error = result.as_ref().err().cloned();
        let outcome = result
            .map(|data| Outcome::checked(data, true, false, false))
            .map_err(JobFailure::Calculation);
        self.program
            .finish(&reply.job, outcome, None)
            .map_err(|e| message(self.language, e))?;
        if let Some(e) = error {
            return Err(self.language.text(&e).into());
        }
        Ok(())
    }
    /// One operation in memory. This does not write a project or start a sequence.
    pub fn commit(&mut self) -> Result<u64, String> {
        if !self.number_complete() || self.origin_issue().is_some() || self.preview().is_none() {
            return Err("CALCULATION_REQUIRED".into());
        }
        let id = self.operation;
        let mut expected: Vec<_> = self.program.ordered().map(|r| r["id"].as_u64()).collect();
        if let Some(editing) = self.editing_id() {
            if editing != id {
                return Err("REQUEST_EXPIRED".into());
            }
        } else {
            expected.push(Some(id));
        }
        self.program
            .save(|rows| rows.iter().map(|r| r["id"].as_u64()).eq(expected))
            .map_err(|e| message(self.language, e))
    }
    pub fn result(&self) -> Option<&Value> {
        if self.program.active().is_some() {
            self.preview()
        } else {
            self.program.result(self.operation)
        }
    }
}

/// Exercise the editor from unprivileged JSON. No choice event can be injected.
pub(super) fn compare(input: &Value, stop: &dyn Fn() -> bool) -> Result<Value, String> {
    let id = input["id"].as_u64();
    let number = input["number"].as_u64().ok_or("INVALID_ARGUMENT")?;
    let target = Target {
        project: "editor".into(),
        setup: "1".into(),
        revision: 1,
    };
    let mut editor = Editor::open(input["request"].clone(), target, id, number, Language::Pt)?;
    let previous = editor.begin()?.run(|| false);
    if let Some(patch) = input.get("setup") {
        editor.update_setup(patch)?;
        if editor.busy() || editor.preview().is_some() || editor.commit().is_ok() {
            return Err("STALE_SETUP".into());
        }
    } else {
        editor.cancel();
    }
    let pending = editor.begin()?;
    if editor.finish(previous) != Err("REQUEST_EXPIRED".into()) || !editor.busy() {
        return Err("STALE_DELIVERY".into());
    }
    editor.finish(pending.run(stop))?;
    let result = editor.preview().ok_or("MISSING_PREVIEW")?.clone();
    let saved = editor.commit()?;
    let row = editor.saved().ok_or("MISSING_OPERATION")?;
    let output = json!({"id":saved,"number":row["toolNumber"],"operation":row["parameters"]["operation"],
        "paths":result["paths"],"limits":result["limits"],"origin":result["origin"],
        "stale":false,"eligible":editor.program.eligible(|_|true)});
    Ok(output)
}
