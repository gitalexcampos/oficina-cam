//! Dispatch is separate from completion. The runner holds a clone of the ticket.
//! No lock or mutable borrow of the editor crosses the worker boundary.
use super::*;

pub struct Outcome<T> {
    pub(super) value: T,
    has_paths: bool,
    holder_matches: bool,
    fixtures_current: bool,
    pub(super) rotary_id: Option<String>,
    pub(super) sources: Vec<String>,
}

impl<T> Outcome<T> {
    /// Host evaluates the original path, holder (including tapping key) and
    /// fixture checks on the computed value, never on claims from a project.
    pub fn checked(
        value: T,
        has_paths: bool,
        holder_matches: bool,
        fixtures_current: bool,
    ) -> Self {
        Self {
            value,
            has_paths,
            holder_matches,
            fixtures_current,
            rotary_id: None,
            sources: vec![],
        }
    }
    pub fn rotary(mut self, id: String, sources: Vec<String>) -> Self {
        self.rotary_id = Some(id);
        self.sources = sources;
        self
    }
    pub(super) fn current(&self) -> bool {
        self.has_paths && self.holder_matches && self.fixtures_current
    }
}

#[derive(Debug)]
pub enum Failure {
    Calculation(String),
    Collision(String),
}

#[derive(Clone, Debug)]
pub struct Job {
    token: Ticket,
    targets: Vec<u64>,
    index: usize,
    input: Value,
    lease: Option<Lease>,
}

impl Job {
    pub fn id(&self) -> Option<u64> {
        self.targets.get(self.index).copied()
    }
    pub fn saved(&self) -> bool {
        !self.targets.is_empty()
    }
    pub fn input(&self) -> Result<&Value, Refusal> {
        if self.needs_review() {
            return Err(Refusal::Review);
        }
        Ok(&self.input)
    }
    /// The dispatched row, even when its region still waits for review.
    pub(crate) fn row(&self) -> &Value {
        &self.input
    }
    pub fn needs_review(&self) -> bool {
        self.input["needsAreaReview"] == true
    }
    pub fn progress(&self) -> (usize, usize) {
        (self.index, self.targets.len().max(1))
    }
}

impl<T> Program<T> {
    pub fn running(&self) -> Option<&Job> {
        self.job.as_ref()
    }

    /// Only the operator job that passed this program's own checks can
    /// transfer a cutter choice. The document has no representation for it.
    pub(crate) fn worker_choices(&self, job: &Job) -> Result<PlungeChoices, Refusal> {
        let current = self.running().ok_or(Refusal::Stale)?;
        if !current.token.matches(&job.token) || current.lease.is_some() {
            return Err(Refusal::Stale);
        }
        Ok(self.choices.clone())
    }
    pub fn cancel(&mut self) -> bool {
        self.staged = None;
        self.job.take().is_some()
    }

    pub(super) fn can_calculate(&self) -> Result<(), Refusal> {
        self.idle()?;
        if self.guards.external_dependency {
            return Err(Refusal::External);
        }
        if self.guards.rotation {
            return Err(Refusal::Rotation);
        }
        if self.guards.invalid_origin {
            return Err(Refusal::Review);
        }
        Ok(())
    }

    pub fn calculate(&mut self) -> Result<Job, Refusal> {
        self.can_calculate()?;
        let e = self.editor.as_mut().ok_or(Refusal::Missing)?;
        validate(&e.input)?;
        e.preview = None;
        e.collision = false;
        e.changes.calculate(&mut self.changes);
        e.input["editingDirty"] = json!(!e.input["editingId"].is_null());
        e.input["pending"] = json!(e.input["editingId"].is_null());
        self.simulation_epoch += 1;
        if e.input["needsAreaReview"] == true || self.guards.leads_pending {
            return Err(Refusal::Review);
        }
        let p = &e.input["parameters"];
        if (matches!(p["operation"].as_str(), Some("zContour" | "scallop"))
            || p["tool"] == "barrel"
            || (p["operation"] == "parallel" && p["tool"] == "form"))
            && p["zPrecleared"] != true
            && p.get("formRoughTool").is_none()
        {
            return Err(Refusal::Preclear);
        }
        let input = e.input.clone();
        self.check_location(&input["parameters"])?;
        self.choices
            .authorize(
                &input["parameters"],
                input["toolNumber"].as_u64().unwrap(),
                None,
            )
            .map_err(Refusal::Plunge)?;
        let job = Job {
            token: Ticket::issue(),
            targets: vec![],
            index: 0,
            input,
            lease: None,
        };
        self.job = Some(job.clone());
        Ok(job)
    }

    pub fn recalculate(&mut self, only: Option<u64>) -> Result<Job, Refusal> {
        self.begin(only, None)
    }

    pub fn request_recalculation(
        &mut self,
        only: Option<u64>,
        lease: Lease,
        c: Context,
    ) -> Result<Job, Refusal> {
        if c.revision != self.changes.revision
            || !lease.permits(Action::Calculate, c)
            || (lease.origin != Origin::Operator && self.assisted_busy())
        {
            return Err(Refusal::Permission);
        }
        self.begin(only, Some(lease))
    }

