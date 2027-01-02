//! Shared JS guards that run before the drill, tapping or milling branch.
//! Enabled leads are never admissible for a hole. Preserve the distinction
//! between malformed fields and valid leads on an incompatible operation.
use super::*;

const INVALID: &str = "Confira as posições e as medidas de entrada e saída.";
const UNSUPPORTED: &str =
    "Esta combinação de ferramenta e percurso não permite as entradas e saídas escolhidas.";

fn shape(s: &Value) -> Result<bool> {
    check(s.is_object(), INVALID)?;
    check(
        s.get("side")
            .is_none_or(|v| matches!(v.as_str(), Some("auto" | "left" | "right"))),
        INVALID,
    )?;
    for key in ["length", "radius", "vertical"] {
        if s.get(key).is_some() {
            let d = n(s, key);
            check(d == 0. || valid(d, 0.001, 10000.), INVALID)?;
        }
    }
    check(
        s.get("angle").is_none() || valid(n(s, "angle"), 0., 180.),
        INVALID,
    )?;
    Ok(n(s, "radius") > 0. && n(s, "angle") == 0.)
}

fn position(v: &Value) -> Result<()> {
    check(v.is_object(), INVALID)?;
    let extra = match v.get("additional") {
        Some(a) => a.as_array().filter(|l| l.len() < 256).ok_or(INVALID)?.len(),
        None => 0,
    };
    if v.get("mode").is_none() || v["mode"] == "auto" {
        return check(extra == 0, INVALID);
    }
    check(
        matches!(v["mode"].as_str(), Some("preferred" | "required"))
            && v.get("kind").is_none_or(|k| {
                matches!(
                    k.as_str(),
                    Some("point" | "vertex" | "edge" | "center" | "arc-center")
                )
            })
            && v.get("id").is_none_or(|id| {
                id.as_str()
                    .is_some_and(|s| !s.is_empty() && s.encode_utf16().count() <= 256)
            })
            && valid(n(v, "x"), -1e6, 1e6)
            && valid(n(v, "y"), -1e6, 1e6),
        INVALID,
    )?;
    check(extra == 0, UNSUPPORTED)
}

pub(super) fn reject_leads(leads: &Value) -> Result<()> {
    check(leads.is_object(), INVALID)?;
    if leads["enabled"] == false {
        return Ok(());
    }
    check(
        leads["enabled"] == true
            && ["reverse", "match"]
                .iter()
                .all(|&k| leads.get(k).is_none_or(Value::is_boolean)),
        INVALID,
    )?;
    let incoming = leads.get("in").map(shape).transpose()?.unwrap_or(false);
    let outgoing = leads.get("out").map(shape).transpose()?.unwrap_or(false);
    check(!incoming && (leads["match"] != false || !outgoing), INVALID)?;
    for key in ["entry", "exit"] {
        if let Some(v) = leads.get(key) {
            position(v)?;
        }
    }
    for key in ["optimizeTransfers", "reduceFragments"] {
        if let Some(v) = leads.get(key) {
            check(v.is_boolean(), INVALID)?;
            check(v != true, UNSUPPORTED)?;
        }
    }
    Err(UNSUPPORTED.into())
}

pub(super) fn validate(p: &Value) -> Result<()> {
    check(p["profilePassMode"]!="vertical",
        "A descida vertical exige um perfil fechado, fresa de topo plana e uma peça XYZ, sem largura adicional nem entradas e saídas.")?;
    strategies(p)
}

/// The choices of the adaptive strategies, in any operation that has none.
pub(in crate::machining) fn strategies(p: &Value) -> Result<()> {
    check(
        p.get("adaptiveStrategy").is_none()
            && p.get("adaptiveMotion").is_none()
            && p.get("adaptiveHybrid").is_none_or(|v| v == false),
        "Ativação do Adaptativo 3D inválida.",
    )?;
    check(
        [
            "adaptive2dStrategy",
            "adaptive2dMotion",
            "adaptive2dHelixDiameter",
        ]
        .iter()
        .all(|&k| p.get(k).is_none()),
        "Estratégia experimental do Desbaste 2D inválida.",
    )?;
    if let Some(finish) = p.get("adaptive2dFinish") {
        check(finish.is_boolean(),"Informe uma reserva de pelo menos 0,001 na unidade do campo, sem ultrapassar a carga radial.")?;
        check(
            finish != true,
            concat!(
                "O acabamento exige um bolsão plano em XYZ, fresa reta e modo híbrido ou exato. ",
                "Confira a seleção e as ligações."
            ),
        )?;
    }
    Ok(())
}
