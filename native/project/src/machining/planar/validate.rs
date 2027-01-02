//! The checks of engine.js::validate that the 2D strategies share, in the
//! order of the original. Each strategy still checks its own selection.
use super::*;

/// What the checks resolve for the strategy.
pub(super) struct Job {
    pub origin: Origin,
    pub limits: Value,
    /// The analytic profile of a special mill. Other tools need none.
    pub cutter: Option<Cutter>,
}

const MARGINS: &str = "Margem, topo e sobremetal devem estar entre 0 e 10000 mm.";

fn raw(v: &Value) -> f64 {
    v.as_f64().unwrap_or(f64::NAN)
}

fn special(p: &Value) -> Plan<Option<Cutter>> {
    let Some(cutter) = Cutter::new(p)? else {
        return Ok(None);
    };
    // A chamfer needs one straight flank, without anything that enters sideways.
    let sideways = p["operation"] == "chamfer" && cutter.lateral().is_some();
    if !cutter::cuts_plan(p) || sideways || active(&p["adaptiveEngagement"]) {
        return Err("Ferramenta incompatível com esta operação ou montagem.".into());
    }
    let kind = p["tool"].as_str();
    if kind == Some("roundover")
        && p["operation"] == "trace"
        && !(raw(&p["depth"]) >= 0.001 && raw(&p["depth"]) <= raw(&p["cornerRadius"]) + 1e-9)
    {
        return Err("A profundidade do traço deve ser maior que zero e não ultrapassar o raio de arredondamento.".into());
    }
    if p["operation"] == "profile2d"
        && raw(&p["profileWidth"]) > 0.
        && matches!(kind, Some("bull" | "tapered-flat"))
        && raw(&p["step"]) > 2. * cutter.flat + 1e-9
    {
        return Err("O passo lateral ou a hélice excede o diâmetro plano da base da fresa.".into());
    }
    Ok(Some(cutter))
}

fn trace_area(p: &Value, dxf: bool, cutter: Option<&Cutter>) -> Plan<()> {
    if p["areaMode"] != "model-lines" {
        if !dxf || p["areaMode"] != "dxf-profile" {
            return Err("Importe um desenho DXF e selecione seus traços.".into());
        }
        return Ok(());
    }
    if dxf
        || p["dxfProfileIds"].as_array().is_some_and(|a| !a.is_empty())
        || active(&p["profileOffsetEnabled"])
        || active(&p["profileWidth"])
        || active(&p["profileTabs"])
        || !p["profileLineSide"].is_null() && p["profileLineSide"] != "center"
    {
        return Err("Área de usinagem inválida.".into());
    }
    lines::validate_selection(p, cutter)
}

fn tool(p: &Value) -> Plan<()> {
    let within = |key: &str, max: f64| p[key].as_f64().is_some_and(|x| x > 0. && x <= max);
    if lateral::undercut(p) {
        lateral::validate_tool(p)?;
    } else if p["tool"] == "tapered-ball" {
        cutter::validate_tapered_ball(p)?;
    } else if p["tool"] == "vbit" {
        if !within("flute", 2000.) || !within("diameter", 2000.) {
            return Err("Confira o diâmetro máximo e o corte útil da fresa em V.".into());
        }
        if !within("vAngle", 180.) || p["vAngle"].as_f64() == Some(180.) {
            return Err(
                "O ângulo total do V deve estar entre 0 e 180 graus, sem incluir os extremos."
                    .into(),
            );
        }
        if !(raw(&p["tipDiameter"]) >= 0. && raw(&p["tipDiameter"]) < raw(&p["diameter"])) {
            return Err(
                "O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo."
                    .into(),
            );
        }
    }
    cutter::validate_reach(p)
}

