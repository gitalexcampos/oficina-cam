//! F3. One local controller for the qualified XYZ face sample. UI and file
//! adapters own neither the program nor its paths. No simulation or NC service.
use super::{estimate_view, with_fields, Estimate, Failure};
use crate::{
    program::{Outcome, Program, Refusal},
    Confirmed, Draft, Example,
};
use oficina_parity::{
    cam::face_validation::validate_resolved_face, render::face_preview::flat_face_view_until,
};
use oficina_parity::{
    editor::{commands::Ticket, view_preset::Camera},
    render::path_preview::Preview,
};
use serde_json::{json, Value};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};

mod camera;

#[derive(Debug, PartialEq)]
pub enum Error {
    Document(crate::Error),
    Program(Refusal),
    Rejected(&'static str),
    OutsideFixture,
}

impl From<crate::Error> for Error {
    fn from(e: crate::Error) -> Self {
        Self::Document(e)
    }
}
impl From<Failure> for Error {
    fn from(e: Failure) -> Self {
        match e {
            Failure::Rejected(message) => Self::Rejected(message),
            Failure::OutsideFixture => Self::OutsideFixture,
        }
    }
}
impl From<Refusal> for Error {
    fn from(e: Refusal) -> Self {
        Self::Program(e)
    }
}

#[derive(Debug, PartialEq)]
pub struct Row {
    pub id: u64,
    pub state: &'static str,
    pub diameter: f64,
    pub selected: bool,
    pub highlighted: bool,
}

struct Projection {
    drawing: Preview,
    estimate: Estimate,
    fields: Value,
}

struct Reply {
    id: Option<u64>,
    result: Outcome<Projection>,
}

/// Opaque worker reply. A valid result from a prior calculation or a different
/// window never grants authority to publish it in the current session.
pub struct Work {
    key: Ticket,
    only: Option<u64>,
    #[cfg(not(target_arch = "wasm32"))]
    running: std::thread::JoinHandle<Result<Vec<Reply>, Error>>,
    #[cfg(target_arch = "wasm32")]
    requests: Vec<Request>,
}

struct Pending {
    key: Ticket,
    first: Option<u64>,
    stop: Arc<AtomicBool>,
}

impl Drop for Pending {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Release);
    }
}

struct Request {
    id: Option<u64>,
    model: Value,
    machine: Value,
    fields: serde_json::Map<String, Value>,
    diameter: f64,
}

impl Work {
    pub fn ready(&self) -> bool {
        #[cfg(not(target_arch = "wasm32"))]
        {
            self.running.is_finished()
        }
        #[cfg(target_arch = "wasm32")]
        {
            true
        }
    }

    fn collect(self, pending: &Pending) -> Result<Vec<Reply>, Error> {
        if !self.key.matches(&pending.key) {
            return Err(Refusal::Stale.into());
        }
        #[cfg(not(target_arch = "wasm32"))]
        {
            self.running.join().map_err(|_| Error::OutsideFixture)?
        }
        #[cfg(target_arch = "wasm32")]
        {
            run(self.requests, &pending.stop)
        }
    }
}

fn run(requests: Vec<Request>, stop: &AtomicBool) -> Result<Vec<Reply>, Error> {
    let cancelled = || stop.load(Ordering::Acquire);
    requests
        .into_iter()
        .map(|r| {
            if cancelled() {
                return Err(Refusal::Stale.into());
            }
            r.calculate(&cancelled)
        })
        .collect()
}

pub struct Client {
    source: Example,
    program: Program<Projection>,
    pending: Option<Pending>,
    opened: Option<Value>,
    camera: Camera,
    view_revision: u64,
    view_dirty: bool,
}

impl Example {
    pub fn sample_triangle_data(&self) -> &str {
        self.0["model"]["data"].as_str().expect("pinned example")
    }

    /// Only data from the pinned starting mesh or a byte-validated copy can
    /// reach here. The editor changes just the diameter. Use actual parameters
    /// from each row, including all 53 fields for uncalculated inclusions.
    fn resolve(&self, input: &Value, id: Option<u64>) -> Result<Request, Error> {
        let machine = &self.0["machine"];
        let p = &input["parameters"];
        let d = number(input);
        if input["toolNumber"] != 1
            || input["needsAreaReview"] != false
            || self.0["fixtures"].as_array().is_none_or(|f| !f.is_empty())
        {
            return Err(Error::OutsideFixture);
        }
        let fields = match p.as_object().map(|o| o.len()) {
            Some(53) => {
                let draft = Draft(json!({"draft":{"parameters": p, "pending":true}}));
                draft.request_fields()?
            }
            Some(50) => {
                let mut f = p.as_object().unwrap().clone();
                for key in ["holderDiameter", "holderLength"] {
                    if f.shift_remove(key).as_ref() != Some(&machine[key]) {
                        return Err(Error::OutsideFixture);
                    }
                }
                f
            }
            _ => return Err(Error::OutsideFixture),
        };
        if d.is_finite() && d > 0. && !matches!(d, 4. | 6.5 | 6.35) {
            return Err(Error::OutsideFixture);
        }
        let model = json!({"size":self.0["model"]["size"]});
        with_fields(&model, &fields, d, validate_resolved_face)?;
        Ok(Request {
            id,
            model,
            machine: machine.clone(),
            fields,
            diameter: d,
        })
    }
}

