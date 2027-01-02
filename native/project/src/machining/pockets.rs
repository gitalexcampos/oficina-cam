//! Pockets of a drawing, of a mesh and of CAD floors. The region is rebuilt
//! from the selection at each calculation. `Pocket` is the single opening of
//! the adaptive entry, `Job` the general planner of the 2D contours.
use oficina_parity::cam::work_origin::Origin;
use serde_json::{json, Value};
mod boundary;
mod cover;
mod height;
mod helix;
mod job;
mod layers;
mod order;
mod pass;
mod regions;
mod transfer;
mod walls;
use super::cutter::{self, Cutter};
pub(super) use height::probe as height;
use job::Job;

type Plan<T> = Result<T, String>;
type Point = [f64; 2];
type Pose = [f64; 3];
const OUTSIDE: &str = "UNSUPPORTED_OPERATION";
const NUM: &str = "Parâmetros devem ser números positivos até 1000000.";
fn check(cancelled: &dyn Fn() -> bool) -> Plan<()> {
    if cancelled() {
        return Err("cancelled".into());
    }
    Ok(())
}
fn n(p: &Value, k: &str) -> f64 {
    p[k].as_f64().unwrap_or(f64::NAN)
}
fn field(p: &Value, k: &str, fallback: f64) -> f64 {
    if p[k].is_null() {
        fallback
    } else {
        n(p, k)
    }
}
fn length(x: f64, y: f64) -> f64 {
    let m = x.abs().max(y.abs());
    if m == 0. {
        return 0.;
    }
    let a = x / m;
    let b = y / m;
    (a * a + b * b).sqrt() * m
}
fn rounded(x: f64) -> f64 {
    to_fixed(x, 1000.)
}
fn to_fixed(x: f64, scale: f64) -> f64 {
    let lo = (x.abs() * scale).floor();
    let delta = x.abs().mul_add(scale, -(lo + 0.5));
    ((lo + if delta >= 0. { 1. } else { 0. }) / scale).copysign(x)
}
pub(super) fn snapped(origin: &Origin, v: Pose) -> Pose {
    origin.from_work(origin.to_work(v).map(rounded))
}

struct Pocket<'a> {
    model: &'a Value,
    p: &'a Value,
    origin: Origin,
    limits: Value,
    size: Pose,
    lower: f64,
    ring: Vec<Point>,
    seed: Point,
    low: Point,
    high: Point,
    cancelled: &'a dyn Fn() -> bool,
}
impl Pocket<'_> {
    fn room(&self, [x, y]: Point) -> f64 {
        let mut best = f64::INFINITY;
        let mut inside = false;
        for i in 0..self.ring.len() {
            let a = self.ring[i];
            let b = self.ring[(i + 1) % self.ring.len()];
            let dx = b[0] - a[0];
            let dy = b[1] - a[1];
            if (a[1] > y) != (b[1] > y) && x < a[0] + (y - a[1]) * dx / dy {
                inside = !inside;
            }
            let t = (((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)).clamp(0., 1.);
            let px = x - (a[0] + t * dx);
            let py = y - (a[1] + t * dy);
            best = best.min(px * px + py * py);
        }
        if inside {
            best.sqrt()
        } else {
            -best.sqrt()
        }
    }
}

