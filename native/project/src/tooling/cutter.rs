//! Canonical records for the tool and preset backups, following src/tools/*.
use super::*;
use std::f64::consts::PI;

pub(super) const TAP: &[&str] = &["tapKind", "threadPitch", "threadHand", "pilotDiameter", "tapLeadLength"];
pub(super) const THREAD: &[&str] = &[
    "threadAngle",
    "threadTeeth",
    "threadPitchMin",
    "threadPitchMax",
    "neckDiameter",
    "neckLength",
    "shankDiameter",
];
pub(super) const DRILL: &[&str] = &["drillKind", "drillTipDiameter", "drillPilotLength", "drillPilotAngle"];
pub(super) const KIND: &str = "Ferramenta incompatível com esta operação ou montagem.";
pub(super) const BORING: &str = "Mandrilamento ainda indisponível. Ferramenta somente para cadastro.";
const CUTS: &str = "Número de cortes: informe um inteiro de 1 a 12.";
const SHAFT: &str = "Informe o diâmetro da haste e o comprimento livre reais da fresa.";
const NECK: &str = "O comprimento livre deve cobrir o corte útil e o pescoço.";
const MAX: &str = "O diâmetro máximo de corte não pode ultrapassar 2000 mm.";

pub(super) fn special(k: &str) -> bool {
    matches!(
        k,
        "bull" | "tapered-flat" | "face-mill" | "roundover" | "barrel" | "form"
    )
}
pub(super) fn undercut(k: &str) -> bool {
    matches!(k, "t-slot" | "keyhole" | "dovetail")
}
pub(super) fn chamfer(k: &str) -> bool {
    matches!(k, "vbit" | "tapered-flat" | "form")
}
pub(super) fn rates_only(k: &str) -> bool {
    chamfer(k) || matches!(k, "threadMill" | "tap")
}

fn drill(p: &Value, out: &mut Value) -> Checked<()> {
    let kind = match p.get("drillKind") {
        None => "twist",
        Some(v) => text(v),
    };
    if kind == "boring" {
        out["drillKind"] = json!(kind);
        return Ok(());
    }
    check(
        matches!(kind, "twist" | "center" | "reamer" | "countersink"),
        "Tipo de broca inválido.",
    )?;
    let d = n(&p["diameter"]);
    let tip = if kind == "twist" || p["drillTipDiameter"].is_null() {
        0.0
    } else {
        n(&p["drillTipDiameter"])
    };
    check(
        tip >= 0.0 && tip < d && (kind != "reamer" || tip > 0.0),
        "Informe o diâmetro de entrada ou piloto, menor que o diâmetro da ferramenta.",
    )?;
    let length = |diameter: f64, a: f64| {
        if a == 180.0 {
            0.0
        } else {
            diameter / 2.0 / (a * PI / 360.0).tan()
        }
    };
    let a = n(&p["drillAngle"]);
    check(
        (0.1..=180.0).contains(&a),
        "Ângulo total da ponta da broca inválido (0,1° a 180°).",
    )?;
    out["drillAngle"] = p["drillAngle"].clone();
    if kind != "twist" {
        copy(out, p, &["drillKind", "drillTipDiameter"]);
    }
    let mut pilot = 0.0;
    if kind == "center" && tip > 0.0 {
        pilot = n(&p["drillPilotLength"]);
        let angle = n(&p["drillPilotAngle"]);
        check(
            pilot > 0.0 && (0.1..=180.0).contains(&angle) && pilot + 1e-9 >= length(tip, angle),
            "Confira o comprimento e o ângulo da ponta piloto da broca de centro.",
        )?;
        copy(out, p, &["drillPilotLength", "drillPilotAngle"]);
    }
    check(
        pilot + length(d - tip, a) <= n(&p["flute"]) + 1e-9,
        "A ponta da broca deve caber no comprimento útil.",
    )
}

pub(super) fn tap_feed(tool: &Value, rpm: &Value) -> Checked<f64> {
    let f = n(&tool["threadPitch"]) * n(rpm);
    check(
        integer(rpm, 1e6) && f > 0.0 && f <= 1e6,
        "Confira a rotação inteira do macho e o avanço sincronizado.",
    )?;
    Ok(f)
}