impl Request {
    fn calculate(self, stop: &dyn Fn() -> bool) -> Result<Reply, Error> {
        let Self {
            id,
            model,
            machine,
            mut fields,
            diameter,
        } = self;
        let view = with_fields(&model, &fields, diameter, |req| {
            flat_face_view_until(req, stop)
        })?;
        if stop() {
            return Err(Refusal::Stale.into());
        }
        let estimate = estimate_view(&machine, &fields, &view)?;
        if view.preview.motion_count == 0 {
            return Err(Error::OutsideFixture);
        }
        for key in ["holderDiameter", "holderLength"] {
            fields.insert(key.into(), machine[key].clone());
        }
        fields.sort_keys();
        let projection = Projection {
            fields: Value::Object(fields),
            drawing: view.preview,
            estimate,
        };
        Ok(Reply {
            id,
            result: Outcome::checked(projection, true, true, true),
        })
    }
}

fn number(input: &Value) -> f64 {
    input["parameters"]["diameter"].as_f64().unwrap_or(f64::NAN)
}

impl Client {
    pub fn new(source: Example) -> Self {
        Self {
            camera: camera::read(&source.0).expect("pinned XYZ camera"),
            view_revision: 0,
            view_dirty: false,
            source,
            program: Program::open(&[], Default::default()).expect("empty XYZ setup"),
            pending: None,
            opened: None,
        }
    }

    pub fn source(&self) -> &Example {
        &self.source
    }
    /// New tab, separate program and generation. Only the pinned example is shared as input.
    pub fn sibling(&self) -> Self {
        Self::new(Example(self.source.0.clone()))
    }

    pub fn camera(&self) -> Camera {
        self.camera
    }

    /// View changes affect the document but never the CAM inputs or ticket.
    pub fn navigate(&mut self, value: Camera) -> Result<(), Error> {
        camera::validate(value)?;
        if value != self.camera {
            self.view_revision = self.view_revision.checked_add(1).ok_or(Refusal::Invalid)?;
            self.view_dirty = true;
            self.camera = value;
        }
        Ok(())
    }

    /// Replace the old session only after every check. Reuse F1's exact
    /// single-operation gate. No paths, jobs or authorizations survive.
    pub fn open(&mut self, bytes: &[u8]) -> Result<(), Error> {
        let (incoming, camera) = camera::reopen(&self.source, bytes)?;
        incoming.saved_face()?;
        let inputs = incoming.0["operations"]
            .as_array()
            .ok_or(Error::OutsideFixture)?;
        let program = Program::open(inputs, Default::default())?;
        self.pending = None;
        self.program = program;
        self.opened = Some(incoming.0);
        self.camera = camera;
        self.view_revision = 0;
        self.view_dirty = false;
        Ok(())
    }

    fn idle(&self) -> Result<(), Error> {
        if self.busy() {
            return Err(Refusal::Busy.into());
        }
        Ok(())
    }

    pub fn edit(&mut self, id: Option<u64>) -> Result<(), Error> {
        self.idle()?;
        if self.active() && self.editing() != id {
            return Err(Refusal::Pending.into());
        }
        match id {
            Some(id) => self.program.edit(id)?,
            None => self.program.start(self.source.0["draft"].clone())?,
        }
        Ok(())
    }

    pub fn change(&mut self, d: f64) -> Result<(), Error> {
        self.idle()?;
        let mut p = self.program.active().ok_or(Refusal::Missing)?["parameters"].clone();
        // Preserve the exact integer in the opening snapshot. JSON null for a
        // nonfinite editor value is restored to NaN by number() for validation.
        p["diameter"] = if d == 4. { json!(4) } else { json!(d) };
        self.program.change(p, Some("diameter"))?;
        Ok(())
    }

    pub fn discard(&mut self) -> Result<(), Error> {
        self.idle()?;
        self.program.discard()?;
        Ok(())
    }

    pub fn start(&mut self, recalculate: bool) -> Result<Work, Error> {
        self.dispatch(recalculate, None)
    }