fn numbers(p: &Value) -> Plan<()> {
    let op = p["operation"].as_str();
    let valid = |key: &str| p[key].as_f64().is_some_and(|x| x > 0. && x <= 1_000_000.);
    let widened = op == Some("profile2d") && raw(&p["profileWidth"]) > 0.;
    let full_depth = op == Some("profile2d")
        && matches!(p["profilePassMode"].as_str(), Some("single" | "continuous"));
    let keys = [
        "diameter",
        "resolution",
        "feed",
        "plunge",
        "rpm",
        "safe",
        "flute",
    ];
    if !keys.into_iter().all(valid) || widened && !valid("step") || !full_depth && !valid("depth") {
        return Err(NUMERIC.into());
    }
    let within = |x: f64| (0.0..=10000.).contains(&x);
    let side = |key: &str| {
        let own = if p[key].is_null() {
            &p["margin"]
        } else {
            &p[key]
        };
        own.is_null() || within(raw(own))
    };
    let base = p["bottomMargin"].is_null() || within(raw(&p["bottomMargin"]));
    if !side("marginX")
        || !side("marginY")
        || !base
        || !within(raw(&p["allowance"]))
        || !within(raw(&p["top"]))
    {
        return Err(MARGINS.into());
    }
    if op == Some("profile2d") && raw(&p["step"]) > raw(&p["diameter"]) * 0.8 {
        return Err("Passo lateral máximo: 80% do diâmetro.".into());
    }
    Ok(())
}

fn options(p: &Value, dxf: bool) -> Plan<()> {
    let op = p["operation"].as_str();
    let area = p["areaMode"].as_str();
    if dxf
        && area != Some("dxf-profile")
        && !(op == Some("profile2d") && area == Some("model-lines"))
    {
        return Err(
            "Use Contorno 2D, Desbaste 2D ou Adaptativo 2D com um perfil fechado do DXF.".into(),
        );
    }
    if p.get("flutes").is_some_and(|n| {
        n.as_f64()
            .is_none_or(|x| x.fract() != 0. || !(1.0..=12.).contains(&x))
    }) {
        return Err("Número de cortes: inteiro de 1 a 12.".into());
    }
    if !p["pathControl"].is_null()
        && !matches!(p["pathControl"].as_str(), Some("continuous" | "exact"))
    {
        return Err("Modo de movimento Mach3 inválido.".into());
    }
    let areas = [
        "stock",
        "silhouette",
        "faces",
        "cavity",
        "cad-profile",
        "dxf-profile",
        "model-lines",
    ];
    if op == Some("profile2d")
        && !p["areaMode"].is_null()
        && !area.is_some_and(|area| areas.contains(&area))
    {
        return Err("Área de usinagem inválida.".into());
    }
    if op == Some("profile2d")
        && p.get("silhouetteSide")
            .is_some_and(|v| !matches!(v.as_str(), Some("inside" | "outside")))
    {
        return Err("Escolha o lado interno ou externo da silhueta.".into());
    }
    if !p["meshMode"].is_null() && !matches!(p["meshMode"].as_str(), Some("fixed" | "adaptive")) {
        return Err("Modo de resolução geométrica inválido.".into());
    }
    if p["meshMode"] == "adaptive"
        && !p["meshTolerance"].is_null()
        && !(0.005..=5.).contains(&raw(&p["meshTolerance"]))
    {
        return Err("Tolerância adaptativa: use um valor entre 0,005 e 5 mm.".into());
    }
    Ok(())
}

