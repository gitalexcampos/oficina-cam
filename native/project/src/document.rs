//! .ofcam archival input. A Document can be inspected and copied, never run.
//! Opening preserves the original byte stream, including legacy spelling.
//! A mutable action builds and verifies a replacement before publishing it.
mod fields;
mod geometry;
mod inputs;
pub(crate) use inputs::{machine, origin};
pub mod open;
mod profile;
pub(crate) mod rings;
mod rotary;
pub mod settings;
mod version;
use crate::{configurations, drafts::Shelf};
use serde_json::{json, Value};
use std::collections::HashSet;

pub const MAX_BYTES: usize = 64 * 1024 * 1024;
const SAFE: u64 = (1 << 53) - 1;
const ASSISTED: &str = "oficina-cam-assisted-v2";
const NORMAL: &str = "oficina-cam-project";
#[derive(Debug, Clone, Copy, Eq, PartialEq)]
pub enum Error {
    Size,
    Json,
    Invalid,
    Version,
    Geometry,
    Configuration,
    Draft,
    Authority,
    Stale,
    Busy,
    Cancelled,
}
type Result<T> = std::result::Result<T, Error>;
fn check(ok: bool) -> Result<()> {
    if ok {
        Ok(())
    } else {
        Err(Error::Invalid)
    }
}
fn number(v: &Value, min: f64, max: f64) -> Result<f64> {
    v.as_f64()
        .filter(|n| (min..=max).contains(n))
        .ok_or(Error::Invalid)
}
fn integer(v: &Value, min: u64, max: u64) -> Result<u64> {
    v.as_u64()
        .filter(|n| (min..=max).contains(n))
        .ok_or(Error::Invalid)
}
fn list(v: &Value, max: usize) -> Result<&Vec<Value>> {
    v.as_array()
        .filter(|a| a.len() <= max)
        .ok_or(Error::Invalid)
}
fn vector(v: &Value, n: usize, min: f64, max: f64) -> Result<()> {
    let items = list(v, n)?;
    check(items.len() == n)?;
    for x in items {
        number(x, min, max)?;
    }
    Ok(())
}
fn text(v: &Value, max: usize, empty: bool) -> Result<&str> {
    let s = v.as_str().ok_or(Error::Invalid)?;
    check(
        s.encode_utf16().count() <= max
            && (empty || !s.trim().is_empty())
            && !s
                .chars()
                .any(|c| c < ' ' && !matches!(c, '\n' | '\r' | '\t')),
    )?;
    Ok(s)
}
fn id(v: &Value) -> bool {
    v.as_str().is_some_and(|s| {
        !s.is_empty()
            && s.len() <= 80
            && s.bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    })
}
fn hex(s: &str, n: usize) -> bool {
    s.len() == n
        && s.bytes()
            .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}
fn authority(v: &Value) -> Result<()> {
    match v {
        Value::Array(a) => {
            for x in a {
                authority(x)?;
            }
        }
        Value::Object(o) => {
            for (key, x) in o {
                if matches!(
                    key.as_str(),
                    "result"
                        | "trajectory"
                        | "flatDrillAuthorized"
                        | "verticalProfileAuthorized"
                        | "grant"
                        | "grants"
                        | "fileHandle"
                        | "projectHandle"
                        | "sourceHandle"
                        | "accessToken"
                        | "permission"
                        | "authorization"
                        | "token"
                        | "assistedReview"
                        | "machineHolderFingerprint"
                        | "gcode"
                        | "toolpaths"
                        | "__proto__"
                ) {
                    return Err(Error::Authority);
                }
                authority(x)?;
            }
        }
        _ => {}
    }
    Ok(())
}
fn job(d: &Value, v: u64) -> Result<()> {
    authority(d)?;
    for row in std::iter::once(d)
        .chain(std::iter::once(&d["draft"]))
        .chain(d["drafts"].as_array().into_iter().flatten())
        .chain(d["operations"].as_array().into_iter().flatten())
    {
        if row.get("paths").is_some() || row["parameters"].get("paths").is_some() {
            return Err(Error::Authority);
        }
    }
    inputs::setup(d, v)
}

#[derive(Debug)]
pub struct Document {
    bytes: Vec<u8>,
    envelope: Value,
    rows: Vec<Value>,
}

