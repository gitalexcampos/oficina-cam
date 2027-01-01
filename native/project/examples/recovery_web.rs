//! The host owns IndexedDB transactions and opaque browser handles.
//! Rust validates the stored records and builds the next index inside the transaction.
#![cfg(target_arch = "wasm32")]

use oficina_project_probe::recovery::{Error, Index, Metadata, Snapshot};
use serde_json::{json, Value};
use wasm_bindgen::prelude::*;

fn key(slot: &str) -> String {
    if slot == "legacy" {
        "latest".to_owned()
    } else {
        format!("tab:{slot}")
    }
}

fn parse(input: &str) -> Result<Value, Error> {
    serde_json::from_str(input).map_err(|_| Error::Data)
}

fn plan(index: &str, legacy: &str, action: &str, data: &str, now: u64) -> Result<Value, Error> {
    let stored = parse(index)?;
    let current = if stored.is_null() {
        let prior = parse(legacy)?;
        let snapshot = if prior.is_null() {
            None
        } else {
            Some(Snapshot::parse(prior, now)?)
        };
        Index::legacy(snapshot.as_ref())
    } else {
        Index::parse(&stored, true)?
    };
    let input = parse(data)?;
    let slot = || -> Result<Option<&str>, Error> {
        match &input {
            Value::Null => Ok(None),
            Value::String(id) => Ok(Some(id.as_str())),
            _ => Err(Error::Data),
        }
    };
    match action {
        "read" => Ok(json!({"get":current.select(slot()?)?.map(key)})),
        "list" => {
            Ok(json!({"value":current.list().iter().map(Metadata::value).collect::<Vec<_>>()}))
        }
        "save" => {
            let record = Snapshot::parse(input, now)?;
            Ok(json!({
                "put": key(record.slot()),
                "next": current.replace(&record)?.value(),
                "value": record.value()
            }))
        }
        "remove" => {
            let requested = slot()?;
            let target = current.select(requested)?.map(key);
            Ok(json!({"delete":target, "next":current.remove(requested)?.value(), "value":true}))
        }
        _ => Err(Error::Data),
    }
}

fn encode(result: Result<Value, Error>) -> Result<String, String> {
    result
        .map(|v| v.to_string())
        .map_err(|e| e.code().unwrap_or(e.name()).to_owned())
}

#[wasm_bindgen(js_name=recoveryPlan)]
pub fn recovery_plan(
    index: &str,
    legacy: &str,
    action: &str,
    data: &str,
    now: f64,
) -> Result<String, String> {
    encode(plan(index, legacy, action, data, now as u64))
}

#[wasm_bindgen(js_name=recoveryRecord)]
pub fn recovery_record(storage_key: &str, data: &str, now: f64) -> Result<String, String> {
    encode(
        parse(data)
            .and_then(|v| Snapshot::parse(v, now as u64))
            .and_then(|record| {
                if key(record.slot()) != storage_key {
                    return Err(Error::Data);
                }
                Ok(record.value())
            }),
    )
}

use oficina_project_probe::recovery::writer::{
    access, Access, Effect, Permission, Reply, Step, Writer,
};

fn permission(code: &str) -> Permission {
    match code {
        "granted" => Permission::Granted,
        "prompt" => Permission::Prompt,
        _ => Permission::Denied,
    }
}

#[wasm_bindgen(js_name=recoveryPermission)]
pub fn recovery_permission(code: &str, interactive: bool) -> String {
    match access(permission(code), interactive) {
        Access::Allow => "granted",
        Access::Ask => "request",
        Access::ReadOnly => "denied",
    }
    .to_owned()
}

#[wasm_bindgen]
#[derive(Default)]
pub struct RecoveryWriter(Writer);

#[wasm_bindgen]
impl RecoveryWriter {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self::default()
    }

    pub fn enqueue(
        &mut self,
        record: &str,
        linked: bool,
        interactive: bool,
        fallback: &str,
        now: f64,
    ) -> Result<u32, String> {
        let value = parse(record)
            .and_then(|v| Snapshot::parse(v, now as u64))
            .map_err(|e| e.name())?;
        let old = parse(fallback).map_err(|e| e.name())?;
        let prior = if old.is_null() {
            None
        } else {
            let doc = Snapshot::parse(old, now as u64).map_err(|e| e.name())?;
            Some((doc.name, doc.raw))
        };
        self.0
            .enqueue(value, linked, interactive, prior)
            .map_err(|e| e.name().to_owned())
    }

    pub fn head(&self) -> Option<u32> {
        self.0.head()
    }

    pub fn poll(&mut self, current: bool) -> Option<String> {
        let value = match self.0.poll(current)? {
            Effect::Stale { id } => json!({"id":id,"op":"stale"}),
            Effect::Finished { id, outcome: o } => json!({"id":id,"op":"done",
                "result":{"fileSaved":o.file_saved,"recoverySaved":o.recovery_saved,"fileError":o.file_error,
                    "recoveryError":o.recovery_error,"notify":o.notify,"failure":o.failure()}}),
            Effect::Run {
                id,
                step,
                use_destination,
            } => {
                let mut v =
                    json!({"id":id,"op":format!("{step:?}"),"useDestination":use_destination});
                if step == Step::Write {
                    v["raw"] = json!(self.0.record(id)?.raw);
                }
                if step == Step::Recover {
                    v["record"] = self.0.record(id)?.value();
                }
                v
            }
        };
        Some(value.to_string())
    }

    pub fn reply(&mut self, id: u32, op: &str, grant: &str, error: &str) -> Result<(), String> {
        let step = match op {
            "Query" => Step::Query,
            "Request" => Step::Request,
            "Create" => Step::Create,
            "Write" => Step::Write,
            "Close" => Step::Close,
            "Abort" => Step::Abort,
            "Recover" => Step::Recover,
            _ => return Err("OperationError".to_owned()),
        };
        let reply = if !error.is_empty() {
            Reply::Failed(error.to_owned())
        } else if matches!(step, Step::Query | Step::Request) {
            Reply::Permission(permission(grant))
        } else {
            Reply::Applied
        };
        self.0
            .reply(id, step, reply)
            .map_err(|e| e.name().to_owned())
    }
}
