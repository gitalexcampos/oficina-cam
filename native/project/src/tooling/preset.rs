//! Per-operation profiles and migration of preset backups v1–v4.
use super::{cutter::*, *};

pub(super) const LIMIT: &str = "A biblioteca deve conter até 2500 presets.";
pub(super) const MATERIALS: [(&str, &str); 6] = [
    ("softwood", "MDF / Pinus / Madeira macia"),
    ("plywood", "Compensado / Madeira média"),
    ("hardwood", "Madeira dura"),
    ("aluminum", "Alumínio · referência 6061"),
    ("graphite", "Grafite"),
    ("steel", "Aço baixo carbono"),
];
pub(super) fn materials(k: &str) -> &'static [(&'static str, &'static str)] {
    if matches!(k, "drill" | "tap") {
        &MATERIALS
    } else {
        &MATERIALS[..5]
    }
}
pub(super) fn operations(k: &str) -> &'static [&'static str] {
    match k {
        "tap" => &["tap"],
        "drill" => &["drill"],
        "threadMill" => &["thread"],
        "form" | "vbit" | "tapered-flat" => &["chamfer"],
        _ => &["face", "rough", "adaptive3d", "contours2d", "profile2d", "parallel"],
    }
}
fn settings_keys(k: &str) -> &'static [&'static str] {
    match k {
        "tap" => &["rpm"],
        "drill" => &["feed", "rpm", "drillPeck"],
        _ if rates_only(k) => &["feed", "plunge", "rpm"],
        _ => &["stepPercent", "depthPercent", "feed", "plunge", "rpm"],
    }
}
fn allowed(p: &Value, label: &str, keys: &[&str]) -> Checked<()> {
    let obj = p.as_object().ok_or_else(|| format!("{label} inválido."))?;
    for key in obj.keys() {
        check(
            keys.contains(&key.as_str()),
            &format!("{label}: campo não permitido {key}."),
        )?;
    }
    Ok(())
}
fn string(p: &Value, key: &str, label: &str, max: usize, required: bool) -> Checked<String> {
    if p.get(key).is_none() && !required {
        return Ok(String::new());
    }
    let raw = text(&p[key]);
    let s = raw.trim();
    check(
        p[key].is_string() && len(s) <= max && (!required || !s.is_empty()) && clean(raw),
        &format!("{label} inválido."),
    )?;
    Ok(s.to_owned())
}
fn settings(k: &str, p: &Value, label: &str, review: bool) -> Checked<Value> {
    let mut out = json!({});
    for &key in settings_keys(k) {
        let v = &p[key];
        let max = match key {
            "stepPercent" => 80,
            "depthPercent" => 1000,
            "rpm" => 24000,
            "drillPeck" => 2000,
            _ => 3000,
        };
        let nullable =
            key == "drillPeck" || review && matches!(key, "feed" | "rpm" | "plunge") && p.get(key).is_some();
        if !(nullable && v.is_null()) {
            check(
                bounded(v, max as f64),
                &format!("{label} · {key}: informe um número maior que zero e até {max}."),
            )?;
            if key == "rpm" && k != "tap" && (k == "drill" || rates_only(k)) {
                check(n(v) >= 1.0, "Informe uma rotação de pelo menos 1 RPM.")?;
            }
            if key == "drillPeck" {
                check(
                    n(v) >= 0.001,
                    "Informe um passo de furação positivo de pelo menos 0,001 mm.",
                )?;
            }
        }
        out[key] = v.clone();
    }
    Ok(out)
}

