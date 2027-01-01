//! Editor side overrides after the oriented model resolved the current picks.
//! This records edits only. It cannot authorize machining an unresolved rim.
use super::*;
use serde_json::Map;

fn group(mode: &str) -> &str {
    match mode {
        "cad-profile" | "model-lines" => "edges",
        other => other,
    }
}

pub(in crate::machining) fn sides(input: &Value) -> Result<Value, String> {
    let picks = input["picks"].as_array().ok_or(INVALID)?;
    let state = &input["state"];
    let mut mode = group(state["areaMode"].as_str().ok_or(INVALID)?);
    let mut overrides = Map::new();
    for choice in state["chamferSides"].as_array().into_iter().flatten() {
        let id = choice["id"].as_str().ok_or(INVALID)?;
        overrides.insert(id.to_owned(), choice["side"].clone());
    }
    let mut prepared = state["blankConfirmed"] == true;
    let mut kind = if state["areaMode"] == "dxf-profile"
        && !state["dxfProfileIds"]
            .as_array()
            .is_some_and(|v| v.iter().any(Value::is_string))
    {
        "chain"
    } else {
        "edge"
    };
    let mut result = vec![];
    for action in input["actions"].as_array().ok_or(INVALID)? {
        match action["type"].as_str() {
            Some("mode") => kind = action["kind"].as_str().ok_or(INVALID)?,
            Some("reset") => {
                overrides.clear();
                prepared = false;
            }
            Some("drop") => {
                overrides.shift_remove(action["id"].as_str().ok_or(INVALID)?);
            }
            Some("keepParts") => {
                let ids = action["ids"].as_array().ok_or(INVALID)?;
                overrides.retain(|id, _| {
                    ids.iter()
                        .any(|i| i == id.split(':').next().unwrap_or_default())
                });
            }
            Some("restore") => {
                mode = group(action["areaMode"].as_str().ok_or(INVALID)?);
                if mode != "edges" {
                    return Err(INVALID.into());
                }
                kind = "edge";
                // Reopen the applied parameter set, without consulting a new selection.
                if group(state["areaMode"].as_str().ok_or(INVALID)?) != mode {
                    overrides.clear();
                }
            }
            Some("prepare") => prepared = true,
            Some("flip" | "change") => {
                let i = action["index"]
                    .as_u64()
                    .filter(|&i| i < picks.len() as u64)
                    .ok_or(INVALID)?;
                let pick = &picks[i as usize];
                let id = pick["id"].as_str().ok_or(INVALID)?;
                let side = if action["type"] == "flip" {
                    match pick["side"].as_str() {
                        Some("left") => "right",
                        Some("right") => "left",
                        Some("inside") => "outside",
                        Some("outside") => "inside",
                        _ => return Err(INVALID.into()),
                    }
                } else {
                    action["side"].as_str().ok_or(INVALID)?
                };
                if side.is_empty() {
                    overrides.shift_remove(id);
                } else {
                    overrides.insert(id.to_string(), json!(side));
                }
                prepared = false;
            }
            Some("apply") => (),
            _ => return Err(INVALID.into()),
        }
        let into = action["areaMode"].as_str().unwrap_or(mode);
        let mut applied = json!({"blankConfirmed":prepared,"kind":kind});
        if group(into) == mode && !overrides.is_empty() {
            let entries = overrides
                .iter()
                .map(|(id, side)| json!({"id":id,"side":side}))
                .collect();
            applied["chamferSides"] = Value::Array(entries);
        }
        result.push(applied);
    }
    Ok(Value::Array(result))
}