fn validate(input: &Value) -> Plan<(Origin, Value)> {
    let p = &input["p"];
    let model = &input["model"];
    let adaptive = p["operation"] == "adaptive2d";
    if p.get("adaptiveStrategy").is_some()
        || p.get("adaptiveMotion").is_some()
        || p.get("adaptiveHybrid").is_some_and(|x| x != false)
        || p["adaptiveEngagement"] == true
    {
        return Err("Ativação do Adaptativo 3D inválida.".into());
    }
    if [
        "adaptive2dStrategy",
        "adaptive2dMotion",
        "adaptive2dHelixDiameter",
    ]
    .iter()
    .any(|&k| p.get(k).is_some())
        && (!adaptive
            || !matches!(
                p["adaptive2dStrategy"].as_str(),
                Some("engagement" | "trochoidal" | "auto")
            )
            || p.get("adaptive2dMotion")
                .is_some_and(|v| !matches!(v.as_str(), Some("exact" | "hybrid" | "continuous"))))
    {
        return Err("Estratégia experimental do Desbaste 2D inválida.".into());
    }
    if p.get("adaptive2dFinish").is_some_and(|v| !v.is_boolean()) {
        return Err("Informe uma reserva de pelo menos 0,001 na unidade do campo, sem ultrapassar a carga radial.".into());
    }
    if p["adaptive2dFinish"] == true {
        if !adaptive
            || p["adaptive2dStrategy"].is_null()
            || p["tool"] != "flat"
            || p["adaptive2dMotion"] == "continuous"
            || p.get("rotaryAngle").is_some()
            || !p["assemblyIds"].is_null()
        {
            return Err(concat!(
                "O acabamento exige um bolsão plano em XYZ, fresa reta e modo híbrido ou exato. ",
                "Confira a seleção e as ligações."
            )
            .into());
        }
        let reserve = n(p, "adaptive2dReserve");
        if !reserve.is_finite()
            || reserve < 0.001
            || !n(p, "step").is_finite()
            || reserve > n(p, "step")
        {
            return Err("Informe uma reserva de pelo menos 0,001 na unidade do campo, sem ultrapassar a carga radial.".into());
        }
    }
    if !p["adaptive2dStrategy"].is_null() {
        if !n(p, "step").is_finite()
            || n(p, "step") < n(p, "diameter") * 0.011
            || n(p, "step") > n(p, "diameter") / 2.
        {
            return Err("No Desbaste 2D experimental, use carga radial entre 1,1% e 50% do diâmetro da fresa.".into());
        }
        if let Some(v) = p.get("adaptive2dHelixDiameter") {
            if v.as_f64()
                .is_none_or(|x| x <= 0. || x > n(p, "diameter") * 0.8)
            {
                return Err(
                    "Diâmetro da hélice: maior que zero e até 80% do diâmetro da fresa.".into(),
                );
            }
        }
    }
    if !adaptive {
        validate_mill(p)?;
    }
    if p.get("cadFaces").is_some() {
        return Err("Seleção de faces CAD inválida.".into());
    }
    if adaptive
        && (p["tool"] != "flat"
            || n(p, "depth") < 0.001
            || n(p, "depth") > n(p, "flute")
            || n(p, "shankDiameter") > n(p, "diameter"))
    {
        return Err("Adaptativo 2D experimental exige fresa reta sem haste maior e camada dentro do corte útil.".into());
    }
    if !adaptive {
        let refused = match p["tool"].as_str() {
            Some("drill") => "Brocas só podem ser usadas em operações de furação.",
            Some("vbit") => "Use a fresa em V na Gravação em Linha.",
            Some("threadMill") => "Use uma fresa de rosca apenas no rosqueamento.",
            Some("tap" | "dovetail" | "t-slot" | "keyhole") => OUTSIDE,
            _ => "",
        };
        if !refused.is_empty() {
            return Err(refused.into());
        }
    }
    let drawing = !model["dxf"].is_null();
    if adaptive && !drawing
        || !model["assemblyParts"].is_null()
        || !model["assemblyIssues"].is_null()
        || !model["photo"].is_null()
        || !input["fixtures"].is_null()
        || !input["previousOperations"].is_null()
        || !input["machine"].is_null()
        || p["profilePassMode"] == "vertical"
        || p.get("assemblyIds").is_some()
        || !p["rotaryAngle"].is_null()
        || !p["rotaryFinish"].is_null()
        || !p["cylinderTrace"].is_null()
        || p["restMachining"] == true
        || p["smoothPath"] == true
        || !input["job"].is_null()
        || adaptive && !(p["holderDiameter"].is_null() && p["holderLength"].is_null())
        || p["adaptive2dFinish"] == true
    {
        return Err(OUTSIDE.into());
    }
    if drawing && p["areaMode"] != "dxf-profile" {
        return Err(
            "Use Contorno 2D, Desbaste 2D ou Adaptativo 2D com um perfil fechado do DXF.".into(),
        );
    }
    if p.get("flutes")
        .is_some_and(|v| v.as_u64().is_none_or(|x| !(1..=12).contains(&x)))
    {
        return Err("Número de cortes: inteiro de 1 a 12.".into());
    }
    if !p["pathControl"].is_null()
        && !matches!(p["pathControl"].as_str(), Some("exact" | "continuous"))
    {
        return Err("Modo de movimento Mach3 inválido.".into());
    }
    // The mode of a drawing without one has no boundary to read.
    if !drawing && p["areaMode"] == "dxf-profile" {
        return Err(OUTSIDE.into());
    }
    if !drawing && p["areaMode"] != "cad-pocket" {
        super::area::validate(p)?;
    }
    if p.get("silhouetteSide")
        .is_some_and(|v| !matches!(v.as_str(), Some("inside" | "outside")))
    {
        return Err("Escolha o lado interno ou externo da silhueta.".into());
    }
    if !p["meshMode"].is_null() && !matches!(p["meshMode"].as_str(), Some("fixed" | "adaptive")) {
        return Err("Modo de resolução geométrica inválido.".into());
    }
    if p["meshMode"] == "adaptive" && !(0.005..=5.).contains(&field(p, "meshTolerance", 0.1)) {
        return Err("Tolerância adaptativa: use um valor entre 0,005 e 5 mm.".into());
    }
    Cutter::new(p)?;
    if p["tool"] == "tapered-ball" {
        cutter::validate_tapered_ball(p)?;
    }
    cutter::validate_reach(p)?;
    for k in [
        "diameter",
        "step",
        "resolution",
        "feed",
        "plunge",
        "rpm",
        "safe",
        "depth",
        "flute",
    ] {
        if !(n(p, k) > 0. && n(p, k) <= 1e6) {
            return Err(NUM.into());
        }
    }
    let margin = field(p, "margin", 0.);
    if [
        field(p, "marginX", margin),
        field(p, "marginY", margin),
        field(p, "bottomMargin", 0.),
        n(p, "top"),
        n(p, "allowance"),
    ]
    .iter()
    .any(|v| !(0.0..=10000.).contains(v))
    {
        return Err("Margem, topo e sobremetal devem estar entre 0 e 10000 mm.".into());
    }
    if n(p, "step") > n(p, "diameter") * 0.8 {
        return Err("Passo lateral máximo: 80% do diâmetro.".into());
    }
    if p.get("parallelMultiLayer").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação de múltiplas camadas inválida.".into());
    }
    if p["parallelMultiLayer"] == true {
        return Err("Múltiplas camadas estão disponíveis no Paralelo 3D.".into());
    }
    let setup = super::setup(input)?;
    if p.get("contourOrder")
        .is_some_and(|v| adaptive || !matches!(v.as_str(), Some("cavity" | "layer")))
    {
        return Err("Ordem de usinagem inválida.".into());
    }
    if p["areaMode"] == "cad-pocket" {
        job::cad_floors(model, p)?;
    }
    if p.get("contourMultiLayer").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação de múltiplas passadas inválida.".into());
    }
    if p["contourMultiLayer"] == true
        && (n(p, "depth") < 0.001 || n(p, "depth") > n(p, "flute") + 1e-9)
    {
        return Err(
            "O passo vertical deve ter pelo menos 0,001 mm e respeitar o Corte útil.".into(),
        );
    }
    if drawing && p["contourDepthMode"] == "fixed" && !(n(p, "contourDepth") >= 0.001) {
        return Err("Informe uma profundidade fixa de pelo menos 0,001 mm.".into());
    }
    if n(p, "safe") <= n(p, "top").max(n(p, "allowance") + 0.002) {
        return Err("Z seguro deve ficar acima do bloco e do sobremetal.".into());
    }
    if !matches!(p["direction"].as_str(), Some("x" | "y")) {
        return Err("Operação inválida.".into());
    }
    Ok(setup)
}

