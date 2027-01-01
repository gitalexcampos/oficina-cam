//! Data-only v48 project barrier. No guest code or planner is loaded here.
use super::{uuid, Error, Result};
use serde_json::Value;
use std::collections::HashSet;

fn shape(value: &Value, keys: &[&str]) -> bool {
    value
        .as_object()
        .is_some_and(|m| m.len() == keys.len() && keys.iter().all(|k| m.contains_key(*k)))
}

fn name(s: &str) -> bool {
    matches!(s.len(), 1..=40)
        && s.as_bytes()[0].is_ascii_lowercase()
        && s.bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
}
fn hash(v: &Value) -> bool {
    v.as_str().is_some_and(|s| {
        s.len() == 64
            && s.bytes()
                .all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase())
    })
}
fn version(v: &Value) -> bool {
    let Some(s) = v.as_str() else { return false };
    s.split('.').count() == 3
        && s.split('.').all(|p| {
            matches!(p.len(), 1..=6)
                && (p == "0" || !p.starts_with('0'))
                && p.bytes().all(|c| c.is_ascii_digit())
        })
}
fn finite(v: &Value) -> bool {
    v.as_f64().is_some_and(|n| n.abs() <= 100000.)
}

fn calculation(c: &Value) -> bool {
    if !shape(
        c,
        &[
            "packageId",
            "fingerprint",
            "identity",
            "version",
            "action",
            "operation",
            "family",
            "strategy",
            "unit",
            "schema",
            "algorithm",
            "sdk",
            "abi",
            "entryHash",
            "planner",
            "helpers",
        ],
    ) || !c["packageId"]
        .as_str()
        .is_some_and(|s| (3..=6).contains(&s.split('.').count()) && s.split('.').all(name))
        || !["fingerprint", "identity", "entryHash"]
            .iter()
            .all(|k| hash(&c[*k]))
        || !version(&c["version"])
        || !version(&c["algorithm"])
        || !c["action"].as_str().is_some_and(name)
        || !c["operation"].as_str().is_some_and(name)
        || c["unit"] != "mm"
        || c["sdk"] != 1
        || c["schema"] != 1
    {
        return false;
    }
    let planner = &c["planner"];
    let max = match c["abi"].as_str() {
        Some("js/1") if planner.is_null() => 24,
        Some("planner/1")
            if shape(planner, &["id", "version"])
                && planner["id"].as_str().is_some_and(name)
                && version(&planner["version"]) =>
        {
            0
        }
        _ => return false,
    };
    let mut pairs = HashSet::new();
    c["helpers"].as_array().is_some_and(|arr| {
        arr.len() <= max
            && arr.iter().all(|h| {
                shape(h, &["id", "version", "abi", "function", "required", "hash"])
                    && hash(&h["hash"])
                    && h["id"].as_str().is_some_and(name)
                    && version(&h["version"])
                    && h["abi"] == "helper/1"
                    && h["function"].as_str().is_some_and(name)
                    && h["required"].is_boolean()
                    && pairs.insert((h["id"].as_str(), h["function"].as_str()))
            })
    })
}

fn recipe(record: &Value) -> bool {
    let c = &record["calculation"];
    if !shape(
        record,
        &[
            "schema",
            "position",
            "calculation",
            "values",
            "reference",
            "dependencies",
            "opaque",
        ],
    ) || record["schema"] != 1
        || record["position"] != 0
        || !calculation(c)
        || !record["opaque"].as_array().is_some_and(|a| {
            a.len() <= 4096 && a.iter().all(|n| matches!(n.as_u64(), Some(0..=255)))
        })
    {
        return false;
    }
    let mut keys = vec![
        "diameter",
        "shankDiameter",
        "flute",
        "reach",
        "safe",
        "feed",
        "plunge",
        "rpm",
        "depth",
    ];
    let (xyz, band) = match (c["family"].as_str(), c["strategy"].as_str()) {
        (Some("xyz"), Some("orthogonal-raster/1")) => (true, false),
        (Some("rotary.indexed"), Some("indexed-flutes/1")) => (false, false),
        (Some("rotary.cylinder"), Some("cylinder-band/1")) => (false, true),
        _ => return false,
    };
    if xyz {
        keys.extend(["pitch", "outer", "island"]);
    } else {
        keys.extend(["length", "stockDiameter", "span", "reverse"]);
    }
    if band {
        keys.push("quarters");
    }
    let values = &record["values"];
    if !shape(values, &keys)
        || !keys.iter().all(|&k| match k {
            "reverse" => values[k].is_boolean(),
            "outer" | "island" => matches!(values[k].as_u64(), Some(0..=7)),
            "quarters" => matches!(values[k].as_u64(), Some(1..=4)),
            _ => finite(&values[k]) && values[k].as_f64().is_some_and(|n| n > 0.),
        })
    {
        return false;
    }
    let r = &record["reference"];
    if xyz {
        shape(r, &["thickness", "edges"])
            && values["outer"] != values["island"]
            && finite(&r["thickness"])
            && r["thickness"].as_f64().is_some_and(|n| n > 0.)
            && r["edges"].as_array().is_some_and(|a| {
                a.len() == 8
                    && a.iter().all(|v| {
                        v.as_array()
                            .is_some_and(|p| p.len() == 4 && p.iter().all(finite))
                    })
            })
    } else {
        shape(r, &["mount", "letter"])
            && matches!(r["mount"].as_str(), Some("A/X" | "B/Y"))
            && matches!(r["letter"].as_str(), Some("A" | "B"))
    }
}

pub(super) fn validate(row: &Value) -> Result<()> {
    let Some(r) = row.get("externalOperation") else {
        return Ok(());
    };
    let state = &row["state"];
    let ok = r["dependencies"]
        .as_array()
        .is_some_and(|ids| match row.get("stockFrom") {
            Some(source) => {
                ids.len() == 1 && source.as_str().is_some_and(uuid) && ids[0] == *source
            }
            None => ids.is_empty(),
        });
    if !ok
        || !recipe(r)
        || !state["operations"].as_array().is_some_and(Vec::is_empty)
        || ["rotary", "workbench", "assembly"]
            .iter()
            .any(|k| !state[*k].is_null())
    {
        return Err(Error::External);
    }
    Ok(())
}
