//! Default selection is for new operations only. Saved operations own their snapshots.
use super::{cutter::*, *};
fn factory() -> &'static [Value] {
    catalog()["tools"].as_array().unwrap()
}

fn imperial(t: &Value) -> bool {
    text(&t["id"]).starts_with("default-inch-") && factory().iter().any(|x| x["id"] == t["id"])
}
fn drill_example(kind: &str) -> Checked<Value> {
    let example = match kind {
        "twist" => json!({"diameter":4,"drillAngle":118,"flute":15,"flutes":2}),
        "center" => {
            json!({"drillKind":kind,"diameter":6,"drillAngle":60,"drillTipDiameter":2,"drillPilotLength":2.5,
            "drillPilotAngle":118,"flute":10,"flutes":2,"shankDiameter":6})
        }
        "countersink" => {
            json!({"drillKind":kind,"diameter":12,"drillAngle":90,"drillTipDiameter":1,"flute":6,"flutes":3,"shankDiameter":8})
        }
        "reamer" => {
            json!({"drillKind":kind,"diameter":6,"drillAngle":90,"drillTipDiameter":5.6,"flute":20,"flutes":6,"shankDiameter":6})
        }
        "boring" => return Err(BORING.into()),
        _ => return Err("Tipo de broca inválido.".into()),
    };
    Ok(example)
}

pub(super) fn builtin(t: &Value) -> bool {
    factory().iter().any(|v| v["id"] == t["id"] && v["name"] == t["name"])
}

impl Library {
    pub fn default_tool(&self, operation: &str, subtype: Option<&str>) -> Checked<Value> {
        let available = |num: u16| self.tools.iter().all(|v| n(&v["toolNumber"]) != f64::from(num));
        let fallback = |mut sample: Value| -> Checked<Value> {
            let preferred = n(&sample["toolNumber"]) as u16;
            let number = if preferred != 0 && available(preferred) {
                preferred
            } else {
                (1..=999)
                    .find(|&i| available(i))
                    .ok_or("Não há número T disponível para a ferramenta padrão.")?
            };
            sample.as_object_mut().unwrap().shift_remove("id");
            sample["toolNumber"] = json!(number);
            Ok(sample)
        };
        let kind = |k: &str| self.tools.iter().find(|v| v["tool"] == k);
        let vbit = || {
            let mut sample = factory()
                .iter()
                .find(|v| v["tool"] == "vbit" && n(&v["vAngle"]) == 90.0)
                .unwrap()
                .clone();
            sample.as_object_mut().unwrap().shift_remove("toolNumber");
            fallback(sample)
        };
        match operation{
            "screwSeat" if subtype==Some("countersink")=>{
                let mut candidates:Vec<_>=self.tools.iter().filter(|t|t["tool"]=="vbit"&&n(&t["vAngle"])==90.0).collect();
                candidates.sort_by(|a,b|n(&b["flute"]).total_cmp(&n(&a["flute"])));
                candidates.first().map_or_else(vbit,|v|Ok((*v).clone()))
            },
            "thread"|"tap"=>{
                let tap=operation=="tap";
                let preferred=self.tools.iter().find(|v|tap&&v["tool"]=="tap"&&!builtin(v));
                let example=&catalog()[if tap{"tapToolDefaults"}else{"threadToolDefaults"}];
                preferred.or_else(||kind(text(&example["tool"]))).cloned().map_or_else(||fallback(example.clone()),Ok)
            },
            "chamfer"=>{
                let mut candidates=self.tools.iter().filter(|t|chamfer(text(&t["tool"]))&&reference_cutter(t).is_ok());
                candidates.clone().find(|t|t["tool"]=="vbit"&&n(&t["vAngle"])==90.0)
                    .or_else(||candidates.clone().find(|t|t["tool"]=="vbit")).or_else(||candidates.next()).cloned().map_or_else(vbit,Ok)
            },
            "vcarve"|"trace"|"photo"=>kind("vbit").cloned().map_or_else(||fallback(
                json!({"tool":"vbit","diameter":6,"vAngle":60,"tipDiameter":0,"flute":6,"flutes":2,"feed":600,"plunge":120,"rpm":12000})
            ),Ok),
            "drill"=>{
                let k=subtype.unwrap_or("twist");
                check(k!="boring",BORING)?;
                if let Some(t)=self.tools.iter().find(|v|v["tool"]=="drill"&&v["drillKind"].as_str().unwrap_or("twist")==k){
                    return Ok(t.clone());
                }
                let mut v=drill_example(k)?;
                v["tool"]=json!("drill");
                fallback(v)
            },
            _=>{
                let parallel=matches!(operation,"parallel"|"zContour"|"scallop");
                let preset=&factory()[usize::from(parallel)];
                let mut candidates=self.tools.iter().filter(|t|match operation{
                    "bore"|"screwSeat"=>t["tool"]=="flat",
                    "zContour"|"scallop"=>t["tool"]=="ball",
                    _=>matches!(text(&t["tool"]),"flat"|"ball"|"tapered-ball")
                });
                let suitable=|t:&&Value|t["tool"]==preset["tool"]&&(!parallel||n(&t["diameter"])==4.0)&&!imperial(t);
                candidates.clone().find(|t|same(&t["toolNumber"],&preset["toolNumber"]))
                    .or_else(||candidates.clone().find(|t|suitable(t)&&t["id"]==preset["id"]))
                    .or_else(||candidates.clone().find(|t|["tool","diameter","flute"].iter().all(|&k|same(&t[k],&preset[k]))))
                    .or_else(||candidates.find(suitable)).cloned().map_or_else(||fallback(preset.clone()),Ok)
            }
        }
    }
}

