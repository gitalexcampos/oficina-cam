//! Temporal fence for stock reuse. No stored outcome, geometry authorization,
//! machine output or simulation approval can be recovered from this module.
use super::{book::Observation, rotary, Book, Error, Result};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    sync::Arc,
};

fn holder(machine: &Value) -> Value {
    json!([machine["holderDiameter"], machine["holderLength"]])
}
pub(super) fn changed(a: &Value, b: &Value) -> bool {
    if a["stockFrom"] != b["stockFrom"] || a["externalOperation"] != b["externalOperation"] {
        return true;
    }
    let a = &a["state"];
    let b = &b["state"];
    if [
        "model",
        "drawing",
        "rotation",
        "fixtures",
        "setup",
        "assembly",
        "rotary",
        "rotaryStock",
        "workbench",
    ]
    .iter()
    .any(|k| a[*k] != b[*k])
        || a["source"]["step"] != b["source"]["step"]
        || holder(&a["machine"]) != holder(&b["machine"])
    {
        return true;
    }
    let ops = |s: &Value| s["operations"].as_array().map(Vec::len);
    if ops(a) != ops(b) {
        return true;
    }
    a["operations"]
        .as_array()
        .into_iter()
        .flatten()
        .enumerate()
        .any(|(i, op)| {
            let other = &b["operations"][i];
            ["id", "needsAreaReview", "parameters", "collisionBlocked"]
                .iter()
                .any(|k| op[*k] != other[*k])
        })
}

fn edited(state: &Value) -> bool {
    state["draft"]["editingDirty"] == true
        || state["draft"]["rotationPending"] == true
        || state["drafts"]
            .as_array()
            .is_some_and(|a| a.iter().any(|d| d["editingDirty"] == true))
}
fn model(a: &Value, b: &Value) -> bool {
    if a["drawing"].is_object() || b["drawing"].is_object() {
        let x = &a["drawing"];
        let y = &b["drawing"];
        return x["segments"].is_array()
            && x["segments"] == y["segments"]
            && x["thickness"] == y["thickness"];
    }
    let a = &a["model"];
    let b = &b["model"];
    a["size"].is_array()
        && a["size"] == b["size"]
        && a["data"].is_string()
        && a["data"] == b["data"]
}
fn part<'a>(doc: &'a Value, id: &Value) -> Option<&'a Value> {
    let parts = doc["assembly"]["sources"].as_array()?;
    let i = parts.iter().position(|p| p["id"] == *id)?;
    Some(if i == 0 { doc } else { &parts[i] })
}
fn same_placement(a: &Value, b: &Value) -> bool {
    if a["assembly"].is_null() && b["assembly"].is_null() {
        return a["rotation"].is_array() && a["rotation"] == b["rotation"] && model(a, b);
    }
    if a["assembly"]["size"] != b["assembly"]["size"] {
        return false;
    }
    let (Some(x), Some(y)) = (
        a["assembly"]["instances"].as_array(),
        b["assembly"]["instances"].as_array(),
    ) else {
        return false;
    };
    let mut matched = HashMap::new();
    !x.is_empty()
        && x.len() == y.len()
        && x.iter().zip(y).all(|(left, right)| {
            if left["position"] != right["position"] || left["rotation"] != right["rotation"] {
                return false;
            }
            let src = &left["sourceId"];
            let dst = &right["sourceId"];
            let (Some(from), Some(to)) = (src.as_str(), dst.as_str()) else {
                return false;
            };
            if let Some(existing) = matched.insert(from, to) {
                return existing == to;
            }
            part(a, src)
                .zip(part(b, dst))
                .is_some_and(|(u, v)| model(u, v))
        })
}
fn block(p: &Value) -> Option<[f64; 4]> {
    let margin = |key: &str| {
        p[key]
            .as_f64()
            .or_else(|| p["margin"].as_f64())
            .unwrap_or(0.)
    };
    Some([
        margin("marginX"),
        margin("marginY"),
        p["top"].as_f64()?,
        p["bottomMargin"].as_f64().unwrap_or(0.),
    ])
}
fn compatible(a: &Value, b: &Value) -> bool {
    block(&a["setup"]).is_some()
        && block(&a["setup"]) == block(&b["setup"])
        && a["fixtures"] == b["fixtures"]
        && holder(&a["machine"]) == holder(&b["machine"])
        && same_placement(a, b)
}
fn operations(state: &Value) -> Result<&[Value]> {
    let ops = state["operations"]
        .as_array()
        .ok_or(Error::StockRecalculate)?;
    let mut seen = HashSet::new();
    for op in ops {
        let id = op["id"]
            .as_u64()
            .filter(|n| (1..=(1 << 53) - 1).contains(n))
            .ok_or(Error::StockOrder)?;
        if !seen.insert(id) {
            return Err(Error::StockOrder);
        }
        if op["needsAreaReview"] == true || op["collisionBlocked"] == true {
            return Err(Error::StockRecalculate);
        }
    }
    Ok(ops)
}

