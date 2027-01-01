//! project.js configuration assets. Every invocation builds a fresh index in document order.
use super::{check, check_ids, codec, groups, trim, Error, Result, ASSISTED, FORMAT, MAX};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

fn visit(state: &mut Value, mut replace: impl FnMut(&str, &mut Value) -> Result<()>) -> Result<()> {
    if state["model"].is_null() != state.get("drawing").is_some() {
        return Err(Error::Asset);
    }
    if let Some(drawing) = state.get_mut("drawing") {
        replace("drawing", drawing)?;
    }
    let mut part = |p: &mut Value| -> Result<()> {
        let model = p.get_mut("model").ok_or(Error::Asset)?;
        if !model.is_null() {
            replace("model", model)?;
        }
        for key in ["step", "reliefEditor", "vectorEditor"] {
            if let Some(v) = p["source"].get_mut(key) {
                replace(key, v)?;
            }
        }
        Ok(())
    };
    part(state)?;
    if let Some(assembly) = state.get_mut("assembly").filter(|v| !v.is_null()) {
        let sources = assembly
            .get_mut("sources")
            .and_then(Value::as_array_mut)
            .filter(|a| a.len() <= 256)
            .ok_or(Error::Asset)?;
        for p in sources.iter_mut().skip(1) {
            part(p)?;
        }
    }
    Ok(())
}

fn scalar(v: &Value) -> Result<&str> {
    v.as_str().ok_or(Error::Invalid)
}
fn length(v: &Value) -> Result<usize> {
    v.as_object().map(|m| m.len()).ok_or(Error::Invalid)
}
fn allowed(v: &Value, fields: &[&str]) -> bool {
    v.as_object()
        .is_some_and(|m| m.keys().all(|s| fields.contains(&s.as_str())))
}
fn remove(v: &mut Value, k: &str) {
    if let Some(m) = v.as_object_mut() {
        m.shift_remove(k);
    }
}
fn drafts(rows: &[Value]) -> bool {
    rows.iter().any(|r| {
        r["state"]["drafts"]
            .as_array()
            .is_some_and(|a| !a.is_empty())
    })
}

fn validate_state(state: &Value, transfer: bool) -> Result<()> {
    if state["format"] != FORMAT
        || !matches!(state["version"].as_u64(), Some(1..=33 | 38..=47 | 49..=53))
    {
        return Err(Error::Asset);
    }
    if transfer
        && (state.get("postProfile").is_some()
            || state["postProcessor"]
                .as_str()
                .is_some_and(|s| s.starts_with("custom-")))
    {
        return Err(Error::Permission);
    }
    Ok(())
}

fn inspect(asset: &Value, packed: bool) -> Result<usize> {
    if let Some(p) = asset.get("packed") {
        let bytes = codec::declared(p)?;
        if !packed
            || length(asset)? != 3
            || length(p)? != 4
            || scalar(&p["data"])?.len() >= bytes
            || asset["checksum"] != codec::outer(p)?
        {
            return Err(Error::Packed);
        }
        Ok(bytes)
    } else if length(asset)? == 2 && asset["value"].is_object() {
        Ok(asset["value"].to_string().len())
    } else {
        Err(Error::Asset)
    }
}

fn charge(remaining: &mut usize, amount: usize) -> Result<()> {
    *remaining = remaining.checked_sub(amount).ok_or(Error::Memory)?;
    Ok(())
}

fn wrapper(input: &Value, rows: &[Value], transfer: bool) -> Result<u64> {
    let mut version = input["version"].as_u64().ok_or(Error::Invalid)?;
    if version == 54 {
        if transfer {
            return Err(Error::Permission);
        }
        version = input["draftBaseVersion"].as_u64().ok_or(Error::Invalid)?;
    }
    let external = version == 48;
    if external != input.get("configurationVersion").is_some()
        || external != rows.iter().any(|r| r.get("externalOperation").is_some())
    {
        return Err(Error::External);
    }
    if external {
        let fields = [
            "id",
            "name",
            "state",
            "workOffset",
            "stockFrom",
            "cadLinks",
            "externalOperation",
        ];
        let keys = [
            "format",
            "version",
            "configurationVersion",
            "name",
            "units",
            "activeConfigurationId",
            "configurations",
            "configurationAssets",
            "draftBaseVersion",
        ];
        if !allowed(input, &keys)
            || rows.iter().any(|r| !allowed(r, &fields))
            || (input["version"] != 54 && input.get("draftBaseVersion").is_some())
        {
            return Err(Error::External);
        }
        version = input["configurationVersion"]
            .as_u64()
            .ok_or(Error::Invalid)?;
    }
    if !(34..=37).contains(&version) {
        return Err(Error::Invalid);
    }
    Ok(version)
}

