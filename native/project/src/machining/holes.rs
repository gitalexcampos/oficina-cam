//! P27–29. Independent XYZ calculation, before motion planning and NC.
//! No fixture clearance or persistent approval is implied by this result.
use crate::drafts::plunge::{Intent, PlungeChoices};
use oficina_parity::cam::work_origin::Origin;
use serde_json::{json, Value};
use std::f64::consts::{PI, TAU};

mod drill;
mod helix;
mod options;
pub(super) use helix::{circular_helix, helix_from};
mod milling;
mod seat;
pub(super) fn incompatible_seat(p: &Value) -> bool {
    seat::incompatible(p)
}
mod selection;
pub use super::assembly::{matched_step_centers, step_holes_for_model, StepHole};
pub use selection::{assembly_matching_centers, assembly_step_drill_list, step_drill_list};
mod tap;
mod thread;
mod tool_math;
pub(super) use options::strategies;
pub(super) use tool_math::{slope as slope_for_angle, tan};

type Result<T> = std::result::Result<T, String>;
type XY = [f64; 2];
const HOLES: &str = "Selecione de 1 a 1000 centros para furar.";
const CENTER: &str = "Centro de usinagem inválido. Selecione o círculo novamente.";
const BOUNDS: &str = "O diâmetro selecionado ultrapassa o bloco.";
const OVERLAP: &str = "Há furos sobrepostos ou sem folga entre as peças selecionadas.";
const TOOL: &str = "Confira ferramenta, avanços, tolerância, correção e passadas de acabamento.";
const BUDGET: &str =
    "Percurso de furos muito extenso. Revise passos, alturas e quantidade de furos.";
const SPEED: &str = "Avanço corrigido abaixo da resolução do programa CNC.";
const PILOT: &str = "Confirme o pré-furo em todos os centros antes de calcular.";
const REACH: &str = "A profundidade do furo excede o corte útil ou o comprimento livre.";
const FLAT: &str =
    "Use uma fresa reta de ponta plana em furação simples ou por etapas, em uma única peça XYZ.";
const GUARD: f64 = 0.01;
const POINTS: usize = 1_500_000;

fn check(value: bool, message: &str) -> Result<()> {
    if value {
        Ok(())
    } else {
        Err(message.into())
    }
}

fn n(p: &Value, key: &str) -> f64 {
    p[key].as_f64().unwrap_or(f64::NAN)
}

fn optional(p: &Value, key: &str, fallback: f64) -> f64 {
    if p[key].is_null() {
        fallback
    } else {
        n(p, key)
    }
}

fn enabled(v: &Value) -> bool {
    !v.is_null() && v != false && v != "" && v.as_f64() != Some(0.)
}

fn valid(v: f64, min: f64, max: f64) -> bool {
    v >= min && v <= max
}

fn count(v: f64, min: f64, max: f64) -> bool {
    v.fract() == 0. && valid(v, min, max)
}

fn pair(v: &Value) -> Option<XY> {
    let [x, y] = v.as_array()?.as_slice() else {
        return None;
    };
    Some([x.as_f64()?, y.as_f64()?])
}

fn distance(a: XY, b: XY) -> f64 {
    tool_math::hypot(a[0] - b[0], a[1] - b[1])
}

fn reach(p: &Value) -> Result<f64> {
    if p["reach"].is_null() || p["reach"] == "" {
        return Ok(n(p, "flute"));
    }
    let length = n(p, "reach");
    check(length>0. && length<=2000.,
        "Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm.")?;
    check(
        !(length + 1e-9 < n(p, "flute")),
        "O Comprimento livre não pode ser menor que o Corte útil da fresa.",
    )?;
    Ok(length)
}

struct Context<'a> {
    model: &'a Value,
    origin: Origin,
    limits: Value,
    bounds: [f64; 4],
    cancelled: &'a dyn Fn() -> bool,
}