fn thread(p: &Value) -> Checked<()> {
    let size = |k: &str| (0.001..=2000.0).contains(&n(&p[k]));
    let d = n(&p["diameter"]);
    let h = n(&p["flute"]);
    let neck = n(&p["neckDiameter"]);
    check(
        size("diameter") && size("flute"),
        "Confira o diâmetro e a altura da cabeça da fresa de rosca.",
    )?;
    check(
        size("neckDiameter") && neck < d,
        "O diâmetro do pescoço deve ser positivo e menor que o da cabeça.",
    )?;
    check(size("neckLength"), "Informe um comprimento positivo para o pescoço.")?;
    check(size("shankDiameter") && size("reach"), SHAFT)?;
    check(h + n(&p["neckLength"]) <= n(&p["reach"]) + 1e-9, NECK)?;
    let a = n(&p["threadAngle"]);
    check(
        a > 0.0 && a < 180.0,
        "O ângulo do perfil de rosca deve ficar entre 0° e 180°.",
    )?;
    check(integer(&p["threadTeeth"], 64.0), "Informe de 1 a 64 dentes axiais.")?;
    let count = n(&p["threadTeeth"]);
    let min = n(&p["threadPitchMin"]);
    let max = n(&p["threadPitchMax"]);
    check(
        size("threadPitchMin") && size("threadPitchMax") && max >= min,
        "Confira a faixa de passos da fresa de rosca.",
    )?;
    check(
        count == 1.0 || min == max,
        "Para vários dentes axiais, use o mesmo passo mínimo e máximo.",
    )?;
    let tooth = (d - neck) * (a * PI / 360.0).tan();
    check(
        tooth >= 0.001 && tooth + (count - 1.0) * min <= h + 1e-9 && (count == 1.0 || tooth <= min + 1e-9),
        "Os dentes não cabem na altura ou no passo da fresa de rosca.",
    )
}

fn neck(p: &Value, out: &mut Value, k: &str) -> Checked<()> {
    let d = n(&p["diameter"]);
    let h = n(&p["flute"]);
    let w = n(&p["neckDiameter"]);
    let l = n(&p["neckLength"]);
    let shaft = bounded(&p["shankDiameter"], 2000.0) && bounded(&p["reach"], 2000.0);
    if k == "dovetail" {
        let a = n(&p["dovetailAngle"]);
        check(
            a > 0.0 && a < 90.0,
            "O ângulo por lado da fresa rabo de andorinha deve ser maior que 0° e menor que 90°.",
        )?;
        let top = d / 2.0 - h * (a * PI / 180.0).tan();
        check(
            top > 0.0,
            "O ângulo e o corte útil deixam o topo da cabeça sem diâmetro.",
        )?;
        check(
            w > 0.0 && w <= 2.0 * top + 1e-9,
            "O diâmetro do pescoço deve ser positivo e não pode exceder o diâmetro superior da cabeça.",
        )?;
        check(
            (0.0..=2000.0).contains(&l),
            "Informe o comprimento do pescoço, de 0 a 2000 mm.",
        )?;
        check(
            shaft,
            "Informe o diâmetro da haste e o comprimento livre reais da fresa rabo de andorinha.",
        )?;
        out["dovetailAngle"] = p["dovetailAngle"].clone();
    } else {
        check(
            w > 0.0 && w < d,
            "O diâmetro do pescoço deve ser positivo e menor que o da cabeça.",
        )?;
        check(
            l > 0.0 && l <= 2000.0,
            "Informe um comprimento positivo para o pescoço.",
        )?;
        check(shaft, SHAFT)?;
    }
    check(h + l <= n(&p["reach"]), NECK)?;
    copy(out, p, &["neckDiameter", "neckLength"]);
    if k != "dovetail" {
        for key in ["neckCutting", "keyholePlunge"] {
            check(
                p.get(key).is_none_or(Value::is_boolean),
                "Confira as capacidades de corte do pescoço e de mergulho da ferramenta.",
            )?;
        }
        check(
            p["keyholePlunge"] != true || (k == "keyhole" && p["neckCutting"] == true),
            "Somente a Keyhole com pescoço cortante pode ser configurada para mergulho axial.",
        )?;
        out["neckCutting"] = json!(p["neckCutting"] == true);
        if k == "keyhole" {
            out["keyholePlunge"] = json!(p["keyholePlunge"] == true);
        }
    }
    Ok(())
}