/// Expand each internal state, retaining its own base version. The v54 barrier
/// belongs to the containing document. No inactive state is trusted lazily.
pub fn unpack(input: &Value, external_transfer: bool) -> Result<Vec<Value>> {
    let active = scalar(&input["activeConfigurationId"])?;
    let name = scalar(&input["name"])?;
    if !matches!(input["format"].as_str(), Some(FORMAT | ASSISTED))
        || input.get("drafts").is_some()
        || input.get("externalOperation").is_some()
        || crate::check_name(name).is_err()
    {
        return Err(Error::Invalid);
    }
    let bytes = input.to_string().len();
    if bytes > MAX {
        return Err(Error::Memory);
    }
    let entries = input["configurations"].as_array().ok_or(Error::Invalid)?;
    check_ids(entries, active)?;
    let version = wrapper(input, entries, external_transfer)?;
    let assets = input["configurationAssets"]
        .as_array()
        .filter(|a| !a.is_empty() && a.len() <= entries.len() * 512)
        .ok_or(Error::Asset)?;
    let packed = version != 34;
    let mut transfer_budget = MAX - bytes;
    let mut sizes = Vec::new();
    for asset in assets {
        let size = inspect(asset, packed)?;
        sizes.push(size);
        if external_transfer && asset.get("packed").is_some() {
            let cost = size + json!({"kind":asset["kind"],"value":null}).to_string().len() - 4;
            charge(
                &mut transfer_budget,
                cost.saturating_sub(asset.to_string().len()),
            )?;
        }
    }
    let mut rows = entries.clone();
    let mut remaining = if external_transfer { MAX } else { 2 * MAX };
    let mut seen = HashSet::new();
    let mut expanded = Vec::new();
    for row in &mut rows {
        let state = &mut row["state"];
        if let Some(block) = state.get("packedState") {
            if !packed || length(state)? != 1 || (external_transfer && length(block)? != 4) {
                return Err(Error::Packed);
            }
            let size = codec::declared(block)?;
            charge(&mut remaining, size)?;
            if external_transfer {
                charge(
                    &mut transfer_budget,
                    size.saturating_sub(state.to_string().len()),
                )?;
            }
            *state = codec::unpack(block)?;
            expanded.push(size);
        } else {
            let size = state.to_string().len();
            charge(&mut remaining, size)?;
            expanded.push(size);
        }
        validate_state(state, external_transfer)?;
    }
    let linked = groups(&rows)?;
    if (version != 37 && linked != (version == 36))
        || check(&rows, active)? != (version == 37)
        || drafts(&rows) != (input["version"] == 54)
    {
        return Err(Error::Invalid);
    }
    // Resolve all references and expansion budgets before allocating assets.
    // Value owns its strings, so charge repeated expanded meshes here as well.
    for (row, metadata) in rows.iter_mut().zip(expanded) {
        let mut job = MAX.checked_sub(metadata).ok_or(Error::Memory)?;
        visit(&mut row["state"], |kind, v| {
            let i = v
                .as_u64()
                .and_then(|n| usize::try_from(n).ok())
                .ok_or(Error::Asset)?;
            if assets.get(i).is_none_or(|a| a["kind"] != kind) {
                return Err(Error::Asset);
            }
            seen.insert(i);
            charge(&mut job, sizes[i])?;
            charge(&mut remaining, sizes[i])
        })?;
    }
    if seen.len() != assets.len() {
        return Err(Error::Asset);
    }
    let mut decoded = HashMap::new();
    for row in &mut rows {
        // Restrictions travel with the imported setup. This flag belongs to
        // the open book only and is emitted at envelope level by pack().
        if input["format"] == ASSISTED {
            row["assisted"] = json!(true);
        }
        row["name"] = json!(trim(scalar(&row["name"])?));
        if row["workOffset"] == "G54" {
            remove(row, "workOffset");
        }
        let state = &mut row["state"];
        state["name"] = json!(name);
        visit(state, |_, v| {
            let i = v.as_u64().ok_or(Error::Asset)? as usize;
            let asset = &assets[i];
            *v = if let Some(p) = asset.get("packed") {
                let entry = match decoded.entry(i) {
                    std::collections::hash_map::Entry::Occupied(e) => e.into_mut(),
                    std::collections::hash_map::Entry::Vacant(e) => e.insert(codec::unpack(p)?),
                };
                entry.clone()
            } else {
                asset["value"].clone()
            };
            if !v.is_object() {
                return Err(Error::Asset);
            }
            Ok(())
        })?;
    }
    Ok(rows)
}

