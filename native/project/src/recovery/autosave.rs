//! Host drives time and the serialized write, including explicit flushes.
//! A new generation cannot overlap a previous write or accept its receipt.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum State {
    #[default]
    Idle,
    Pending,
    Saving,
    Saved,
    Error,
    Stopped,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Ticket {
    generation: u64,
    revision: u64,
    request: u64,
}

impl Ticket {
    pub fn revision(self) -> u64 {
        self.revision
    }
}

#[derive(Default)]
pub struct Autosave {
    state: State,
    revision: u64,
    saved: u64,
    generation: u64,
    request: u64,
    active: Option<Ticket>,
    first: Option<u64>,
    last: Option<u64>,
    saved_at: Option<u64>,
}

impl Autosave {
    pub fn state(&self) -> State {
        self.state
    }

    pub fn saved_revision(&self) -> u64 {
        self.saved
    }

    pub fn last_saved_at(&self) -> Option<u64> {
        self.saved_at
    }

    pub fn pending(&self) -> bool {
        self.revision > self.saved
    }

    pub fn busy(&self) -> bool {
        self.active.is_some()
    }

    pub fn mark_dirty(&mut self, now: u64) -> u64 {
        self.revision += 1;
        self.first.get_or_insert(now);
        self.last = Some(now);
        if self.state != State::Stopped {
            self.state = if self.busy() {
                State::Saving
            } else {
                State::Pending
            };
        }
        self.revision
    }

    pub fn due(&self) -> Option<u64> {
        if self.busy() || !self.pending() || self.state != State::Pending {
            return None;
        }
        Some(
            self.last?
                .saturating_add(4_000)
                .min(self.first?.saturating_add(30_000)),
        )
    }

    /// The host waits for an active ticket before asking again for an explicit flush.
    pub fn begin(&mut self, now: u64, flush: bool) -> Option<Ticket> {
        if self.busy()
            || !self.pending()
            || self.state == State::Stopped
            || (!flush && self.due()? > now)
        {
            return None;
        }
        self.request += 1;
        let token = Ticket {
            generation: self.generation,
            revision: self.revision,
            request: self.request,
        };
        self.active = Some(token);
        self.state = State::Saving;
        Some(token)
    }

    pub fn current(&self, token: Ticket) -> bool {
        self.active == Some(token)
            && self.generation == token.generation
            && self.state != State::Stopped
    }

    pub fn finish(&mut self, token: Ticket, now: u64, success: bool) -> bool {
        if self.active != Some(token) {
            return false;
        }
        let valid = self.current(token);
        self.active = None;
        if !valid {
            if self.state != State::Stopped && self.pending() {
                self.state = State::Pending;
            }
            return false;
        }
        if !success {
            self.state = State::Error;
            return false;
        }
        self.saved = token.revision;
        self.saved_at = Some(now);
        if self.pending() {
            self.state = State::Pending;
        } else {
            self.first = None;
            self.last = None;
            self.state = State::Saved;
        }
        true
    }

    pub fn reset(&mut self) {
        *self = Self {
            generation: self.generation + 1,
            active: self.active,
            ..Self::default()
        };
    }

    pub fn stop(&mut self) {
        self.generation += 1;
        self.state = State::Stopped;
    }
}