impl Context<'_> {
    fn poll(&self) -> Result<()> {
        check(!(self.cancelled)(), "cancelled")
    }

    fn up(&self, z: f64) -> f64 {
        let oz = self.origin.position[2];
        oz + ((z - oz) * 1000. - 1e-8).ceil() / 1000.
    }

    fn stock_bottom(&self, p: &Value) -> f64 {
        -self.model["size"][2].as_f64().unwrap_or(f64::NAN) - optional(p, "bottomMargin", 0.)
    }

    fn known_kind(&self, h: &Value) -> bool {
        h["kind"] == "manual"
            || h["kind"] == "dxf" && enabled(&self.model["dxf"])
            || h["kind"] == "step" && !enabled(&self.model["dxf"])
    }

    fn mill_center(&self, h: &Value) -> Result<XY> {
        self.poll()?;
        let xy = pair(&h["xy"]).ok_or(CENTER)?;
        check(
            self.known_kind(h) && (h["kind"] == "manual" || valid(n(h, "radius"), 0.001, 1e5)),
            CENTER,
        )?;
        Ok(xy)
    }

    fn inside(&self, [x, y]: XY, radius: f64) -> Result<()> {
        let [x0, y0, x1, y1] = self.bounds;
        check(
            x - radius >= x0 - 1e-8
                && y - radius >= y0 - 1e-8
                && x + radius <= x1 + 1e-8
                && y + radius <= y1 + 1e-8,
            BOUNDS,
        )
    }
}

// Integer millimetre ticks use Math.round, including negative half-ticks.
// The toFixed(3) rounding in drill::grid serves a different purpose.
fn height_ticks(z: f64, oz: f64) -> f64 {
    let h = (z - oz) * 1000.;
    h.floor() + if h - h.floor() >= 0.5 { 1. } else { 0. }
}

// Both request representations arrive at the same worker. Never let an
// outer default shadow an inner machine, range or post selection.
fn resolved_job(input: &Value) -> Result<Value> {
    let mut job = json!({});
    for context in [input, &input["job"], &input["jobContext"]] {
        if context.is_null() {
            continue;
        }
        check(context.is_object(), "INVALID_ARGUMENT")?;
        for key in ["machine", "postProcessor", "rotaryRange", "fixtures"] {
            if let Some(v) = context.get(key) {
                check(
                    job.get(key).is_none_or(|prior| prior == v),
                    "INVALID_ARGUMENT",
                )?;
                job[key] = v.clone();
            }
        }
    }
    Ok(job)
}

fn holes(p: &Value) -> Result<&[Value]> {
    let h = p["drillHoles"].as_array().ok_or(HOLES)?;
    check((1..=1000).contains(&h.len()), HOLES)?;
    Ok(h)
}

pub fn calculate(input: &Value, cancelled: &dyn Fn() -> bool) -> Result<Value> {
    run(input, cancelled, false)
}

/// Trusted host only. The choice must belong to this setup, operation and cutter.
/// A plain serialized request always runs without this capability.
#[cfg(feature = "host")]
pub fn calculate_with_choice(
    input: &Value,
    cancelled: &dyn Fn() -> bool,
    choices: &mut PlungeChoices,
    number: u64,
    operation: Option<u64>,
) -> Result<Value> {
    use oficina_parity::editor::preferences::Language;
    check(!cancelled(), "cancelled")?;
    let intent = choices
        .authorize(&input["p"], number, operation)
        .map_err(|denied| denied.message(Language::Pt))?;
    run(input, cancelled, intent == Some(Intent::FlatDrill))
}

