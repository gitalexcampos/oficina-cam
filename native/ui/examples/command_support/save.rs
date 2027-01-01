//! Inspector of one frozen fileless session. No mutable editor exists after
//! addition here. The real port must use the revision and session of the tab.
use egui::{Context, Ui};
use oficina_project_probe::{
    portable::{Recovered, Requested, Revision},
    Confirmed,
};
use oficina_ui::project_save;

#[derive(Default)]
enum Step {
    #[default]
    Hidden,
    Closed,
    Idle,
    Prompt,
    Cancelled,
    Requested(Requested),
    Recovered(Recovered),
    Aborted,
    Failed,
}

#[derive(Default)]
pub struct SaveFlow {
    revision: Option<Revision>,
    document: Option<Confirmed>,
    archive: Option<oficina_project_probe::document::Document>,
    ctx: Option<Context>,
    step: Step,
    focused: bool,
    pub view: [f32; 4],
}

const FIRST: Revision = Revision {
    session: 1,
    version: 1,
};

impl SaveFlow {
    #[cfg(feature = "client")]
    pub fn prompt(&mut self, ctx: &Context, doc: Confirmed, revision: Revision) {
        if !self.busy() && !matches!(self.step, Step::Prompt) {
            self.archive = None;
            self.revision = Some(revision);
            self.document = Some(doc);
            self.ctx = Some(ctx.clone());
            self.set(Step::Prompt);
        }
    }
    #[cfg(feature = "client")]
    pub fn archive(
        &mut self,
        ctx: &Context,
        doc: oficina_project_probe::document::Document,
        revision: Revision,
    ) {
        if !self.busy() && !matches!(self.step, Step::Prompt) {
            self.revision = Some(revision);
            self.document = None;
            self.archive = Some(doc);
            self.ctx = Some(ctx.clone());
            self.set(Step::Prompt);
        }
    }
    pub fn panel_open(&self) -> bool {
        !matches!(self.step, Step::Hidden | Step::Closed)
    }
    pub fn phase(&self) -> &'static str {
        match self.step {
            Step::Hidden => "hidden",
            Step::Closed => "closed",
            Step::Idle => "idle",
            Step::Prompt => "prompt",
            Step::Cancelled => "cancelled",
            Step::Requested(_) => "requested",
            Step::Recovered(_) => "recovered",
            Step::Aborted => "aborted",
            Step::Failed => "failed",
        }
    }
    pub fn enabled(&self) -> bool {
        matches!(self.step, Step::Idle | Step::Cancelled | Step::Aborted)
    }
    pub fn busy(&self) -> bool {
        matches!(self.step, Step::Requested(_))
    }
    pub fn notice(&self) -> &'static str {
        match self.step {
            // B13: on AbortError main leaves this message unchanged even
            // after the writer is idle. No receipt or retry is inferred.
            Step::Requested(_) | Step::Aborted => "Salvando projeto…",
            _ => "Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.",
        }
    }
    fn set(&mut self, step: Step) {
        self.step = step;
        if let Some(ctx) = &self.ctx {
            ctx.request_repaint();
        }
    }
    pub fn ui(&mut self, ui: &mut Ui, tablet: bool, confirmed: Option<Confirmed>) {
        if let Some(record) = confirmed {
            self.document = Some(record);
            self.ctx = Some(ui.ctx().clone());
            self.set(if tablet { Step::Closed } else { Step::Idle });
        }
        if matches!(self.step, Step::Hidden) {
            return;
        }
        if matches!(self.step, Step::Closed) {
            let r = project_save::project_tab(ui, "Projeto");
            if r.clicked() {
                r.surrender_focus();
                self.set(Step::Idle);
            }
            return;
        }
        if tablet {
            project_save::project_panel(ui, "Projeto");
            if matches!(self.step, Step::Idle | Step::Cancelled) {
                let r = project_save::collapse(ui, "Recolher painel");
                if r.clicked() {
                    r.surrender_focus();
                    self.focused = false;
                    self.set(Step::Closed);
                    return;
                }
            }
        }
        // Stop at the first receipt. The second save, status of the timer and
        // permissioned destinations have a different contract and are not exposed.
        if matches!(self.step, Step::Recovered(_) | Step::Failed) {
            self.focused = false;
            return;
        }
        project_save::fileless_status(ui, tablet, self.notice());
        let r = project_save::button(ui, tablet, "Salvar projeto");
        if r.clicked() && self.enabled() {
            self.set(Step::Prompt);
        }
        if self.busy() || matches!(self.step, Step::Aborted) {
            r.surrender_focus();
        }
        self.focused = r.has_focus();
    }
    pub fn focused(&self) -> bool {
        self.focused
    }
    pub fn suggested(&self) -> Option<&str> {
        self.archive
            .as_ref()
            .map(|d| d.title())
            .or_else(|| self.document.as_ref().map(Confirmed::prompt_default))
    }
    pub fn answer<E>(
        &mut self,
        entered: Option<&str>,
        request: impl FnOnce(&str, &[u8]) -> Result<(), E>,
    ) {
        if !matches!(self.step, Step::Prompt) {
            return;
        }
        let at = self.revision.unwrap_or(FIRST);
        let copy = if let Some(d) = self.archive.as_ref() {
            oficina_project_probe::portable::Prepared::document(d, at, entered)
        } else if let Some(doc) = self.document.as_ref() {
            doc.prepare_copy(at, entered)
        } else {
            return;
        };
        let next = match copy {
            Ok(None) => Step::Cancelled,
            Ok(Some(copy)) => match copy.request(self.revision.unwrap_or(FIRST).session, request) {
                Ok(req) => Step::Requested(req),
                Err(_) => Step::Failed,
            },
            Err(_) => Step::Failed,
        };
        self.set(next);
    }
    pub fn record(&self) -> Option<(&str, &[u8])> {
        if let Step::Requested(ref req) = self.step {
            req.recovery_record(self.revision.unwrap_or(FIRST).session)
        } else {
            None
        }
    }
    #[cfg(target_arch = "wasm32")]
    pub fn aborted(&mut self) {
        self.finish(false, Step::Aborted);
    }
    pub fn recovered(&mut self, success: bool) {
        self.finish(success, Step::Failed);
    }
    fn finish(&mut self, success: bool, failure: Step) {
        if !matches!(self.step, Step::Requested(_)) {
            return;
        }
        let Step::Requested(req) = std::mem::replace(&mut self.step, Step::Failed) else {
            return;
        };
        let next = match req.finish(
            self.revision.unwrap_or(FIRST),
            success.then_some(()).ok_or(()),
        ) {
            Ok(receipt) => Step::Recovered(receipt),
            Err(_) => failure,
        };
        self.set(next);
    }
    pub fn receipt(&self) -> Option<&Recovered> {
        if let Step::Recovered(ref receipt) = self.step {
            Some(receipt)
        } else {
            None
        }
    }
    pub fn bytes(&self) -> Option<Vec<u8>> {
        if let Some(doc) = &self.archive {
            if let Some(done) = self.receipt().filter(|r| r.title != doc.title()) {
                return Some(doc.renamed(&done.title).ok()?.bytes().to_owned());
            }
            return Some(doc.bytes().to_owned());
        }
        let doc = self.document.as_ref()?;
        if let Some(done) = self.receipt() {
            doc.named_copy(&done.title).ok()
        } else {
            doc.bytes().ok()
        }
    }
}