impl Document {
    pub fn read(raw: &[u8], external_transfer: bool) -> Result<Self> {
        if raw.len() > MAX_BYTES {
            return Err(Error::Size);
        }
        let mut d: Value =
            serde_json::from_slice(raw.strip_prefix(&[239, 187, 191]).unwrap_or(raw))
                .map_err(|_| Error::Json)?;
        // Strip non-portable machine-local source fields before exposing a
        // project or a recovery record. Never hydrate paths or credentials.
        let sanitized = strip_private(&mut d);
        let mut v = integer(&d["version"], 1, 54).map_err(|_| Error::Version)?;
        if d["format"] != NORMAL && d["format"] != ASSISTED {
            return Err(Error::Version);
        }
        if external_transfer
            && (v == 54
                || d.get("postProfile").is_some()
                || d["postProcessor"]
                    .as_str()
                    .is_some_and(|s| s.starts_with("custom-")))
        {
            return Err(Error::Authority);
        }
        let wrapped = v == 54;
        if wrapped {
            v = integer(&d["draftBaseVersion"], 1, 53).map_err(|_| Error::Version)?;
        }
        if let Some(units) = d.get("units") {
            check(
                matches!(units["display"].as_str(), Some("mm" | "in"))
                    && matches!(units["output"].as_str(), Some("mm" | "in" | "project")),
            )?;
        }
        if let Some(n) = d.get("name") {
            text(n, 120, false)?;
        }
        check(
            d.get("externalOperation").is_none()
                && (v == 48) == d.get("configurationVersion").is_some(),
        )?;
        let mut rows = vec![];
        if matches!(v, 34..=37 | 48) {
            authority(&d)?;
            rows =
                configurations::unpack(&d, external_transfer).map_err(|_| Error::Configuration)?;
            let mut profiles = std::collections::HashMap::new();
            for row in &rows {
                let state = &row["state"];
                job(state, integer(&state["version"], 1, 53)?)?;
                if let Some(p) = state.get("postProfile") {
                    check(
                        profiles
                            .insert(p["id"].as_str().ok_or(Error::Invalid)?, p)
                            .is_none_or(|old| old == p),
                    )?;
                }
            }
        } else {
            for k in [
                "configurations",
                "activeConfigurationId",
                "configurationAssets",
            ] {
                check(d.get(k).is_none())?;
            }
            if wrapped != d["drafts"].as_array().is_some_and(|a| !a.is_empty()) {
                return Err(Error::Draft);
            }
            job(&d, v)?;
        }
        Ok(Self {
            bytes: if sanitized {
                configurations::text(&d)
                    .map_err(|_| Error::Size)?
                    .into_bytes()
            } else {
                raw.to_vec()
            },
            envelope: d,
            rows,
        })
    }
    pub fn title(&self) -> &str {
        self.envelope["name"].as_str().unwrap_or("Projeto CAM")
    }
    pub fn bytes(&self) -> &[u8] {
        &self.bytes
    }
    pub fn version(&self) -> u64 {
        self.envelope["version"].as_u64().unwrap()
    }
    pub fn assisted(&self) -> bool {
        self.envelope["format"] == ASSISTED
    }
    pub fn setups(&self) -> &[Value] {
        &self.rows
    }
    pub fn configure(&self, cmd: configurations::Command<'_>) -> Result<Self> {
        let mut d = self.envelope.clone();
        let id = d["activeConfigurationId"]
            .as_str()
            .ok_or(Error::Configuration)?;
        let mut book =
            configurations::Book::new(self.rows.clone(), id).map_err(|_| Error::Configuration)?;
        book.apply(cmd).map_err(|_| Error::Configuration)?;
        d["activeConfigurationId"] = json!(book.active_id());
        Self::rebuild(configurations::pack(&d, book.rows()).map_err(|_| Error::Configuration)?)
    }
    pub fn active(&self) -> &Value {
        self.rows
            .iter()
            .find(|r| r["id"] == self.envelope["activeConfigurationId"])
            .map_or(&self.envelope, |r| &r["state"])
    }
    pub fn shelf(&self) -> Result<Shelf> {
        let d = self.active();
        Shelf::restore(d.get("drafts"), &d["draft"], list(&d["operations"], 20)?)
            .map_err(|_| Error::Draft)
    }
    pub fn face_top_migration(&self) -> bool {
        let d = self.active();
        (d["version"] == 1 || d["version"] == 54 && d["draftBaseVersion"] == 1)
            && std::iter::once(&d["draft"])
                .chain(d["drafts"].as_array().into_iter().flatten())
                .chain(d["operations"].as_array().into_iter().flatten())
                .any(|r| r["parameters"]["operation"] == "face")
    }
    fn rebuild(d: Value) -> Result<Self> {
        let s = configurations::text(&d).map_err(|_| Error::Size)?;
        Self::read(s.as_bytes(), false)
    }
    pub fn renamed(&self, title: &str) -> Result<Self> {
        crate::check_name(title).map_err(|_| Error::Invalid)?;
        let mut d = self.envelope.clone();
        d["name"] = json!(title);
        if !self.rows.is_empty() {
            d = configurations::pack(&d, &self.rows).map_err(|_| Error::Configuration)?;
        }
        Self::rebuild(d)
    }
    pub fn units(&self, display: &str, output: &str) -> Result<Self> {
        let mut d = self.envelope.clone();
        d["units"] = json!({"display":display,"output":output});
        Self::rebuild(d)
    }
    pub fn view(&self, view: Value) -> Result<Self> {
        inputs::view(&view)?;
        let mut d = self.active().clone();
        d["view"] = view;
        self.replace(d)
    }
    fn replace(&self, state: Value) -> Result<Self> {
        if self.rows.is_empty() {
            return Self::rebuild(state);
        }
        let mut rows = self.rows.clone();
        let row = rows
            .iter_mut()
            .find(|r| r["id"] == self.envelope["activeConfigurationId"])
            .ok_or(Error::Configuration)?;
        row["state"] = state;
        Self::rebuild(
            configurations::pack(&self.envelope, &rows).map_err(|_| Error::Configuration)?,
        )
    }
    pub fn with_shelf(&self, shelf: &Shelf) -> Result<Self> {
        let mut state = self.active().clone();
        let current = state["draft"].take();
        self.editors(state, current, shelf)
    }
    pub fn resume(&self, index: usize) -> Result<Self> {
        let mut state = self.active().clone();
        let drafts = state["drafts"].as_array_mut().ok_or(Error::Draft)?;
        if index >= drafts.len() {
            return Err(Error::Draft);
        }
        let next = drafts.remove(index);
        let old = state["draft"].take();
        if old["editingDirty"] == true || old["pending"] == true && old["editingId"].is_null() {
            state["drafts"]
                .as_array_mut()
                .ok_or(Error::Draft)?
                .push(old);
        }
        let shelf = Shelf::restore(state.get("drafts"), &next, list(&state["operations"], 20)?)
            .map_err(|_| Error::Draft)?;
        // Changing a protected operation mode also requires a new inner version.
        // The reader must reject an incompatible replacement before publication.
        self.editors(state, next, &shelf)
    }
    fn editors(&self, mut state: Value, current: Value, shelf: &Shelf) -> Result<Self> {
        state["draft"] = current;
        let mut obj = serde_json::Map::new();
        for (key, value) in state.as_object().ok_or(Error::Invalid)? {
            if matches!(key.as_str(), "drafts" | "draftBaseVersion") {
                continue;
            }
            obj.insert(key.clone(), value.clone());
            if key == "draft" && !shelf.is_empty() {
                obj.insert("drafts".into(), shelf.snapshot()["drafts"].take());
            }
        }
        if self.rows.is_empty() {
            let base = if state["version"] == 54 {
                state["draftBaseVersion"].take()
            } else {
                state["version"].take()
            };
            if shelf.is_empty() {
                obj.insert("version".into(), base);
            } else {
                obj.insert("version".into(), json!(54));
                obj.insert("draftBaseVersion".into(), base);
            }
        }
        self.replace(Value::Object(obj))
    }
}

fn strip_private(d: &mut Value) -> bool {
    let mut removed = false;
    if let Some(source) = d.get_mut("source").and_then(Value::as_object_mut) {
        for k in ["token", "endpoint", "connected", "path"] {
            removed |= source.shift_remove(k).is_some();
            if let Some(sc) = source.get_mut("solidcraft").and_then(Value::as_object_mut) {
                removed |= sc.shift_remove(k).is_some();
            }
        }
    }
    if let Some(rows) = d.get_mut("operations").and_then(Value::as_array_mut) {
        for row in rows {
            if let Some(p) = row.get_mut("parameters").and_then(Value::as_object_mut) {
                for k in ["__proto__", "paths"] {
                    removed |= p.shift_remove(k).is_some();
                }
            }
        }
    }
    removed
}
