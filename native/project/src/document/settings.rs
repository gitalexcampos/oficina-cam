//! src/app/app-settings.js. Never restore projects, handles, paths, credentials
//! or calculated work through the portable settings whitelist. A host must
//! serialize transactions and make each individual write durable.
use super::{authority, id, inputs, profile};
use crate::{
    configurations::{self, LANGUAGES},
    tooling::{Library, PRESET_KEY, TOOL_KEY},
};
use serde_json::{json, Value};
use std::collections::HashSet;

pub const JOURNAL: &str = "oficina-cam.settings-import-rollback.v1";
pub const LIMIT: usize = 24 * 1024 * 1024;
pub const KEYS: [&str; 24] = [
    TOOL_KEY,
    "oficina-cam.machines.v1",
    PRESET_KEY,
    "oficina-cam.default-tools.v1",
    "oficina-cam.default-wood-drill.v1",
    "oficina-cam.default-hss-drills.v1",
    "oficina-cam.tool-cutting-defaults.v2",
    "oficina-cam.default-machines.v1",
    "oficina-cam.t3-preset-rates.v1",
    "oficina-cam.language.v1",
    "oficina-cam.startup-hidden.v1",
    "oficina-cam.default-vbits.v1",
    "oficina-cam.default-wood-undercuts.v1",
    "oficina-cam.default-special-mills.v1",
    "oficina-cam.default-roundover.v1",
    "oficina-cam.default-barrel.v1",
    "oficina-cam.default-thread-mills.v1",
    "oficina-cam.default-taps.v1",
    "oficina-cam.custom-posts.v1",
    "oficina-cam.custom-posts.defaults.v1",
    "oficina-cam.default-length-unit.v1",
    "oficina-cam.stl-unit-prompt.v1",
    "oficina-cam.default-inch-end-mills.v1",
    "oficina-cam.default-mill-shanks.v1",
];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Error {
    Invalid,
    TooLarge,
    Changed,
    Read,
    Prepare,
    RolledBack,
    RecoveryPending,
    PostRevision,
}
type Result<T> = std::result::Result<T, Error>;
pub trait Storage {
    fn get(&self, key: &str) -> Result<Option<String>>;
    fn write(&mut self, key: &str, value: Option<&str>) -> Result<()>;
}
fn valid(test: bool) -> Result<()> {
    if !test {
        return Err(Error::Invalid);
    }
    Ok(())
}
fn only(v: &Value, keys: &str) -> Result<()> {
    valid(
        v.as_object()
            .is_some_and(|o| o.keys().all(|k| keys.split_whitespace().any(|s| s == k))),
    )
}
fn decode(raw: &str) -> Result<Value> {
    serde_json::from_str(raw.strip_prefix('\u{feff}').unwrap_or(raw)).map_err(|_| Error::Invalid)
}
fn compact(v: &Value) -> Result<String> {
    configurations::text(v).map_err(|_| Error::TooLarge)
}
// Preserve the number spelling from JSON.stringify when indenting the library.
fn pretty(v: &Value) -> Result<String> {
    let s = compact(v)?;
    let mut out = String::new();
    let mut depth = 0;
    let mut quoted = false;
    let mut escape = false;
    let mut chars = s.chars().peekable();
    let mut previous = None;
    while let Some(c) = chars.next() {
        if quoted {
            if !escape && c == '"' {
                quoted = false;
            }
            escape = !escape && c == '\\';
            out.push(c);
        } else {
            let open = matches!(c, '{' | '[');
            let close = matches!(c, '}' | ']');
            if close {
                depth -= 1;
                if !matches!(previous, Some('{' | '[')) {
                    out.push('\n');
                    out.push_str(&"  ".repeat(depth));
                }
            }
            out.push(c);
            if open {
                depth += 1;
            }
            if c == ',' || open && !matches!(chars.peek(), Some('}' | ']')) {
                out.push('\n');
                out.push_str(&"  ".repeat(depth));
            } else if c == ':' {
                out.push(' ')
            } else if c == '"' {
                quoted = true;
            }
        }
        previous = Some(c);
    }
    Ok(out)
}
pub fn snapshot(store: &impl Storage) -> Result<String> {
    let mut values = vec![];
    for k in KEYS {
        values.push((k, store.get(k)?));
    }
    Ok(serde_json::to_string(&values).unwrap())
}
fn restore(store: &mut impl Storage, before: &[(String, Option<String>)]) -> Result<()> {
    for (k, v) in before.iter().rev() {
        store
            .write(k, v.as_deref())
            .map_err(|_| Error::RecoveryPending)?;
    }
    store
        .write(JOURNAL, None)
        .map_err(|_| Error::RecoveryPending)
}
pub fn recover(store: &mut impl Storage) -> Result<bool> {
    let Some(raw) = store.get(JOURNAL)? else {
        return Ok(false);
    };
    let pending = Error::RecoveryPending;
    let journal: Value = serde_json::from_str(&raw).map_err(|_| pending)?;
    let size = match journal["version"].as_u64() {
        Some(1) => 11,
        Some(2) => 12,
        Some(3) => 18,
        Some(4) => 19,
        Some(5) => 21,
        Some(6 | 7) => 23,
        Some(8) => 24,
        _ => return Err(pending),
    };
    let before: Vec<(String, Option<String>)> =
        serde_json::from_value(journal["before"].clone()).map_err(|_| pending)?;
    if before.len() != size || before.iter().zip(KEYS).any(|((k, _), key)| k != key) {
        return Err(pending);
    }
    restore(store, &before)?;
    Ok(true)
}
pub struct Settings {
    data: Value,
}
impl Settings {
    pub fn read(raw: &str) -> Result<Self> {
        if raw.len() > LIMIT {
            return Err(Error::TooLarge);
        }
        Self::checked(decode(raw)?)
    }
    fn checked(input: Value) -> Result<Self> {
        only(
            &input,
            "format version tools machines presets preferences posts",
        )?;
        valid(input["format"] == "oficina-cam-settings" && input["version"] == 1)?;
        let pref = &input["preferences"];
        only(pref, "language showStartup defaultUnit askStlUnit")?;
        valid(
            pref["language"]
                .as_str()
                .is_some_and(|l| LANGUAGES.contains(&l))
                && pref["showStartup"].is_boolean()
                && pref
                    .get("defaultUnit")
                    .is_none_or(|u| u == "mm" || u == "in")
                && pref.get("askStlUnit").is_none_or(Value::is_boolean),
        )?;
        let tools = json!({"format":"oficina-cam-tool-library","version":1,"tools":input["tools"]});
        let presets = json!({"format":"oficina-cam-tool-material-presets","version":4,"presets":input["presets"]});
        let library = Library::open(&compact(&tools)?, &compact(&presets)?, "[]")
            .map_err(|_| Error::Invalid)?;
        let mut ids = HashSet::new();
        let mut names = HashSet::new();
        let mut machines = vec![];
        for m in input["machines"]
            .as_array()
            .filter(|a| a.len() <= 100)
            .ok_or(Error::Invalid)?
        {
            inputs::machine(m).map_err(|_| Error::Invalid)?;
            authority(m).map_err(|_| Error::Invalid)?;
            let name = m
                .get("name")
                .map_or(Some("CNC 3 eixos"), Value::as_str)
                .ok_or(Error::Invalid)?;
            valid(
                !name.trim().is_empty()
                    && name.trim().encode_utf16().count() <= 80
                    && !name.chars().any(|c| c < ' '),
            )?;
            valid(
                id(&m["id"]) && ids.insert(&m["id"]) && names.insert(name.trim().to_lowercase()),
            )?;
            let mut data = json!({"name":name.trim(),"id":m["id"],"maxFeed":3000,"acceleration":150,"rapidFeed":3000,"junctionDeviation":0.02,"toolChangeSeconds":0});
            for k in "maxFeed acceleration rapidFeed junctionDeviation toolChangeSeconds holderDiameter holderLength axes rotaryA tapping retractReference".split_whitespace(){
                if let Some(v)=m.get(k){data[k]=if k.starts_with("holder")&&v==""{Value::Null}else{v.clone()};}
            }
            machines.push(data);
        }
        let mut data = json!({"format":"oficina-cam-settings","version":1,"tools":library.tools(),"machines":machines,"presets":library.presets()});
        if let Some(posts) = input.get("posts") {
            let mut revisions = HashSet::new();
            for p in posts
                .as_array()
                .filter(|a| a.len() <= 100)
                .ok_or(Error::Invalid)?
            {
                let key = p["id"]
                    .as_str()
                    .and_then(|s| s.strip_prefix("custom-"))
                    .ok_or(Error::PostRevision)?;
                profile::archived(p, key).map_err(|_| Error::PostRevision)?;
                valid(revisions.insert(key))?;
            }
            data["posts"] = posts.clone();
        }
        data["preferences"] = pref.clone();
        Ok(Self { data })
    }
    pub fn counts(&self) -> [usize; 4] {
        let [t, m, p] = ["tools", "machines", "presets"].map(|k| self.data[k].as_array().unwrap());
        let ids: HashSet<_> = t.iter().map(|row| &row["id"]).collect();
        [
            t.len(),
            m.len(),
            p.len(),
            p.iter().filter(|row| !ids.contains(&row["toolId"])).count(),
        ]
    }
    pub fn export(&self) -> Result<String> {
        let raw = pretty(&self.data)?;
        if raw.len() > LIMIT {
            return Err(Error::TooLarge);
        }
        Ok(raw)
    }
    pub fn capture(store: &mut impl Storage, preferred: &str) -> Result<Self> {
        recover(store)?;
        let mut input = json!({"format":"oficina-cam-settings","version":1});
        for (i, k, format) in [
            (0, "tools", "oficina-cam-tool-library"),
            (1, "machines", "oficina-cam-machine-library"),
            (2, "presets", "oficina-cam-tool-material-presets"),
        ] {
            input[k] = if let Some(raw) = store.get(KEYS[i])? {
                let record = decode(&raw)?;
                valid(
                    record["format"] == format
                        && (record["version"] == 1
                            || i == 2 && matches!(record["version"].as_u64(), Some(2..=4))),
                )?;
                record[k].clone()
            } else {
                json!([])
            };
        }
        if let Some(posts) = store.get(KEYS[18])? {
            input["posts"] = decode(&posts)?;
        }
        let language = store
            .get(KEYS[9])?
            .filter(|v| LANGUAGES.contains(&v.as_str()))
            .unwrap_or_else(|| preferred.into());
        let mut pref = json!({"language":language,"showStartup":store.get(KEYS[10])?.as_deref()!=Some("true")});
        if let Some(unit) = store.get(KEYS[20])? {
            pref["defaultUnit"] = json!(if unit == "in" { "in" } else { "mm" });
        }
        if let Some(ask) = store.get(KEYS[21])? {
            pref["askStlUnit"] = json!(ask == "true");
        }
        input["preferences"] = pref;
        Self::checked(input)
    }
    /// Settings cannot approve a new post. Require the revisions to be
    /// validated independently against the host library before installing.
    pub fn apply(
        &self,
        store: &mut impl Storage,
        expected: &str,
        review: impl FnOnce(&[Value]) -> bool,
    ) -> Result<()> {
        if let Some(posts) = self.data["posts"].as_array() {
            if !posts.is_empty() && !review(posts) {
                return Err(Error::PostRevision);
            }
        }
        recover(store)?;
        let current = snapshot(store)?;
        if current != expected {
            return Err(Error::Changed);
        }
        let before: Vec<(String, Option<String>)> = serde_json::from_str(&current).unwrap();
        let mut next = vec![Some("1".to_owned()); KEYS.len()];
        let tools = self.data["tools"].as_array().unwrap();
        let version = if self.data["presets"].as_array().unwrap().iter().any(|row| {
            matches!(
                row["referenceCutter"]["tool"].as_str(),
                Some("tap" | "drill")
            )
        }) {
            4
        } else {
            3
        };
        for (i, k, format, v) in [
            (0, "tools", "oficina-cam-tool-library", 1),
            (1, "machines", "oficina-cam-machine-library", 1),
            (2, "presets", "oficina-cam-tool-material-presets", version),
        ] {
            next[i] = Some(pretty(
                &json!({"format":format,"version":v,(k):self.data[k]}),
            )?);
        }
        next[8] = Some(
            json!(tools
                .iter()
                .filter(|t| t["toolNumber"] == 3)
                .map(|t| &t["id"])
                .collect::<Vec<_>>())
            .to_string(),
        );
        let pref = &self.data["preferences"];
        next[9] = Some(pref["language"].as_str().unwrap().into());
        next[10] = Some((pref["showStartup"] == false).to_string());
        for i in 18..22 {
            next[i] = before[i].1.clone();
        }
        if let Some(posts) = self.data.get("posts") {
            next[18] = Some(compact(posts)?);
            next[19] = Some("2".into());
        }
        if let Some(unit) = pref["defaultUnit"].as_str() {
            next[20] = Some(unit.into());
        }
        if let Some(ask) = pref["askStlUnit"].as_bool() {
            next[21] = Some(ask.to_string());
        }
        let journal = format!("{{\"version\":8,\"before\":{current}}}");
        store
            .write(JOURNAL, Some(&journal))
            .map_err(|_| Error::Prepare)?;
        let write = || {
            for (k, v) in KEYS.into_iter().zip(next) {
                store.write(k, v.as_deref())?;
            }
            store.write(JOURNAL, None)
        };
        if write().is_err() {
            restore(store, &before)?;
            return Err(Error::RolledBack);
        }
        Ok(())
    }
}
