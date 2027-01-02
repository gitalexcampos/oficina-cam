//! profile-lines.js: the selected straight lines and their checks. The chosen
//! direction sets the offset. Travel always follows the current source, even
//! for flipped arrows. The passes are in line_passes.rs.
use super::*;
use crate::machining::leads::options::Leads;

const STALE: &str =
    "A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.";
const SIDE: &str = "Lado ou deslocamento da linha inválido.";
pub(super) const HEIGHT: &str =
    "O limite inferior deve respeitar a altura de corte e a base do bloco.";
const OPTIONS: &str =
    "Use linhas retas sem guias nem largura adicional, com o limite superior no topo do bloco.";
pub(super) const RESOLUTION: &str =
    "A rampa é curta demais para a precisão de saída. Reduza o ângulo ou aumente a descida.";

pub(super) struct Line {
    pub xy: [Point; 2],
    pub shift: Point,
}

/// lineDisplacement. Without a depth, a tapered mill uses its widest radius.
pub(super) fn displacement(
    a: Point,
    b: Point,
    p: &Value,
    cutter: Option<&Cutter>,
    bottom: Option<f64>,
) -> Plan<Point> {
    let side = if p["profileLineSide"].is_null() {
        "center"
    } else {
        p["profileLineSide"].as_str().ok_or(SIDE)?
    };
    let extra = if active(&p["profileOffsetEnabled"]) {
        p["profileOffset"]
            .as_f64()
            .filter(|&x| x > 0. && x <= 2000.)
            .ok_or(SIDE)?
    } else {
        0.
    };
    let length = distance(a, b);
    if length < 0.001 || !length.is_finite() {
        return Err(STALE.into());
    }
    let allowance = p["allowance"].as_f64().unwrap_or(f64::NAN);
    if side == "center" {
        if extra != 0. || active(&p["allowance"]) {
            return Err(SIDE.into());
        }
        return Ok([0., 0.]);
    }
    let sign = match side {
        "left" => 1.,
        "right" => -1.,
        _ => return Err(SIDE.into()),
    };
    let radius = cutter::planar_radius(p, cutter, bottom);
    let d = sign * (radius + allowance + extra) / length;
    Ok([-(b[1] - a[1]) * d, (b[0] - a[0]) * d])
}

