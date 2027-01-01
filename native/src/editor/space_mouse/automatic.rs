//! Startup preference and bounded retries, src/ui/spacemouse-auto.js.
//! Request represents an asynchronous decision. Only the platform can query
//! browser state. A pending decision belongs to one editor and one epoch.
use super::session::{Callback, Effect, Failure, Focus, Id, Preflight, Session, Status};

pub const KEY: &str = "oficina-cam.spacemouse-auto.v1";
pub const RETRY_MS: u32 = 1000;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Permission {
    Granted,
    Prompt,
    Denied,
    Unsupported,
}

#[derive(Debug)]
pub enum Action {
    Driver(Effect),
    Preference(bool),
    Inspect(Id),
    Deferred(Id),
    Schedule(Id),
    Cancel(Id),
}

pub struct Controller {
    session: Session,
    enabled: bool,
    started: bool,
    desktop: bool,
    disposed: bool,
    manual: bool,
    granted: bool,
    permission: Option<Permission>,
    pending: Option<Id>,
    stale: bool,
    retry: Option<Id>,
    actions: Vec<Action>,
}
impl Controller {
    pub fn new(session: Session, desktop: bool, stored: Option<&str>) -> Self {
        Self {
            session,
            enabled: stored != Some("false"),
            desktop,
            started: false,
            disposed: false,
            manual: false,
            granted: false,
            permission: None,
            pending: None,
            stale: false,
            retry: None,
            actions: Vec::new(),
        }
    }

    pub fn status(&self) -> Status {
        self.session.status()
    }
    pub fn enabled(&self) -> bool {
        self.enabled
    }
    pub fn manual(&self) -> bool {
        self.manual
    }
    pub fn gate(&self, id: &Id) -> Focus {
        self.session.gate(id)
    }
    pub fn actions(&mut self) -> Vec<Action> {
        std::mem::take(&mut self.actions)
    }
    fn collect(&mut self) {
        self.actions
            .extend(self.session.effects().into_iter().map(Action::Driver));
    }

    pub fn start(&mut self, ready: bool) {
        if !self.started && !self.disposed {
            self.started = true;
            self.automatic(ready);
        }
    }
    pub fn automatic(&mut self, ready: bool) {
        if self.disposed
            || !self.started
            || !self.enabled
            || !ready
            || self.status().busy()
            || self.pending.is_some()
        {
            return;
        }
        let id = Id::issue();
        self.pending = Some(id.clone());
        self.stale = false;
        let action = if self.desktop || self.granted || self.permission.is_some() {
            Action::Deferred(id)
        } else {
            Action::Inspect(id)
        };
        self.actions.push(action);
    }
    /// Complete the browser check or the desktop microtask. The host supplies
    /// current frame data for the separate preflight before a transport request.
    pub fn resolve(&mut self, id: &Id, answer: Option<Permission>, frame: Preflight<'_>) {
        if self.disposed || !self.pending.as_ref().is_some_and(|p| p.matches(id)) {
            return;
        }
        self.pending = None;
        if let Some(value) = answer {
            if value != Permission::Unsupported {
                self.permission = Some(value);
            }
        }
        if !self.enabled {
            return;
        }
        if !(self.desktop || self.granted || self.permission == Some(Permission::Granted)) {
            self.manual = true;
        } else if !self.stale {
            self.connect(frame);
        }
    }
    pub fn permission_changed(&mut self, value: Permission, ready: bool) {
        if self.permission.is_some() && !self.disposed {
            self.permission = Some(value);
            if value == Permission::Granted {
                self.automatic(ready);
            }
        }
    }
    fn cancel_retry(&mut self) {
        if let Some(id) = self.retry.take() {
            self.actions.push(Action::Cancel(id));
        }
    }
    pub fn retry(&mut self, id: &Id, ready: bool) {
        if self.retry.as_ref().is_some_and(|active| active.matches(id)) {
            self.retry = None;
            self.automatic(ready);
        }
    }
    pub fn set_enabled(&mut self, enabled: bool, ready: bool) {
        if self.disposed {
            return;
        }
        self.enabled = enabled;
        self.stale = true;
        self.manual = false;
        self.actions.push(Action::Preference(enabled));
        if !enabled {
            self.cancel_retry();
            if self.status() == Status::Connecting {
                self.session.disconnect();
                self.collect();
            }
        } else {
            self.automatic(ready);
        }
    }
    pub fn disconnect(&mut self) {
        if self.disposed {
            return;
        }
        self.set_enabled(false, false);
        self.granted = false;
        self.session.disconnect();
        self.collect();
    }
    pub fn connect(&mut self, frame: Preflight<'_>) {
        if self.disposed {
            return;
        }
        self.session.connect(frame);
        self.collect();
        self.notify();
    }
    fn notify(&mut self) {
        if self.status().connected() {
            self.granted = true;
        }
        if matches!(self.status(), Status::Error(_)) && self.granted {
            self.granted = false;
            if !self.disposed && self.enabled && self.retry.is_none() {
                let id = Id::issue();
                self.retry = Some(id.clone());
                self.actions.push(Action::Schedule(id));
            }
        }
    }
    pub fn callback(&mut self, id: &Id, event: Callback) {
        let current = self.gate(id).current;
        self.session.callback(id, event);
        self.collect();
        if current && matches!(event, Callback::Created | Callback::Failed(_)) {
            self.notify();
        }
    }
    pub fn timeout(&mut self, id: &Id) {
        if self.status() == Status::Connecting {
            self.callback(id, Callback::Failed(Failure::Timeout));
        }
    }
    pub fn refresh(&mut self, context: Focus, focused: Option<bool>) {
        if self.disposed {
            return;
        }
        self.session.refresh(context, focused);
        self.collect();
    }
    pub fn destroy(&mut self) {
        if self.disposed {
            return;
        }
        self.disposed = true;
        self.pending = None;
        self.cancel_retry();
        self.session.destroy();
        self.collect();
    }
}