/// Equivalent structured key to projectToolKey. Compare with same_project_tool, never by T number alone.
pub fn project_tool_key(t: &Value) -> Value {
    let mut parts = vec![
        t["toolNumber"].clone(),
        t["tool"].clone(),
        t["diameter"].clone(),
        t["flute"].clone(),
        t.get("flutes").cloned().unwrap_or(json!(2)),
        t["reach"].clone(),
        t["shankDiameter"].clone(),
        t["taperAngle"].clone(),
    ];
    let mut profile = json!({});
    let extra: &[&str] = match text(&t["tool"]) {
        "tap" => {
            copy(&mut profile, t, TAP);
            parts.push(profile);
            &[]
        }
        "drill" => {
            match t["drillKind"].as_str().unwrap_or("twist") {
                "twist" => copy(&mut profile, t, &["drillAngle"]),
                "boring" => copy(&mut profile, t, &["drillKind"]),
                kind => {
                    copy(&mut profile, t, &["drillKind", "drillAngle", "drillTipDiameter"]);
                    if kind == "center" && n(&t["drillTipDiameter"]) > 0.0 {
                        copy(&mut profile, t, &["drillPilotLength", "drillPilotAngle"]);
                    }
                }
            }
            parts.push(profile);
            &[]
        }
        "threadMill" => THREAD,
        "form" => &["formProfile"],
        "barrel" => &["tipDiameter", "cornerRadius", "barrelRadius"],
        "bull" | "roundover" => &["cornerRadius"],
        "face-mill" => &["leadAngle", "bodyDiameter", "bodyLength"],
        "dovetail" => &["dovetailAngle", "neckDiameter", "neckLength"],
        "vbit" => &["tipDiameter", "vAngle"],
        "keyhole" | "t-slot" => {
            parts.extend([
                t["neckDiameter"].clone(),
                t["neckLength"].clone(),
                json!(t["neckCutting"] == true),
                json!(t["keyholePlunge"] == true),
            ]);
            &[]
        }
        _ => &[],
    };
    for &key in extra.iter().chain(&["feed", "plunge", "rpm"]) {
        parts.push(t[key].clone());
    }
    Value::Array(parts)
}

pub fn same_project_tool(a: &Value, b: &Value) -> bool {
    same(&project_tool_key(a), &project_tool_key(b))
}
