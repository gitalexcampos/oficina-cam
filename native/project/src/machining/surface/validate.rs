//! Validation order from engine.validate, cutter.js and adaptive-geometry.js.
use super::*;

fn cutter(p: &Value) -> Checked<()> {
    let (diameter, flute) = (number(&p["diameter"]), number(&p["flute"]));
    if p["tool"] == "vbit" {
        if !(diameter > 0. && diameter <= 2000. && flute > 0. && flute <= 2000.) {
            return Err("Confira o diâmetro máximo e o corte útil da fresa em V.".into());
        }
        if !p["vAngle"].as_f64().is_some_and(|v| v > 0. && v < 180.) {
            return Err(
                "O ângulo total do V deve estar entre 0 e 180 graus, sem incluir os extremos."
                    .into(),
            );
        }
        if !(0.0..diameter).contains(&number(&p["tipDiameter"])) {
            return Err(
                "O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo."
                    .into(),
            );
        }
    } else if p["tool"] == "tapered-ball" {
        let angle = number(&p["taperAngle"]);
        if !(angle > 0. && angle <= 45.) {
            return Err(
                "Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total)."
                    .into(),
            );
        }
        let [radius, _, _, tangent_z, _] = raster::profile(p);
        if !radius.is_finite() || flute < tangent_z || radius > 1000. {
            return Err(concat!(
                "Confira diâmetro da ponta, ângulo e corte útil da fresa cônica. ",
                "O corte útil deve alcançar o cone e o diâmetro máximo deve ser até 2000 mm."
            )
            .into());
        }
    }
    if !p["reach"].is_null() && p["reach"] != "" {
        let reach = number(&p["reach"]);
        if !(reach > 0. && reach <= 2000.) {
            return Err("Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm.".into());
        }
        if reach + 1e-9 < flute {
            return Err("O Comprimento livre não pode ser menor que o Corte útil da fresa.".into());
        }
    }
    Ok(())
}

pub(super) fn parameters(p: &Value, model: &Value) -> Checked<()> {
    let op = p["operation"].as_str().ok_or(OUTSIDE)?;
    if p["rotaryFinish"] == true {
        return Err("X/Z/A · Mach3 · G93".into());
    }
    if p.get("smoothPath").is_some_and(|v| !v.is_boolean()) {
        return Err("Opção de suavização do percurso inválida.".into());
    }
    if p["smoothPath"] == true {
        if op != "parallel" {
            return Err("Suavização do percurso está disponível no Paralelo 3D.".into());
        }
        if p.get("smoothingTolerance")
            .is_some_and(|v| !v.as_f64().is_some_and(|n| n > 0.))
        {
            return Err("Tolerância da suavização: informe um valor positivo em mm.".into());
        }
    }
    if p["restMachining"] == true && op != "adaptive3d" {
        return Err("Usinagem de resíduos está disponível no Desbaste 3D.".into());
    }
    if p["profilePassMode"] == "vertical" {
        return Err(concat!(
            "A descida vertical exige um perfil fechado, fresa de topo plana ",
            "e uma peça XYZ, sem largura adicional nem entradas e saídas."
        )
        .into());
    }
    adaptive::motion(p)?;
    if [
        "adaptive2dStrategy",
        "adaptive2dMotion",
        "adaptive2dHelixDiameter",
    ]
    .iter()
    .any(|k| p.get(*k).is_some())
    {
        return Err("Estratégia experimental do Desbaste 2D inválida.".into());
    }
    if p.get("adaptive2dFinish").is_some_and(|v| !v.is_boolean()) {
        return Err("Informe uma reserva de pelo menos 0,001 na unidade do campo, sem ultrapassar a carga radial.".into());
    }
    if p["adaptive2dFinish"] == true {
        return Err(concat!(
            "O acabamento exige um bolsão plano em XYZ, fresa reta e modo híbrido ou exato. ",
            "Confira a seleção e as ligações."
        )
        .into());
    }
    if op != "adaptive3d" && p["adaptiveEngagement"] == true {
        return Err("Ativação do Adaptativo 3D inválida.".into());
    }
    if let Some(faces) = p.get("cadFaces") {
        if !matches!(op, "adaptive3d" | "parallel" | "zContour" | "scallop")
            || p["areaMode"] != "faces"
            || p["areaFaces"].as_array().is_some_and(|v| !v.is_empty())
            || p.get("cadParallelFaces").is_some()
            || !faces.is_array()
        {
            return Err("Seleção de faces CAD inválida.".into());
        }
    }
    match p["tool"].as_str() {
        Some("drill") => return Err("Brocas só podem ser usadas em operações de furação.".into()),
        Some("vbit") if op != "photo" => {
            return Err("Use a fresa em V na Gravação em Linha.".into())
        }
        Some("threadMill") => return Err("Use uma fresa de rosca apenas no rosqueamento.".into()),
        _ => (),
    }
    if !model["dxf"].is_null() {
        return Err(
            "Use Contorno 2D, Desbaste 2D ou Adaptativo 2D com um perfil fechado do DXF.".into(),
        );
    }
    if p.get("flutes").is_some_and(|v| {
        !v.as_f64()
            .is_some_and(|n| n.fract() == 0. && (1.0..=12.).contains(&n))
    }) {
        return Err("Número de cortes: inteiro de 1 a 12.".into());
    }
    if !p["pathControl"].is_null()
        && !matches!(p["pathControl"].as_str(), Some("continuous" | "exact"))
    {
        return Err("Modo de movimento Mach3 inválido.".into());
    }
    if !p["areaMode"].is_null()
        && !matches!(
            p["areaMode"].as_str(),
            Some("stock" | "silhouette" | "faces" | "cavity")
        )
    {
        return Err("Área de usinagem inválida.".into());
    }
    if !p["meshMode"].is_null() && !matches!(p["meshMode"].as_str(), Some("fixed" | "adaptive")) {
        return Err("Modo de resolução geométrica inválido.".into());
    }
    if p["meshMode"] == "adaptive" && !(0.005..=5.).contains(&field(p, "meshTolerance", 0.1)) {
        return Err("Tolerância adaptativa: use um valor entre 0,005 e 5 mm.".into());
    }
    cutter(p)?;
    let needs_step = matches!(op, "rough" | "parallel");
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
        if k == "step" && !needs_step || k == "depth" && op == "scallop" {
            continue;
        }
        if !p[k].as_f64().is_some_and(|n| n > 0. && n <= 1_000_000.) {
            return Err("Parâmetros devem ser números positivos até 1000000.".into());
        }
    }
    let [mx, my] = margins(p);
    if ![
        number(&p["allowance"]),
        mx,
        my,
        field(p, "bottomMargin", 0.),
        number(&p["top"]),
    ]
    .iter()
    .all(|n| (0.0..=10_000.).contains(n))
    {
        return Err("Margem, topo e sobremetal devem estar entre 0 e 10000 mm.".into());
    }
    if needs_step && number(&p["step"]) > number(&p["diameter"]) * 0.8 {
        return Err("Passo lateral máximo: 80% do diâmetro.".into());
    }
    if p.get("parallelMultiLayer").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação de múltiplas camadas inválida.".into());
    }
    if p["parallelMultiLayer"] == true {
        if op != "parallel" {
            return Err("Múltiplas camadas estão disponíveis no Paralelo 3D.".into());
        }
        if number(&p["depth"]) < 0.001 {
            return Err("A descida por camada deve ser de pelo menos 0,001 mm.".into());
        }
    }
    if (op == "rough" || p["parallelMultiLayer"] == true)
        && number(&p["depth"]) > number(&p["flute"]) + 1e-9
    {
        return Err("A descida máxima por camada não pode superar o Corte útil da fresa.".into());
    }
    Ok(())
}