fn profile(p: &Value, out: &mut Value, reference: bool) -> Checked<()> {
    let d = n(&p["diameter"]);
    let h = n(&p["flute"]);
    let r = d / 2.0;
    let k = text(&p["tool"]);
    let c = n(&p["cornerRadius"]);
    let reach = n(&p["reach"]);
    let shaft = bounded(&p["shankDiameter"], 2000.0) && bounded(&p["reach"], 2000.0);
    match k {
        "flat" | "ball" => {}
        "tapered-ball" | "tapered-flat" => {
            let angle = n(&p["taperAngle"]);
            check(
                angle > 0.0 && angle <= 45.0,
                "Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total).",
            )?;
            let a = angle * PI / 180.0;
            if k == "tapered-ball" {
                let tangent = r * (1.0 - a.sin());
                check(
                    h >= tangent && r * a.cos() + (h - tangent) * a.tan() <= 1000.0,
                    concat!(
                        "Confira diâmetro da ponta, ângulo e corte útil da fresa cônica. ",
                        "O corte útil deve alcançar o cone e o diâmetro máximo deve ser até 2000 mm."
                    ),
                )?;
            } else {
                check(r + h * a.tan() <= 1000.0, MAX)?;
            }
            out["taperAngle"] = p["taperAngle"].clone();
        }
        "vbit" => {
            let angle = n(&p["vAngle"]);
            let tip = n(&p["tipDiameter"]);
            check(
                angle > 0.0 && angle < 180.0,
                "O ângulo total do V deve estar entre 0 e 180 graus, sem incluir os extremos.",
            )?;
            check(
                tip >= 0.0 && tip < d,
                "O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo.",
            )?;
            copy(out, p, &["vAngle", "tipDiameter"]);
        }
        "drill" => drill(p, out)?,
        "threadMill" => {
            thread(p)?;
            copy(out, p, THREAD);
        }
        "tap" => {
            check(
                matches!(text(&p["tapKind"]), "cut" | "form")
                    && matches!(text(&p["threadHand"]), "left" | "right"),
                "Confira o tipo de macho e o sentido da rosca.",
            )?;
            check(
                shaft && reach >= h,
                "Confira o diâmetro, o comprimento útil, a haste e o comprimento livre do macho.",
            )?;
            let smaller = |key: &str, max: f64| n(&p[key]) > 0.0 && n(&p[key]) < max;
            check(
                smaller("threadPitch", d),
                "Informe um passo positivo menor que o diâmetro do macho.",
            )?;
            check(
                smaller("pilotDiameter", d),
                "Informe o diâmetro de pré-furo indicado pelo fabricante, menor que o diâmetro do macho.",
            )?;
            check(
                smaller("tapLeadLength", h),
                "A entrada do macho deve ser positiva e menor que o comprimento útil.",
            )?;
            copy(out, p, TAP);
            copy(out, p, &["shankDiameter"]);
            if !reference && !empty(&p["rpm"]) {
                let f = tap_feed(p, &p["rpm"])?;
                out["feed"] = json!(f);
                out["plunge"] = json!(f);
            }
        }
        "dovetail" | "t-slot" | "keyhole" => neck(p, out, k)?,
        "bull" | "roundover" => {
            if k == "bull" {
                check(
                    c > 0.0 && c < r && c <= h,
                    concat!(
                        "O raio de canto deve ser maior que zero, menor que metade do diâmetro ",
                        "e não superar o corte útil."
                    ),
                )?;
            } else {
                check(
                    c > 0.0 && c <= r && c <= h,
                    concat!(
                        "O raio de arredondamento deve ser maior que zero e não superar ",
                        "metade do diâmetro nem o corte útil."
                    ),
                )?;
            }
            copy(out, p, &["cornerRadius"]);
        }
        "face-mill" => {
            let lead = n(&p["leadAngle"]);
            check(
                (45.0..=90.0).contains(&lead),
                "O ângulo de posição da pastilha deve ficar entre 45° e 90°.",
            )?;
            check(
                bounded(&p["bodyDiameter"], 2000.0) && bounded(&p["bodyLength"], 2000.0),
                "Informe o diâmetro e o comprimento do corpo da fresa de facear.",
            )?;
            check(shaft, SHAFT)?;
            check(
                reach + 1e-9 >= h + n(&p["bodyLength"]),
                "O comprimento livre deve cobrir as pastilhas e o corpo da fresa.",
            )?;
            check(r + h * ((90.0 - lead) * PI / 180.0).tan() <= 1000.0, MAX)?;
            copy(out, p, &["leadAngle", "bodyDiameter", "bodyLength"]);
        }
        "barrel" => {
            let t = n(&p["tipDiameter"]) / 2.0;
            let b = n(&p["barrelRadius"]);
            let run = r - t - c;
            let centres = b - c;
            let dx = centres - run;
            check(t>=0.0&&c>0.0&&b>r&&b<=2000.0&&run>0.0&&dx>0.0,
                "Confira o diâmetro plano da ponta e os raios de canto e lateral do barril. Os dois arcos devem ser tangentes.")?;
            let peak = c + (run * (centres + dx)).sqrt();
            check(
                h >= peak && h < peak + (r * (2.0 * b - r)).sqrt(),
                "O corte útil deve alcançar o diâmetro máximo do barril e terminar antes de o perfil fechar.",
            )?;
            copy(out, p, &["cornerRadius", "barrelRadius", "tipDiameter"]);
        }
        "form" => out["formProfile"] = super::form::normalize(p, reference)?,
        _ => return Err(KIND.into()),
    }
    Ok(())
}

