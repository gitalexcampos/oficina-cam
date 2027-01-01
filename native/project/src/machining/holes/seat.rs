//! src/cam/2d/screw-seat.js and screw-standards.js.
use super::*;
use helix::{Paths, Row};
const DIMENSIONS: &str =
    "Confira o diâmetro do pré-furo, o diâmetro do alojamento e a profundidade.";
const CONE: &str =
    "O escareamento e o deslocamento da ponta devem caber na parte cônica da fresa e no pré-furo.";
const HEIGHT:&str="O alojamento deve partir do topo do bloco e respeitar os limites de altura e o alcance da ferramenta.";

fn standard(p: &Value) -> bool {
    if p.get("seatSize").is_none() || p["seatSize"] == "custom" {
        return true;
    }
    let [pilot, cone, bore, depth, washer] = match p["seatSize"].as_str() {
        Some("M3") => [3.4, 7., 6., 3.4, 7.],
        Some("M4") => [4.5, 9.2, 8., 4.6, 9.],
        Some("M5") => [5.5, 11.5, 10., 5.7, 10.],
        Some("M6") => [6.6, 13.7, 11., 6.8, 12.],
        Some("M8") => [9., 18.3, 15., 9., 16.],
        Some("M10") => [11., 22.7, 18., 11., 20.],
        Some("M12") => [13.5, 27.2, 20., 13., 24.],
        _ => return false,
    };
    let seat = n(p, "seatDiameter");
    n(p, "pilotDiameter") == pilot
        && match p["seatType"].as_str() {
            Some("countersink") => seat == cone && n(p, "seatAngle") == 90.,
            Some("counterbore") => seat == bore && n(p, "seatDepth") == depth,
            Some("spotface") => seat == washer + 1. && n(p, "seatDepth") == 0.2,
            _ => false,
        }
}

struct Seat {
    depth: f64,
    tip: f64,
    orbit: f64,
    radius: f64,
}

fn dimensions(p: &Value) -> Result<Seat> {
    let pilot = n(p, "pilotDiameter") / 2.;
    let radius = n(p, "seatDiameter") / 2.;
    let diameter = n(p, "diameter");
    check(
        matches!(
            p["seatType"].as_str(),
            Some("countersink" | "counterbore" | "spotface")
        ) && valid(pilot * 2., 0.001, 1e5)
            && valid(radius * 2., 0.001, 1e5)
            && radius - pilot >= GUARD - 1e-9,
        DIMENSIONS,
    )?;
    if p["seatType"] != "countersink" {
        let depth = n(p, "seatDepth");
        check(valid(depth, 0.001, 1e5), DIMENSIONS)?;
        check(p["tool"]=="flat" && valid(diameter,0.05,2000.) && pilot-diameter/2.>=GUARD-1e-9,
            "Use uma fresa de topo reto menor que o pré-furo para o rebaixo ou faceamento localizado.")?;
        return Ok(Seat {
            depth,
            tip: depth,
            orbit: radius - diameter / 2.,
            radius,
        });
    }
    let angle = n(p, "vAngle");
    check(
        p["tool"] == "vbit"
            && valid(n(p, "seatAngle"), 0.1, 179.9)
            && (n(p, "seatAngle") - angle).abs() <= 1e-8,
        "Use uma fresa em V com o mesmo ângulo total do escareamento.",
    )?;
    let flute = n(p, "flute");
    check(
        diameter > 0. && diameter <= 2000. && flute > 0. && flute <= 2000.,
        "Confira o diâmetro máximo e o corte útil da fresa em V.",
    )?;
    let tip_radius = n(p, "tipDiameter") / 2.;
    check(
        tip_radius >= 0. && tip_radius < diameter / 2.,
        "O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo.",
    )?;
    let slope = tool_math::slope(angle);
    let height = ((diameter / 2. - tip_radius) / slope).min(flute);
    let depth = (radius - pilot) / slope;
    let offset = n(p, "seatTipOffset");
    let tip = depth + offset;
    let orbit = pilot - tip_radius - offset * slope;
    check(
        valid(offset, 0., 1e5)
            && valid(depth, 0.001 - 1e-9, 1e5)
            && tip <= height + 1e-9
            && offset * slope >= GUARD - 1e-9
            && orbit >= -1e-9
            && (orbit <= 1e-9 || orbit >= GUARD),
        CONE,
    )?;
    Ok(Seat {
        depth,
        tip,
        orbit: if orbit <= 1e-9 { 0. } else { orbit },
        radius,
    })
}