fn run(input: &Value, cancelled: &dyn Fn() -> bool, authorized: bool) -> Result<Value> {
    check(!cancelled(), "cancelled")?;
    let model = &input["model"];
    let mut params = input["p"].clone();
    let fields = params.as_object_mut().ok_or("Operação inválida.")?;
    fields.shift_remove("flatDrillAuthorized");
    fields.shift_remove("verticalProfileAuthorized");
    let p = &params;
    let flat = Intent::for_parameters(p) == Some(Intent::FlatDrill);
    check(!flat || authorized,"Para furar com fresa plana, escolha a ferramenta nesta operação ou reaplique a fresa da biblioteca.")?;
    let assembly = model.get("assemblyParts").is_some()
        || model.get("assemblyIssues").is_some()
        || p.get("assemblyIds").is_some();
    check(
        !assembly,
        if flat {
            FLAT
        } else {
            "Seleção de furação inválida."
        },
    )?;
    if let Some(leads) = p.get("leads") {
        options::reject_leads(p, leads)?;
        // Disabled leads are removed by checkedLeadParameters.
        params
            .as_object_mut()
            .ok_or("Operação inválida.")?
            .shift_remove("leads");
    }
    check(!enabled(&params["rotaryFinish"]), "X/Z/A · Mach3 · G93")?;
    let job = resolved_job(input)?;
    if let Some(machine) = job.get("machine") {
        tap::validate_machine(machine)?;
        for key in ["holderDiameter", "holderLength"] {
            params[key] = if machine[key] == "" {
                Value::Null
            } else {
                machine[key].clone()
            };
        }
    }
    let p = &params;
    check(
        p.get("smoothPath").is_none_or(Value::is_boolean),
        "Opção de suavização do percurso inválida.",
    )?;
    check(
        !enabled(&p["smoothPath"]),
        "Suavização do percurso está disponível no Paralelo 3D.",
    )?;
    check(
        !enabled(&p["restMachining"]),
        "Usinagem de resíduos está disponível no Desbaste 3D.",
    )?;
    options::validate(p)?;
    check(
        !enabled(&p["adaptiveEngagement"]),
        "Ativação do Adaptativo 3D inválida.",
    )?;
    check(
        p.get("cadFaces").is_none(),
        "Seleção de faces CAD inválida.",
    )?;
    check(
        p["tool"] != "drill" || p["operation"] == "drill",
        "Brocas só podem ser usadas em operações de furação.",
    )?;
    check(
        p["tool"] != "vbit" || p["operation"] == "screwSeat",
        "Use a fresa em V na Gravação em Linha.",
    )?;
    check(
        p["tool"] != "threadMill" || p["operation"] == "thread",
        "Use uma fresa de rosca apenas no rosqueamento.",
    )?;
    let margin = optional(p, "margin", 0.);
    let mx = optional(p, "marginX", margin);
    let my = optional(p, "marginY", margin);
    let rotary = p.get("rotaryAngle").is_some() || enabled(&p["cylinderTrace"]);
    match p["operation"].as_str() {
        Some("drill") => check(
            !rotary || matches!(p["drillCycle"].as_str(), Some("simple" | "peck")),
            "Este ciclo de furação exige uma montagem de 3 eixos.",
        )?,
        Some("bore" | "thread" | "screwSeat") => check(
            !rotary && p["areaMode"] == "stock" && !enabled(&p["adaptive2dStrategy"]),
            "Seleção de furação inválida.",
        )?,
        Some("tap") => (),
        _ => return Err("Operação inválida.".into()),
    }
    if p["operation"] != "tap" {
        check(
            [n(p, "top"), mx, my, optional(p, "bottomMargin", 0.)]
                .into_iter()
                .all(|v| valid(v, 0., 1e4)),
            "Margens e topo do bloco inválidos.",
        )?;
    }
    reach(p)?;
    if p["operation"] == "thread" {
        thread::selection(p)?;
    }
    let (origin, limits) = super::setup(input)?;
    let width = model["size"][0].as_f64().ok_or(BOUNDS)?;
    let length = model["size"][1].as_f64().ok_or(BOUNDS)?;
    let ctx = Context {
        model,
        origin,
        limits,
        bounds: [-mx, -my, width + mx, length + my],
        cancelled,
    };
    // Physical fixture clearance belongs to the separate sequence and
    // obstacle checks. Never present an unverified calculation as cleared.
    check(
        job["fixtures"].is_null() || job["fixtures"].as_array().is_some_and(Vec::is_empty),
        "UNSUPPORTED_OPERATION",
    )?;
    let mut result = match p["operation"].as_str() {
        Some("drill") => drill::generate(&ctx, p, flat)?,
        Some("bore" | "thread") => milling::generate(&ctx, p, n(&ctx.limits, "bottom"))?,
        Some("screwSeat") => seat::generate(&ctx, p)?,
        Some("tap") => tap::generate(&ctx, p, &job)?,
        _ => return Err("Operação inválida.".into()),
    };
    ctx.poll()?;
    // Final engine.js reach guard. The generated Z coordinate is rounded
    // relative to G54 before testing the lowest commanded point.
    let oz = ctx.origin.position[2];
    let mut lowest = f64::INFINITY;
    for row in result["paths"].as_array().ok_or(CENTER)? {
        ctx.poll()?;
        for point in row.as_array().ok_or(CENTER)? {
            let z = point[2].as_f64().ok_or(CENTER)?;
            lowest = lowest.min(z);
        }
    }
    let floor = drill::grid(lowest - oz) as f64 / 1000. + oz;
    let required = (n(&ctx.limits, "stockTop") - floor).max(0.);
    let available = reach(p)?;
    if available + 1e-9 < required {
        let fixed = |v: f64| format!("{:.3}", drill::grid(v) as f64 / 1000.);
        let needed = fixed(required);
        let free = fixed(available);
        if p["reach"].is_null() || p["reach"] == "" {
            return Err(format!(
                concat!(
                    "Comprimento livre não informado. A operação requer {} mm de alcance. ",
                    "O corte útil de {} mm foi usado como limite conservador. ",
                    "Informe o Comprimento livre real, da ponta até a fixação."
                ),
                needed, free
            ));
        }
        return Err(format!(concat!("Comprimento livre insuficiente. Alcance disponível de {} mm. ",
            "Alcance necessário de {} mm. Reduza a profundidade ou confira a medida real da ponta até a fixação."),free,needed));
    }
    if p.get("rotaryAngle").is_some() {
        indexed_drill(&ctx, p, &job, &mut result)?;
    }
    result["orientation"] = if model["orientation"].is_null() {
        json!([0, 0, 0])
    } else {
        model["orientation"].clone()
    };
    if job.get("machine").is_some() {
        result["machineHolderFingerprint"] = json!(tap::key_text(json!([
            p["holderDiameter"],
            p["holderLength"]
        ])));
    }
    result["origin"] = super::origin_json(&ctx.origin);
    result["limits"] = ctx.limits;
    if p["operation"] == "screwSeat" {
        result["limits"]["bottom"] = result["screwSeat"]["bottom"].clone();
    }
    result["modelSize"] = model["size"].clone();
    if result.get("p").is_none() {
        result["p"] = params;
    }
    Ok(result)
}

