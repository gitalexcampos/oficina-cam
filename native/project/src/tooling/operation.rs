//! Tool linkage and per-material settings for a single active operation.
//! These functions produce edited parameters. They never confer plunge permission or a valid result.
use super::{cutter::*, preset::*, *};

const UNLINKED: &str = concat!(
    "Aplique uma fresa cadastrada à operação para consultar os presets dela. ",
    "Seus parâmetros atuais serão preservados até aplicar."
);
const CHANGED: &str = "O cadastro mudou. Selecione a ferramenta novamente.";
const LIMITS: &str = "O preset excede os limites da máquina ou da ferramenta.";
const UNSUPPORTED: &str = "O preset não é compatível com a operação atual.";

fn drill_kind(t: &Value) -> &str {
    t["drillKind"].as_str().unwrap_or("twist")
}
fn filters(t: &Value, p: &Value) -> bool {
    let k = text(&t["tool"]);
    let op = text(&p["operation"]);
    if (op == "tap") != (k == "tap") {
        return false;
    }
    match op {
        "tap" => true,
        "screwSeat" => t["tool"] == p["tool"],
        "chamfer" => chamfer(k) && reference_cutter(t).is_ok(),
        "thread" => k == "threadMill",
        "bore" => k == "flat",
        "drill" => k == "drill" && drill_kind(t) == drill_kind(p),
        _ => matches!(k, "flat" | "ball" | "tapered-ball"),
    }
}

fn tool_allowed(t: &Value, p: &Value) -> bool {
    let k = text(&t["tool"]);
    let op = text(&p["operation"]);
    if op == "profile2d" && p["profilePassMode"] == "vertical" && k != "flat" {
        return false;
    }
    compatible(t, p, false, false)
}

// The compact list is deliberately wider than the application check.
// A visible entry alone cannot authorize a change to an operation.
fn compatible(t: &Value, p: &Value, listing: bool, assembly: bool) -> bool {
    let k = text(&t["tool"]);
    let op = text(&p["operation"]);
    let assembly = assembly || p.get("assemblyIds").is_some() || p["assemblyParts"] == true;
    let xyz = p.get("rotaryAngle").is_none()
        && p["rotaryFinish"] != true
        && p["cylinderTrace"].is_null()
        && p.get("workbench").is_none_or(|v| v == "xyz");
    if op == "tap" || k == "tap" {
        return op == "tap" && k == "tap";
    }
    if op == "drill" {
        let kind = match text(&p["drillCycle"]) {
            "ream" => "reamer",
            "center" => "center",
            "countersink" => "countersink",
            _ => "twist",
        };
        return if k == "flat" {
            xyz && !assembly && matches!(text(&p["drillCycle"]), "simple" | "peck")
        } else {
            k == "drill" && drill_kind(t) == kind
        };
    }
    if op == "screwSeat" {
        return k == if p["seatType"] == "countersink" { "vbit" } else { "flat" };
    }
    if op == "bore" {
        return k == "flat";
    }
    if op == "thread" || k == "threadMill" {
        return op == "thread" && k == "threadMill";
    }
    if op == "chamfer" {
        return chamfer(k) && (!special(k) || xyz) && reference_cutter(t).is_ok();
    }
    if special(k) {
        if !xyz
            || assembly && (op == "trace" || op == "profile2d" && p["areaMode"] == "model-lines")
            || op == "adaptive3d"
                && (p["adaptiveEngagement"] == true
                    || matches!(text(&p["adaptiveStrategy"]), "engagement" | "trochoidal" | "auto"))
        {
            return false;
        }
        return match k {
            "barrel" => matches!(op, "parallel" | "zContour"),
            "face-mill" => op == "face",
            "roundover" => matches!(op, "profile2d" | "trace"),
            "form" if matches!(op, "parallel" | "zContour") => !assembly && super::form::convex(t),
            "form" => matches!(op, "profile2d" | "trace") && (!assembly || !super::form::lateral(t)),
            _ => matches!(
                op,
                "face" | "trace" | "profile2d" | "contours2d" | "adaptive3d" | "parallel" | "rough"
            ),
        };
    }
    if undercut(k) {
        return xyz && !assembly && matches!(op, "trace" | "profile2d");
    }
    if listing && !matches!(op, "scallop" | "zContour" | "vcarve") {
        return k != "drill" && (k != "vbit" || op == "trace");
    }
    match op {
        "face" | "contours2d" | "adaptive3d" | "adaptive2d" | "profile2d" => k == "flat",
        "scallop" | "zContour" => k == "ball",
        "vcarve" => k == "vbit",
        "trace" => k != "drill",
        "parallel" | "rough" => matches!(k, "flat" | "ball" | "tapered-ball"),
        _ => false,
    }
}

