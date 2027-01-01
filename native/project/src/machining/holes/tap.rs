//! Rigid tapping, src/cam/2d/tapping.js. Keep the reversal envelope apart
//! from the commanded downstroke. The host still owns the machine profile.
use super::*;
const CAPABILITY: &str =
    "Confirme o G33.1, a rotação atingida, a posição, o índice e a inversão do spindle.";
const MACHINE: &str = "Habilite o rosqueamento sincronizado com macho em Máquinas.";
const CLEARANCE: &str =
    "O pré-furo deve cobrir a inversão e o sobrecurso com folga, sem ultrapassar a base do bloco.";

// Keep document::machine as the gate. For rejected profiles, identify the
// first invalid linear limit in validateMachineProfile's field order.
fn linear_diagnostics(m: &Value) -> Result<()> {
    fn limit(v: &Value, label: &str, max: f64, zero: bool) -> Result<()> {
        if v.as_f64()
            .is_some_and(|x| x <= max && (x > 0. || zero && x == 0.))
        {
            return Ok(());
        }
        let lower = if zero { "de zero" } else { "maior que zero" };
        Err(format!("{label}: informe um número {lower} até {max}."))
    }

    const AXIS: [(&str, &str, f64); 2] = [
        ("maxFeed", "Avanço máximo", 1e6),
        ("acceleration", "Aceleração", 1e5),
    ];
    for (key, label, max) in AXIS.into_iter().chain([
        ("rapidFeed", "Avanço rápido", 1e6),
        ("junctionDeviation", "Desvio de junção da estimativa", 100.),
        ("toolChangeSeconds", "Tempo de troca de ferramenta", 86400.),
        ("holderDiameter", "Diâmetro do porta-ferramenta", 2000.),
        ("holderLength", "Comprimento do porta-ferramenta", 2000.),
    ]) {
        if let Some(v) = m.get(key) {
            if key.starts_with("holder") && (v.is_null() || v == "") {
                continue;
            }
            limit(
                v,
                label,
                max,
                matches!(key, "junctionDeviation" | "toolChangeSeconds"),
            )?;
        }
    }
    let Some(axes) = m.get("axes") else {
        return Ok(());
    };
    let axes = axes.as_object().ok_or("Limites por eixo inválido.")?;
    check(
        axes.keys()
            .all(|key| matches!(key.as_str(), "x" | "y" | "z")),
        "Limites por eixo: use somente X, Y e Z.",
    )?;
    for key in ["x", "y", "z"] {
        let Some(axis) = axes.get(key) else {
            continue;
        };
        let letter = key.to_ascii_uppercase();
        let fields = axis
            .as_object()
            .ok_or_else(|| format!("Eixo {letter} inválido."))?;
        if fields
            .keys()
            .any(|k| !AXIS.iter().any(|(id, _, _)| *id == k.as_str()))
        {
            return Err(format!("Eixo {letter}: use avanço máximo e aceleração."));
        }
        for (id, label, max) in AXIS {
            if let Some(v) = fields.get(id) {
                limit(v, &format!("{label} do eixo {letter}"), max, false)?;
            }
        }
    }
    Ok(())
}

pub(super) fn validate_machine(m: &Value) -> Result<()> {
    if let Some(name) = m.get("name") {
        check(
            name.as_str().is_some_and(|s| {
                !s.trim().is_empty()
                    && s.trim().encode_utf16().count() <= 80
                    && s.chars().all(|c| c >= ' ')
            }),
            "Nome da máquina: informe até 80 caracteres.",
        )?;
    }
    if let Some(id) = m.get("id") {
        check(
            id.as_str().is_some_and(|s| {
                !s.is_empty()
                    && s.len() <= 80
                    && s.bytes()
                        .all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-')
            }),
            "Identificador de máquina inválido.",
        )?;
    }
    let validated = crate::document::machine(m);
    if validated.is_err() {
        linear_diagnostics(m)?;
    }
    if let Some(t) = m.get("tapping") {
        check(
            t.as_object().is_some_and(|o| o.len() == 7)
                && t["controller"] == "linuxcnc"
                && t["synchronized"] == true
                && t["positionFeedback"] == true
                && t["reversible"] == true
                && ["minRPM", "maxRPM", "overrun"]
                    .iter()
                    .all(|k| t.get(k).is_some()),
            CAPABILITY,
        )?;
        check(
            count(n(t, "minRPM"), 1., 1e6) && count(n(t, "maxRPM"), n(t, "minRPM"), 1e6),
            "Confira a faixa de RPM para rosqueamento com macho. Use valores inteiros positivos.",
        )?;
        check(
            valid(n(t, "overrun"), 0.001, 1e4),
            "Informe o sobrecurso de inversão verificado, de 0,001 a 10000 mm.",
        )?;
    }
    validated.map_err(|_| "Cadastro de máquina inválido.".to_owned())
}

