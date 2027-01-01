//! One-time library markers. Storage must publish the validated data before its markers.
//! This never runs on saved operation snapshots.
use super::{cutter::*, *};

const MILL: &str = "oficina-cam.default-tools.v1";
const SHANK: &str = "oficina-cam.default-mill-shanks.v1";
const WOOD: &str = "oficina-cam.default-wood-drill.v1";
const HSS: &str = "oficina-cam.default-hss-drills.v1";
const VBIT: &str = "oficina-cam.default-vbits.v1";
const UNDERCUT: &str = "oficina-cam.default-wood-undercuts.v1";
const SPECIAL: &str = "oficina-cam.default-special-mills.v1";
const ROUNDOVER: &str = "oficina-cam.default-roundover.v1";
const BARREL: &str = "oficina-cam.default-barrel.v1";
const THREAD_MILL: &str = "oficina-cam.default-thread-mills.v1";
const TAPS: &str = "oficina-cam.default-taps.v1";
const IMPERIAL: &str = "oficina-cam.default-inch-end-mills.v1";
pub const CUTTING: &str = "oficina-cam.tool-cutting-defaults.v2";
pub const SEED_KEYS: [&str; 12] = [
    MILL,
    SHANK,
    WOOD,
    HSS,
    VBIT,
    UNDERCUT,
    SPECIAL,
    ROUNDOVER,
    BARREL,
    THREAD_MILL,
    TAPS,
    IMPERIAL,
];

fn group(t: &Value) -> &'static str {
    match n(&t["toolNumber"]) as u16 {
        1..=3 => MILL,
        4 => WOOD,
        5..=7 => HSS,
        8..=10 => VBIT,
        11..=13 => UNDERCUT,
        14..=16 => SPECIAL,
        17 => ROUNDOVER,
        18 => BARREL,
        19..=20 => THREAD_MILL,
        21..=22 => TAPS,
        23..=29 => IMPERIAL,
        _ => unreachable!("catalog has 29 entries"),
    }
}
fn matches(t: &Value, p: &Value) -> bool {
    let eq = |key: &str| match (t.get(key), p.get(key)) {
        (Some(a), Some(b)) => same(a, b),
        (None, None) => true,
        _ => false,
    };
    if !["tool", "diameter", "flute"].iter().all(|&key| eq(key)) {
        return false;
    }
    let k = text(&t["tool"]);
    let shaft = || same(t.get("shankDiameter").unwrap_or(&t["diameter"]), &p["shankDiameter"]) && eq("flutes");
    match k {
        _ if group(p) == IMPERIAL => shaft(),
        "vbit" => shaft() && eq("vAngle") && eq("tipDiameter"),
        "tap" => eq("shankDiameter") && TAP.iter().all(|&key| eq(key)),
        "threadMill" => eq("flutes") && THREAD.iter().all(|&key| eq(key)),
        "drill" => t["drillKind"].as_str().unwrap_or("twist") == "twist" && eq("drillAngle"),
        _ if undercut(k) => [
            "flutes",
            "shankDiameter",
            "neckDiameter",
            "neckLength",
            "dovetailAngle",
            "neckCutting",
            "keyholePlunge",
        ]
        .iter()
        .all(|&key| eq(key)),
        _ if special(k) => [
            "flutes",
            "shankDiameter",
            "cornerRadius",
            "barrelRadius",
            "tipDiameter",
            "taperAngle",
            "leadAngle",
            "bodyDiameter",
            "bodyLength",
        ]
        .iter()
        .all(|&key| eq(key)),
        _ => k != "tapered-ball" || eq("taperAngle"),
    }
}
fn first_spare(t: &Value, pending: impl Fn(&str) -> bool) -> u16 {
    let k = text(&t["tool"]);
    let late = undercut(k) || k == "vbit";
    let special_set = late || special(k);
    let threaded = special_set || k == "threadMill";
    let taps = threaded || k == "tap";
    if pending(IMPERIAL) && (group(t) == IMPERIAL || taps) {
        30
    } else if pending(TAPS) && taps {
        23
    } else if pending(THREAD_MILL) && threaded {
        21
    } else if pending(BARREL) && special_set {
        19
    } else if pending(ROUNDOVER) && special_set {
        18
    } else if special(k) || late && pending(SPECIAL) {
        17
    } else if undercut(k) || k == "vbit" && pending(UNDERCUT) {
        14
    } else if k == "vbit" {
        11
    } else {
        1
    }
}

impl Library {
    /// Reads only the legacy key/value flags. Returns markers for the host to persist after the data.
    pub fn seed_defaults(&mut self, flags: &Value) -> Checked<Vec<&'static str>> {
        let pending = |key: &str| flags[key] != "1";
        let mut draft = self.clone();
        let factory = catalog()["tools"].as_array().unwrap();
        if pending(SHANK) && !pending(MILL) {
            for p in &factory[..3] {
                if let Some(t) = draft
                    .tools
                    .iter_mut()
                    .find(|t| t["id"] == p["id"] && t.get("shankDiameter").is_none())
                {
                    let mut prior = p.clone();
                    prior.as_object_mut().unwrap().shift_remove("shankDiameter");
                    prior["toolNumber"] = t["toolNumber"].clone();
                    if same(&validate_tool(t)?, &validate_tool(&prior)?) {
                        t["shankDiameter"] = p["shankDiameter"].clone();
                    }
                }
            }
        }
        for p in factory {
            if draft.tools.len() >= 500 {
                break;
            }
            if !pending(group(p)) || draft.tools.iter().any(|t| t["id"] == p["id"] || matches(t, p)) {
                continue;
            }
            let mut t = p.clone();
            let free = |num: &u16| {
                !draft
                    .tools
                    .iter()
                    .any(|other| n(&other["toolNumber"]) == f64::from(*num))
            };
            if !free(&(n(&p["toolNumber"]) as u16)) {
                t["toolNumber"] = json!((first_spare(p, pending)..=999)
                    .find(free)
                    .ok_or("Não há número T disponível para cadastrar as ferramentas padrão.")?);
            }
            draft.save_tool(&t, None, text(&t["id"]))?;
        }
        *self = draft;
        Ok(SEED_KEYS.into_iter().filter(|key| pending(key)).collect())
    }
    pub fn migrate_cutting(&mut self, flags: &Value) -> Checked<bool> {
        if flags[CUTTING] == "1" {
            return Ok(false);
        }
        let mut draft = self.clone();
        for t in &mut draft.tools {
            if !matches!(text(&t["tool"]), "flat" | "ball" | "tapered-ball")
                || catalog()["tools"].as_array().unwrap()[22..]
                    .iter()
                    .any(|x| x["id"] == t["id"])
            {
                continue;
            }
            check(n(&t["flute"])<=40.0,&format!(concat!("T{}: corte útil maior que 40 mm. ",
                "O comprimento livre de 40 mm seria inválido; revise esse cadastro antes de atualizar os padrões."),t["toolNumber"]))?;
            let speed = if t["tool"] == "tapered-ball" { 18000 } else { 15000 };
            merge(t, &json!({"feed":1800,"plunge":300,"reach":40,"rpm":speed}));
            let clean = validate_tool(t)?;
            *t = json!({"id":t["id"]});
            merge(t, &clean);
        }
        *self = draft;
        Ok(true)
    }
}