impl Library {
    pub(crate) fn listed(t: &Value, p: &Value, assembly: bool) -> bool {
        compatible(t, p, true, assembly)
    }

    pub(crate) fn option_label(t: &Value, lang: oficina_parity::editor::preferences::Language) -> String {
        let name = text(&t["name"]);
        let name = if !super::selection::builtin(t) {
            name.to_owned()
        } else if let Some((kind, size)) = name.split_once(" · ").filter(|(_, s)| s.ends_with('″')) {
            format!("{} · {size}", lang.text(kind))
        } else {
            lang.text(name).to_owned()
        };
        format!("T{} · {name} · Ø{}", number(n(&t["toolNumber"])), number(n(&t["diameter"])))
    }
}

fn shape_defaults(p: &mut Value, t: &Value) {
    let kind = text(&t["tool"]);
    if kind == "barrel" || kind == "form" && matches!(text(&p["operation"]), "parallel" | "zContour") {
        p["parallelMultiLayer"] = json!(false);
        p["zPrecleared"] = json!(false);
        if kind == "form" {
            p["smoothPath"] = json!(false);
            p["scallopRefine"] = json!(false);
        }
    } else if matches!(kind, "roundover" | "form") && p["operation"] != "chamfer" {
        merge(p, &json!({"limitTopRef":"stock-top","limitTopOffset":0,"allowance":0}));
        if p["operation"] == "profile2d" {
            merge(p, &json!({"profileWidth":0,"profileTabs":false,"profileTabPoints":[]}));
            if kind == "roundover" {
                p["limitBottomRef"] = json!("stock-top");
                p["limitBottomOffset"] = json!(-n(&t["cornerRadius"]));
            } else {
                if super::form::lateral(t) {
                    if p["areaMode"] != "model-lines" {
                        merge(
                            p,
                            &json!({"profileLines":[],"profileLineSide":"center","profileOffsetEnabled":false}),
                        );
                    }
                    merge(p, &json!({"areaMode":"model-lines","profilePassMode":"single"}));
                }
                if p["limitBottomRef"] == "spoilboard" {
                    p["limitBottomRef"] = json!("stock-bottom");
                }
            }
        } else if kind == "roundover" {
            merge(
                p,
                &json!({"depth":t["cornerRadius"],"limitBottomRef":"stock-bottom","limitBottomOffset":0}),
            );
        }
    }
    if matches!(kind, "keyhole" | "t-slot") {
        p["slotPrepared"] = json!(false);
    }
}

/// The proposal is only a preview. Revalidate the operation, the effective values and the selected
/// material against the current library at apply time, as in material-presets-ui.js.
#[derive(Clone, Debug)]
pub struct PresetPreview {
    material: String,
    context: Value,
    proposal: Value,
}
impl PresetPreview {
    pub fn proposal(&self) -> &Value {
        &self.proposal
    }
    pub fn apply(&self, library: &Library, p: &Value, busy: bool) -> Checked<Value> {
        check(!busy, "Aguarde o cálculo terminar antes de aplicar um preset.")?;
        let next = library.preview(&self.material, p)?;
        check(
            same(&self.context, &next.context) && same(&self.proposal["changes"], &next.proposal["changes"]),
            "A operação ou a fresa mudou. Confira o preset na biblioteca e aplique novamente.",
        )?;
        library.apply_preset(&self.material, p, false)
    }
}