fn profile(m: &Value) -> Value {
    let mut out = json!({"name":"CNC 3 eixos","maxFeed":3000,"acceleration":150,"rapidFeed":3000,
        "junctionDeviation":0.02,"toolChangeSeconds":0});
    for k in [
        "id",
        "maxFeed",
        "acceleration",
        "rapidFeed",
        "junctionDeviation",
        "toolChangeSeconds",
        "holderDiameter",
        "holderLength",
        "rotaryA",
        "retractReference",
    ] {
        if let Some(v) = m.get(k) {
            out[k] = if v == "" { Value::Null } else { v.clone() };
        }
    }
    if let Some(s) = m["name"].as_str() {
        out["name"] = json!(s.trim());
    }
    for axis in ["x", "y", "z"] {
        if m["axes"][axis].as_object().is_some_and(|o| !o.is_empty()) {
            out["axes"][axis] = m["axes"][axis].clone();
        }
    }
    for key in [
        "controller",
        "synchronized",
        "positionFeedback",
        "reversible",
        "minRPM",
        "maxRPM",
        "overrun",
    ] {
        out["tapping"][key] = m["tapping"][key].clone();
    }
    out
}

// This identity belongs to the machine, never to a project authorization.
// JSON.stringify does not retain ".0" on integral values.
fn machine_key(m: &Value) -> String {
    let axis = &m["axes"]["z"];
    let value = |key: &str| axis.get(key).unwrap_or(&m[key]).clone();
    let key = json!([
        m["id"],
        m["name"],
        m["tapping"],
        m["maxFeed"],
        m["acceleration"],
        value("maxFeed"),
        value("acceleration")
    ]);
    key_text(key)
}

pub(super) fn key_text(mut key: Value) -> String {
    fn integral(v: &mut Value) {
        if let Some(n) = v.as_f64().filter(|v| v.fract() == 0.) {
            *v = json!(n as i64);
        } else if let Some(obj) = v.as_object_mut() {
            obj.values_mut().for_each(integral);
        }
    }
    if let Some(list) = key.as_array_mut() {
        list.iter_mut().for_each(integral);
    }
    key.to_string()
}

fn validate(p: &Value, ctx: &Context) -> Result<(f64, f64, f64, Vec<XY>)> {
    check(
        p["tool"] == "tap"
            && (p["areaMode"].is_null() || p["areaMode"] == "stock")
            && p.get("rotaryAngle").is_none()
            && !enabled(&p["cylinderTrace"])
            && p.get("threadStarts").is_none_or(|v| v.as_f64() == Some(1.))
            && p.get("threadSide").is_none_or(|v| v == "internal")
            && !enabled(&p["parallelMultiLayer"])
            && !enabled(&p["adaptive2dStrategy"]),
        "Use um macho em uma montagem de três eixos.",
    )?;
    check(
        matches!(p["tapKind"].as_str(), Some("cut" | "form"))
            && matches!(p["threadHand"].as_str(), Some("right" | "left")),
        "Confira o tipo de macho e o sentido da rosca.",
    )?;
    let size = |k| n(p, k) > 0. && n(p, k) <= 2000.;
    let diameter = n(p, "diameter");
    let flute = n(p, "flute");
    let pitch = n(p, "threadPitch");
    let rpm = n(p, "rpm");
    check(
        size("diameter")
            && size("flute")
            && size("shankDiameter")
            && size("reach")
            && n(p, "reach") >= flute,
        "Confira o diâmetro, o comprimento útil, a haste e o comprimento livre do macho.",
    )?;
    check(
        size("threadPitch") && pitch < diameter,
        "Informe um passo positivo menor que o diâmetro do macho.",
    )?;
    check(
        size("pilotDiameter") && n(p, "pilotDiameter") < diameter,
        "Informe o diâmetro de pré-furo indicado pelo fabricante, menor que o diâmetro do macho.",
    )?;
    check(
        size("tapLeadLength") && n(p, "tapLeadLength") < flute,
        "A entrada do macho deve ser positiva e menor que o comprimento útil.",
    )?;
    let feed = rpm * pitch;
    check(
        count(rpm, 1., 1e6) && feed <= 1e6,
        "Confira a rotação inteira do macho e o avanço sincronizado.",
    )?;
    check(
        (pitch * 1e6).round() / 1e6 == pitch,
        "O passo do macho deve ser representável com até seis casas decimais.",
    )?;
    check(
        (feed - n(p, "feed")).abs() <= 1e-8 && (feed - n(p, "plunge")).abs() <= 1e-8,
        "O avanço do macho deve ser igual à rotação multiplicada pelo passo.",
    )?;
    let top = n(p, "top");
    let safe = n(p, "safe");
    check(
        ctx.bounds.into_iter().all(f64::is_finite)
            && top >= 0.
            && optional(p, "bottomMargin", 0.) >= 0.
            && ctx.bounds[0] <= 0.
            && ctx.bounds[1] <= 0.
            && safe <= 1e6
            && safe > top,
        "Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem.",
    )?;
    check(p["blankConfirmed"] == true, PILOT)?;
    let retract = n(p, "drillRetract");
    check(
        retract >= 0.001 && ctx.limits["assumesClearedAbove"] != true,
        "Informe a altura de partida do macho acima da abertura.",
    )?;
    let centers = drill::centers(ctx, p, diameter / 2.)?;
    let entry = ctx.up(n(&ctx.limits, "top") + retract);
    let depth = top - n(&ctx.limits, "bottom");
    check(
        depth > n(p, "tapLeadLength") + 1e-8,
        "A profundidade de inversão deve ultrapassar a entrada do macho.",
    )?;
    Ok((entry, depth, feed, centers))
}