/// Captured before dispatch. A reply from another open tab, another calculation
/// or a different physical source chain is never current, even for the same UUID.
#[derive(Debug)]
pub struct Request {
    id: String,
    revision: Arc<()>,
    inherited: Vec<String>,
}
impl Request {
    /// Identity in physical order. Includes unchecked operations as in the planner.
    pub fn inherited(&self) -> &[String] {
        &self.inherited
    }
}

impl Book {
    pub fn request(&self, id: &str) -> Result<Request> {
        let find = |id: &str| {
            self.rows
                .iter()
                .find(|r| r["id"] == id)
                .ok_or(Error::StockOrder)
        };
        let target = find(id)?;
        let mut chain = vec![target];
        let mut row = target;
        while let Some(source) = row["stockFrom"].as_str() {
            row = find(source)?;
            chain.push(row);
        }
        if chain.iter().any(|r| {
            r.get("externalOperation").is_some()
                || rotary(&r["state"])
                || !r["state"]["rotaryStock"].is_null()
        }) {
            return Err(Error::StockUnsupported);
        }
        let mut inherited = Vec::new();
        for row in chain.into_iter().rev() {
            let state = &row["state"];
            let setup = row["id"].as_str().unwrap();
            if edited(state) {
                return Err(Error::StockRecalculate);
            }
            if setup == id {
                break;
            }
            let ops = operations(state)?;
            if ops.is_empty() || !self.observed[setup].complete {
                return Err(Error::StockRecalculate);
            }
            if !compatible(state, &target["state"]) {
                return Err(Error::StockIncompatible);
            }
            for op in ops {
                inherited.push(format!("setup/{setup}/{}", op["id"]));
            }
        }
        Ok(Request {
            id: id.into(),
            revision: self.observed[id].revision.clone(),
            inherited,
        })
    }

    pub fn current(&self, request: &Request) -> bool {
        self.request(&request.id).is_ok_and(|now| {
            Arc::ptr_eq(&now.revision, &request.revision) && now.inherited == request.inherited
        })
    }

    /// Record only the identity of a completed, independently checked calculation
    /// (F5/F6). The receipt carries no path and cannot authorize a simulation or NC.
    pub fn observe(&mut self, request: Request, completed_ids: &[u64]) -> Result<()> {
        if !self.current(&request) {
            return Err(Error::Stale);
        }
        let row = self.rows.iter().find(|r| r["id"] == request.id).unwrap();
        let ops = operations(&row["state"])?;
        if ops.is_empty()
            || ops.len() != completed_ids.len()
            || ops
                .iter()
                .zip(completed_ids)
                .any(|(op, &id)| op["id"] != id)
        {
            return Err(Error::StockRecalculate);
        }
        self.refresh(&request.id, true);
        Ok(())
    }