pub(super) fn operation(p: &Value, limits: &Value, dims: Point) -> Checked<()> {
    if number(&p["safe"]) <= number(&p["top"]).max(number(&p["allowance"]) + 0.002) {
        return Err("Z seguro deve ficar acima do bloco e do sobremetal.".into());
    }
    if !matches!(p["direction"].as_str(), Some("x" | "y")) {
        return Err("Operação inválida.".into());
    }
    if p["operation"] == "parallel"
        && p.get("parallelAngle")
            .is_some_and(|v| !v.as_f64().is_some_and(|n| n.abs() <= 1e8))
    {
        return Err(
            "Ângulo dos passes: informe um número entre -100000000 e 100000000 graus.".into(),
        );
    }
    if p["operation"] == "adaptive3d" {
        adaptive::validate(p)?;
    }
    let (scallop, contour) = (p["operation"] == "scallop", p["operation"] == "zContour");
    let tol = number(&p["meshTolerance"]);
    if contour {
        if !matches!(p["tool"].as_str(), Some("ball" | "barrel" | "form")) {
            return Err("O Contorno 3D em Z experimental exige um modelo 3D e uma fresa esférica, barril ou de perfil compatível.".into());
        }
        if number(&p["depth"]) < 0.001 || !(0.01..=1.).contains(&tol) {
            return Err("Contorno 3D em Z: use passo vertical de pelo menos 0,001 mm e tolerância de 0,01 a 1 mm.".into());
        }
        let (min, max) = (field(p, "zSlopeMin", 45.), field(p, "zSlopeMax", 90.));
        if !(min >= 1. && min <= max && max <= 90.) {
            return Err(
                "Inclinação inválida. Use limites entre 1° e 90°, do menor para o maior.".into(),
            );
        }
        if number(&limits["top"]) <= number(&limits["bottom"]) {
            return Err("Selecione uma faixa de alturas para o Contorno 3D em Z.".into());
        }
        if p.get("zRegion").is_some() {
            finish::region(p, dims)?;
        }
    }
    if p.get("scallopRefine")
        .is_some_and(|v| !scallop || !v.is_boolean())
    {
        return Err("Reforço de cobertura inválido para esta operação.".into());
    }
    if scallop {
        if p["tool"] != "ball" {
            return Err("A Crista Constante exige um modelo 3D e uma fresa esférica.".into());
        }
        if !(0.003..=1f64.min(number(&p["diameter"]) / 4.)).contains(&number(&p["scallopHeight"])) {
            return Err("Altura de crista inválida. Use de 0,003 a 1 mm, até um quarto do diâmetro da fresa.".into());
        }
        if !(0.005..=1.).contains(&tol) {
            return Err(
                "Use uma tolerância de percurso entre 0,005 e 1 mm para a Crista Constante.".into(),
            );
        }
        let (min, max) = (field(p, "zSlopeMin", 0.), field(p, "zSlopeMax", 45.));
        if !(min >= 0. && min <= max && max <= 85.) {
            return Err("Inclinação da Crista Constante inválida. Use limites de 0° a 85° em ordem crescente.".into());
        }
    }
    Ok(())
}