impl Library {
    pub fn preview(&self, material: &str, p: &Value) -> Checked<PresetPreview> {
        let mut context = json!({"flutes":p.get("flutes").cloned().unwrap_or(json!(2))});
        copy(
            &mut context,
            p,
            &[
                "operation",
                "libraryToolId",
                "tool",
                "diameter",
                "taperAngle",
                "drillAngle",
                "drillCycle",
                "flute",
                "reach",
                "drillPeck",
                "feed",
                "rpm",
                "plunge",
                "step",
                "adaptiveLoad",
                "depth",
                "adaptiveFineStep",
                "adaptiveHelixDiameter",
                "adaptiveRampAngle",
            ],
        );
        Ok(PresetPreview {
            material: material.into(),
            context,
            proposal: self.proposal(material, p)?,
        })
    }
    pub fn copy_tool(&self, id: &str, shown: &Value, params: &Value) -> Checked<Value> {
        let t = self
            .tools
            .iter()
            .find(|v| v["id"] == id)
            .ok_or("A ferramenta não está mais na biblioteca.")?;
        check(same(t, shown), CHANGED)?;
        check(tool_allowed(t, params), KIND)?;
        let op = text(&params["operation"]);
        let mut p = params.clone();
        let fields = p.as_object_mut().ok_or(KIND)?;
        for &k in [
            "formProfile",
            "barrelRadius",
            "cornerRadius",
            "vAngle",
            "tipDiameter",
            "leadAngle",
            "bodyDiameter",
            "bodyLength",
            "dovetailAngle",
            "neckCutting",
            "keyholePlunge",
            "drillAngle",
        ]
        .iter()
        .chain(DRILL)
        .chain(THREAD)
        .chain(TAP)
        {
            // These dimensions describe the workpiece outside tapping.
            if op == "thread" && matches!(k, "threadPitch" | "threadHand")
                || k == "pilotDiameter" && matches!(op, "thread" | "bore" | "screwSeat" | "drill")
            {
                continue;
            }
            fields.shift_remove(k);
        }
        for (k, v) in t.as_object().unwrap() {
            if !matches!(k.as_str(), "id" | "name" | "notes" | "holderDiameter" | "holderLength") {
                p[k] = v.clone();
            }
        }
        p["libraryToolId"] = json!(id);
        for k in ["feed", "plunge", "rpm", "reach", "shankDiameter"] {
            p[k] = t[k].clone();
        }
        p["taperAngle"] = t.get("taperAngle").cloned().unwrap_or(json!(5));
        if op == "drill" && t["tool"] == "flat" {
            p["feed"] = t["plunge"].clone();
            p["drillAngle"] = json!(180);
        }
        if op == "chamfer" {
            p["chamferPrepared"] = json!(false);
        }
        if op == "tap" {
            // fillTapping carries the start height, but clears the measured pilot depth.
            p["tapConfirmed"] = json!(false);
            p["drillPilotDepth"] = Value::Null;
        }
        if op == "drill" && t["tool"] == "drill" {
            p["plunge"] = p["feed"].clone();
        }
        if matches!(op, "bore" | "thread" | "screwSeat" | "tap")
            || op == "drill" && matches!(text(&p["drillCycle"]), "ream" | "countersink")
        {
            p["blankConfirmed"] = json!(false);
        }
        shape_defaults(&mut p, t);
        Ok(p)
    }

    pub fn resolve(&self, p: &Value) -> Option<&Value> {
        let mut compatible = self.tools.iter().filter(|t| filters(t, p));
        if !empty(&p["libraryToolId"]) {
            return compatible.find(|t| t["id"] == p["libraryToolId"]);
        }
        let current = reference_cutter(p).ok()?;
        let mut matches = compatible.filter(|t| reference_cutter(t).is_ok_and(|v| same(&v, &current)));
        let first = matches.next()?;
        matches.next().is_none().then_some(first)
    }
    pub fn materials(&self, p: &Value) -> Vec<Value> {
        if matches!(text(&p["operation"]), "vcarve" | "trace") {
            return vec![];
        }
        let Some(t) = self.resolve(p) else { return vec![] };
        self.presets
            .iter()
            .filter(|v| v["toolId"] == t["id"])
            .map(|v| {
                let m = text(&v["material"]);
                let label = match m {
                    "hardwood" => "Madeira dura · Ipê, Jatobá, Roxinho",
                    "aluminum" => "Alumínio",
                    _ => MATERIALS
                        .iter()
                        .find(|(id, _)| *id == m)
                        .map(|x| x.1)
                        .unwrap_or_else(|| text(&v["name"])),
                };
                json!({"id":m,"label":label})
            })
            .collect()
    }
    pub fn proposal(&self, material: &str, p: &Value) -> Checked<Value> {
        let tool = self.resolve(p).ok_or(UNLINKED)?;
        let record = self
            .presets
            .iter()
            .find(|v| v["toolId"] == tool["id"] && v["material"] == material)
            .ok_or("O preset desta fresa não está disponível. Abra a biblioteca de presets.")?;
        let op = text(&p["operation"]);
        let profile = match op {
            "screwSeat" if p["tool"] == "vbit" => "chamfer",
            "bore" | "screwSeat" => "contours2d",
            _ => op,
        };
        check(
            catalog()["operations"].get(profile).is_some(),
            "Selecione uma operação válida.",
        )?;
        let settings = record["operations"].get(profile).ok_or(UNSUPPORTED)?;
        if record["needsReview"] == true {
            let reason = text(&record["reviewReason"]);
            return Err(if reason.is_empty() {
                "Revise os avanços e a ferramenta deste preset na biblioteca antes de aplicar."
            } else {
                reason
            }
            .into());
        }
        let reference = &record["referenceCutter"];
        check(
            same_cutter(&reference_cutter(tool)?, reference),
            "A ferramenta cadastrada mudou. Revise e salve o preset com a referência atual.",
        )?;
        check(same_cutter(&reference_cutter(p)?,reference),concat!("A geometria, o número de cortes ou o comprimento livre da operação ",
            "não corresponde à ferramenta de referência do preset. Aplique a ferramenta cadastrada ou revise o preset."))?;
        check(
            !matches!(profile, "face" | "contours2d" | "profile2d" | "adaptive3d") || p["tool"] == "flat",
            "Esta operação exige fresa de topo reto.",
        )?;
        let mut output = json!({"label":record["name"],"changes":{}});
        let changes = &mut output["changes"];
        match op {
            "tap" => copy(changes, settings, &["rpm"]),
            "thread" | "bore" | "chamfer" | "screwSeat" => copy(changes, settings, &["feed", "plunge", "rpm"]),
            "drill" => {
                copy(changes, settings, &["feed", "rpm"]);
                if matches!(text(&p["drillCycle"]), "peck" | "chipBreak") && !settings["drillPeck"].is_null() {
                    check(n(&settings["drillPeck"]) <= n(&p["flute"]), LIMITS)?;
                    changes["drillPeck"] = settings["drillPeck"].clone();
                }
            }
            _ => milling_proposal(&mut output, p, record, settings)?,
        }
        Ok(output)
    }
    /// Re-resolve the active draft on apply. Never trust changes supplied by a preview.
    pub fn apply_preset(&self, material: &str, p: &Value, busy: bool) -> Checked<Value> {
        check(
            !(p["operation"] == "profile2d" && p["profilePassMode"] == "vertical"),
            UNSUPPORTED,
        )?;
        check(!busy, "Aguarde a tarefa atual terminar.")?;
        let proposal = self.proposal(material, p)?;
        let changes = &proposal["changes"];
        let d = n(&p["diameter"]);
        if p["adaptiveEngagement"] == true && changes["adaptiveLoad"].is_number() {
            let load = n(&changes["adaptiveLoad"]);
            check(
                load <= d / 2.0 + 1e-9 && load >= d * 0.011 - 1e-9,
                "No Adaptativo 3D, use carga radial entre 1,1% e 50% do diâmetro da fresa.",
            )?;
        }
        let mut updated = p.clone();
        if p["operation"] == "tap" {
            updated["tapConfirmed"] = json!(false);
        }
        merge(&mut updated, changes);
        Ok(updated)
    }
}