pub fn validate_preset(p: &Value) -> Checked<Value> {
    allowed(
        p,
        "Preset",
        &[
            "id",
            "toolId",
            "name",
            "material",
            "depthPercent",
            "stepPercent",
            "feed",
            "rpm",
            "plunge",
            "drillPeck",
            "operations",
            "referenceCutter",
            "notes",
            "needsReview",
            "reviewReason",
        ],
    )?;
    let mut out = json!({});
    if let Some(id) = p.get("id") {
        check(identifier(text(id), 120), "Identificador do preset inválido.")?;
        out["id"] = id.clone();
    }
    check(
        identifier(text(&p["toolId"]), 80),
        "Identificador da ferramenta inválido.",
    )?;
    out["toolId"] = p["toolId"].clone();
    out["name"] = json!(string(p, "name", "Nome do preset", 120, true)?);
    let reference = &p["referenceCutter"];
    let k = text(&reference["tool"]);
    let material = text(&p["material"]);
    check(
        materials(k).iter().any(|(id, _)| *id == material)
            || material.starts_with("custom-") && material.len() > 7 && identifier(material, 80),
        "Escolha um material válido para o preset.",
    )?;
    out["material"] = json!(material);
    check(
        p.get("needsReview").is_none_or(Value::is_boolean),
        "Estado de revisão do preset inválido.",
    )?;
    let review = p["needsReview"] == true;
    out["needsReview"] = json!(review);
    let invalid = "Parâmetros do preset inválidos para esta operação.";
    let has = |key: &str| p.get(key).is_some();
    check(
        !((rates_only(k) || k == "drill") && (has("stepPercent") || has("depthPercent"))
            || k == "drill" && has("plunge")
            || k != "drill" && has("drillPeck")),
        invalid,
    )?;
    check(
        k != "tap" || !has("feed") && !has("plunge"),
        "Para machos, o preset aceita somente a rotação.",
    )?;
    merge(&mut out, &settings(k, p, "Parâmetro do preset", review)?);
    if let Some(map) = p.get("operations") {
        allowed(map, "Operações do preset", operations(k))?;
    }
    for &op in operations(k) {
        let label = text(&catalog()["operations"][op]);
        let source = if let Some(map) = p.get("operations") {
            allowed(&map[op], &format!("Preset de {label}"), settings_keys(k))?;
            &map[op]
        } else {
            p
        };
        out["operations"][op] = settings(k, source, label, review)?;
    }
    let mut keys = vec![
        "tool",
        "diameter",
        "flutes",
        "flute",
        "reach",
        "taperAngle",
        "drillAngle",
    ];
    match k {
        "tap" => {
            keys.extend(TAP);
            keys.push("shankDiameter");
        }
        "threadMill" => keys.extend(THREAD),
        "drill" => keys.extend(DRILL),
        "vbit" => keys.extend(["shankDiameter", "vAngle", "tipDiameter"]),
        "form" => keys.extend(["shankDiameter", "formProfile"]),
        "tapered-flat" => keys.push("shankDiameter"),
        _ => {}
    }
    allowed(reference, "Ferramenta de referência", &keys)?;
    out["referenceCutter"] = reference_cutter(reference)?;
    if k == "tap" {
        for v in [&out["rpm"], &out["operations"]["tap"]["rpm"]] {
            if !v.is_null() {
                tap_feed(reference, v)?;
            }
        }
    }
    if k == "drill" {
        let kind = &out["referenceCutter"]["drillKind"];
        check(kind != "boring", BORING)?;
        for v in [&out["drillPeck"], &out["operations"]["drill"]["drillPeck"]] {
            check(kind.is_null() || v.is_null(), invalid)?;
            check(
                v.is_null() || n(v) <= n(&reference["flute"]),
                "O passo de furação do preset excede o comprimento útil da broca.",
            )?;
        }
    }
    out["notes"] = json!(string(p, "notes", "Observações do preset", 5000, false)?);
    let reason = string(p, "reviewReason", "Motivo da revisão", 1000, false)?;
    out["reviewReason"] = json!(if review { reason.as_str() } else { "" });
    Ok(out)
}

pub(super) fn complete(p: &Value) -> bool {
    let k = text(&p["referenceCutter"]["tool"]);
    std::iter::once(p)
        .chain(operations(k).iter().map(|&op| &p["operations"][op]))
        .all(|s| {
            settings_keys(k)
                .iter()
                .all(|&key| key == "drillPeck" || n(&s[key]) > 0.0)
        })
}
pub(super) fn same_cutter(a: &Value, b: &Value) -> bool {
    [
        "tool",
        "diameter",
        "flutes",
        "flute",
        "reach",
        "taperAngle",
        "drillAngle",
        "vAngle",
        "tipDiameter",
        "formProfile",
    ]
    .iter()
    .chain(DRILL)
    .chain(TAP)
    .chain(THREAD)
    .all(|&key| match (a.get(key), b.get(key)) {
        (Some(l), Some(r)) => same(l, r),
        (None, None) => true,
        _ => false,
    })
}