pub fn validate_tool(p: &Value) -> Checked<Value> {
    check(p.is_object(), "Cadastro de ferramenta inválido.")?;
    let name = text(&p["name"]).trim();
    check(
        !name.is_empty() && len(name) <= 80,
        "Informe um nome de até 80 caracteres.",
    )?;
    check(
        integer(&p["toolNumber"], 999.0),
        "Número da ferramenta: inteiro de 1 a 999.",
    )?;
    let k = text(&p["tool"]);
    check(
        matches!(
            k,
            "flat" | "ball" | "tapered-ball" | "drill" | "vbit" | "threadMill" | "tap"
        ) || special(k)
            || undercut(k),
        KIND,
    )?;
    let cuts = p
        .get("flutes")
        .cloned()
        .unwrap_or_else(|| if k == "face-mill" { Value::Null } else { json!(2) });
    check(integer(&cuts, 12.0), CUTS)?;
    let mut out = json!({"name":name,"toolNumber":n(&p["toolNumber"]) as u16,"tool":k,"flutes":cuts});
    for (key, label, max) in [
        ("diameter", "Diâmetro", 2000),
        ("flute", "Corte útil", 2000),
        ("feed", "Avanço", 1000000),
        ("plunge", "Mergulho", 1000000),
        ("rpm", "Rotação", 1000000),
    ] {
        if k == "tap" && (matches!(key, "feed" | "plunge") || key == "rpm" && empty(&p[key]))
            || k == "drill" && (key == "plunge" || matches!(key, "feed" | "rpm") && empty(&p[key]))
        {
            continue;
        }
        check(
            bounded(&p[key], max as f64),
            &format!("{label}: informe um número maior que zero e até {max}."),
        )?;
        out[key] = p[key].clone();
    }
    for (key, label) in [
        ("reach", "Comprimento livre"),
        ("shankDiameter", "Diâmetro da haste"),
        ("holderDiameter", "Diâmetro do porta-ferramenta"),
        ("holderLength", "Comprimento do porta-ferramenta"),
    ] {
        if empty(&p[key]) {
            continue;
        }
        check(
            bounded(&p[key], 2000.0),
            &format!("{label}: informe um número maior que zero e até 2000 mm, ou deixe em branco."),
        )?;
        check(
            key != "reach" || n(&p[key]) >= n(&p["flute"]),
            "O comprimento livre abaixo da pinça não pode ser menor que o corte útil.",
        )?;
        out[key] = p[key].clone();
    }
    profile(p, &mut out, false)?;
    check(p.get("notes").is_none_or(Value::is_string), "Observações inválidas.")?;
    let notes = text(&p["notes"]).trim();
    check(len(notes) <= 500, "Observações: limite de 500 caracteres.")?;
    out["notes"] = json!(notes);
    Ok(out)
}

pub fn reference_cutter(p: &Value) -> Checked<Value> {
    let k = text(&p["tool"]);
    check(
        chamfer(k) || matches!(k, "flat" | "ball" | "tapered-ball" | "tap" | "drill" | "threadMill"),
        "Geometria da ferramenta inválida.",
    )?;
    let cuts = p.get("flutes").cloned().unwrap_or(json!(2));
    check(integer(&cuts, 12.0), CUTS)?;
    let mut out = json!({"tool":k,"diameter":p["diameter"],"flutes":cuts,"flute":p["flute"]});
    for (key, label) in [
        ("diameter", "Diâmetro"),
        ("flute", "Corte útil"),
        ("reach", "Comprimento livre"),
        ("shankDiameter", "Diâmetro da haste"),
    ] {
        if key == "shankDiameter" && !chamfer(k) || matches!(key, "reach" | "shankDiameter") && empty(&p[key]) {
            continue;
        }
        check(
            bounded(&p[key], 2000.0),
            &format!("{label}: informe um número maior que zero e até 2000."),
        )?;
        out[key] = p[key].clone();
    }
    check(
        empty(&p["reach"]) || n(&p["reach"]) + 1e-9 >= n(&p["flute"]),
        "O Comprimento livre não pode ser menor que o Corte útil da fresa.",
    )?;
    profile(p, &mut out, true)?;
    Ok(out)
}
