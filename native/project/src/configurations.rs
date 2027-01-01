//! P08. Configuration containers and editable inputs, separate from transient CAM state.
//! Opening a container does not qualify any of its setups for a calculation or NC.
//! Pass every expanded state through the single-project reader before use.
mod assets;
mod book;
mod codec;
mod external;
mod messages;
mod stock;
pub(crate) use assets::text;
pub use assets::{pack, unpack};
pub use book::{Book, Command};
pub use messages::LANGUAGES;
pub use stock::{check_sequence, Request};

use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

const MAX: usize = 64 * 1024 * 1024;
const FORMAT: &str = "oficina-cam-project";
const ASSISTED: &str = "oficina-cam-assisted-v2";
pub const OFFSETS: [&str; 9] = [
    "G54", "G55", "G56", "G57", "G58", "G59", "G59.1", "G59.2", "G59.3",
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    Invalid,
    Limit,
    Packed,
    Memory,
    Asset,
    External,
    Permission,
    StockOrder,
    StockUnsupported,
    StockIncompatible,
    StockRecalculate,
    StockMissing,
    IncompatibleOffset,
    Stale,
}
type Result<T> = std::result::Result<T, Error>;

fn uuid(id: &str) -> bool {
    id.len() == 36
        && id.bytes().enumerate().all(|(i, b)| {
            if matches!(i, 8 | 13 | 18 | 23) {
                b == b'-'
            } else {
                b.is_ascii_hexdigit()
            }
        })
}
fn trim(name: &str) -> &str {
    name.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}
fn valid_name(name: &str) -> bool {
    !trim(name).is_empty()
        && name.encode_utf16().count() <= 120
        && !name.chars().any(|c| c < ' ' || c == '\u{7f}')
}
fn flag(v: &Value) -> bool {
    !v.is_null() && v != false
}
fn rotary(state: &Value) -> bool {
    let mut items = std::iter::once(&state["draft"])
        .chain(state["drafts"].as_array().into_iter().flatten())
        .chain(state["operations"].as_array().into_iter().flatten());
    flag(&state["rotary"])
        || state["workbench"] == "continuous"
        || items.any(|e| {
            flag(&e["parameters"]["rotaryFinish"]) || flag(&e["parameters"]["cylinderTrace"])
        })
}
fn check_ids(rows: &[Value], active: &str) -> Result<()> {
    if rows.len() > 32 {
        return Err(Error::Limit);
    }
    if !rows.iter().any(|r| r["id"] == active) {
        return Err(Error::Invalid);
    }
    let mut seen = HashSet::new();
    for row in rows {
        let id = row["id"].as_str().ok_or(Error::Invalid)?;
        if !uuid(id)
            || !seen.insert(id.to_ascii_lowercase())
            || !row["name"].as_str().is_some_and(valid_name)
            || !row["state"].is_object()
        {
            return Err(Error::Invalid);
        }
    }
    Ok(())
}
fn check(rows: &[Value], active: &str) -> Result<bool> {
    check_ids(rows, active)?;
    let mut sources = HashSet::new();
    let mut machining = false;
    for row in rows {
        let state = &row["state"];
        if [
            "configurations",
            "configurationAssets",
            "activeConfigurationId",
            "externalOperation",
            "packedState",
        ]
        .iter()
        .any(|k| state.get(*k).is_some())
        {
            return Err(Error::Invalid);
        }
        if let Some(stock) = row.get("stockFrom") {
            if !stock.as_str().is_some_and(|s| sources.contains(s)) {
                return Err(Error::StockOrder);
            }
        }
        let offset = match row.get("workOffset") {
            Some(v) => v
                .as_str()
                .filter(|s| OFFSETS.contains(s))
                .ok_or(Error::IncompatibleOffset)?,
            None => "G54",
        };
        if !rotary(state) {
            sources.insert(row["id"].as_str().unwrap());
        } else if offset != "G54" || row.get("stockFrom").is_some() {
            return Err(Error::StockUnsupported);
        }
        machining |= offset != "G54" || row.get("stockFrom").is_some();
        external::validate(row)?;
        let ops = state["operations"].as_array().ok_or(Error::Invalid)?;
        if ops.len() > 20 || !state["draft"].is_object() {
            return Err(Error::Invalid);
        }
        crate::drafts::Shelf::restore(state.get("drafts"), &state["draft"], ops)
            .map_err(|_| Error::Invalid)?;
    }
    Ok(machining)
}

// Compare exact serialized references before expansion, including the revision
// metadata. Similar filenames or geometry never grant membership in a group.
fn parts(state: &Value) -> impl Iterator<Item = &Value> {
    std::iter::once(state).chain(
        state["assembly"]["sources"]
            .as_array()
            .into_iter()
            .flatten()
            .skip(1),
    )
}

fn linkable(state: &Value) -> Vec<&Value> {
    if flag(&state["rotary"]) || state["workbench"] == "continuous" {
        return Vec::new();
    }
    let mut counts = HashMap::new();
    for part in parts(state) {
        if let Some(key) = part["source"]["key"].as_str() {
            *counts.entry(key).or_insert(0) += 1;
        }
    }
    parts(state)
        .filter(|p| {
            let s = &p["source"];
            s["key"]
                .as_str()
                .is_some_and(|k| !k.is_empty() && counts.get(k) == Some(&1))
                && (flag(&s["solidcraft"])
                    || !flag(&s["solidcraftOrigin"])
                        && matches!(s["format"].as_str(), Some("step" | "iges")))
        })
        .collect()
}

fn groups(rows: &[Value]) -> Result<bool> {
    let mut members = HashMap::new();
    for row in rows {
        let Some(links) = row.get("cadLinks") else {
            continue;
        };
        let links = links
            .as_array()
            .filter(|a| (1..=256).contains(&a.len()))
            .ok_or(Error::Asset)?;
        let mut parts: HashMap<_, _> = linkable(&row["state"])
            .into_iter()
            .map(|p| (p["source"]["key"].as_str().unwrap(), p))
            .collect();
        let mut used = HashSet::new();
        for link in links {
            let key = link["key"].as_str().ok_or(Error::Asset)?;
            let group = link["group"].as_str().ok_or(Error::Asset)?;
            if !uuid(group)
                || group != group.to_ascii_lowercase()
                || !used.insert(group)
                || key.len() > 80
                || !key
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-'))
            {
                return Err(Error::Asset);
            }
            let p = parts.remove(key).ok_or(Error::Asset)?;
            let s = &p["source"];
            let signature = json!([
                p["model"],
                key,
                s["format"],
                s["step"],
                s["fingerprint"],
                s["solidcraft"],
                s["name"],
                s["size"]
            ]);
            let pair = members.entry(group).or_insert((signature.clone(), 0));
            if pair.0 != signature {
                return Err(Error::Asset);
            }
            pair.1 += 1;
        }
    }
    if members.values().any(|p| p.1 < 2) {
        return Err(Error::Asset);
    }
    Ok(!members.is_empty())
}
