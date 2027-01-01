//! src/application/calculation-jobs.js. Decision layer only. The trusted host
//! supplies identities, monotonic event times and message sizes, drives the
//! timer, and owns every model, path, cancellation hook and project commit.
use super::commands::Ticket;
use std::collections::VecDeque;

const RETENTION: u64 = 30 * 60 * 1000;
const MAX_SAFE: u64 = (1 << 53) - 1;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Refusal {
    InvalidArgument,
    Expired,
    NotFound,
    Busy,
    Unsupported,
    Geometry,
    Conflict,
    Memory,
    Time,
    Failed,
}

impl Refusal {
    pub fn code(self) -> &'static str {
        match self {
            Self::InvalidArgument => "INVALID_ARGUMENT",
            Self::Expired => "REQUEST_EXPIRED",
            Self::NotFound => "JOB_NOT_FOUND",
            Self::Busy => "APP_BUSY",
            Self::Unsupported => "UNSUPPORTED_OPERATION",
            Self::Geometry => "GEOMETRY_REVIEW_REQUIRED",
            Self::Conflict => "REVISION_CONFLICT",
            Self::Memory => "MEMORY_LIMIT",
            Self::Time => "TIME_LIMIT",
            Self::Failed => "CALCULATION_FAILED",
        }
    }

    // No text from the worker, model or file name enters the terminal record.
    fn terminal(self) -> Self {
        match self {
            Self::InvalidArgument | Self::Expired | Self::NotFound => Self::Failed,
            other => other,
        }
    }

    pub fn message(self) -> &'static str {
        match self {
            Self::Unsupported => "This operation requires manual confirmation in the editor.",
            Self::Conflict => "Project changed. Refresh the project.",
            Self::Busy => "Finish pending work in the editor.",
            Self::Geometry => "Review the geometry in the editor.",
            Self::Memory => "Calculation exceeds the host memory budget.",
            Self::Time => "Calculation exceeded the host time limit.",
            Self::Failed => "Calculation failed. Review the operations in the editor.",
            _ => "Unknown or expired job.",
        }
    }
}

type Checked<T> = Result<T, Refusal>;

/// Opaque identity equality, including for sessions with the same external name.
/// None for owner means the session itself. Context is supplied by the host,
/// never decoded from a project, a worker response or a requested action.
#[derive(Clone, Debug)]
pub struct Context {
    pub session: Ticket,
    pub owner: Option<Ticket>,
    pub generation: u64,
    pub allow_changes: bool,
    pub aborted: bool,
    pub expires_at: Option<u64>,
    pub now: u64,
}

impl Context {
    fn owner(&self) -> &Ticket {
        self.owner.as_ref().unwrap_or(&self.session)
    }

