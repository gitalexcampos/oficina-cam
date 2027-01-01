//! Project-local changes with no access to a file handle, grant or saved result.
use super::{check, groups, linkable, trim, uuid, valid_name, Error, Result, OFFSETS};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    sync::Arc,
};

pub enum Command<'a> {
    Activate(&'a str),
    Rename(&'a str, &'a str),
    Move {
        id: &'a str,
        up: bool,
    },
    Delete(&'a str),
    New {
        new_id: &'a str,
        name: &'a str,
        template: &'a Value,
    },
    Copy {
        id: &'a str,
        new_id: &'a str,
        name: &'a str,
        empty: bool,
    },
    LinkCopy {
        id: &'a str,
        new_id: &'a str,
        name: &'a str,
    },
    Unlink(&'a str),
    Setup {
        work_offset: &'a str,
        stock_from: Option<&'a str>,
        allowed: &'a [&'a str],
    },
}

/// Physical observations never enter the file. Keeping the Arc alive also
/// prevents an old answer matching a recycled address after closing a tab.
#[derive(Clone, Default)]
pub(super) struct Observation {
    pub(super) revision: Arc<()>,
    pub(super) complete: bool,
}

pub struct Book {
    pub(super) rows: Vec<Value>,
    active: String,
    pub(super) observed: HashMap<String, Observation>,
    normalize: fn(&str) -> String,
}
fn index(rows: &[Value], id: &str) -> Result<usize> {
    rows.iter()
        .position(|r| r["id"] == id)
        .ok_or(Error::Invalid)
}
fn remove(value: &mut Value, key: &str) {
    if let Some(m) = value.as_object_mut() {
        m.shift_remove(key);
    }
}
fn trim_links(rows: &mut [Value]) {
    let mut counts = HashMap::new();
    for r in rows.iter() {
        for link in r["cadLinks"].as_array().into_iter().flatten() {
            if let Some(id) = link["group"].as_str() {
                *counts.entry(id.to_owned()).or_insert(0) += 1;
            }
        }
    }
    for r in rows.iter_mut() {
        if let Some(links) = r.get_mut("cadLinks").and_then(Value::as_array_mut) {
            links.retain(|l| {
                l["group"]
                    .as_str()
                    .is_some_and(|s| counts.get(s).is_some_and(|n| *n > 1))
            });
            if links.is_empty() {
                remove(r, "cadLinks");
            }
        }
    }
}
fn sources(state: &mut Value, mut f: impl FnMut(&mut Value) -> Result<()>) -> Result<()> {
    if let Some(s) = state.get_mut("source").filter(|v| v.is_object()) {
        f(s)?;
    }
    if let Some(parts) = state
        .get_mut("assembly")
        .and_then(|v| v.get_mut("sources"))
        .and_then(Value::as_array_mut)
    {
        for part in parts.iter_mut().skip(1) {
            if let Some(s) = part.get_mut("source").filter(|v| v.is_object()) {
                f(s)?;
            }
        }
    }
    Ok(())
}
fn detach(s: &mut Value) {
    if s["solidcraft"]["automatic"] == true {
        s["solidcraft"]["automatic"] = json!(false);
    }
}
fn copy(
    source: &mut Value,
    new_id: &str,
    name: &str,
    empty: bool,
    linked: bool,
    fresh: &mut impl FnMut() -> String,
) -> Result<Value> {
    let mut state = source["state"].clone();
    remove(&mut state, "drafts");
    if empty {
        state["operations"] = json!([]);
    }
    let rotation = state["rotation"].clone();
    let draft = &mut state["draft"];
    draft["name"] = json!("");
    draft["editingId"] = Value::Null;
    draft["editingDirty"] = json!(false);
    draft["pending"] = json!(false);
    draft["rotationInputs"] = rotation;
    draft["rotationPending"] = json!(false);
    let mut row = json!({"id":new_id,"name":name});
    for key in ["workOffset", "stockFrom", "externalOperation"] {
        if let Some(v) = source
            .get(key)
            .filter(|_| !empty || key != "externalOperation")
        {
            row[key] = v.clone();
        }
    }
    if linked {
        let mut links = Vec::new();
        for part in linkable(&state) {
            let key = &part["source"]["key"];
            let group = source["cadLinks"]
                .as_array()
                .into_iter()
                .flatten()
                .find(|l| &l["key"] == key)
                .map(|l| l["group"].clone())
                .unwrap_or_else(|| json!(fresh()));
            links.push(json!({"key":key,"group":group}));
        }
        if links.is_empty() {
            return Err(Error::Asset);
        }
        source["cadLinks"] = json!(links);
        row["cadLinks"] = Value::Array(links);
    } else {
        sources(&mut state, |s| {
            detach(s);
            Ok(())
        })?;
    }
    row["state"] = state;
    Ok(row)
}

impl Book {
    pub fn new(rows: Vec<Value>, active_id: &str) -> Result<Self> {
        check(&rows, active_id)?;
        groups(&rows)?;
        let observed = rows
            .iter()
            .map(|r| (r["id"].as_str().unwrap().to_owned(), Observation::default()))
            .collect();
        Ok(Self {
            rows,
            active: active_id.into(),
            observed,
            normalize: str::to_owned,
        })
    }
    /// Host Unicode service for the NFC-before-lowercase name comparison.
    pub fn with_normalizer(mut self, nfc: fn(&str) -> String) -> Self {
        self.normalize = nfc;
        self
    }
    pub fn rows(&self) -> &[Value] {
        &self.rows
    }
    pub fn active_id(&self) -> &str {
        &self.active
    }
    pub fn active(&self) -> &Value {
        self.rows.iter().find(|r| r["id"] == self.active).unwrap()
    }
    fn name_key(&self, name: &str) -> String {
        (self.normalize)(name).to_lowercase()
    }
    fn name<'a>(&self, name: &'a str, except: Option<&str>) -> Result<&'a str> {
        let name = trim(name);
        if !valid_name(name)
            || self.rows.iter().any(|r| {
                r["id"].as_str() != except
                    && self.name_key(r["name"].as_str().unwrap()) == self.name_key(name)
            })
        {
            return Err(Error::Invalid);
        }
        Ok(name)
    }
    fn commit(&mut self, mut rows: Vec<Value>, active: String) -> Result<()> {
        check(&rows, &active)?;
        groups(&rows)?;
        // Removing an imported setup must never clear an assisted restriction.
        if self
            .rows
            .iter()
            .chain(rows.iter())
            .any(|r| r["assisted"] == true || r["state"]["assisted"] == true)
        {
            for row in &mut rows {
                row["assisted"] = json!(true);
            }
        }
        let mut changed = HashSet::new();
        for r in &rows {
            let id = r["id"].as_str().unwrap();
            let prior = self.rows.iter().find(|p| p["id"] == id);
            if prior.is_none_or(|p| super::stock::changed(p, r))
                || r["stockFrom"].as_str().is_some_and(|s| changed.contains(s))
            {
                changed.insert(id);
                self.observed.insert(id.to_owned(), Observation::default());
            }
        }
        self.observed
            .retain(|id, _| rows.iter().any(|r| r["id"] == id.as_str()));
        self.rows = rows;
        self.active = active;
        Ok(())
    }
    /// Input already validated by the active editor. A failed edit never
    /// updates an earlier setup or consumes a current observation.
    pub fn replace_active(&mut self, state: Value) -> Result<()> {
        let mut rows = self.rows.clone();
        let i = index(&rows, &self.active)?;
        rows[i]["state"] = state;
        self.commit(rows, self.active.clone())
    }
    pub fn apply(&mut self, cmd: Command<'_>) -> Result<()> {
        self.apply_with_ids(cmd, String::new)
    }

    /// A new linked group takes a UUID generated by the platform, never a
    /// filename, clipboard value or an id copied from another project.
    pub fn apply_with_ids(
        &mut self,
        cmd: Command<'_>,
        mut fresh: impl FnMut() -> String,
    ) -> Result<()> {
        use Command::*;
        let mut rows = self.rows.clone();
        let mut active = self.active.clone();
        match cmd {
            Activate(id) => active = id.into(),
            Rename(id, name) => {
                let i = index(&rows, id)?;
                rows[i]["name"] = json!(self.name(name, Some(id))?);
            }
            Move { id, up } => {
                let i = index(&rows, id)?;
                let j = i
                    .checked_add_signed(if up { -1 } else { 1 })
                    .filter(|&n| n < rows.len())
                    .ok_or(Error::Invalid)?;
                rows.swap(i, j);
            }
            Delete(id) => {
                if rows.len() == 1 {
                    return Err(Error::Invalid);
                }
                let i = index(&rows, id)?;
                rows.remove(i);
                if id == active {
                    active = rows[i.min(rows.len() - 1)]["id"].as_str().unwrap().into();
                }
                trim_links(&mut rows);
            }
            New {
                new_id,
                name,
                template,
            } => {
                rows.push(json!({"id":new_id,"name":self.name(name,None)?,"state":template}));
                active = new_id.into();
            }
            Copy {
                id,
                new_id,
                name,
                empty,
            } => {
                let i = index(&rows, id)?;
                let row = copy(
                    &mut rows[i],
                    new_id,
                    self.name(name, None)?,
                    empty,
                    false,
                    &mut fresh,
                )?;
                rows.insert(i + 1, row);
                active = new_id.into();
            }
            LinkCopy { id, new_id, name } => {
                let i = index(&rows, id)?;
                let row = copy(
                    &mut rows[i],
                    new_id,
                    self.name(name, None)?,
                    false,
                    true,
                    &mut fresh,
                )?;
                rows.insert(i + 1, row);
                active = new_id.into();
            }
            Unlink(id) => {
                let i = index(&rows, id)?;
                let row = &mut rows[i];
                let links = row["cadLinks"].as_array().ok_or(Error::Asset)?.clone();
                sources(&mut row["state"], |s| {
                    if links.iter().any(|l| l["key"] == s["key"]) {
                        detach(s);
                    }
                    Ok(())
                })?;
                remove(row, "cadLinks");
                trim_links(&mut rows);
            }
            Setup {
                work_offset,
                stock_from,
                allowed,
            } => {
                let i = index(&rows, &active)?;
                let row = &mut rows[i];
                if row.get("externalOperation").is_some() {
                    return Err(Error::StockUnsupported);
                }
                if !OFFSETS.contains(&work_offset)
                    || !allowed.contains(&work_offset) && row["workOffset"] != work_offset
                {
                    return Err(Error::IncompatibleOffset);
                }
                if work_offset == "G54" {
                    remove(row, "workOffset");
                } else {
                    row["workOffset"] = json!(work_offset);
                }
                if let Some(id) = stock_from {
                    row["stockFrom"] = json!(id);
                } else {
                    remove(row, "stockFrom");
                }
            }
        }
        self.commit(rows, active)
    }

    /// Import in source order. Every selected peer and every file key are
    /// rebound. In particular, an id collision cannot attach destination stock.
    pub fn import(
        &mut self,
        source: &Book,
        ids: &[&str],
        mut fresh: impl FnMut() -> String,
    ) -> Result<()> {
        let selected: Vec<_> = source
            .rows
            .iter()
            .filter(|r| ids.contains(&r["id"].as_str().unwrap()))
            .collect();
        if selected.len() != ids.len() || selected.is_empty() {
            return Err(Error::Invalid);
        }
        if self.rows.len() + ids.len() > 32 {
            return Err(Error::Limit);
        }
        let mut used = HashSet::new();
        for row in self.rows.iter().chain(source.rows.iter()) {
            used.insert(row["id"].as_str().unwrap().to_ascii_lowercase());
            for p in super::parts(&row["state"]) {
                if let Some(k) = p["source"]["key"].as_str() {
                    used.insert(k.to_ascii_lowercase());
                }
            }
            for link in row["cadLinks"].as_array().into_iter().flatten() {
                used.insert(link["group"].as_str().unwrap().to_owned());
            }
        }
        let mut new_id = || {
            let id = fresh();
            if uuid(&id) && used.insert(id.to_ascii_lowercase()) {
                Ok(id)
            } else {
                Err(Error::Invalid)
            }
        };
        let mut mapped = HashMap::new();
        let mut groups = HashMap::new();
        for row in &selected {
            mapped.insert(row["id"].as_str().unwrap(), new_id()?);
            for link in row["cadLinks"].as_array().into_iter().flatten() {
                let id = link["group"].as_str().unwrap();
                if !groups.contains_key(id) {
                    groups.insert(id, (new_id()?, new_id()?, 0));
                }
                groups.get_mut(id).unwrap().2 += 1;
            }
        }
        let mut rows = self.rows.clone();
        let active = mapped[selected[0]["id"].as_str().unwrap()].clone();
        let mut names: HashSet<_> = rows
            .iter()
            .map(|r| self.name_key(r["name"].as_str().unwrap()))
            .collect();
        for row in selected {
            let mut copy = row.clone();
            let name = row["name"].as_str().unwrap();
            let mut label = name.to_owned();
            let mut n = 2;
            while names.contains(&self.name_key(&label)) {
                let suffix = format!(" ({n})");
                let mut units = suffix.len();
                let prefix: String = name
                    .chars()
                    .take_while(|c| {
                        units += c.len_utf16();
                        units <= 120
                    })
                    .collect();
                label = format!("{}{suffix}", prefix.trim_end());
                n += 1;
            }
            names.insert(self.name_key(&label));
            copy["name"] = json!(label);
            copy["id"] = json!(mapped[row["id"].as_str().unwrap()]);
            if let Some(id) = row["stockFrom"].as_str() {
                let mapped = mapped.get(id).ok_or(Error::StockOrder)?;
                copy["stockFrom"] = json!(mapped);
                if copy.get("externalOperation").is_some() {
                    copy["externalOperation"]["dependencies"] = json!([mapped]);
                }
            }
            let mut links = Vec::new();
            sources(&mut copy["state"], |s| {
                if !s["key"].is_string() {
                    return Ok(());
                }
                let family = row["cadLinks"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .find(|l| l["key"] == s["key"])
                    .and_then(|l| groups.get(l["group"].as_str()?));
                if let Some((k, g, _)) = family.filter(|f| f.2 > 1) {
                    links.push(json!({"key":k,"group":g}));
                    s["key"] = json!(k);
                } else {
                    s["key"] = json!(new_id()?);
                }
                detach(s);
                Ok(())
            })?;
            if links.is_empty() {
                remove(&mut copy, "cadLinks");
            } else {
                copy["cadLinks"] = Value::Array(links);
            }
            rows.push(copy);
        }
        self.commit(rows, active)
    }
}