/// The tool and the selection that it may receive. Precedes every strategy.
pub(super) fn family(model: &Value, p: &Value) -> Plan<Option<Cutter>> {
    let dxf = !model["dxf"].is_null();
    let op = p["operation"].as_str().ok_or(INVALID)?;
    let rough = [
        "formRoughTool",
        "formFinishNumber",
        "formRoughAllowance",
        "formRoughStepdown",
    ];
    if rough.iter().any(|&key| p.get(key).is_some()) {
        return Err("Recalcule o pré-desbaste e o acabamento juntos. Confira as ferramentas, a sequência e as alturas.".into());
    }
    if p.get("smoothPath").is_some_and(|v| !v.is_boolean()) {
        return Err("Opção de suavização do percurso inválida.".into());
    }
    if p["smoothPath"] == true {
        return Err("Suavização do percurso está disponível no Paralelo 3D.".into());
    }
    if active(&p["restMachining"]) {
        return Err("Usinagem de resíduos está disponível no Desbaste 3D.".into());
    }
    if op != "profile2d" && p["profilePassMode"] == "vertical" {
        return Err(VERTICAL.into());
    }
    super::super::holes::strategies(p)?;
    let cutter = special(p)?;
    if active(&p["adaptiveEngagement"]) {
        return Err("Ativação do Adaptativo 3D inválida.".into());
    }
    if p.get("cadFaces").is_some() {
        return Err("Seleção de faces CAD inválida.".into());
    }
    if p["tool"] == "drill" {
        return Err("Brocas só podem ser usadas em operações de furação.".into());
    }
    if lateral::undercut(p) {
        lateral::validate_mode(p)?;
    }
    if cutter.as_ref().and_then(Cutter::lateral).is_some() {
        form_lateral::validate(p)?;
    }
    if p["tool"] == "vbit" && op == "profile2d" {
        return Err("Use a fresa em V na Gravação em Linha.".into());
    }
    if op == "vcarve" && (!dxf || p["areaMode"] != "dxf-profile" || p["tool"] != "vbit") {
        return Err("Selecione uma região fechada e uma fresa em V.".into());
    }
    if op == "trace" {
        trace_area(p, dxf, cutter.as_ref())?;
    }
    if p["tool"] == "threadMill" {
        return Err("Use uma fresa de rosca apenas no rosqueamento.".into());
    }
    Ok(cutter)
}

/// The chamfer leaves the common checks here and continues on its own.
pub(super) fn chamfer(p: &Value) -> Plan<()> {
    let [mx, my] = margins(p)?;
    let bottom = &p["bottomMargin"];
    let base = if bottom.is_null() { 0. } else { num(bottom)? };
    if ![mx, my, num(&p["top"])?, base]
        .iter()
        .all(|x| (0.0..=10000.).contains(x))
    {
        return Err("Margens e topo do bloco inválidos.".into());
    }
    tool(p)
}

/// Everything else that precedes the strategy.
pub(super) fn common(model: &Value, p: &Value, cutter: Option<Cutter>) -> Plan<Job> {
    let op = p["operation"].as_str().ok_or(INVALID)?;
    options(p, !model["dxf"].is_null())?;
    tool(p)?;
    // A tap belongs to another family and has checks of its own.
    if p["tool"] == "tap" {
        return Err(UNSUPPORTED.into());
    }
    numbers(p)?;
    if p.get("parallelMultiLayer").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação de múltiplas camadas inválida.".into());
    }
    if p["parallelMultiLayer"] == true {
        return Err("Múltiplas camadas estão disponíveis no Paralelo 3D.".into());
    }
    let (origin, limits) = super::super::setup::resolve(model, p)?;
    if num(&p["safe"])? <= num(&p["top"])?.max(num(&p["allowance"])? + 0.002) {
        return Err("Z seguro deve ficar acima do bloco e do sobremetal.".into());
    }
    let known = lateral::undercut(p)
        || cutter.is_some()
        || matches!(
            p["tool"].as_str(),
            Some("vbit" | "flat" | "ball" | "tapered-ball")
        );
    if !known || !matches!(p["direction"].as_str(), Some("x" | "y")) {
        return Err(INVALID.into());
    }
    if op == "profile2d" {
        if p["areaMode"] == "model-lines" {
            lines::validate(p, &limits, cutter.as_ref())?;
        } else if let Some(cutter) = &cutter {
            // The edge checks hold for any contour. The closed ones with
            // these mills are still to come.
            lines::validate_edge(p, &limits, cutter)?;
            return Err(UNSUPPORTED.into());
        }
    }
    Ok(Job {
        origin,
        limits,
        cutter,
    })
}