    fn owns(&self, other: &Self) -> bool {
        self.session.matches(&other.session)
            && self.owner().matches(other.owner())
            && self.generation == other.generation
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Target {
    pub project: String,
    pub setup: String,
    pub revision: u64,
}

#[derive(Clone, Debug)]
pub struct Draft {
    pub target: Target,
    pub id: String,
    pub revision: u64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
    Running,
    Completed,
    Cancelled,
    Failed(Refusal),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RowState {
    Pending,
    Running,
    Staged,
    Discarded,
    Cancelled,
    Failed,
    Completed,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Fallback {
    Disabled,
    Unavailable,
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Kernel {
    pub version: Option<u64>,
    pub available: Option<bool>,
    pub calls: i64,
    pub completed: i64,
    pub fallback: Option<Fallback>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Evidence {
    pub worker_generation: u64,
    pub version: Option<u64>,
    pub wasm_available: Option<bool>,
    pub calls: u64,
    pub completed: u64,
    pub fallback: Option<Fallback>,
    pub accepted: bool,
    pub elapsed_ms: u64,
    pub path_bytes: u64,
}

impl Evidence {
    /// Labels of the source contract. These are counters supplied by the
    /// executor adapter, never inferred from whether a path was accepted.
    pub fn executor(&self) -> &'static str {
        if self.calls == 0 {
            "js"
        } else {
            "js+wasm"
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Row {
    pub id: u64,
    pub state: RowState,
    pub fraction: Option<f64>,
    pub evidence: Option<Evidence>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Info {
    pub target: Target,
    pub state: State,
    pub attempt: u64,
    pub started_at: u64,
    pub heartbeat: u64,
    pub finished_at: Option<u64>,
    pub completed: usize,
    pub operations: Vec<Row>,
    pub refresh_warning: bool,
    pub phase: &'static str,
}

impl Info {
    pub fn progress_state(&self) -> &'static str {
        match self.state {
            State::Running => "running",
            State::Completed => "done",
            State::Cancelled => "cancelled",
            State::Failed(_) => "error",
        }
    }
}

struct Record {
    id: Ticket,
    start: Context,
    info: Info,
    accepted: bool,
    draft: Option<Draft>,
    reserved: u64,
}

impl Record {
    fn visible(&self, c: &Context) -> bool {
        self.start.owns(c)
            && !c.aborted
            && self
                .start
                .expires_at
                .is_none_or(|deadline| c.now < deadline)
    }
    fn current(&self, id: &Ticket, c: &Context) -> bool {
        self.id.matches(id)
            && self.info.state == State::Running
            && self.visible(c)
            && c.allow_changes
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Limits {
    pub history: usize,
    pub max_bytes: u64,
    pub max_ms: u64,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            history: 30,
            max_bytes: 512 * 1024 * 1024,
            max_ms: RETENTION,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Worker {
    key: Ticket,
    job: Option<Ticket>,
    generation: u64,
    started_at: u64,
}

impl Worker {
    pub fn generation(&self) -> u64 {
        self.generation
    }
}

/// The display is monotonic. A job's raw fraction, in contrast, records each
/// planner report and may decrease on a phase change.
#[derive(Debug, Default)]
pub struct ProgressBar {
    pub visible: bool,
    pub value: Option<f64>,
}

impl ProgressBar {
    pub fn update(&mut self, fraction: Option<f64>, current: f64, total: f64) {
        self.visible = true;
        let value = fraction.or_else(|| (total > 0.0).then(|| current / total));
        if let Some(f) = value.filter(|n| n.is_finite() && *n > 0.0) {
            self.value = Some(self.value.unwrap_or(0.0).max(f).min(1.0));
        }
    }

    pub fn clear(&mut self) {
        *self = Self::default();
    }
}

/// Single active job, always at the back. A pending ACK occupies the slot.
/// Completed records retain bounded scalar evidence, never computation inputs.
#[derive(Default)]
pub struct Jobs {
    limits: Limits,
    records: VecDeque<Record>,
    attempt: u64,
    generation: u64,
    worker: Option<Ticket>,
    input: Option<Ticket>,
}

fn bytes(count: u64, stride: u64) -> Checked<u64> {
    count
        .checked_mul(stride)
        .filter(|n| *n <= MAX_SAFE)
        .ok_or(Refusal::Memory)
}

impl Jobs {
    pub fn new(limits: Limits) -> Checked<Self> {
        if limits.history == 0
            || limits.history as u64 > MAX_SAFE
            || !(1..=MAX_SAFE).contains(&limits.max_ms)
        {
            return Err(Refusal::InvalidArgument);
        }
        Ok(Self {
            limits,
            ..Self::default()
        })
    }

    fn running(&self) -> Option<&Record> {
        self.records
            .back()
            .filter(|r| r.info.state == State::Running)
    }

    fn prune(&mut self, now: u64) {
        self.records.retain(|r| {
            r.info
                .finished_at
                .is_none_or(|end| now.saturating_sub(end) < RETENTION)
        });
    }

    pub fn get(&mut self, id: &Ticket, c: &Context) -> Checked<Info> {
        self.prune(c.now);
        self.records
            .iter()
            .find(|r| r.id.matches(id) && r.visible(c))
            .map(|r| r.info.clone())
            .ok_or(Refusal::NotFound)
    }

    /// Entries are (operation ID, requires manual plunge review), resolved
    /// from the saved parameters before entering the automated path.
    pub fn start(
        &mut self,
        target: Target,
        entries: &[(u64, bool)],
        only: Option<u64>,
        c: &Context,
    ) -> Checked<Ticket> {
        if !c.allow_changes || c.aborted || !(1..=MAX_SAFE).contains(&c.generation) {
            return Err(Refusal::Expired);
        }
        if self.running().is_some() || self.input.is_some() {
            return Err(Refusal::Busy);
        }
        let mut operations = vec![];
        for &(id, review) in entries {
            if only.is_some_and(|selected| id != selected) {
                continue;
            }
            if review {
                return Err(Refusal::Unsupported);
            }
            operations.push(Row {
                id,
                state: RowState::Pending,
                fraction: None,
                evidence: None,
            });
        }
        self.prune(c.now);
        while self.records.len() >= self.limits.history {
            self.records.pop_front();
        }
        self.attempt += 1;
        let id = Ticket::issue();
        let info = Info {
            target,
            state: State::Running,
            attempt: self.attempt,
            started_at: c.now,
            heartbeat: c.now,
            finished_at: None,
            completed: 0,
            operations,
            refresh_warning: false,
            phase: "queued",
        };
        self.records.push_back(Record {
            id: id.clone(),
            start: c.clone(),
            info,
            accepted: false,
            draft: None,
            reserved: 0,
        });
        Ok(id)
    }

    /// True exactly once when the host should launch the attempt. Without a
    /// deferred transport the host acknowledges immediately after start.
    pub fn acknowledge(&mut self, id: &Ticket, ok: bool, c: &Context) -> bool {
        let Some(r) = self
            .records
            .back_mut()
            .filter(|r| r.id.matches(id) && r.info.state == State::Running && !r.accepted)
        else {
            return false;
        };
        if !ok || !r.current(id, c) {
            self.finish(State::Cancelled, c.now);
            self.records.pop_back();
            return false;
        }
        r.accepted = true;
        true
    }

    fn control(&mut self, id: &Ticket, c: &Context) -> Checked<&mut Record> {
        self.records
            .back_mut()
            .filter(|r| r.accepted && r.current(id, c))
            .ok_or(Refusal::Expired)
    }

    pub fn bind(&mut self, id: &Ticket, draft: Draft, c: &Context) -> Checked<()> {
        let r = self.control(id, c).map_err(|_| Refusal::Conflict)?;
        if r.draft.is_some()
            || r.info.target != draft.target
            || draft.id.is_empty()
            || draft.revision > MAX_SAFE
        {
            return Err(Refusal::Conflict);
        }
        r.draft = Some(draft);
        Ok(())
    }

    pub fn report(&mut self, id: &Ticket, op: u64, fraction: f64, c: &Context) {
        let Ok(r) = self.control(id, c) else {
            return;
        };
        let Some(row) = r.info.operations.iter_mut().find(|row| row.id == op) else {
            return;
        };
        r.info.phase = "calculating";
        r.info.heartbeat = c.now;
        row.state = RowState::Running;
        if fraction.is_finite() {
            row.fraction = Some(fraction.clamp(0.0, 1.0));
        }
    }

    // Temporary input and retained results share a numeric payload budget.
    // check_input never reserves another copy of a previous operation.
    fn budget(&mut self, id: &Ticket, size: u64, c: &Context) -> Checked<&mut Record> {
        let max = self.limits.max_bytes;
        let r = self.control(id, c)?;
        if size > MAX_SAFE || size > max.saturating_sub(r.reserved) {
            return Err(Refusal::Memory);
        }
        Ok(r)
    }

    pub fn check_input(
        &mut self,
        id: &Ticket,
        triangles: u64,
        previous_points: u64,
        c: &Context,
    ) -> Checked<()> {
        let size = bytes(triangles, 72)? + bytes(previous_points, 24)?;
        self.budget(id, size, c).map(|_| ())
    }

    pub fn reserve(&mut self, id: &Ticket, size: u64, c: &Context) -> Checked<()> {
        self.budget(id, size, c)?.reserved += size;
        Ok(())
    }

    pub fn reserve_input(&mut self) -> Checked<Ticket> {
        if self.input.is_some() || self.running().is_some() {
            return Err(Refusal::Busy);
        }
        let token = Ticket::issue();
        self.input = Some(token.clone());
        Ok(token)
    }

    pub fn input_current(&self, token: &Ticket) -> bool {
        self.input
            .as_ref()
            .is_some_and(|active| active.matches(token))
    }

    pub fn release_input(&mut self, token: &Ticket) {
        if self.input_current(token) {
            self.input = None;
        }
    }

    /// Manual work supersedes automated work, including an unacknowledged
    /// launch. The host must cancel the preempted input or worker on release.
    pub fn begin_worker(&mut self, id: Option<&Ticket>, c: &Context) -> Checked<Worker> {
        if let Some(id) = id {
            self.control(id, c)?;
        } else {
            self.input = None;
            if self.running().is_some() {
                self.finish(State::Cancelled, c.now);
            }
        }
        self.generation += 1;
        let key = Ticket::issue();
        self.worker = Some(key.clone());
        Ok(Worker {
            key,
            job: id.cloned(),
            generation: self.generation,
            started_at: c.now,
        })
    }

    pub fn current(&self, worker: &Worker, c: &Context) -> bool {
        self.worker
            .as_ref()
            .is_some_and(|key| key.matches(&worker.key))
            && worker
                .job
                .as_ref()
                .is_none_or(|id| self.running().is_some_and(|r| r.current(id, c)))
    }

    pub fn stop(&mut self, worker: &Worker) {
        if self
            .worker
            .as_ref()
            .is_some_and(|key| key.matches(&worker.key))
        {
            self.invalidate_worker();
        }
    }

    fn invalidate_worker(&mut self) {
        self.worker = None;
        self.generation += 1;
    }

    /// Called after host path validation, before any mutation of the project.
    pub fn result(
        &mut self,
        w: &Worker,
        op: u64,
        points: u64,
        kernel: Kernel,
        c: &Context,
    ) -> Checked<()> {
        if !self.current(w, c) {
            return Err(Refusal::Expired);
        }
        let Some(id) = &w.job else {
            return Ok(());
        };
        let path_bytes = bytes(points, 24)?;
        self.reserve(id, path_bytes, c)?;
        let r = self.control(id, c)?;
        let row = r
            .info
            .operations
            .iter_mut()
            .find(|row| row.id == op && row.state == RowState::Running)
            .ok_or(Refusal::Failed)?;
        let count = |n: i64| {
            if (0..=MAX_SAFE as i64).contains(&n) {
                n as u64
            } else {
                0
            }
        };
        row.evidence = Some(Evidence {
            worker_generation: w.generation,
            version: kernel.version.filter(|v| *v == 1),
            wasm_available: kernel.available,
            calls: count(kernel.calls),
            completed: count(kernel.completed),
            fallback: kernel.fallback,
            accepted: false,
            elapsed_ms: c.now.saturating_sub(w.started_at),
            path_bytes,
        });
        row.state = RowState::Staged;
        r.info.completed += 1;
        r.info.heartbeat = c.now;
        Ok(())
    }

    /// commit must verify the active project, identity, document generation,
    /// stock, entries and current revision atomically before replacing them.
    pub fn publish(
        &mut self,
        id: &Ticket,
        impact: &Draft,
        calculated: &[u64],
        c: &Context,
        commit: impl FnOnce() -> Checked<u64>,
    ) -> Checked<()> {
        let max = self.limits.max_ms;
        let r = self.control(id, c)?;
        if c.now.saturating_sub(r.info.started_at) >= max {
            return Err(Refusal::Time);
        }
        let draft = r.draft.as_ref().ok_or(Refusal::Conflict)?;
        if impact.target != r.info.target
            || impact.id != draft.id
            || impact.revision != draft.revision + 1
        {
            return Err(Refusal::Conflict);
        }
        if r.info.operations.is_empty()
            || r.info
                .operations
                .iter()
                .any(|row| row.state != RowState::Staged || !calculated.contains(&row.id))
        {
            return Err(Refusal::Failed);
        }
        r.info.target.revision = commit()?;
        for row in &mut r.info.operations {
            row.state = RowState::Completed;
        }
        r.info.completed = r.info.operations.len();
        self.finish(State::Completed, c.now);
        Ok(())
    }

    pub fn warn(&mut self, id: &Ticket) {
        if let Some(r) = self
            .records
            .iter_mut()
            .find(|r| r.id.matches(id) && r.info.state == State::Completed)
        {
            r.info.refresh_warning = true;
        }
    }

    fn finish(&mut self, state: State, now: u64) {
        let Some(r) = self
            .records
            .back_mut()
            .filter(|r| r.info.state == State::Running)
        else {
            return;
        };
        r.info.state = state;
        r.info.finished_at = Some(now);
        r.info.heartbeat = now;
        r.info.phase = "finished";
        r.draft = None;
        for row in &mut r.info.operations {
            row.state = match (row.state, state) {
                (RowState::Staged, _) => RowState::Discarded,
                (RowState::Running, State::Cancelled) => RowState::Cancelled,
                (RowState::Running, State::Failed(_)) => RowState::Failed,
                (other, _) => other,
            };
            if let Some(e) = &mut row.evidence {
                e.accepted = state == State::Completed;
            }
        }
        self.invalidate_worker();
    }

    pub fn cancel(&mut self, id: &Ticket, c: &Context) -> Checked<State> {
        let state = self.get(id, c)?.state;
        if state != State::Running {
            return Ok(state);
        }
        self.finish(State::Cancelled, c.now);
        Ok(State::Cancelled)
    }

    /// One abort signal is associated with the job ticket by the host.
    /// Unlike ordinary cancellation, revocation also removes the record.
    pub fn revoke(&mut self, id: &Ticket, now: u64) {
        if self.running().is_some_and(|r| r.id.matches(id)) {
            self.finish(State::Cancelled, now);
        }
        self.records.retain(|r| !r.id.matches(id));
    }

    /// A launch which settles without publish must never mark a result valid.
    pub fn settle(&mut self, id: &Ticket, cancelled: bool, error: Option<Refusal>, c: &Context) {
        let Some(r) = self.running().filter(|r| r.id.matches(id) && r.accepted) else {
            return;
        };
        let state = match error {
            Some(e) => State::Failed(e.terminal()),
            None if cancelled || !r.current(id, c) => State::Cancelled,
            None => State::Failed(Refusal::Failed),
        };
        self.finish(state, c.now);
    }

    /// The host schedules this same ticket at the earlier of the session and
    /// task deadlines. A delayed timer is harmless to a newer attempt.
    pub fn tick(&mut self, id: &Ticket, now: u64) -> bool {
        let Some(r) = self.running().filter(|r| r.id.matches(id)) else {
            return false;
        };
        if now.saturating_sub(r.info.started_at) >= self.limits.max_ms
            || r.start.expires_at.is_some_and(|expiry| now >= expiry)
        {
            self.finish(State::Failed(Refusal::Time), now);
            return true;
        }
        false
    }
}