    pub fn start_row(&mut self, id: u64) -> Result<Work, Error> {
        self.dispatch(true, Some(id))
    }

    fn dispatch(&mut self, saved: bool, only: Option<u64>) -> Result<Work, Error> {
        self.idle()?;
        let mut requests = Vec::new();
        if saved {
            if self.program.pending() || self.program.editing_dirty() {
                return Err(Refusal::Pending.into());
            }
            for row in self.program.ordered() {
                let id = row["id"].as_u64().ok_or(Refusal::Invalid)?;
                if only.is_none_or(|target| target == id) {
                    requests.push(self.source.resolve(row, Some(id))?);
                }
            }
        } else {
            let editor = self.program.active().ok_or(Refusal::Missing)?;
            requests.push(self.source.resolve(editor, None)?);
        }
        let first = requests.first().ok_or(Refusal::Missing)?.id;
        let key = Ticket::issue();
        let stop = Arc::new(AtomicBool::new(false));
        #[cfg(not(target_arch = "wasm32"))]
        let running = {
            let signal = stop.clone();
            std::thread::Builder::new()
                .spawn(move || run(requests, &signal))
                .map_err(|_| Error::OutsideFixture)?
        };
        self.pending = Some(Pending {
            key: key.clone(),
            first,
            stop,
        });
        Ok(Work {
            key,
            only,
            #[cfg(not(target_arch = "wasm32"))]
            running,
            #[cfg(target_arch = "wasm32")]
            requests,
        })
    }

    /// While a reply is in flight the committed rows are immutable. Only
    /// publish on delivery, so cancel can leave an earlier preview untouched.
    pub fn finish(&mut self, work: Work) -> Result<(), Error> {
        if !self
            .pending
            .as_ref()
            .is_some_and(|p| p.key.matches(&work.key))
        {
            return Err(Refusal::Stale.into());
        }
        let pending = self.pending.take().ok_or(Refusal::Stale)?;
        let only = work.only;
        let replies = work.collect(&pending)?;
        let first = replies.first().ok_or(Refusal::Missing)?;
        let mut job = if first.id.is_some() {
            self.program.recalculate(only)?
        } else {
            self.program.calculate()?
        };
        for reply in replies {
            if job.id() != reply.id {
                self.program.cancel();
                return Err(Refusal::Stale.into());
            }
            match self.program.finish(&job, Ok(reply.result), None)? {
                Some(next) => job = next,
                None => return Ok(()),
            }
        }
        self.program.cancel();
        Err(Refusal::Sequence.into())
    }

    pub fn cancel(&mut self) -> bool {
        self.pending.take().is_some()
    }

    pub fn commit(&mut self) -> Result<u64, Error> {
        self.idle()?;
        if !self.can_commit() {
            return Err(Refusal::Pending.into());
        }
        let fields = if let Some(result) = self.program.preview() {
            result.fields.clone()
        } else {
            // Validate without running the kernel. The uncalculated variant
            // retains its five inactive draft settings and no machine holder.
            let raw = self.source.add_pending(self.diameter())?;
            raw.0["operations"][0]["parameters"].clone()
        };
        let id = self.program.save_resolved(Some(fields), |rows| {
            rows.iter().all(|r| {
                let p = &r["parameters"];
                r["toolNumber"] == 1
                    && r["needsAreaReview"] == false
                    && p["operation"] == "face"
                    && p["tool"] == "flat"
                    && p["areaMode"] == "stock"
                    && p["originRef"] == "stock"
                    && p["originAxis"] == "x+"
                    && p["originPoint"] == 0
                    && p["originZ"] == "model-top"
                    && matches!(number(r), 4. | 6.5 | 6.35)
            })
        })?;
        Ok(id)
    }

    pub fn select(&mut self, id: u64, selected: bool) -> Result<(), Error> {
        self.idle()?;
        self.program.select(id, selected)?;
        Ok(())
    }

    pub fn remove(&mut self, id: u64) -> Result<(), Error> {
        self.idle()?;
        self.program.remove(id)?;
        Ok(())
    }

    pub fn reorder(&mut self, id: u64, delta: i32) -> Result<(), Error> {
        self.idle()?;
        if !matches!(delta, -1 | 1) {
            return Err(Refusal::Invalid.into());
        }
        self.program.move_row(id, delta == -1)?;
        Ok(())
    }

