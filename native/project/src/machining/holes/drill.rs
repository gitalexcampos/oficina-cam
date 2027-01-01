//! src/tools/drill-profile.js and src/cam/2d/drilling.js.
use super::*;

const CYCLE: &str = "Escolha uma ferramenta compatível com o ciclo de furação.";
const CENTER_ERROR: &str = "O centro do furo precisa estar dentro do bloco.";
const ANGLE: &str = "Ângulo total da ponta da broca inválido (0,1° a 180°).";
const PILOT_ERROR: &str = "Confira o comprimento e o ângulo da ponta piloto da broca de centro.";

fn point(diameter: f64, angle: f64) -> f64 {
    if angle == 180. {
        0.
    } else {
        diameter / 2. / tool_math::slope(angle)
    }
}

fn geometry(p: &Value, kind: &str, depth: f64) -> Result<(f64, f64)> {
    check(
        matches!(
            kind,
            "twist" | "center" | "countersink" | "reamer" | "boring"
        ),
        "Tipo de ferramenta de furação inválido.",
    )?;
    if kind == "boring" {
        return Ok((0., 0.));
    }
    let diameter = n(p, "diameter");
    let tip = if kind == "twist" {
        0.
    } else {
        optional(p, "drillTipDiameter", 0.)
    };
    check(
        tip >= 0. && tip < diameter && !(kind == "reamer" && tip == 0.),
        "Informe o diâmetro de entrada ou piloto, menor que o diâmetro da ferramenta.",
    )?;
    let angle = n(p, "drillAngle");
    check(valid(angle, 0.1, 180.), ANGLE)?;
    let cone = point(diameter - tip, angle);
    let (pilot, pilot_point) = if kind == "center" && tip > 0. {
        let length = n(p, "drillPilotLength");
        let alpha = n(p, "drillPilotAngle");
        check(length > 0. && valid(alpha, 0.1, 180.), PILOT_ERROR)?;
        let projection = point(tip, alpha);
        check(length + 1e-9 >= projection, PILOT_ERROR)?;
        (length, length.min(projection))
    } else {
        (0., 0.)
    };
    let length = pilot + cone;
    check(
        length.is_finite() && length <= n(p, "flute") + 1e-9,
        "A ponta da broca deve caber no comprimento útil.",
    )?;
    let r = diameter / 2.;
    let tip_r = tip / 2.;
    let opening = if kind == "twist" {
        0.
    } else if tip_r == 0. && length > 0. {
        (depth / length * r).clamp(0., r)
    } else if depth < pilot && pilot_point > 0. {
        (depth / pilot_point).clamp(0., 1.) * tip_r
    } else if depth < pilot {
        tip_r
    } else if depth >= length || length == pilot {
        r
    } else {
        tip_r + (r - tip_r) * (depth - pilot).max(0.) / (length - pilot)
    };
    Ok((length, opening))
}