// indexedEndObstacles: drilling rows are vertical. Every cutting segment
// stays at its selected XY, including the peck return.
fn indexed_drill(ctx: &Context, p: &Value, input: &Value, result: &mut Value) -> Result<()> {
    let margin = n(p, "marginX");
    let hold = (margin * 1000. - 1e-8).ceil() / 1000.;
    let (left, right) = if enabled(&p["rotarySides"]) {
        (n(&p["rotarySides"], "left"), n(&p["rotarySides"], "right"))
    } else {
        result["p"]["rotarySides"] = json!({"left":hold,"right":hold});
        (hold, hold)
    };
    check(
        margin >= 0. && left >= margin - 1e-7 && right >= margin - 1e-7,
        "Confira os limites laterais do eixo A. Preserve as duas extremidades do bloco.",
    )?;
    let width = ctx.model["size"][0].as_f64().ok_or(BOUNDS)?;
    let radius = n(p, "diameter") / 2.;
    let range = &input["rotaryRange"];
    // f64::max/min discard NaN, which would silently drop a bad end limit.
    check(
        range.is_null()
            || range.is_object()
                && ["lo", "hi"]
                    .iter()
                    .all(|k| range[k].is_null() || range[k].is_number()),
        "O percurso ultrapassa um limite lateral do eixo A. Confira a região e a fresa.",
    )?;
    let lo =
        (left - margin + radius + 0.006).max(width / 2. + optional(range, "lo", f64::NEG_INFINITY));
    let hi = (width + margin - right - radius - 0.006)
        .min(width / 2. + optional(range, "hi", f64::INFINITY));
    check(
        hi - lo >= 0.001,
        "A fresa não cabe entre os limites laterais do eixo A.",
    )?;
    for row in result["paths"].as_array().ok_or(CENTER)? {
        ctx.poll()?;
        let x = row[0][0].as_f64().ok_or(CENTER)?;
        check(
            x >= lo && x <= hi,
            "O percurso ultrapassa um limite lateral do eixo A. Confira a região e a fresa.",
        )?;
        for point in row.as_array().ok_or(CENTER)? {
            check(
                point[2].as_f64().ok_or(CENTER)? >= n(&ctx.limits, "bottom") - 1e-7,
                "O corte ultrapassa o centro do eixo A (G54 Z0).",
            )?;
        }
    }
    Ok(())
}