    fn begin(&mut self, only: Option<u64>, lease: Option<Lease>) -> Result<Job, Refusal> {
        self.can_calculate()?;
        self.allow_structure()?;
        let mut next = self.rows.clone();
        let mut targets = vec![];
        let mut choices = self.choices.clone();
        for row in &mut next {
            if only.is_some_and(|id| row.id() != id) {
                continue;
            }
            if !self.guards.model.indexed {
                effective(&mut row.input);
            }
            if lease.is_some() && row.review() {
                return Err(Refusal::Review);
            }
            if !row.review() {
                let p = row.p();
                self.check_location(p)?;
                if lease.is_some_and(|l| l.origin != Origin::Operator)
                    && drafts::plunge::Intent::for_parameters(p).is_some()
                {
                    return Err(Refusal::Permission);
                }
                choices
                    .authorize(p, row.input["toolNumber"].as_u64().unwrap(), Some(row.id()))
                    .map_err(Refusal::Plunge)?;
            }
            targets.push(row.id());
            row.invalidate("Recálculo pendente");
            row.collision = false;
        }
        let id = *targets.first().ok_or(Refusal::Missing)?;
        let index = self.index(id)?;
        let job = Job {
            token: Ticket::issue(),
            targets,
            index: 0,
            input: next[index].input.clone(),
            lease,
        };
        dependencies::invalidate(&mut next, &self.rows, &job.targets);
        // mcpCalculate keeps an isolated project draft. The operator's normal
        // recalculation, on the other hand, publishes each completed row.
        if lease.is_some() {
            self.staged = Some(next);
        } else {
            self.rows = next;
            self.choices = choices;
            self.clear_dependent_preview(&job.targets);
            self.changes.mark();
            self.simulation_epoch += 1;
        }
        self.job = Some(job.clone());
        Ok(job)
    }

    /// A fresh host context is required on every assisted completion.
    /// Obsolete responses never consume the job belonging to another generation.
    pub fn finish(
        &mut self,
        job: &Job,
        result: Result<Outcome<T>, Failure>,
        context: Option<Context>,
    ) -> Result<Option<Job>, Refusal> {
        if !self
            .job
            .as_ref()
            .is_some_and(|j| j.token.matches(&job.token))
        {
            return Err(Refusal::Stale);
        }
        if let Some(lease) = job.lease {
            let valid = context.is_some_and(|c| {
                c.revision == self.changes.revision && lease.permits(Action::Calculate, c)
            });
            if !valid {
                self.cancel();
                return Err(Refusal::Permission);
            }
            if !result.as_ref().is_ok_and(|v| v.current()) {
                self.cancel();
                return Err(Refusal::Sequence);
            }
        }
        let result = match result {
            _ if job.needs_review() => Err(Failure::Calculation(
                "Revise e confirme a região na aba Geometria.".into(),
            )),
            Ok(v) if !v.has_paths => Err(Failure::Calculation("Recalcular percurso".into())),
            other => other,
        };
        if let Some(id) = job.id() {
            let i = self.index(id)?;
            let editing = self.staged.is_none() && self.editing_id() == Some(id);
            let row = &mut self.staged.as_mut().unwrap_or(&mut self.rows)[i];
            if row.input != job.input {
                return Err(Refusal::Stale);
            }
            match result {
                Ok(value) => {
                    row.result = Some(Arc::new(value));
                    row.failure = None;
                    row.reason = None;
                    row.collision = false;
                    if editing {
                        self.editor.as_mut().unwrap().preview = row.result.clone();
                    }
                }
                Err(err) => {
                    row.collision = matches!(err, Failure::Collision(_));
                    let (Failure::Calculation(note) | Failure::Collision(note)) = err;
                    row.invalidate(&note);
                    row.failure = Some(note);
                }
            }
            if let Some(&id) = job.targets.get(job.index + 1) {
                let input = self.staged.as_ref().unwrap_or(&self.rows)[self.index(id)?]
                    .input
                    .clone();
                let next = Job {
                    token: Ticket::issue(),
                    input,
                    index: job.index + 1,
                    ..job.clone()
                };
                self.job = Some(next.clone());
                return Ok(Some(next));
            }
            if let Some(next) = self.staged.take() {
                self.rows = next;
                if let Some(id) = self.editing_id() {
                    let preview = self.rows[self.index(id)?].result.clone();
                    self.editor.as_mut().unwrap().preview = preview;
                } else {
                    self.clear_dependent_preview(&job.targets);
                }
                self.changes.mark();
                self.simulation_epoch += 1;
            }
        } else {
            let e = self.editor.as_mut().ok_or(Refusal::Stale)?;
            if e.input != job.input {
                return Err(Refusal::Stale);
            }
            e.collision = matches!(result, Err(Failure::Collision(_)));
            e.preview = result.ok().map(Arc::new);
        }
        self.job = None;
        Ok(None)
    }
}
