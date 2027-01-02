//! adaptive-3d-motion.js, adaptive-3d-load.js and adaptive-3d.js (through
//! scheduling). Only certified slots and open strips proceed.
use super::*;

const INVALID: &str = "Ativação do Adaptativo 3D inválida.";
pub(super) const BUDGET: &str = "O Adaptativo 3D atingiu o limite de cálculo. Reduza a região ou aumente a carga radial ou a tolerância.";

pub(super) fn motion(p: &Value) -> Checked<()> {
    let old = p.get("adaptiveHybrid");
    let mode = p.get("adaptiveMotion");
    let strategy = p.get("adaptiveStrategy");
    if strategy.is_some_and(|s| !matches!(s.as_str(), Some("auto" | "trochoidal")))
        || old.is_some_and(|v| !v.is_boolean())
        || mode.is_some_and(|v| {
            !matches!(v.as_str(), Some("continuous" | "hybrid" | "exact"))
                || old.is_some_and(|b| (b == true) != (v == "hybrid"))
        })
        || (mode.is_some() || strategy.is_some() || p["adaptiveHybrid"] == true)
            && (p["operation"] != "adaptive3d" || p["adaptiveEngagement"] != true)
    {
        return Err(INVALID.into());
    }
    Ok(())
}

pub(super) fn validate(p: &Value) -> Checked<()> {
    if p.get("contourOrder")
        .is_some_and(|v| !matches!(v.as_str(), Some("cavity" | "layer")))
    {
        return Err("Ordem de usinagem inválida.".into());
    }
    if p.get("adaptiveEngagement").is_some_and(|v| !v.is_boolean()) {
        return Err(INVALID.into());
    }
    let width = number(&p["diameter"]);
    let load = number(&p["adaptiveLoad"]);
    let fine = number(&p["adaptiveFineStep"]);
    if p["adaptiveEngagement"] == true {
        if p["restMachining"] == true {
            return Err("O Adaptativo 3D experimental não aceita usinagem de resíduos.".into());
        }
        if !(width * 0.011..=width / 2.).contains(&load) {
            return Err(
                "No Adaptativo 3D, use carga radial entre 1,1% e 50% do diâmetro da fresa.".into(),
            );
        }
        if number(&p["shankDiameter"]) > width {
            return Err(
                "O Adaptativo 3D exige haste de diâmetro igual ou menor que a fresa.".into(),
            );
        }
        if fine > 0. && fine < 0.001 {
            return Err(
                "O Adaptativo 3D exige passo intermediário de pelo menos 0,001 mm ou zero.".into(),
            );
        }
    }
    if p.get("restMachining").is_some_and(|v| !v.is_boolean()) {
        return Err("Opção de usinagem de resíduos inválida.".into());
    }
    if p.get("meshMode").is_some_and(Value::is_null) {
        return Err("Modo de resolução geométrica inválido.".into());
    }
    if p["tool"] != "flat" {
        if matches!(p["tool"].as_str(), Some("bull" | "tapered-flat")) {
            return Err(OUTSIDE.into());
        }
        return Err("Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.".into());
    }
    if !(load > 0. && load <= width * 0.8) {
        return Err("Passo lateral XY: maior que zero e até 80% do diâmetro.".into());
    }
    if !(0.0..=number(&p["depth"])).contains(&fine) {
        return Err(
            "Passo intermediário: use zero para desativar ou um valor até a camada principal."
                .into(),
        );
    }
    if !p["adaptiveHelixDiameter"]
        .as_f64()
        .is_some_and(|v| v > 0. && v <= width * 0.8)
    {
        return Err("Diâmetro da hélice: maior que zero e até 80% do diâmetro da fresa.".into());
    }
    if !p["adaptiveRampAngle"]
        .as_f64()
        .is_some_and(|v| v > 0. && v <= 10.)
    {
        return Err("Ângulo da rampa: maior que zero e até 10°.".into());
    }
    Ok(())
}