fn touches_stock([a, b]: [Point; 2], p: &Value, size: Pose, reach: f64) -> Plan<bool> {
    let [mx, my] = margins(p)?;
    let bounds = [[-mx, size[0] + mx], [-my, size[1] + my]];
    let delta = [b[0] - a[0], b[1] - a[1]];
    let (mut start, mut end) = (0_f64, 1_f64);
    for (i, [lo, hi]) in bounds.into_iter().enumerate() {
        if delta[i].abs() < 1e-10 {
            if a[i] < lo || a[i] > hi {
                end = -1.;
            }
            continue;
        }
        let f = (lo - a[i]) / delta[i];
        let g = (hi - a[i]) / delta[i];
        start = start.max(f.min(g));
        end = end.min(f.max(g));
    }
    if start <= end {
        return Ok(true);
    }
    let gap = |q: Point| {
        distance(
            std::array::from_fn(|i| 0_f64.max(bounds[i][0] - q[i]).max(q[i] - bounds[i][1])),
            [0.; 2],
        )
    };
    let mut nearest = gap(a).min(gap(b));
    let [dx, dy] = delta;
    for x in bounds[0] {
        for y in bounds[1] {
            let t = (((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)).clamp(0., 1.);
            nearest = nearest.min(distance([a[0] + dx * t - x, a[1] + dy * t - y], [0.; 2]));
        }
    }
    Ok(nearest <= reach + 1e-7)
}

fn read_line(line: &Value) -> Plan<[Pose; 2]> {
    if line.get("arc").is_some() || line.get("points").is_some() {
        return Err(STALE.into());
    }
    Ok([finite(&line["a"], STALE)?, finite(&line["b"], STALE)?])
}

/// validateLineSelection. The sources are compared later, by `verified`.
pub(super) fn validate_selection(p: &Value, cutter: Option<&Cutter>) -> Plan<()> {
    let lines = p["profileLines"]
        .as_array()
        .filter(|ls| !ls.is_empty())
        .ok_or("Selecione uma ou mais linhas retas no modelo.")?;
    let ids = lines.iter().map(|l| &l["id"]).collect::<HashSet<_>>();
    if lines.len() > 2000 || ids.len() != lines.len() {
        return Err(STALE.into());
    }
    for l in lines {
        let a: Pose = finite(&l["a"], STALE)?;
        let b: Pose = finite(&l["b"], STALE)?;
        if !l["id"].is_string() || (a[2] - b[2]).abs() > 1e-7 {
            return Err(STALE.into());
        }
        displacement([a[0], a[1]], [b[0], b[1]], p, cutter, None)?;
    }
    Ok(())
}

/// The part of validateProfile2D for mills that shape an edge.
pub(super) fn validate_edge(p: &Value, limits: &Value, cutter: &Cutter) -> Plan<()> {
    let (roundover, form) = (p["tool"] == "roundover", p["tool"] == "form");
    if !roundover && !form || cutter.lateral().is_some() {
        return Ok(());
    }
    let refused = active(&p["profileTabs"])
        || active(&p["profileWidth"])
        || p["limitBottomRef"] == "spoilboard";
    let top = num(&p["top"])?;
    let depth = top - num(&limits["bottom"])?;
    let outside = |most: f64| -> Plan<bool> {
        let gap = (num(&limits["top"])? - top).abs();
        Ok(gap > 0.001 || depth < 0.001 - 1e-9 || depth > most + 1e-9)
    };
    if form {
        if refused || outside(num(&p["flute"])?)? {
            return Err("O perfil personalizado exige o topo do bloco, profundidade dentro do corte útil e nenhuma guia, largura adicional ou penetração na placa de sacrifício.".into());
        }
        // The compensation never moves the tip deeper in silence.
        let center = p["profileLineSide"].is_null() || p["profileLineSide"] == "center";
        let height = cutter.form().map_or(0., |f| f.reference_height);
        if (p["areaMode"] != "model-lines" || !center) && depth + 1e-9 < height {
            return Err(form_lateral::REFERENCE.into());
        }
        return Ok(());
    }
    if refused {
        return Err("O arredondamento de bordas não permite guias, largura adicional ou penetração na placa de sacrifício.".into());
    }
    if outside(num(&p["cornerRadius"])?)? {
        return Err("Para arredondar a borda, use o topo do bloco como limite superior e uma profundidade maior que zero e até o raio da fresa.".into());
    }
    Ok(())
}

/// validateProfile2D for straight lines, with the limits already resolved.
pub(super) fn validate(p: &Value, limits: &Value, cutter: Option<&Cutter>) -> Plan<()> {
    if p.get("profileDirection").is_some() {
        return Err("Confira a direção de corte do Contorno 2D.".into());
    }
    let mode = &p["profilePassMode"];
    if mode == "continuous" {
        return Err(
            "A rampa contínua exige um contorno fechado e uma fresa compatível com descida axial."
                .into(),
        );
    }
    if let Some(cutter) = cutter {
        validate_edge(p, limits, cutter)?;
    }
    validate_selection(p, cutter)?;
    let lateral = cutter.and_then(Cutter::lateral).is_some();
    let sideways = lateral || lateral::undercut(p);
    let steep = matches!(p["tool"].as_str(), Some("flat" | "bull" | "tapered-flat"));
    if !(steep || sideways || matches!(p["tool"].as_str(), Some("roundover" | "form")))
        || active(&p["profileTabs"])
        || active(&p["profileWidth"])
        || !mode.is_null() && mode != "multiple" && mode != "single"
        || sideways && mode != "single"
    {
        return Err(OPTIONS.into());
    }
    let limit = if steep && mode == "multiple" {
        89.9
    } else {
        10.
    };
    if !sideways && !(0.1..=limit).contains(&ramp_angle(p))
        || (num(&limits["top"])? - num(&p["top"])?).abs() > 0.001001
        || limits.get("spoilboardTop").is_some()
    {
        return Err(OPTIONS.into());
    }
    let depth = num(&p["top"])? - num(&limits["bottom"])?;
    let long = !lateral && !lateral::slot(p) && depth > num(&p["flute"])? + 1e-9;
    if depth < 0.001 || long {
        return Err(HEIGHT.into());
    }
    Ok(())
}

pub(super) fn ramp_angle(p: &Value) -> f64 {
    if p["profileRampAngle"].is_null() {
        2.
    } else {
        p["profileRampAngle"].as_f64().unwrap_or(f64::NAN)
    }
}

/// Mills that shape an edge only work at the top of the block.
pub(super) fn check_top(p: &Value, cutter: Option<&Cutter>) -> Plan<()> {
    if cutter.is_none() || !matches!(p["tool"].as_str(), Some("roundover" | "form")) {
        return Ok(());
    }
    let top = num(&p["top"])?;
    for l in p["profileLines"].as_array().ok_or(STALE)? {
        if (num(&l["a"][2])? - top).abs() > 0.001 {
            return Err(if p["tool"] == "form" {
                "Selecione arestas horizontais no topo do bloco para usar o perfil personalizado."
            } else {
                "Para arredondar, selecione arestas horizontais no topo do bloco."
            }
            .into());
        }
    }
    Ok(())
}

/// verifiedProfileLines. The current source is compared before every use.
pub(super) fn verified(
    input: &Value,
    cutter: Option<&Cutter>,
    bottom: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Line>> {
    let (m, p) = (&input["model"], &input["p"]);
    let size = finite(&m["size"], STALE)?;
    let lines = p["profileLines"].as_array().ok_or(STALE)?;
    let drawn;
    let rows = if m["dxf"].is_null() {
        input["job"]["profileLineSources"].as_array().ok_or(STALE)?
    } else {
        drawn = drawing_lines(&m["dxf"])?;
        &drawn
    };
    let sources = rows
        .iter()
        .map(|l| (&l["id"], l))
        .collect::<HashMap<_, _>>();
    if sources.len() != rows.len() {
        return Err(STALE.into());
    }
    // Only ordinary end mills take the arrow as a mere reference of side.
    let reversible = p["operation"] == "profile2d"
        && matches!(p["tool"].as_str(), Some("flat" | "bull" | "tapered-flat"));
    let sideways = cutter.and_then(Cutter::lateral).is_some();
    let reach = match cutter {
        Some(cutter) if matches!(p["tool"].as_str(), Some("roundover" | "form")) => {
            cutter.radius_at_height(num(&p["top"])? - bottom)
        }
        _ => cutter::planar_radius(p, cutter, Some(bottom)),
    };
    let mut result = Vec::new();
    for l in lines {
        check(cancelled)?;
        let chosen @ [a, b] = read_line(l)?;
        let source = read_line(sources.get(&l["id"]).ok_or(STALE)?)?;
        if source != chosen && (!reversible || source != [b, a]) {
            return Err(STALE.into());
        }
        let shift = displacement([a[0], a[1]], [b[0], b[1]], p, cutter, Some(bottom))?;
        // The arrow sets the side, in either direction of the same segment.
        let moved = chosen.map(|[x, y, _]| [x + shift[0], y + shift[1]]);
        if !sideways && !touches_stock(moved, p, size, reach)? {
            return Err(SIDE.into());
        }
        let xy = source.map(|[x, y, _]| [x, y]);
        result.push(Line { xy, shift });
    }
    Ok(result)
}

/// drawingContourLines. Arcs and points are not straight lines.
fn drawing_lines(drawing: &Value) -> Plan<Vec<Value>> {
    let mut lines = Vec::new();
    for (i, e) in drawing["segments"]
        .as_array()
        .ok_or(STALE)?
        .iter()
        .enumerate()
    {
        let mut a: Point = finite(&e["a"], STALE)?;
        let mut b: Point = finite(&e["b"], STALE)?;
        if !e["c"].is_null() || distance(a, b) < 0.001 {
            continue;
        }
        if a > b {
            std::mem::swap(&mut a, &mut b);
        }
        lines.push(json!({"id":format!("dxf-{i}"),"a":[a[0],a[1],0.],"b":[b[0],b[1],0.]}));
    }
    Ok(lines)
}

pub(super) fn check_ramp(origin: &Origin, angle: f64, a: Pose, b: Pose) -> Plan<()> {
    if angle <= 10. {
        return Ok(());
    }
    let tick = |point: Pose, k: usize| {
        fixed3((0..3).fold(0., |sum, i| {
            sum + origin.axes[k][i] * (point[i] - origin.position[i])
        }))
    };
    if b[2] < a[2]
        && tick(b, 2) < tick(a, 2)
        && tick(a, 0) == tick(b, 0)
        && tick(a, 1) == tick(b, 1)
    {
        return Err(RESOLUTION.into());
    }
    Ok(())
}

/// generateLineContour.
pub(super) fn generate(input: &Value, job: &Job, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    let (p, cutter) = (&input["p"], job.cutter.as_ref());
    let bottom = num(&job.limits["bottom"])?;
    if let Some(form) = cutter.and_then(Cutter::lateral) {
        return form_lateral::generate(input, form, cutter, bottom, cancelled);
    }
    if lateral::undercut(p) {
        return lateral::generate(input, job, bottom, cancelled);
    }
    let lines = verified(input, cutter, bottom, cancelled)?;
    if input["model"]["dxf"].is_null() {
        check_top(p, cutter)?;
    }
    let (mut result, levels) = if let Some(leads) = Leads::of(p)? {
        let chains: Vec<_> = lines.iter().map(|line| line.xy.as_slice()).collect();
        let planner = |rows: &[Vec<Point>]| {
            let turned = lines.iter().zip(rows).map(|(line, row)| Line {
                xy: [row[0], row[1]],
                shift: line.shift,
            });
            line_passes::contour(&turned.collect::<Vec<_>>(), p, job, bottom, cancelled)
        };
        lead_chains::plan(&chains, p, &leads, bottom, Some(&planner), cancelled)?
    } else {
        let (moves, levels) = line_passes::contour(&lines, p, job, bottom, cancelled)?;
        (moves.into_json(), levels)
    };
    result["profileLines"] = json!({"count":lines.len(),"levels":levels});
    Ok(result)
}
