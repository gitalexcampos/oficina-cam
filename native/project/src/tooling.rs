//! Tool and preset library commands. The host owns storage, file selection and fresh IDs.
//! A candidate library remains private until the entire command has validated.
use serde_json::{json, Value};
use std::collections::HashSet;

#[derive(Debug, Clone, Default, PartialEq)]
pub struct Library {
    tools: Vec<Value>,
    presets: Vec<Value>,
    migrated: Vec<String>,
}

type Checked<T> = Result<T, String>;

fn check(ok: bool, message: &str) -> Checked<()> {
    if ok {
        Ok(())
    } else {
        Err(message.to_owned())
    }
}

fn text(v: &Value) -> &str {
    v.as_str().unwrap_or("")
}
fn n(v: &Value) -> f64 {
    v.as_f64().unwrap_or(f64::NAN)
}
fn len(s: &str) -> usize {
    s.encode_utf16().count()
}
fn empty(v: &Value) -> bool {
    v.is_null() || v == ""
}
fn bounded(v: &Value, max: f64) -> bool {
    n(v) > 0.0 && n(v) <= max
}
fn integer(v: &Value, max: f64) -> bool {
    bounded(v, max) && n(v).fract() == 0.0
}
fn identifier(id: &str, max: usize) -> bool {
    !id.is_empty()
        && id.len() <= max
        && id
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-'))
}
fn clean(s: &str) -> bool {
    !s.bytes().any(|b| matches!(b, 0..=8|11|12|14..=31))
}

fn copy(to: &mut Value, from: &Value, keys: &[&str]) {
    for &key in keys {
        if let Some(v) = from.get(key) {
            to[key] = v.clone();
        }
    }
}
fn merge(to: &mut Value, from: &Value) {
    if let Some(fields) = from.as_object() {
        for (key, v) in fields {
            to[key] = v.clone();
        }
    }
}
fn same(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Number(_), Value::Number(_)) => n(a) == n(b),
        (Value::Object(l), Value::Object(r)) => {
            l.len() == r.len() && l.iter().all(|(k, v)| r.get(k).is_some_and(|u| same(v, u)))
        }
        (Value::Array(l), Value::Array(r)) => l.len() == r.len() && l.iter().zip(r).all(|(v, u)| same(v, u)),
        _ => a == b,
    }
}

impl Library {
    pub fn tools(&self) -> &[Value] {
        &self.tools
    }
    pub fn presets(&self) -> &[Value] {
        &self.presets
    }
}

mod cutter;
mod defaults;
mod form;
mod fusion;
mod operation;
mod preset;
pub use operation::PresetPreview;
mod seed;
mod selection;
pub use seed::{CUTTING, SEED_KEYS};
mod storage;
pub use cutter::{reference_cutter, validate_tool};
pub use defaults::MIGRATION_KEY;
pub use fusion::fusion_message;
pub use preset::validate_preset;
pub use selection::{project_tool_key, same_project_tool};
pub use storage::{Backup, PRESET_KEY, TOOL_KEY};

const TOOLS: &str = "oficina-cam-tool-library";
const PRESETS: &str = "oficina-cam-tool-material-presets";

fn catalog() -> &'static Value {
    static DATA: std::sync::OnceLock<Value> = std::sync::OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!("tooling/catalog.json")).expect("validated by f1-tools-data.mjs")
    })
}
fn prefix(s: &str, max: usize) -> &str {
    let mut left = max;
    for (i, c) in s.char_indices() {
        if left < c.len_utf16() {
            return &s[..i];
        }
        left -= c.len_utf16();
    }
    s
}
/// A finite number as JSON.stringify writes it.
pub(crate) fn number(x: f64) -> String {
    if x == 0.0 {
        return "0".into();
    }
    if (1e-6..1e21).contains(&x.abs()) {
        return x.to_string();
    }
    let s = format!("{x:e}");
    if x.abs() >= 1e21 {
        s.replace('e', "e+")
    } else {
        s
    }
}