pub(super) fn generate(ctx: &Context, p: &Value) -> Result<Value> {
    let d = dimensions(p)?;
    check(
        standard(p),
        "Confirme as medidas personalizadas ou selecione novamente o parafuso.",
    )?;
    check(
        p["blankConfirmed"] == true && valid(n(p, "seatPilotDepth"), d.tip + GUARD - 1e-9, 1e5),
        "Confirme o pré-furo e sua profundidade livre até abaixo da ponta da ferramenta.",
    )?;
    check(
        valid(n(p, "depth"), 0.001, 2000.) && milling::cutting_parameters(p),
        TOOL,
    )?;
    let stock = n(p, "top");
    let top = ctx.up(stock);
    let bottom = ctx.up(stock - d.tip);
    let start = ctx.up(stock - (d.tip - d.depth));
    let upper = n(&ctx.limits, "top");
    let reserve = |key| {
        if n(p, key) > n(p, "diameter") {
            GUARD
        } else {
            0.
        }
    };
    check(
        ctx.limits["assumesClearedAbove"] != true
            && ctx.limits.get("spoilboardTop").is_none()
            && upper >= top - 1e-9
            && n(p, "safe") >= upper + 0.001 - 1e-9
            && bottom >= n(&ctx.limits, "bottom") - 1e-9
            && start - bottom >= 0.001 - 1e-9
            && valid(optional(p, "bottomMargin", 0.), 0., 1e5)
            && stock - d.tip >= ctx.stock_bottom(p) - 1e-9
            && d.tip + reserve("shankDiameter") <= n(p, "flute") + 1e-9
            && d.tip + reserve("holderDiameter") <= reach(p)? + 1e-9,
        HEIGHT,
    )?;
    let step = (n(p, "depth") * 1000. + 1e-8).floor() / 1000.;
    let layers = ((start - bottom) / step - 1e-9).ceil();
    let mut result = if p["seatType"] == "countersink" {
        countersink(ctx, p, &d, start, bottom, layers)?
    } else {
        let mut bore = p.clone();
        bore["operation"] = json!("bore");
        bore["boreMode"] = json!("circular");
        bore["boreDiameter"] = p["seatDiameter"].clone();
        bore["depth"] = json!(step.min(top - bottom));
        for k in [
            "allowance",
            "axialAllowance",
            "radialCorrection",
            "finishPasses",
        ] {
            bore[k] = json!(0);
        }
        milling::generate(ctx, &bore, bottom)?
    };
    result["screwSeat"] = json!({"holes":holes(p)?.len(),"type":p["seatType"],"diameter":p["seatDiameter"],
        "depth":d.depth,"tipDepth":d.tip,"orbit":d.orbit,"layers":layers,"bottom":bottom});
    Ok(result)
}

fn countersink(
    ctx: &Context,
    p: &Value,
    d: &Seat,
    start: f64,
    bottom: f64,
    layers: f64,
) -> Result<Value> {
    let targets = holes(p)?;
    check((layers + 1.) * targets.len() as f64 <= 100000., BUDGET)?;
    let mut centers = vec![];
    for h in targets {
        let xy = ctx.mill_center(h)?;
        ctx.inside(xy, d.radius)?;
        check(
            centers
                .iter()
                .all(|&c| distance(c, xy) >= n(p, "seatDiameter") + GUARD),
            OVERLAP,
        )?;
        centers.push(xy);
    }
    let feed = n(p, "feed");
    let plunge = n(p, "plunge");
    let speed = feed.min(plunge);
    let clockwise = p["millDirection"] == "conventional";
    let mut out = Paths::default();
    for [x, y] in centers {
        ctx.poll()?;
        let mut row = Row::default();
        row.line([x + d.orbit, y, start], speed)?;
        if d.orbit == 0. {
            for layer in 1..=layers as usize {
                if layer % 1024 == 0 {
                    ctx.poll()?;
                }
                let z = if layer == layers as usize {
                    bottom
                } else {
                    start - (start - bottom) * layer as f64 / layers
                };
                row.line([x, y, z], speed)?;
            }
        } else {
            for (z, turns) in [(start, layers), (bottom, 1.)] {
                let pitch = (z - bottom) / turns;
                let length = tool_math::hypot(TAU * d.orbit, pitch);
                let value =
                    (feed * length / tool_math::hypot(TAU * d.radius, pitch)).min(if pitch != 0. {
                        plunge * length / pitch
                    } else {
                        feed
                    });
                let corrected = (value * 1000. + 1e-9).floor() / 1000.;
                check(corrected >= 0.001, SPEED)?;
                row.arc(
                    ctx,
                    p,
                    [x, y],
                    d.orbit,
                    0.,
                    turns * TAU,
                    clockwise,
                    z,
                    bottom,
                    corrected,
                )?;
            }
            row.line([x, y, bottom], speed)?;
        }
        out.finish(row)?;
    }
    Ok(out.result(targets.len()))
}