// Keep JS's decimal exponent thresholds inside CRC-covered compact blocks.
fn stringify(value: &Value, out: &mut String) {
    match value {
        Value::Array(rows) => {
            out.push('[');
            for (i, v) in rows.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                stringify(v, out);
            }
            out.push(']');
        }
        Value::Object(m) => {
            out.push('{');
            for (i, (k, v)) in m.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                out.push_str(&json!(k).to_string());
                out.push(':');
                stringify(v, out);
            }
            out.push('}');
        }
        Value::Number(n) if n.is_f64() => {
            let x = n.as_f64().unwrap();
            if x == 0. {
                out.push('0');
            } else if (1e-6..1e21).contains(&x.abs()) {
                out.push_str(&x.to_string());
            } else if x.abs() >= 1e21 {
                out.push_str(&format!("{x:e}").replace('e', "e+"));
            } else {
                out.push_str(&format!("{x:e}"));
            }
        }
        _ => out.push_str(&value.to_string()),
    }
}
pub(crate) fn text(v: &Value) -> Result<String> {
    let mut data = String::new();
    stringify(v, &mut data);
    if data.len() > MAX {
        return Err(Error::Memory);
    }
    Ok(data)
}

/// Reindex assets after editing, deletion or reordering. The caller must pass
/// only single-project states already validated for serialization.
pub fn pack(input: &Value, rows: &[Value]) -> Result<Value> {
    let active = scalar(&input["activeConfigurationId"])?;
    let name = scalar(&input["name"])?;
    crate::check_name(name).map_err(|_| Error::Invalid)?;
    let machining = check(rows, active)?;
    let mut assets = Vec::new();
    let mut index = HashMap::new();
    let mut entries = Vec::new();
    let mut compact = false;
    let mut remaining = 2 * MAX;
    for row in rows {
        let mut state = row["state"].clone();
        validate_state(&state, false)?;
        state["name"] = json!(name);
        let mut job = MAX;
        visit(&mut state, |kind, v| {
            if !v.is_object() {
                return Err(Error::Asset);
            }
            let raw = text(v)?;
            charge(&mut job, raw.len())?;
            charge(&mut remaining, raw.len())?;
            let key = (kind.to_string(), raw);
            let i = if let Some(&i) = index.get(&key) {
                i
            } else {
                let asset = if let Some(p) = codec::pack(&key.1) {
                    compact = true;
                    json!({"kind":kind,"packed":p,"checksum":codec::outer(&p)?})
                } else {
                    json!({"kind":kind,"value":v})
                };
                let i = assets.len();
                index.insert(key, i);
                assets.push(asset);
                i
            };
            *v = json!(i);
            Ok(())
        })?;
        let raw = text(&state)?;
        charge(&mut job, raw.len())?;
        charge(&mut remaining, raw.len())?;
        let mut item = json!({"id":row["id"],"name":trim(scalar(&row["name"])?)});
        for key in ["workOffset", "stockFrom", "externalOperation", "cadLinks"] {
            if let Some(v) = row.get(key).filter(|v| key != "workOffset" || *v != "G54") {
                item[key] = v.clone();
            }
        }
        item["state"] = state;
        entries.push(item);
    }
    let linked = groups(&entries)?;
    for item in &mut entries {
        let state = &mut item["state"];
        if let Some(p) = codec::pack(&text(state)?) {
            compact = true;
            *state = json!({"packedState":p});
        }
    }
    let version = if machining {
        37
    } else if linked {
        36
    } else if compact {
        35
    } else {
        34
    };
    let assisted = input["format"] == ASSISTED
        || input["assisted"] == true
        || rows
            .iter()
            .any(|r| r["assisted"] == true || r["state"]["assisted"] == true);
    let mut envelope = json!({"format":if assisted{ASSISTED}else{FORMAT},"version":version});
    if rows.iter().any(|r| r.get("externalOperation").is_some()) {
        envelope["version"] = json!(48);
        envelope["configurationVersion"] = json!(version);
    }
    envelope["name"] = json!(name);
    envelope["activeConfigurationId"] = json!(active);
    envelope["configurations"] = Value::Array(entries);
    envelope["configurationAssets"] = Value::Array(assets);
    if let Some(units) = input.get("units") {
        envelope["units"] = units.clone();
    }
    if drafts(rows) {
        envelope["draftBaseVersion"] = envelope["version"].clone();
        envelope["version"] = json!(54);
    }
    if envelope.to_string().len() > MAX {
        return Err(Error::Memory);
    }
    Ok(envelope)
}