fn cycle_lift(
    p: &Value,
    cycle: &str,
    kind: &str,
    step: f64,
    point_length: f64,
    depth: f64,
    opening: f64,
) -> Result<f64> {
    let required = match cycle {
        "ream" => "reamer",
        "center" | "countersink" => cycle,
        "simple" | "peck" | "chipBreak" | "dwell" => "twist",
        _ => return Err("Ciclo de furação inválido.".into()),
    };
    check(kind == required, CYCLE)?;
    match cycle {
        "dwell" => {
            let ms = n(p, "drillDwell") * 1000.;
            check(
                valid(ms.round(), 1., 60000.) && (ms - ms.round()).abs() <= 1e-8,
                "Pausa no fundo inválida. Informe de 0,001 a 60 segundos, em milésimos de segundo.",
            )?;
            check(
                p["drillDwellUnit"].is_null()
                    || matches!(
                        p["drillDwellUnit"].as_str(),
                        Some("seconds" | "milliseconds")
                    ),
                "Confirme se o Mach3 usa segundos ou milissegundos para G4.",
            )?;
        }
        "chipBreak" => {
            let lift = n(p, "drillChipLift") * 1000.;
            check((lift.round()-lift).abs()<=1e-8 && lift.round()>=1. && lift.round()<step,
                "A retração curta deve ser menor que o passo e ter pelo menos 0,001 mm, em milésimos.")?;
            return Ok(lift.round());
        }
        "center" | "countersink" | "ream" => {
            check(
                n(p, "drillAngle") < 180. && depth > 0.,
                "Confira o ângulo da ferramenta e a profundidade dentro do bloco.",
            )?;
            check(
                cycle == "ream" || depth <= point_length + 1e-8,
                "A profundidade de entrada ultrapassa o cone de corte da ferramenta.",
            )?;
            if cycle != "center" {
                check(p["blankConfirmed"] == true, PILOT)?;
                let pilot = n(p, "pilotDiameter");
                check(
                    pilot > n(p, "drillTipDiameter") && pilot < n(p, "diameter"),
                    "O diâmetro do pré-furo deve ficar entre o da ponta e o da ferramenta.",
                )?;
                check(
                    n(p, "drillPilotDepth") >= depth + 0.001 - 1e-8,
                    "O pré-furo deve ser mais profundo que o destino da ponta.",
                )?;
                check(
                    cycle != "ream" || depth > point_length + 1e-8,
                    "A entrada do alargador ainda não atingiu o diâmetro de corte.",
                )?;
                check(
                    cycle != "countersink" || 2. * opening > pilot + 1e-8,
                    "O escareador ainda não toca a borda do pré-furo.",
                )?;
            }
        }
        _ => (),
    }
    Ok(0.)
}

// toFixed(3) rounds the exact binary value, with ties away from zero.
// Split the product to avoid an unintended tie near the micrometre grid.
pub(super) fn grid(v: f64) -> i64 {
    let x = v.abs();
    let y = x * 1000.;
    let base = y.floor();
    let up = y - base > 0.5 || y - base == 0.5 && x.mul_add(1000., -y) >= 0.;
    (base + if up { 1. } else { 0. }).copysign(v) as i64
}

pub(super) fn centers(ctx: &Context, p: &Value, opening: f64) -> Result<Vec<XY>> {
    let mut seen = std::collections::HashSet::new();
    let mut centers = vec![];
    let [x0, y0, x1, y1] = ctx.bounds;
    for h in holes(p)? {
        ctx.poll()?;
        let xy = pair(&h["xy"]).ok_or(CENTER_ERROR)?;
        let [x, y] = xy;
        check(valid(x, x0, x1) && valid(y, y0, y1), CENTER_ERROR)?;
        check(ctx.known_kind(h), "Origem do centro do furo inválida.")?;
        if opening > 0. {
            check(
                (x - x0).min(y - y0).min(x1 - x).min(y1 - y) >= opening + 0.001,
                "A entrada da ferramenta ultrapassa a borda do bloco.",
            )?;
            check(
                centers
                    .iter()
                    .all(|&c| distance(c, xy) >= 2. * opening + 0.002),
                "Os furos se sobrepõem. Confira os centros e o diâmetro de entrada.",
            )?;
        }
        let [ox, oy, _] = ctx.origin.position;
        check(
            seen.insert((grid(x - ox), grid(y - oy))),
            "Há centros de furação repetidos.",
        )?;
        centers.push(xy);
    }
    Ok(centers)
}