    pub fn invalidate(&mut self, id: &str) -> Result<()> {
        if !self.observed.contains_key(id) {
            return Err(Error::StockOrder);
        }
        self.refresh(id, false);
        Ok(())
    }
    fn refresh(&mut self, id: &str, complete: bool) {
        let mut dirty = HashSet::new();
        for row in &self.rows {
            let current = row["id"].as_str().unwrap();
            if current == id || row["stockFrom"].as_str().is_some_and(|s| dirty.contains(s)) {
                dirty.insert(current);
                self.observed.insert(
                    current.into(),
                    Observation {
                        complete: current == id && complete,
                        ..Observation::default()
                    },
                );
            }
        }
    }
    pub fn observed(&self, id: &str) -> bool {
        self.observed.get(id).is_some_and(|o| o.complete)
    }
}

/// Check source order, dependencies and grid shape for a particular physical
/// prefix. The worker lease and operation stamps are checked independently.
pub fn check_sequence(entries: &[Value], previous: &[String], chosen: &[u64]) -> Result<()> {
    let mut expected: Vec<Value> = previous.iter().map(|s| json!(s)).collect();
    let mut executed = expected.clone();
    let mut seen = HashSet::new();
    let mut at = 0;
    for (i, entry) in entries.iter().enumerate() {
        let id = entry["id"]
            .as_u64()
            .filter(|n| (1..=(1 << 53) - 1).contains(n))
            .ok_or(Error::StockOrder)?;
        if !seen.insert(id) {
            return Err(Error::StockOrder);
        }
        if chosen.contains(&id) {
            if chosen.get(at) != Some(&id) {
                return Err(Error::StockOrder);
            }
            at += 1;
            let result = &entry["result"];
            let p = &result["p"];
            let ordered = match result.get("setupStockIds") {
                None => previous.is_empty(),
                Some(ids) => ids == &json!(previous),
            };
            let params = &entry["parameters"];
            if entry["needsAreaReview"] == true
                || !ordered
                || !p.is_object()
                || !result["paths"]
                    .as_array()
                    .is_some_and(|paths| !paths.is_empty())
                || params.is_object()
                    && [
                        "operation",
                        "tool",
                        "diameter",
                        "flute",
                        "reach",
                        "step",
                        "depth",
                        "resolution",
                        "allowance",
                        "feed",
                        "plunge",
                        "rpm",
                        "areaMode",
                        "direction",
                        "restMachining",
                    ]
                    .iter()
                    .any(|k| params.get(*k).is_some() && params[*k] != p[*k])
            {
                return Err(Error::StockRecalculate);
            }
            let rest = p["operation"] == "adaptive3d" && p["restMachining"] == true;
            let wall = &result["contours"]["wallClearance"];
            let grid = &result["restStock"];
            if rest
                || !grid.is_null()
                || wall["source"] == "previous-operations" && !wall["resolution"].is_null()
            {
                let dep = if rest { &result["restMachining"] } else { wall };
                let cells = grid["nx"]
                    .as_u64()
                    .and_then(|x| x.checked_mul(grid["ny"].as_u64()?));
                if expected.is_empty()
                    || executed != expected
                    || dep["sourceOperationIds"].as_array() != Some(&expected)
                    || !grid["h"].as_f64().is_some_and(|v| v > 0.)
                    || cells.is_none_or(|n| n == 0)
                    || grid["heights"].as_array().map(|a| a.len() as u64) != cells
                {
                    return Err(Error::StockMissing);
                }
            }
            if i > 0
                && p["operation"] == "contours2d"
                && p["contourMultiLayer"] != true
                && !matches!(p["areaMode"].as_str(), Some("dxf-profile" | "cad-pocket"))
                && p["contourHeight"].as_str().unwrap_or("previous") == "previous"
                && executed.last() != expected.last()
            {
                return Err(Error::StockMissing);
            }
            executed.push(json!(id));
        }
        expected.push(json!(id));
    }
    if at != chosen.len() {
        return Err(Error::StockOrder);
    }
    Ok(())
}
