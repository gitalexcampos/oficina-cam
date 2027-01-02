//! P20. One instance per live setup. The caller supplies validated parameters and
//! the domain's checked calculation. No widget, file handles, NC or plugin execution.
mod dependencies;
mod edit;
mod indexed;
mod jobs;
mod tools;
pub(crate) use tools::drill_kind;
pub use tools::{ToolNumberPreview, ToolNumberRequest};
mod undo;
pub use jobs::{Failure, Job, Outcome};
pub use undo::{Journal, UndoError};

pub(crate) fn operation_label(family: &Value) -> &'static str {
    edit::default_name(family)
}

use crate::drafts::{self, plunge::PlungeChoices, Shelf};
use oficina_parity::editor::{
    commands::{Action, Context, Lease, Model, Origin, Ticket, FAMILIES},
    draft::{DraftChanges, ProjectChanges},
    operation::{operation_state, OperationFacts, OperationState},
};
use serde_json::{json, Value};
use std::sync::Arc;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Refusal {
    Busy,
    Missing,
    Limit,
    Invalid,
    Family,
    Pending,
    Rotation,
    Review,
    Plunge(drafts::plunge::Denied),
    Area(drafts::ReviewError),
    Preclear,
    Tool(String),
    Permission,
    Stale,
    Library,
    Sequence,
    External,
}

/// Caller-supplied facts from the host and the actual model. Changes that affect
/// eligibility invalidate outstanding jobs before another callback can publish.
#[derive(Default, Clone, Copy, Debug, PartialEq, Eq)]
pub struct Guards {
    pub model: Model,
    pub inactive: bool,
    pub io: bool,
    pub rotation: bool,
    pub library_dirty: bool,
    pub external_dependency: bool,
    pub invalid_origin: bool,
    /// Startup, active simulation, picker, settings import or host transfer.
    pub host_busy: bool,
    pub cavity_worker: bool,
    pub leads_pending: bool,
}

pub fn external_dependency(rows: &[Value], mut id: Value) -> bool {
    for _ in rows {
        let Some(row) = rows.iter().find(|row| row["id"] == id) else {
            break;
        };
        if !row["externalOperation"].is_null() {
            return true;
        }
        if row["stockFrom"].is_null() {
            break;
        }
        id = row["stockFrom"].clone();
    }
    false
}

/// Metadata is detached. Computed paths are shared only while the owning
/// operation is current. A document can never supply a calculated outcome.
struct Row<T> {
    input: Value,
    result: Option<Arc<Outcome<T>>>,
    reason: Option<String>,
    failure: Option<String>,
    collision: bool,
}

impl<T> Clone for Row<T> {
    fn clone(&self) -> Self {
        Self {
            input: self.input.clone(),
            result: self.result.clone(),
            reason: self.reason.clone(),
            failure: self.failure.clone(),
            collision: self.collision,
        }
    }
}

impl<T> Row<T> {
    fn new(input: Value) -> Self {
        Self {
            input,
            result: None,
            reason: None,
            failure: None,
            collision: false,
        }
    }
    fn id(&self) -> u64 {
        self.input["id"].as_u64().expect("validated id")
    }
    fn included(&self) -> bool {
        self.input["selected"] != false
    }
    fn p(&self) -> &Value {
        &self.input["parameters"]
    }
    fn review(&self) -> bool {
        self.input["needsAreaReview"] == true
    }
    fn invalidate(&mut self, reason: &str) {
        self.result = None;
        self.reason = Some(reason.into());
    }
}

struct Editor<T> {
    key: Ticket,
    input: Value,
    baseline: Option<Value>,
    preview: Option<Arc<Outcome<T>>>,
    changes: DraftChanges,
    collision: bool,
}

pub struct Program<T> {
    rows: Vec<Row<T>>,
    editor: Option<Editor<T>>,
    shelf: Shelf,
    choices: PlungeChoices,
    next_id: u64,
    highlight: Option<u64>,
    changes: ProjectChanges,
    guards: Guards,
    assembly: Option<Vec<Value>>,
    job: Option<Job>,
    staged: Option<Vec<Row<T>>>,
    session: Ticket,
    simulation_epoch: u64,
    autosave_paused: bool,
}

fn effective(input: &mut Value) {
    input["parameters"]["pathControl"] = json!("continuous");
    input["parameters"]["meshMode"] = json!("adaptive");
}