/// The checks of isSpecialMill for the 2D contours.
fn validate_mill(p: &Value) -> Plan<()> {
    let Some(mill) = Cutter::new(p)? else {
        return Ok(());
    };
    if !cutter::cuts_plan(p) || p.get("rotaryAngle").is_some() {
        return Err("Ferramenta incompatível com esta operação ou montagem.".into());
    }
    if n(p, "step") > 2. * mill.flat + 1e-9 {
        return Err("O passo lateral ou a hélice excede o diâmetro plano da base da fresa.".into());
    }
    Ok(())
}

pub fn calculate(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    check(cancelled)?;
    let (origin, limits) = validate(input)?;
    let p = &input["p"];
    if p["operation"] == "contours2d" {
        return job::calculate(input, origin, limits, cancelled);
    }
    let model = &input["model"];
    let size: Pose = serde_json::from_value(model["size"].clone()).map_err(|_| OUTSIDE)?;
    let planning = super::planar::pocket(input)?;
    let cavities = planning["areaCavities"].as_array().ok_or(OUTSIDE)?;
    let lower = if p["contourDepthMode"] == "fixed" {
        n(&limits, "stockTop") - n(p, "contourDepth")
    } else {
        n(&limits, "bottom")
    };
    if !lower.is_finite() || lower < n(&limits, "bottom") - 1e-8 {
        return Err("A profundidade fixa excede o limite inferior de usinagem.".into());
    }
    if cavities.len() != 1
        || cavities[0]["loops"].as_array().is_none_or(|v| v.len() != 1)
        || p["tool"] != "flat"
        || model["triangles"].as_array().is_none_or(|t| !t.is_empty())
        || !p["adaptive2dStrategy"].is_null()
    {
        return Err(OUTSIDE.into());
    }
    let c = &cavities[0];
    let ring: Vec<Point> = serde_json::from_value(c["loops"][0].clone()).map_err(|_| OUTSIDE)?;
    let seed = serde_json::from_value(c["seed"].clone()).map_err(|_| OUTSIDE)?;
    let low = serde_json::from_value(c["bounds"]["min"].clone()).map_err(|_| OUTSIDE)?;
    let high = serde_json::from_value(c["bounds"]["max"].clone()).map_err(|_| OUTSIDE)?;
    if ring.len() < 3 || ring.len() > 4096 {
        return Err(OUTSIDE.into());
    }
    let scope = Pocket {
        model,
        p,
        origin,
        limits,
        size,
        lower,
        ring,
        seed,
        low,
        high,
        cancelled,
    };
    check(cancelled)?;
    let mut result = helix::plan(&scope)?;
    super::planar::check_reach(p, &result, cancelled)?;
    super::leads::certify(p, &mut result)?;
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::to_fixed;

    #[test]
    fn a_distance_rounds_as_to_fixed_just_below_a_tie() {
        assert_eq!(to_fixed(0.0195, 1000.), 0.019);
        assert_eq!(to_fixed(-0.0195, 1000.), -0.019);
        assert_eq!(to_fixed(0.0205, 1000.), 0.021);
    }
}
