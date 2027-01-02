//! Shared JS guards that run before the drill, tapping or milling branch.
//! Enabled leads are never admissible for a hole. Preserve the distinction
//! between malformed fields and valid leads on an incompatible operation.
use super::*;
use crate::machining::leads::{options::normalize, INCOMPATIBLE};

/// Every valid option is refused. One that is turned off passes.
pub(super) fn reject_leads(p: &Value, leads: &Value) -> Result<()> {
    let op = p["operation"].as_str().unwrap_or_default();
    if normalize(leads, op)?.is_some() {
        return Err(INCOMPATIBLE.into());
    }
    Ok(())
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