pub(super) fn records(raw: &str) -> Checked<Vec<Value>> {
    check(
        len(raw) <= 20 * 1024 * 1024,
        "A biblioteca de presets deve ter até 20 MB.",
    )?;
    let data: Value = serde_json::from_str(raw.trim_start_matches('\u{feff}'))
        .map_err(|_| "Arquivo de presets não é um JSON válido.")?;
    let version = n(&data["version"]);
    check(
        data["format"] == PRESETS && integer(&data["version"], 4.0) && data["presets"].is_array(),
        "Formato ou versão da biblioteca de presets não reconhecido.",
    )?;
    let mut entries = Vec::new();
    let mut ids = HashSet::new();
    let mut pairs = HashSet::new();
    let rows = data["presets"].as_array().unwrap();
    check(rows.len() <= 2500, LIMIT)?;
    for row in rows {
        let mut p = row.clone();
        check(
            version < 2.0 || p.get("operations").is_some(),
            "O backup deve conter os parâmetros de todas as operações.",
        )?;
        if version == 2.0 && p["operations"].is_object() && p["operations"].get("profile2d").is_none() {
            p["operations"]["profile2d"] = p["operations"]["contours2d"].clone();
        }
        let p = validate_preset(&p)?;
        let id = text(&p["id"]);
        check(identifier(id, 120), "Identificador do preset inválido.")?;
        check(
            ids.insert(id.to_owned()),
            "A biblioteca contém identificadores de presets repetidos.",
        )?;
        check(
            pairs.insert((text(&p["toolId"]).to_owned(), text(&p["material"]).to_owned())),
            "Cada ferramenta pode ter apenas um preset por material.",
        )?;
        entries.push(p);
    }
    Ok(entries)
}

impl Library {
    pub fn save_preset(&mut self, p: &Value, existing: Option<&str>, new_id: &str) -> Checked<Value> {
        let mut item = validate_preset(p)?;
        let id = existing
            .unwrap_or_else(|| item["id"].as_str().unwrap_or(new_id))
            .to_owned();
        let prior = self.presets.iter().position(|v| v["id"] == id.as_str());
        if existing.is_some() {
            let old =
                &self.presets[prior.ok_or("O preset não existe mais. Selecione novamente antes de salvar.")?];
            check(
                item.get("id").is_none() || item["id"] == old["id"],
                "Não é possível alterar o identificador de um preset existente.",
            )?;
            check(
                item["toolId"] == old["toolId"] && item["material"] == old["material"],
                "Não é possível mudar a ferramenta ou o material de um preset existente.",
            )?;
        }
        check(
            !self.presets.iter().any(|v| {
                existing != v["id"].as_str()
                    && (v["id"] == id.as_str()
                        || v["toolId"] == item["toolId"] && v["material"] == item["material"])
            }),
            "Já existe um preset desta ferramenta para este material.",
        )?;
        item["id"] = json!(id);
        if complete(&item) {
            item["needsReview"] = json!(false);
            item["reviewReason"] = json!("");
        }
        let item = validate_preset(&item)?;
        let mut draft = self.clone();
        match prior {
            Some(i) => draft.presets[i] = item.clone(),
            None => draft.presets.push(item.clone()),
        }
        draft.validate_size()?;
        *self = draft;
        Ok(item)
    }

    pub fn import_presets(&mut self, raw: &str, replace: bool) -> Checked<Value> {
        let mut draft = self.clone();
        let (mut added, mut updated, mut skipped) = (0, 0, 0);
        for mut item in records(raw)? {
            let pair = |v: &Value| v["toolId"] == item["toolId"] && v["material"] == item["material"];
            check(!draft.presets.iter().any(|v|v["id"]==item["id"]&&!pair(v)),
                "Importação cancelada: um identificador pertence a outra ferramenta ou material. Nenhum preset foi alterado.")?;
            if let Some(i) = draft.presets.iter().position(pair) {
                item["id"] = draft.presets[i]["id"].clone();
                if same(&draft.presets[i], &item) {
                    skipped += 1;
                    continue;
                }
                check(replace,&format!("Importação cancelada: o preset \"{}\" já existe com outros dados. Nenhum preset foi alterado.",
                    text(&item["name"])))?;
                draft.presets[i] = item;
                updated += 1;
            } else {
                draft.presets.push(item);
                added += 1;
            }
        }
        draft.validate_size()?;
        *self = draft;
        Ok(json!({"added":added,"updated":updated,"skipped":skipped}))
    }
}
