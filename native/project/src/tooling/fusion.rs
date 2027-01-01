//! Decode per-row Fusion units, profile and rate data. Keep conflicts and row positions in the report.
use super::*;
use std::collections::HashMap;

struct Row<'a> {
    tool: Value,
    requested: Option<u16>,
    settings: Vec<(&'a Value, Option<Value>)>,
    scale: f64,
}

fn rates(p: &Value, scale: f64, drill: bool) -> Option<Value> {
    let rpm = n(&p["n"]);
    let plunge = n(&p["v_f_plunge"]);
    let feed = if drill { plunge } else { n(&p["v_f"]) };
    if !(rpm > 0.0 && feed > 0.0 && plunge > 0.0) || rpm == 1.0 && feed == 1.0 {
        return None;
    }
    let mut v = json!({"feed":feed*scale,"rpm":rpm});
    if !drill {
        v["plunge"] = json!(plunge * scale);
    }
    Some(v)
}
fn requested(row: &Value) -> Option<u16> {
    let number = &row["post-process"]["number"];
    integer(number, 999.0).then(|| n(number) as u16)
}
fn decode(row: &Value) -> Checked<Row<'_>> {
    let kind = match text(&row["type"]) {
        "flat end mill" => "flat",
        "ball end mill" => "ball",
        "bull nose end mill" => "bull",
        "chamfer mill" => "vbit",
        "drill" => "drill",
        "tapered mill" => "tapered",
        _ => return Err("type".into()),
    };
    let g = &row["geometry"];
    let scale = match text(&row["unit"]) {
        "millimeters" => 1.0,
        "inches" => 25.4,
        _ => return Err("unit".into()),
    };
    check(
        ["DC", "LCF", "LB", "SFDM"].iter().all(|&key| n(&g[key]) > 0.0),
        "geometry",
    )?;
    check(integer(&g["NOF"], 12.0), "flutes")?;
    check(n(&g["LB"]) >= n(&g["LCF"]), "reach")?;
    check(g.get("HAND").is_none_or(|v| v == true), "hand")?;
    let mut name = text(&row["description"]).trim().to_string();
    if name.is_empty() {
        name = ["vendor", "product-id"]
            .iter()
            .map(|&key| text(&row[key]).trim())
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join(" ");
    }
    check(!name.is_empty() && len(&name) <= 500 && clean(&name), "name")?;
    let start = &row["start-values"];
    let sources: Vec<&Value> = match start["presets"].as_array() {
        Some(a) => a.iter().collect(),
        None => start.get("*").into_iter().collect(),
    };
    let settings: Vec<_> = sources
        .into_iter()
        .map(|p| (p, rates(p, scale, kind == "drill")))
        .collect();
    let first = settings.iter().find_map(|(_, rate)| rate.as_ref()).ok_or("rates")?;
    let requested = requested(row);
    let mut raw = json!({"name":prefix(&name,80),"notes":if len(&name)>80{name.as_str()}else{""},
        "toolNumber":requested.unwrap_or(1),"tool":kind,"diameter":n(&g["DC"])*scale,"flute":n(&g["LCF"])*scale,
        "reach":n(&g["LB"])*scale,"shankDiameter":n(&g["SFDM"])*scale,"flutes":g["NOF"]});
    merge(&mut raw, first);
    let ta = n(&g["TA"]);
    let re = n(&g["RE"]);
    match kind {
        "bull" => {
            check(re > 0.0, "geometry")?;
            raw["cornerRadius"] = json!(re * scale);
        }
        "vbit" => {
            check(ta > 0.0 && g["tip-diameter"].is_number(), "geometry")?;
            raw["vAngle"] = json!(2.0 * ta);
            raw["tipDiameter"] = json!(n(&g["tip-diameter"]) * scale);
        }
        "tapered" => {
            check(ta > 0.0 && re.is_finite(), "geometry")?;
            check(re == 0.0 || re == n(&g["DC"]) / 2.0, "profile")?;
            raw["tool"] = json!(if re == 0.0 { "tapered-flat" } else { "tapered-ball" });
            raw["taperAngle"] = json!(ta);
        }
        "drill" => {
            check(n(&g["SIG"]) > 0.0, "geometry")?;
            raw["drillAngle"] = g["SIG"].clone();
        }
        _ => {}
    }
    let tool = validate_tool(&raw).map_err(|_| "validation")?;
    Ok(Row {
        tool,
        requested,
        settings,
        scale,
    })
}
fn preset(tool: &Value, setting: &Value, rates: &Option<Value>, scale: f64, index: usize) -> Checked<Value> {
    let mut p = rates.clone().ok_or("rates")?;
    let name = text(&setting["name"]).trim();
    check(!name.is_empty() && len(name) <= 120, "presetName")?;
    if tool["tool"] != "drill" {
        check(
            ["stepdown", "stepover"]
                .iter()
                .all(|&k| setting[format!("use-{k}")] == true && n(&setting[k]) > 0.0),
            "steps",
        )?;
        let amount = |k: &str| n(&setting[k]) * scale / n(&tool["diameter"]) * 100.0;
        let depth = amount("stepdown");
        let step = amount("stepover");
        check(depth <= 1000.0 && step <= 80.0, "bounds")?;
        if tool["tool"] != "vbit" && tool["tool"] != "tapered-flat" {
            p["depthPercent"] = json!(depth);
            p["stepPercent"] = json!(step);
        }
    }
    check(tool["tool"] != "bull", "presetKind")?;
    let id = format!("{}-p{index}", text(&tool["id"]));
    let reference = reference_cutter(tool).map_err(|_| "bounds")?;
    merge(
        &mut p,
        &json!({"id":id,"toolId":tool["id"],"material":format!("custom-{id}"),"name":name,"referenceCutter":reference}),
    );
    validate_preset(&p).map_err(|_| "bounds".into())
}
fn signature(tool: &Value, geometry: bool) -> String {
    // JSON.stringify uses the normalized property order and never writes the integer suffix .0.
    let values = tool.as_object().unwrap();
    let mut keys = values
        .keys()
        .map(String::as_str)
        .filter(|k| !matches!(*k, "id" | "toolNumber" | "feed" | "plunge" | "rpm" | "notes"))
        .collect::<Vec<_>>();
    if !geometry {
        keys.extend(["feed", "plunge", "rpm", "notes"]);
    }
    let mut fields = Vec::new();
    for k in keys {
        if let Some(v) = values.get(k) {
            let value = if let Some(x) = v.as_f64() {
                number(x)
            } else {
                v.to_string()
            };
            fields.push(format!("\"{k}\":{value}"));
        }
    }
    format!("{{{}}}", fields.join(","))
}
fn local_id(shape: &str) -> String {
    let mut code = shape
        .encode_utf16()
        .fold(0u32, |c, b| c.wrapping_mul(31).wrapping_add(u32::from(b)));
    let mut id = String::new();
    loop {
        id.insert(0, char::from_digit(code % 36, 36).unwrap());
        code /= 36;
        if code == 0 {
            break;
        }
    }
    format!("fusion-local-{id}")
}
fn valid_guid(s: &str) -> bool {
    s.len() == 36
        && s.bytes().enumerate().all(|(i, b)| {
            if matches!(i, 8 | 13 | 18 | 23) {
                b == b'-'
            } else {
                b.is_ascii_hexdigit()
            }
        })
}

