//! P09 / V-REC. Recovery metadata is local and versioned independently of .ofcam.
//! Neither raw bytes nor local handle descriptions confer permission to use a file.
use serde_json::{json, Number, Value};
use std::collections::HashSet;

mod autosave;
pub mod writer;
pub use autosave::{Autosave, State, Ticket};
#[cfg(not(target_arch = "wasm32"))]
pub mod desktop;

pub const LIMIT: usize = 10_000;
pub const MAX_BYTES: usize = 64 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    Data,
    Full,
    Operation,
    NotAllowed,
}

impl Error {
    pub fn name(self) -> &'static str {
        match self {
            Self::Data => "DataError",
            Self::Full => "QuotaExceededError",
            Self::Operation => "OperationError",
            Self::NotAllowed => "NotAllowedError",
        }
    }

    pub fn code(self) -> Option<&'static str> {
        (self == Self::Full).then_some("RECOVERY_INDEX_FULL")
    }
}

pub fn slot_id(value: &str) -> Result<&str, Error> {
    if !(1..=80).contains(&value.len())
        || !value
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-'))
    {
        return Err(Error::Data);
    }
    Ok(value)
}

fn normalized(name: &str) -> String {
    let name = name.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}');
    if name.is_empty() {
        return "Projeto CAM.ofcam".to_owned();
    }
    let mut remaining = 160;
    name.chars()
        .take_while(|c| {
            if c.len_utf16() > remaining {
                return false;
            }
            remaining -= c.len_utf16();
            true
        })
        .map(|c| {
            if c < ' ' || "\\/:*?\"<>|".contains(c) {
                '-'
            } else {
                c
            }
        })
        .collect()
}

fn timestamp(value: &Value) -> Result<Number, Error> {
    let saved_at = value.as_number().ok_or(Error::Data)?;
    if !saved_at.as_f64().is_some_and(|t| t.is_finite() && t >= 0.) {
        return Err(Error::Data);
    }
    Ok(saved_at.clone())
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Metadata {
    pub slot_id: String,
    pub name: String,
    pub saved_at: Number,
}

impl Metadata {
    pub fn value(&self) -> Value {
        json!({"slotId": self.slot_id, "name": self.name, "savedAt": self.saved_at})
    }

    fn time(&self) -> f64 {
        // Only validated numbers enter the private index.
        self.saved_at.as_f64().expect("finite timestamp")
    }
}

/// Keep the project opaque until the domain reopens it. A record can contain pre-tabs data.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Snapshot {
    pub raw: String,
    pub name: String,
    pub slot_id: Option<String>,
    pub saved_at: Number,
}

impl Snapshot {
    pub fn new(slot: Option<&str>, name: &str, raw: String, saved_at: u64) -> Result<Self, Error> {
        let record = Self {
            raw,
            name: normalized(name),
            slot_id: slot.map(str::to_owned),
            saved_at: saved_at.into(),
        };
        record.validate()?;
        Ok(record)
    }

    pub fn parse(mut value: Value, now: u64) -> Result<Self, Error> {
        let slot = value
            .get("slotId")
            .map(|s| {
                s.as_str()
                    .ok_or(Error::Data)
                    .and_then(slot_id)
                    .map(str::to_owned)
            })
            .transpose()?;
        let saved_at = if value["savedAt"].is_null() {
            now.into()
        } else {
            timestamp(&value["savedAt"])?
        };
        let name = normalized(value["name"].as_str().unwrap_or(""));
        let Some(Value::String(raw)) = value.as_object_mut().and_then(|v| v.shift_remove("raw"))
        else {
            return Err(Error::Data);
        };
        let record = Self {
            raw,
            name,
            slot_id: slot,
            saved_at,
        };
        record.validate()?;
        Ok(record)
    }

    fn validate(&self) -> Result<(), Error> {
        self.slot_id.as_deref().map(slot_id).transpose()?;
        if !(1..=MAX_BYTES).contains(&self.raw.len()) || self.name.encode_utf16().count() > 160 {
            return Err(Error::Data);
        }
        timestamp(&Value::Number(self.saved_at.clone()))?;
        Ok(())
    }