pub(super) fn generate(ctx: &Context, p: &Value, input: &Value) -> Result<Value> {
    let (entry, depth, feed, centers) = validate(p, ctx)?;
    check(
        input.get("postProcessor").is_none_or(|v| v == "linuxcnc"),
        "Rosqueamento com macho exige o pós LinuxCNC com G33.1.",
    )?;
    let machine = &input["machine"];
    let t = &machine["tapping"];
    check(t.is_object() && machine["maxFeed"].is_number(), MACHINE)?;
    let m = profile(machine);
    let axis = &m["axes"]["z"];
    check(
        count(n(p, "rpm"), n(t, "minRPM"), n(t, "maxRPM")),
        "A rotação do macho deve ser inteira e ficar na faixa verificada da máquina.",
    )?;
    check(
        feed > 0. && feed <= n(&m, "maxFeed").min(optional(axis, "maxFeed", f64::INFINITY)),
        "O avanço sincronizado pelo passo e pela rotação excede o limite da máquina ou do eixo Z.",
    )?;
    let extra = (n(t, "overrun") * 1000. - 1e-8).ceil() / 1000.;
    let upper = entry + extra;
    let bottom = n(&ctx.limits, "bottom");
    let lower = bottom - extra;
    let oz = ctx.origin.position[2];
    check(
        upper <= oz + height_ticks(n(p, "safe"), oz) / 1000. + 1e-9,
        "O Z seguro precisa cobrir a partida do macho e o sobrecurso de retorno.",
    )?;
    let acceleration = n(&m, "acceleration").min(optional(axis, "acceleration", f64::INFINITY));
    let top = n(p, "top");
    check(
        entry - top >= (feed / 60.).powi(2) / (2. * acceleration) + 0.001 - 1e-9,
        "Aumente a altura de partida para acelerar o eixo Z antes do contato.",
    )?;
    check(
        depth + extra <= n(p, "flute").min(n(p, "reach")) + 1e-9,
        "A inversão com sobrecurso ultrapassa o comprimento útil do macho.",
    )?;
    let pilot = n(p, "drillPilotDepth");
    check(
        pilot >= depth + extra + 0.001 - 1e-9 && top - pilot >= ctx.stock_bottom(p) - 1e-9,
        CLEARANCE,
    )?;
    check(
        lower.is_finite() && upper.is_finite(),
        "Percurso de rosqueamento com macho alterado. Recalcule a operação.",
    )?;
    let mut paths = vec![];
    for [x, y] in centers {
        ctx.poll()?;
        paths.push([[x, y, entry], [x, y, bottom], [x, y, entry]]);
    }
    let mut info = json!({"machine":m,"key":machine_key(&m),"pilotDepth":pilot,"entry":entry,"lower":lower,
        "upper":upper,"fullDepth":depth-n(p,"tapLeadLength")});
    for k in [
        "tapKind",
        "threadPitch",
        "threadHand",
        "pilotDiameter",
        "tapLeadLength",
        "rpm",
        "diameter",
        "flute",
        "reach",
        "shankDiameter",
        "holderDiameter",
        "holderLength",
    ] {
        info[k] = p[k].clone();
    }
    let mut effective = p.clone();
    effective["feed"] = json!(feed);
    effective["plunge"] = json!(feed);
    effective["allowance"] = json!(0);
    Ok(
        json!({"p":effective,"paths":paths,"pathEntryHeights":vec![entry;paths.len()],"tapping":info}),
    )
}