fn milling_proposal(output: &mut Value, p: &Value, record: &Value, settings: &Value) -> Checked<()> {
    let op = text(&p["operation"]);
    let d = n(&p["diameter"]);
    let round = |v: f64| ((v + 1e-10) * 1000.0).floor() / 1000.0;
    let step = round(d * n(&settings["stepPercent"]) / 100.0);
    check(step > 0.0, "Passo lateral abaixo da precisão suportada.")?;
    let changes = &mut output["changes"];
    copy(changes, settings, &["feed", "rpm", "plunge"]);
    changes[if op == "adaptive3d" { "adaptiveLoad" } else { "step" }] = json!(step);
    let mut notes =
        vec!["Preset da ferramenta cadastrada. Os percentuais usam o diâmetro da ferramenta atual.".to_string()];
    if record["notes"] != "" {
        notes.push(text(&record["notes"]).to_owned());
    }
    let mut axial = Value::Null;
    if matches!(op, "rough" | "adaptive3d" | "profile2d") || op == "face" && p["faceMultiPass"] == true {
        let requested = d * n(&settings["depthPercent"]) / 100.0;
        let depth = round(requested.min(n(&p["flute"])).min(n(&p["reach"])));
        check(depth > 0.0, "Descida abaixo da precisão suportada.")?;
        changes["depth"] = json!(depth);
        axial = json!(depth / d * 100.0);
        if depth + 1e-9 < requested {
            notes.push(format!(
                "Descida limitada de {} para {} mm pelo corte útil/comprimento livre informado.",
                number(round(requested)),
                number(depth)
            ));
        }
        if op == "adaptive3d" && !(0.0..=depth).contains(&n(&p["adaptiveFineStep"])) {
            changes["adaptiveFineStep"] = json!(round((d * 0.25).min(depth)));
            notes.push("Subida nas paredes ajustada para caber na descida máxima.".into());
        }
    } else {
        notes.push(
            "Esta operação não usa descida por camadas; apenas velocidades e passo lateral serão aplicados."
                .into(),
        );
    }
    if matches!(op, "parallel" | "contours2d") {
        notes.push(
            "Acabamento pressupõe desbaste prévio. O passo lateral do preset influencia as marcas na superfície."
                .into(),
        );
    }
    let cuts = &record["referenceCutter"]["flutes"];
    let name = match text(&p["tool"]) {
        "flat" => "Topo reto",
        "ball" => "Esférica",
        _ => "Cônica esférica",
    };
    let context = format!("{} · {name} Ø{} mm", text(&catalog()["operations"][op]), number(d));
    merge(
        output,
        &json!({"notes":notes,"context":context,"sources":[],"metrics":{"flutes":cuts,
        "chipLoad":n(&settings["feed"])/(n(&settings["rpm"])*n(cuts)),"radialPercent":settings["stepPercent"],"axialPercent":axial}}),
    );
    Ok(())
}