    pub fn slot(&self) -> &str {
        self.slot_id.as_deref().unwrap_or("legacy")
    }

    pub fn value(&self) -> Value {
        let mut value = json!({
            "raw": self.raw, "name": self.name, "savedAt": self.saved_at,
            "projectHandle": null, "sourceHandle": null
        });
        if let Some(id) = &self.slot_id {
            value["slotId"] = json!(id);
        }
        value
    }

    fn metadata(&self) -> Metadata {
        Metadata {
            slot_id: self.slot().to_owned(),
            name: self.name.clone(),
            saved_at: self.saved_at.clone(),
        }
    }
}

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Index {
    latest: Option<String>,
    slots: Vec<Metadata>,
}

impl Index {
    /// Read pre-tabs data in place. Do not write an index just for opening.
    pub fn legacy(record: Option<&Snapshot>) -> Self {
        match record {
            Some(record) => Self {
                latest: Some("legacy".to_owned()),
                slots: vec![Metadata {
                    slot_id: "legacy".to_owned(),
                    ..record.metadata()
                }],
            },
            None => Self::default(),
        }
    }

    /// Web normalizes names on index read. Desktop retains old labels verbatim.
    pub fn parse(input: &Value, web: bool) -> Result<Self, Error> {
        let slots = input["slots"].as_array().ok_or(Error::Data)?;
        if input["version"].as_f64() != Some(1.) || slots.len() > LIMIT + 1 {
            return Err(Error::Data);
        }
        let mut seen = HashSet::new();
        let mut result = Vec::with_capacity(slots.len());
        for item in slots {
            let id = slot_id(item["slotId"].as_str().ok_or(Error::Data)?)?;
            if !seen.insert(id) {
                return Err(Error::Data);
            }
            let name = item["name"].as_str().ok_or(Error::Data)?;
            result.push(Metadata {
                slot_id: id.to_owned(),
                name: if web {
                    normalized(name)
                } else {
                    name.to_owned()
                },
                saved_at: timestamp(&item["savedAt"])?,
            });
        }
        let latest = match input.get("latest") {
            Some(Value::Null) if slots.len() <= LIMIT => None,
            Some(Value::String(id)) if seen.contains(id.as_str()) => Some(id.clone()),
            _ => return Err(Error::Data),
        };
        Ok(Self {
            latest,
            slots: result,
        })
    }

    pub fn value(&self) -> Value {
        json!({"version":1, "latest": self.latest, "slots": self.slots.iter().map(Metadata::value).collect::<Vec<_>>()})
    }

    pub fn select<'a>(&'a self, requested: Option<&'a str>) -> Result<Option<&'a str>, Error> {
        requested
            .map(slot_id)
            .transpose()
            .map(|slot| slot.or(self.latest.as_deref()))
    }

    pub fn list(mut self) -> Vec<Metadata> {
        self.slots
            .sort_by(|a, b| b.time().partial_cmp(&a.time()).expect("finite timestamps"));
        self.slots
    }

    pub fn replace(mut self, record: &Snapshot) -> Result<Self, Error> {
        record.validate()?;
        self.slots.retain(|v| v.slot_id != record.slot());
        if self.slots.len() >= LIMIT {
            return Err(Error::Full);
        }
        self.latest = Some(record.slot().to_owned());
        self.slots.push(record.metadata());
        Ok(self)
    }

    pub fn remove(mut self, requested: Option<&str>) -> Result<Self, Error> {
        if self.slots.len() > LIMIT && requested.is_none() {
            return Err(Error::Full);
        }
        let target = self.select(requested)?.map(str::to_owned);
        self.slots.retain(|v| Some(&v.slot_id) != target.as_ref());
        if self.slots.len() > LIMIT {
            return Err(Error::Full);
        }
        if self.latest == target {
            // Stable ordering. On equal timestamps take the first remaining slot.
            self.latest = self
                .slots
                .iter()
                .rev()
                .max_by(|a, b| a.time().partial_cmp(&b.time()).expect("finite timestamps"))
                .map(|v| v.slot_id.clone());
        }
        Ok(self)
    }
}