pub(super) fn generate(ctx: &Context, p: &Value, flat: bool) -> Result<Value> {
    check(flat || p["tool"] == "drill", CYCLE)?;
    check(
        p["areaMode"].is_null() || p["areaMode"] == "stock",
        "Seleção de furação inválida.",
    )?;
    let flute = n(p, "flute");
    let diameter = n(p, "diameter");
    let valid_tool = ["diameter", "flute", "feed", "rpm", "safe", "resolution"]
        .iter()
        .all(|key| n(p, key) > 0. && n(p, key) <= 1e6);
    check(
        valid_tool && diameter <= 2000. && flute <= 2000. && n(p, "rpm") >= 1.,
        "Informe diâmetro, corte útil, avanço e RPM válidos para a broca.",
    )?;
    let oz = ctx.origin.position[2];
    let height = |z: f64| height_ticks(z, oz);
    let z = |h: f64| oz + h / 1000.;
    let top_z = n(&ctx.limits, "top");
    let top = height(top_z);
    let bottom = height(n(&ctx.limits, "bottom"));
    let depth = top - bottom;
    let material = n(p, "top") - z(bottom);
    let kind = if p["drillKind"].is_null() {
        "twist"
    } else {
        p["drillKind"].as_str().unwrap_or("")
    };
    let (point_length, opening) = if flat {
        (0., diameter / 2.)
    } else {
        geometry(p, kind, material)?
    };
    let clearance = n(p, "drillRetract");
    check(
        clearance >= 0.001,
        "Informe uma retração acima do furo de pelo menos 0,001 mm.",
    )?;
    check(
        ctx.limits["assumesClearedAbove"] != true,
        "O topo do furo deve ficar no topo do bloco ou acima dele.",
    )?;
    check(
        depth / 1000. <= flute + 1e-9,
        if flat {
            REACH
        } else {
            "A profundidade da ponta excede o comprimento útil da broca."
        },
    )?;
    let retract = ((top_z + clearance - oz) * 1000. - 1e-8).ceil();
    let safe = n(p, "safe");
    check(
        retract > top
            && z(retract) > n(p, "top")
            && height(safe) >= retract
            && (!flat || safe >= z(retract) - 1e-9),
        "O Z seguro deve alcançar a retração, acima da abertura do furo e do bloco.",
    )?;
    let cycle = p["drillCycle"].as_str().unwrap_or("");
    let step = if matches!(cycle, "peck" | "chipBreak") {
        (n(p, "drillPeck") * 1000. + 1e-8).floor()
    } else {
        depth
    };
    check(
        count(step, 1., 9007199254740991.),
        "Informe um passo de furação positivo de pelo menos 0,001 mm.",
    )?;
    if flat {
        check(
            depth >= 1. && material >= 0.001 - 1e-9 && z(bottom) >= ctx.stock_bottom(p) - 1e-9,
            "O limite inferior não pode ficar abaixo da base do bloco.",
        )?;
        let reserve = |key| if n(p, key) > diameter { 0.001 } else { 0. };
        check(
            material
                <= (flute - reserve("shankDiameter")).min(reach(p)? - reserve("holderDiameter"))
                    + 1e-9,
            REACH,
        )?;
    }
    let lift = cycle_lift(p, cycle, kind, step, point_length, material, opening)?;
    let centers = centers(ctx, p, opening)?;
    check(
        (depth / step).ceil() * centers.len() as f64 <= 100000.,
        "A furação excede 100 mil descidas.",
    )?;
    let mut paths = vec![];
    let mut entries = vec![];
    let mut retracts = vec![];
    let mut plunges = 0u32;
    for &[x, y] in &centers {
        let mut level = top;
        let mut row = vec![];
        while level > bottom {
            ctx.poll()?;
            if level == top || lift == 0. {
                row.push([x, y, z(retract)]);
                entries.push(z(retract));
                retracts.push(if level == top { safe } else { z(retract) });
            }
            level = bottom.max(level - step);
            row.push([x, y, z(level)]);
            plunges += 1;
            if lift != 0. && level > bottom {
                row.push([x, y, z(level + lift)]);
            }
            if cycle == "ream" {
                row.push([x, y, z(retract)]);
            }
            if lift == 0. || level == bottom {
                paths.push(std::mem::take(&mut row));
            }
        }
    }
    let mut info = json!({"pointLength":point_length,"holes":centers.len(),"plunges":plunges});
    if flat {
        info["axialFeed"] = p["plunge"].clone();
    }
    if !matches!(cycle, "simple" | "peck") {
        info["cycle"] = json!(cycle);
    }
    if cycle == "dwell" {
        info["dwellSeconds"] = p["drillDwell"].clone();
        if let Some(unit) = p.get("drillDwellUnit") {
            info["dwellUnit"] = unit.clone();
        }
    }
    let mut effective = p.clone();
    effective["plunge"] = p["feed"].clone();
    effective["allowance"] = json!(0);
    Ok(
        json!({"paths":paths,"pathEntryHeights":entries,"pathRetractHeights":retracts,"p":effective,"drilling":info}),
    )
}
