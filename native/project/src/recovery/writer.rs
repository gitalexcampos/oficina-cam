//! Serialized project-writer.js and writeProjectHandle. Browser handles and desktop
//! capabilities stay with the host, indexed by the issued request ID. No handle
//! from a document grants permission. Every linked write must query again.
use super::{Error, Snapshot};
use std::collections::VecDeque;

fn trimmed(name: &str) -> &str {
    name.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}

fn stem<'a>(name: &'a str, suffix: &str) -> &'a str {
    let Some(pos) = name.len().checked_sub(suffix.len()) else {
        return name;
    };
    if name
        .get(pos..)
        .is_some_and(|s| s.eq_ignore_ascii_case(suffix))
    {
        &name[..pos]
    } else {
        name
    }
}

fn limit(name: &str, max: usize) -> &str {
    let mut n = 0;
    for (i, c) in name.char_indices() {
        n += c.len_utf16();
        if n > max {
            return &name[..i];
        }
    }
    name
}

pub fn file_title(name: &str, fallback: &str) -> String {
    let leaf = trimmed(name.rsplit(['/', '\\']).next().unwrap_or(""));
    let title = stem(leaf, ".ofcam");
    let title = trimmed(if title == leaf {
        stem(leaf, ".json")
    } else {
        title
    });
    limit(if title.is_empty() { fallback } else { title }, 120).to_owned()
}