fn validate(input: &Value) -> Result<(), Refusal> {
    let op = &input["parameters"];
    let name = op["operation"].as_str().ok_or(Refusal::Invalid)?;
    if !FAMILIES.contains(&name) {
        return Err(Refusal::Family);
    }
    if !matches!(input["toolNumber"].as_u64(), Some(1..=999))
        || input.get("selected").is_some_and(|v| !v.is_boolean())
        || input
            .get("needsAreaReview")
            .is_some_and(|v| !v.is_boolean())
        || [
            "paths",
            "result",
            "trajectory",
            "flatDrillAuthorized",
            "verticalProfileAuthorized",
            "inspection",
            "collisionBlocked",
            "calculationFailure",
            "staleReason",
        ]
        .iter()
        .any(|k| input.get(*k).is_some() || op.get(*k).is_some())
    {
        return Err(Refusal::Invalid);
    }
    Ok(())
}

impl<T> Program<T> {
    /// The project reader owns version and geometry admission. This layer checks
    /// identities and rejects transient data independently of that reader.
    pub fn open(inputs: &[Value], guards: Guards) -> Result<Self, Refusal> {
        if inputs.len() > 20 {
            return Err(Refusal::Limit);
        }
        let mut next_id = 1;
        let mut rows: Vec<Row<T>> = Vec::new();
        for input in inputs {
            validate(input)?;
            let id = input["id"].as_u64().ok_or(Refusal::Invalid)?;
            if id == 0 || id >= (1 << 53) || rows.iter().any(|r| r.id() == id) {
                return Err(Refusal::Invalid);
            }
            next_id = next_id.max(id + 1);
            rows.push(Row::new(input.clone()));
        }
        Ok(Self {
            rows,
            guards,
            assembly: None,
            next_id,
            editor: None,
            shelf: Shelf::default(),
            changes: ProjectChanges::default(),
            choices: PlungeChoices::default(),
            highlight: None,
            job: None,
            staged: None,
            session: Ticket::issue(),
            simulation_epoch: 0,
            autosave_paused: false,
        })
    }

    fn index(&self, id: u64) -> Result<usize, Refusal> {
        self.rows
            .iter()
            .position(|r| r.id() == id)
            .ok_or(Refusal::Missing)
    }

    fn idle(&self) -> Result<(), Refusal> {
        if self.guards.inactive || self.guards.io || self.guards.cavity_worker || self.job.is_some()
        {
            return Err(Refusal::Busy);
        }
        Ok(())
    }

    fn allow_structure(&self) -> Result<(), Refusal> {
        self.idle()?;
        if self.editing_dirty() || self.shelf.edited(None) {
            return Err(Refusal::Pending);
        }
        Ok(())
    }

    pub fn set_guards(&mut self, guards: Guards) {
        if self.guards != guards {
            self.cancel();
            self.simulation_epoch += 1;
            if self.guards.model != guards.model {
                self.assembly = None;
                self.choices = PlungeChoices::default();
                for row in &mut self.rows {
                    row.invalidate("Modelo atualizado");
                }
                if let Some(e) = self.editor.as_mut() {
                    e.preview = None;
                }
            }
            self.guards = guards;
        }
    }

    /// F5 supplies the current part IDs only after capacity, layout and CAD
    /// checks on the assembly. A missing qualification blocks dispatch.
    pub fn assembly_targets(&mut self, ids: Option<&[Value]>) {
        if self.assembly.as_deref() == ids {
            return;
        }
        self.assembly = ids.map(<[Value]>::to_vec);
        self.cancel();
        self.simulation_epoch += 1;
        for row in &mut self.rows {
            row.invalidate("Montagem alterada");
        }
        if let Some(e) = &mut self.editor {
            e.preview = None;
        }
    }

    fn check_intent(&self, p: &Value) -> Result<(), Refusal> {
        let model = self.guards.model;
        if let Some(intent) = drafts::plunge::Intent::for_parameters(p) {
            if model.assembly || model.indexed {
                return Err(Refusal::Plunge(drafts::plunge::Denied::Shape(intent)));
            }
        }
        Ok(())
    }

    fn check_location(&self, p: &Value) -> Result<(), Refusal> {
        self.check_intent(p)?;
        if self.guards.model.assembly {
            let parts = self
                .assembly
                .as_ref()
                .filter(|ids| !ids.is_empty())
                .ok_or(Refusal::Invalid)?;
            if p["operation"] != "face"
                && !p["assemblyIds"]
                    .as_array()
                    .is_some_and(|ids| !ids.is_empty() && ids.iter().all(|id| parts.contains(id)))
            {
                return Err(Refusal::Invalid);
            }
        }
        Ok(())
    }

    pub fn changes(&self) -> ProjectChanges {
        self.changes
    }
    pub fn highlight(&self) -> Option<u64> {
        self.highlight
    }
    pub fn shelf(&self) -> &Shelf {
        &self.shelf
    }
    pub fn simulation_epoch(&self) -> u64 {
        self.simulation_epoch
    }
    pub fn autosave_paused(&self) -> bool {
        self.autosave_paused
    }
    pub fn operation(&self, id: u64) -> Option<&Value> {
        self.index(id).ok().map(|i| &self.rows[i].input)
    }
    pub(crate) fn next_operation_id(&self) -> Result<u64, Refusal> {
        if self.next_id >= (1 << 53) {
            return Err(Refusal::Limit);
        }
        Ok(self.next_id)
    }