pub(super) fn convert(lib: &Library, rows: &[Value]) -> Checked<Value> {
    let preset_ids: HashSet<_> = lib.presets.iter().map(|p| text(&p["id"])).collect();
    let pairs: HashSet<_> = lib
        .presets
        .iter()
        .map(|p| (text(&p["toolId"]), text(&p["material"])))
        .collect();
    let mut by_id = HashMap::new();
    let mut by_shape = HashMap::new();
    let mut source_ids = HashMap::new();
    let mut used = HashSet::new();
    for t in &lib.tools {
        used.insert(n(&t["toolNumber"]) as u16);
        by_id.insert(text(&t["id"]).to_string(), signature(t, false));
        by_shape.insert(signature(t, true), signature(t, false));
    }
    let reserved: HashSet<_> = rows.iter().filter_map(requested).collect();
    let mut next = 1;
    let mut duplicates = 0;
    let mut renumbered = 0;
    let mut tools = Vec::new();
    let mut presets = Vec::new();
    let mut skipped = Vec::new();
    for (i, input) in rows.iter().enumerate() {
        let row = i + 1;
        let mut entry = match decode(input) {
            Ok(e) => e,
            Err(reason) => {
                skipped.push(json!({"row":row,"reason":reason}));
                continue;
            }
        };
        let shape = signature(&entry.tool, true);
        let full = signature(&entry.tool, false);
        let guid = text(&input["guid"]).trim().to_ascii_lowercase();
        let mut id = format!("fusion-{guid}");
        let prior = if valid_guid(&guid) && source_ids.get(&id).is_none_or(|s| s == &full) {
            source_ids.insert(id.clone(), full.clone());
            by_id.get(&id)
        } else {
            id = local_id(&shape);
            by_id.get(&id).or_else(|| by_shape.get(&shape))
        };
        if let Some(old) = prior {
            if old == &full {
                duplicates += 1;
            } else {
                skipped.push(json!({"row":row,"reason":"conflict"}));
            }
            continue;
        }
        check(lib.tools.len() + tools.len() < 500, "toolLimit")?;
        if entry.requested.is_none_or(|v| used.contains(&v)) {
            while next <= 999 && (used.contains(&next) || reserved.contains(&next)) {
                next += 1;
            }
            if next > 999 {
                next = 1;
                while used.contains(&next) {
                    next += 1;
                }
            }
            entry.tool["toolNumber"] = json!(next);
            renumbered += 1;
        }
        let mut saved = json!({"id":id});
        merge(&mut saved, &entry.tool);
        used.insert(n(&saved["toolNumber"]) as u16);
        by_id.insert(id.clone(), full.clone());
        by_shape.insert(shape, full);
        for (pos, (setting, rates)) in entry.settings.iter().enumerate() {
            let idx = pos + 1;
            let result = preset(&saved, setting, rates, entry.scale, idx).and_then(|p| {
                check(
                    !preset_ids.contains(text(&p["id"])) && !pairs.contains(&(id.as_str(), text(&p["material"]))),
                    "conflict",
                )?;
                Ok(p)
            });
            match result {
                Ok(p) => presets.push(p),
                Err(reason) => skipped.push(json!({"row":row,"preset":idx,"reason":reason})),
            }
            check(presets.len() <= 2500, "presetLimit")?;
        }
        tools.push(saved);
    }
    Ok(json!({"tools":tools,"presets":presets,"skipped":skipped,"duplicates":duplicates,"renumbered":renumbered}))
}