pub fn suggested_filename(name: &str) -> String {
    let normalized = stem(trimmed(name), ".ofcam")
        .chars()
        .map(|c| {
            if c < ' ' || "\\/:*?\"<>|".contains(c) {
                '-'
            } else {
                c
            }
        })
        .collect::<String>();
    let title = limit(normalized.trim_end_matches(['.', ' ']), 154);
    format!(
        "{}.ofcam",
        if title.is_empty() {
            "Projeto CAM"
        } else {
            title
        }
    )
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Permission {
    Granted,
    Prompt,
    Denied,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Access {
    Allow,
    Ask,
    ReadOnly,
}

/// Explicit Open may ask once before reading. Failure to obtain edit access
/// leaves the document readable. Background queries never ask for permission.
pub fn access(permission: Permission, interactive: bool) -> Access {
    match permission {
        Permission::Granted => Access::Allow,
        Permission::Prompt if interactive => Access::Ask,
        _ => Access::ReadOnly,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Step {
    Query,
    Request,
    Create,
    Write,
    Close,
    Abort,
    Recover,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Reply {
    Permission(Permission),
    Applied,
    Failed(String),
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Outcome {
    pub file_saved: bool,
    pub recovery_saved: bool,
    pub file_error: Option<String>,
    pub recovery_error: Option<String>,
    pub notify: bool,
}

impl Outcome {
    pub fn failure(&self) -> Option<&str> {
        if self.file_saved || self.recovery_saved {
            None
        } else {
            self.file_error
                .as_deref()
                .or(self.recovery_error.as_deref())
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Effect {
    // The host binds each request to its own project, fallback and source handles.
    // Recover uses the destination only after a successful close.
    Run {
        id: u32,
        step: Step,
        use_destination: bool,
    },
    Finished {
        id: u32,
        outcome: Outcome,
    },
    Stale {
        id: u32,
    },
}

struct Job {
    id: u32,
    interactive: bool,
    linked: bool,
    record: Snapshot,
    fallback: Option<(String, String)>,
    outcome: Outcome,
    next: Option<Step>,
    started: bool,
}

#[derive(Default)]
pub struct Writer {
    serial: u32,
    queue: VecDeque<Job>,
    waiting: Option<(u32, Step)>,
}

impl Writer {
    /// The optional tuple holds the old (name, raw) only until this Save As ends.
    pub fn enqueue(
        &mut self,
        record: Snapshot,
        linked: bool,
        interactive: bool,
        fallback: Option<(String, String)>,
    ) -> Result<u32, Error> {
        record.validate()?;
        if let Some((_, raw)) = &fallback {
            if !(1..=super::MAX_BYTES).contains(&raw.len()) {
                return Err(Error::Data);
            }
        }
        self.serial = self.serial.checked_add(1).ok_or(Error::Operation)?;
        self.queue.push_back(Job {
            id: self.serial,
            interactive,
            linked,
            record,
            fallback,
            started: false,
            outcome: Outcome::default(),
            next: Some(if linked { Step::Query } else { Step::Recover }),
        });
        Ok(self.serial)
    }

    pub fn head(&self) -> Option<u32> {
        self.queue.front().map(|job| job.id)
    }

    pub fn record(&self, id: u32) -> Option<&Snapshot> {
        self.queue
            .front()
            .filter(|job| job.id == id)
            .map(|job| &job.record)
    }

    /// Check the live generation before dispatch, before recovery and before
    /// notification. An accepted file commit cannot be undone by a tab switch.
    pub fn poll(&mut self, current: bool) -> Option<Effect> {
        if self.waiting.is_some() {
            return None;
        }
        let job = self.queue.front_mut()?;
        let id = job.id;
        if !current && !job.started {
            self.queue.pop_front();
            return Some(Effect::Stale { id });
        }
        job.started = true;
        if let Some(step) = job.next {
            if step != Step::Recover || current {
                if step == Step::Recover && job.linked && !job.outcome.file_saved {
                    if let Some((name, raw)) = job.fallback.take() {
                        job.record.name = super::normalized(&name);
                        job.record.raw = raw;
                    }
                }
                self.waiting = Some((id, step));
                return Some(Effect::Run {
                    id,
                    step,
                    use_destination: job.outcome.file_saved,
                });
            }
        }
        let mut outcome = self.queue.pop_front()?.outcome;
        outcome.notify = current && outcome.recovery_saved;
        Some(Effect::Finished { id, outcome })
    }

    pub fn reply(&mut self, id: u32, step: Step, reply: Reply) -> Result<(), Error> {
        if self.waiting != Some((id, step)) {
            return Err(Error::Operation);
        }
        let job = self.queue.front_mut().ok_or(Error::Operation)?;
        let outcome = &mut job.outcome;
        job.next = match (step, reply) {
            (Step::Query | Step::Request, Reply::Permission(permission)) => {
                match access(permission, job.interactive && step == Step::Query) {
                    Access::Allow => Some(Step::Create),
                    Access::Ask => Some(Step::Request),
                    Access::ReadOnly => {
                        outcome.file_error = Some("NotAllowedError".to_owned());
                        Some(Step::Recover)
                    }
                }
            }
            (Step::Create, Reply::Applied) => Some(Step::Write),
            (Step::Write, Reply::Applied) => Some(Step::Close),
            (Step::Close, Reply::Applied) => {
                outcome.file_saved = true;
                Some(Step::Recover)
            }
            (Step::Abort, Reply::Applied | Reply::Failed(_)) => Some(Step::Recover),
            (Step::Recover, Reply::Applied) => {
                outcome.recovery_saved = true;
                None
            }
            (Step::Recover, Reply::Failed(error)) => {
                outcome.recovery_error = Some(error);
                None
            }
            (_, Reply::Failed(error)) => {
                outcome.file_error = Some(error);
                Some(if matches!(step, Step::Write | Step::Close) {
                    Step::Abort
                } else {
                    Step::Recover
                })
            }
            _ => return Err(Error::Operation),
        };
        self.waiting = None;
        Ok(())
    }
}

/// Keys from savedProjectMessage. The shared UI supplies its catalog and the
/// locale-formatted host time. Never announce a save when both channels failed.
pub const STATUS_KEYS: [&str; 6] = [
    "Salvo automaticamente no arquivo",
    "Projeto salvo no arquivo",
    "cópia no navegador indisponível.",
    "Recuperação salva neste navegador",
    "O arquivo não foi atualizado. Clique em Salvar projeto para tentar novamente.",
    "O arquivo baixado só é atualizado ao clicar em Salvar projeto.",
];

impl Outcome {
    pub fn message(
        &self,
        automatic: bool,
        time: &str,
        translate: impl Fn(&'static str) -> &'static str,
    ) -> Option<String> {
        let [automatic_title, manual_title, missing, local, retry, download] = STATUS_KEYS;
        if self.file_saved {
            let title = translate(if automatic {
                automatic_title
            } else {
                manual_title
            });
            let mut text = format!("{title} · {time}");
            if self.recovery_error.is_some() {
                text.push_str(" · ");
                text.push_str(translate(missing));
            }
            return Some(text);
        }
        if self.recovery_saved {
            let instruction = translate(if self.file_error.is_some() {
                retry
            } else {
                download
            });
            return Some(format!("{} · {time}. {instruction}", translate(local)));
        }
        None
    }
}