    pub fn ordered(&self) -> impl Iterator<Item = &Value> {
        self.rows.iter().map(|r| &r.input)
    }
    pub fn chosen(&self) -> Vec<u64> {
        self.rows
            .iter()
            .filter(|r| r.included())
            .map(Row::id)
            .collect()
    }

    pub fn result(&self, id: u64) -> Option<&T> {
        self.rows[self.index(id).ok()?]
            .result
            .as_ref()
            .map(|r| &r.value)
    }
    pub fn visible(&self, id: u64) -> Option<&T> {
        let row = &self.rows[self.index(id).ok()?];
        if !row.included() {
            return None;
        }
        if self.editing_id() == Some(id) && self.editing_dirty() {
            return self.preview();
        }
        self.result(id)
    }

    pub fn select(&mut self, id: u64, selected: bool) -> Result<(), Refusal> {
        if self.guards.inactive || self.guards.io || self.job.as_ref().is_some_and(|j| j.saved()) {
            return Err(Refusal::Busy);
        }
        let index = self.index(id)?;
        self.rows[index].input["selected"] = json!(selected);
        self.changes.mark();
        self.simulation_epoch += 1;
        Ok(())
    }

    fn assisted_busy(&self) -> bool {
        self.guards.model.assembly
            || self.guards.model.indexed
            || self.guards.rotation
            || self.guards.library_dirty
            || self.guards.host_busy
            || self.guards.external_dependency
            || self.pending()
            || self.editing_dirty()
            || !self.shelf.is_empty()
            || self.job.is_some()
    }

    /// The host verifies an entire selection before committing it in a single revision.
    pub fn select_request(
        &mut self,
        ids: &[u64],
        lease: Lease,
        context: Context,
    ) -> Result<(), Refusal> {
        if context.revision != self.changes.revision
            || !lease.permits(Action::Selection, context)
            || (lease.origin != Origin::Operator && self.assisted_busy())
        {
            return Err(Refusal::Permission);
        }
        self.idle()?;
        for &id in ids {
            self.index(id)?;
        }
        for row in &mut self.rows {
            row.input["selected"] = json!(ids.contains(&row.id()));
        }
        self.simulation_epoch += 1;
        self.changes.mark();
        Ok(())
    }

    fn ready(&self, chosen: &[u64]) -> bool {
        if chosen.is_empty() || self.guards.rotation || self.shelf.edited(Some(chosen)) {
            return false;
        }
        let mut previous: Vec<&str> = Vec::new();
        for &id in chosen {
            let Ok(i) = self.index(id) else { return false };
            let row = &self.rows[i];
            let Some(value) = row.result.as_ref() else {
                return false;
            };
            if row.review()
                || row.collision
                || !value.current()
                || self.check_location(row.p()).is_err()
            {
                return false;
            }
            if row.p()["rotaryFinish"]["useRest"] == true
                && (previous.is_empty() || previous.contains(&"") || previous != value.sources)
            {
                return false;
            }
            previous.push(value.rotary_id.as_deref().unwrap_or(""));
        }
        true
    }

    /// renderProgram also checks createProgram (or the indexed/wrapped equivalent).
    /// This is eligibility to ask for verification, never authority to emit NC.
    pub fn eligible(&self, sequence_valid: impl FnOnce(&[u64]) -> bool) -> bool {
        let chosen = self.chosen();
        !self.guards.inactive
            && !self.guards.io
            && !self.guards.invalid_origin
            && !self.guards.external_dependency
            && !self.editing_dirty()
            && self.job.is_none()
            && self.ready(&chosen)
            && sequence_valid(&chosen)
    }

    pub fn state(&self, id: u64) -> Result<OperationState, Refusal> {
        let index = self.index(id)?;
        let row = &self.rows[index];
        let facts = OperationFacts {
            running: self
                .job
                .as_ref()
                .is_some_and(|j| j.saved() && j.id() == Some(id)),
            collision_blocked: row.collision,
            needs_area_review: row.review(),
            edited: self.shelf.edited(Some(&[id]))
                || (self.editing_id() == Some(id) && self.editing_dirty()),
            has_paths: row.result.is_some(),
            stale_reason: row.reason.as_deref(),
            calculation_failure: row.failure.as_deref(),
            ..Default::default()
        };
        Ok(operation_state(&facts, || {
            if row.p()["rotaryFinish"]["useRest"] != true {
                return self.ready(&[id]);
            }
            let prefix: Vec<_> = self.rows[..=index]
                .iter()
                .filter(|r| r.included() || r.id() == id)
                .map(Row::id)
                .collect();
            self.ready(&prefix)
        }))
    }
}