pub fn fusion_message(lang: &str, report: &Value) -> String {
    let words = &catalog()["words"];
    let tr = |id: &str| {
        [
            &words[id][lang],
            &words[id]["en"],
            &words["storage"][lang],
            &words["storage"]["en"],
        ]
        .into_iter()
        .find_map(Value::as_str)
        .unwrap_or("")
    };
    if let Some(reason) = report.as_str() {
        return tr(reason).into();
    }
    let mut result = Vec::new();
    for (label, key) in [
        ("added", "tools"),
        ("duplicates", "duplicates"),
        ("renumbered", "renumbered"),
        ("presets", "presets"),
    ] {
        let count = report[key]
            .as_array()
            .map_or_else(|| report[key].to_string(), |v| v.len().to_string());
        result.push(format!("{} {count}", tr(label)));
    }
    let mut groups: Vec<(&str, Vec<String>)> = Vec::new();
    for item in report["skipped"].as_array().into_iter().flatten() {
        let reason = text(&item["reason"]);
        let mut position = item["row"].to_string();
        if let Some(p) = item.get("preset") {
            position.push_str(&format!(".{p}"));
        }
        if let Some((_, items)) = groups.iter_mut().find(|(r, _)| *r == reason) {
            items.push(position);
        } else {
            groups.push((reason, vec![position]));
        }
    }
    if !groups.is_empty() {
        result.push(tr("skipped").to_owned());
    }
    for (reason, positions) in groups {
        result.push(format!("{} ({})", tr(reason), positions.join(", ")));
    }
    result.join(" · ")
}