/// Differential probe for the selection contract. No worker input conveys
/// the host's flat plunge consent.
pub(super) fn probe(input: &Value, cancelled: &dyn Fn() -> bool) -> Result<Value> {
    check(!cancelled(), "cancelled")?;
    match input["action"].as_str() {
        Some("pick") => selection::pick(input["hits"].as_array().ok_or(CENTER)?),
        Some("suggest") => selection::suggest(input, cancelled),
        Some("matching") => selection::matching(input, cancelled),
        Some("rematch") => selection::rematch(input),
        _ => Err(CENTER.into()),
    }
}

#[test]
fn rejects_conflicting_job_parameters() {
    for key in ["machine", "postProcessor", "rotaryRange", "fixtures"] {
        let mut input = json!({"job":{}});
        input[key] = json!({});
        input["job"][key] = json!(null);
        assert!(resolved_job(&input).is_err());
    }
}

#[cfg(all(test, feature = "host"))]
#[test]
fn flat_drill_requires_this_operation_and_cutter() {
    use crate::drafts::plunge::Selection;
    let mut choices = PlungeChoices::default();
    let mut input = json!({"model":{"size":[50,40,12]},"p":{"operation":"drill","tool":"flat","drillCycle":"peck",
        "areaMode":"stock","diameter":4,"flute":10,"reach":16,"shankDiameter":4,"flutes":2,"drillRetract":2,
        "feed":100,"plunge":100,"top":0,"safe":4,"rpm":3000,"resolution":0.2,"drillPeck":1.5,
        "limitBottomRef":"custom","limitBottomOffset":-4,"drillHoles":[{"kind":"manual","xy":[10,10]}]}});
    assert!(calculate(&input, &|| false).is_err());
    choices.select(Selection::Tool, &input["p"], 3);
    choices.save(11, &input["p"], 3);
    let result = calculate_with_choice(&input, &|| false, &mut choices, 3, Some(11)).unwrap();
    assert_eq!(
        result["paths"],
        json!([
            [[10., 10., 2.], [10., 10., -1.5]],
            [[10., 10., 2.], [10., 10., -3.]],
            [[10., 10., 2.], [10., 10., -4.]]
        ])
    );
    assert!(calculate_with_choice(&input, &|| false, &mut choices, 3, Some(12)).is_err());
    input["p"]["diameter"] = json!(5);
    assert!(calculate_with_choice(&input, &|| false, &mut choices, 3, Some(11)).is_err());
}