pub(super) fn calculate(
    input: &Value,
    p: &Value,
    origin: &Origin,
    limits: &Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    let model = &input["model"];
    let [w, d, _] = size(model)?;
    let [mx, my] = margins(p);
    let (width, height) = (w + 2. * mx, d + 2. * my);
    let requested = number(&p["resolution"])
        .min(number(&p["adaptiveLoad"]) / 3.)
        .min(number(&p["diameter"]) / 16.);
    let mut h = 0.02f64.max(requested).max((width * height / 65000.).sqrt());
    while ((width / h).ceil() + 4.) * ((height / h).ceil() + 4.) > 65000. {
        h *= 1.025;
    }
    if p["restMachining"] == true && h > requested + 1e-9 {
        return Err(concat!(
            "O modelo excede a grade detalhada necessária para os resíduos desta fresa. ",
            "Use um STL de uma região menor ou uma ferramenta maior; ",
            "a resolução do estoque não será engrossada automaticamente."
        )
        .into());
    }
    let (oz, top) = (origin.position[2], number(&limits["stockTop"]));
    let up = |v: f64| oz + ((v - oz) * 1000. - 1e-8).ceil() / 1000.;
    let target = up(number(&limits["bottom"]) + number(&p["allowance"]) + 0.002);
    if target >= top - 0.001 {
        return Err("A faixa de usinagem deve comportar o sobremetal axial e pelo menos 0,001 mm de remoção.".into());
    }
    let (depth, fine) = (number(&p["depth"]), number(&p["adaptiveFineStep"]));
    if depth > number(&p["flute"]) + 1e-9 {
        return Err("A camada principal não pode superar o comprimento de corte da fresa.".into());
    }
    let (mut upper, mut count) = (top, 0u64);
    let engagement = p["adaptiveEngagement"] == true;
    let mut layers = Vec::new();
    while upper > target + 1e-8 {
        check(cancelled)?;
        let z = up(target.max(upper - depth));
        if z >= upper - 1e-8 {
            return Err("Camada principal menor que a precisão de 0,001 mm do programa.".into());
        }
        let span = upper - 0.001 - z;
        if fine > 0. && span > 0. && (span / fine).ceil() > 9007199254740991. {
            return Err(concat!(
                "Passo intermediário produz uma quantidade de alturas que não pode ser ",
                "representada numericamente. Aumente o passo intermediário."
            )
            .into());
        }
        count += 1;
        if !engagement {
            break;
        }
        if count > 1000 {
            return Err(BUDGET.into());
        }
        layers.push((z, true));
        let mut index = 1;
        while fine > 0. && z + f64::from(index) * fine < upper - 0.001 {
            count += 1;
            if count > 1000 {
                return Err(BUDGET.into());
            }
            layers.push((up(z + f64::from(index) * fine), false));
            index += 1;
        }
        upper = z;
    }
    let pad = if p["areaMode"].is_null() || p["areaMode"] == "stock" {
        number(&p["diameter"]) + number(&p["adaptiveHelixDiameter"]) + 2. * h
    } else {
        h
    };
    let n = |v: f64, m: f64| ((v + m + pad + ((m + pad) / h).ceil() * h) / h).ceil() + 1.;
    if n(w, mx) * n(d, my) > 180000. {
        return Err(
            "Malha expandida de Desbaste 3D muito grande. Aumente a resolução ou reduza o bloco."
                .into(),
        );
    }
    if engagement {
        return super::engagement::OpenLevels {
            h,
            pad,
            target,
            layers,
        }
        .run(model, p, origin, limits, data, cancelled);
    }
    // Select the reviewed, closed entry before dispatch. Never retry an
    // operation rejected by a guard or by a different planner.
    if super::floor_scope::matches(input, cancelled)? {
        return super::levels::calculate(model, p, origin, limits, data, cancelled);
    }
    super::slot::calculate(model, p, origin, limits, (target, h), data, cancelled)
}