    fn record(&self) -> Result<Confirmed, Error> {
        let mut rows = self.program.ordered();
        let row = rows.next().ok_or(Refusal::Missing)?;
        if row["id"] != 1 || rows.next().is_some() {
            return Err(Error::OutsideFixture);
        }
        let mut draft = self.source.draft();
        let d = number(row);
        if d != 4. {
            draft.edit_diameter(d)?;
        }
        let fields = row["parameters"].as_object().ok_or(Refusal::Invalid)?;
        let mut record = draft.insert_operation(fields.clone());
        record.0["operations"][0]["selected"] = row["selected"].clone();
        if let Some(original) = &self.opened {
            record.0["name"] = original["name"].clone();
            record.set_simulation_view(crate::SimulationView::read(original)?)?;
        }
        camera::write(&mut record.0, self.camera);
        Ok(record)
    }

    /// Only an already qualified single-operation copy may reach the save
    /// adapter. Multi-row exercises remain volatile until the general codec.
    pub fn confirmed(&self) -> Result<Confirmed, Error> {
        self.idle()?;
        if self.active() {
            return Err(Refusal::Pending.into());
        }
        let record = self.record()?;
        camera::reopen(&self.source, &record.bytes()?)?
            .0
            .saved_face()?;
        Ok(record)
    }

    /// The adapter verifies the session and the recovery receipt before
    /// acknowledging a save. A stale version or different document must never
    /// clear new edits. Keep the current program, projection and selection.
    pub fn saved(&mut self, revision: u64, bytes: &[u8]) -> Result<(), Error> {
        self.idle()?;
        if self.revision() != revision {
            return Err(Refusal::Stale.into());
        }
        let (copy, _) = camera::reopen(&self.source, bytes)?;
        let saved = copy.saved_face()?;
        if self.confirmed()?.named_copy(saved.project)? != bytes {
            return Err(crate::Error::InconsistentCopy.into());
        }
        self.program
            .acknowledge_save(self.program.changes().revision)?;
        self.view_dirty = false;
        self.opened = Some(copy.0);
        Ok(())
    }

    pub fn bytes(&self) -> Result<Vec<u8>, Error> {
        if self.program.ordered().next().is_none() {
            let mut draft = if self.program.pending() && self.diameter().is_nan() {
                Draft(crate::fixture::parse_v2(&self.source.invalid_draft()?)?)
            } else {
                self.source.draft()
            };
            camera::write(&mut draft.0, self.camera);
            return Ok(draft.bytes()?);
        }
        Ok(self.record()?.bytes()?)
    }

    pub fn rows(&self) -> Vec<Row> {
        self.program
            .ordered()
            .map(|r| {
                let id = r["id"].as_u64().expect("validated operation");
                let state = if self.pending.as_ref().is_some_and(|p| p.first == Some(id)) {
                    "calculating"
                } else {
                    self.program.state(id).expect("admitted row").key()
                };
                Row {
                    id,
                    state,
                    selected: r["selected"] == true,
                    highlighted: self.program.highlight() == Some(id),
                    diameter: number(r),
                }
            })
            .collect()
    }

    fn current(&self) -> Option<&Projection> {
        if self.active() {
            return self.program.preview();
        }
        self.program
            .highlight()
            .and_then(|id| self.program.visible(id))
            .or_else(|| {
                self.program
                    .chosen()
                    .into_iter()
                    .find_map(|id| self.program.visible(id))
            })
    }

    pub fn preview(&self) -> Option<&Preview> {
        Some(&self.current()?.drawing)
    }

    pub fn estimate(&self) -> Option<Estimate> {
        // Inclusion filters drawing. The unchecked row still owns its timing.
        if self.active() {
            return Some(self.program.preview()?.estimate);
        }
        self.program
            .highlight()
            .and_then(|id| self.program.result(id))
            .or_else(|| {
                self.program
                    .ordered()
                    .find_map(|r| self.program.result(r["id"].as_u64()?))
            })
            .map(|r| r.estimate)
    }

    pub fn revision(&self) -> u64 {
        self.program
            .changes()
            .revision
            .saturating_add(self.view_revision)
    }

    pub fn dirty(&self) -> bool {
        self.view_dirty || self.program.changes().dirty
    }

    pub fn editing(&self) -> Option<u64> {
        self.program.editing_id()
    }

    pub fn active(&self) -> bool {
        self.program.active().is_some()
    }

    pub fn diameter(&self) -> f64 {
        self.program
            .active()
            .or_else(|| {
                self.program
                    .highlight()
                    .and_then(|id| self.program.operation(id))
            })
            .or_else(|| self.program.ordered().next())
            .map_or_else(|| number(&self.source.0["draft"]), number)
    }

    pub fn can_commit(&self) -> bool {
        !self.busy() && (self.program.editing_dirty() || self.program.pending())
    }

    pub fn busy(&self) -> bool {
        self.pending.is_some()
    }
}
