//! profile-lines.js and profile-entry.js. The chosen direction sets the
//! offset. Travel always follows the current source, even for flipped arrows.
use super::*;

const STALE: &str =
    "A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.";
const SIDE: &str = "Lado ou deslocamento da linha inválido.";
const HEIGHT: &str = "O limite inferior deve respeitar a altura de corte e a base do bloco.";
const OPTIONS: &str =
    "Use linhas retas sem guias nem largura adicional, com o limite superior no topo do bloco.";
pub(super) const RESOLUTION: &str =
    "A rampa é curta demais para a precisão de saída. Reduza o ângulo ou aumente a descida.";

pub(super) struct Line {
    pub xy: [Point; 2],
    pub(super) shift: Point,
}

fn displacement(a: Point, b: Point, p: &Value) -> Plan<Point> {
    let side = if p["profileLineSide"].is_null() {
        "center"
    } else {
        p["profileLineSide"].as_str().ok_or(SIDE)?
    };
    let extra = if p["profileOffsetEnabled"] == true {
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
    let allowance = num(&p["allowance"])?;
    if side == "center" {
        if extra != 0. || allowance != 0. {
            return Err(SIDE.into());
        }
        return Ok([0., 0.]);
    }
    let sign = match side {
        "left" => 1.,
        "right" => -1.,
        _ => return Err(SIDE.into()),
    };
    let d = sign * (num(&p["diameter"])? / 2. + allowance + extra) / length;
    Ok([-(b[1] - a[1]) * d, (b[0] - a[0]) * d])
}

fn touches_stock([a, b]: [Point; 2], p: &Value, size: Pose) -> Plan<bool> {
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
    Ok(nearest <= num(&p["diameter"])? / 2. + 1e-7)
}

fn read_line(line: &Value) -> Plan<[Pose; 2]> {
    if line.get("arc").is_some() || line.get("points").is_some() {
        return Err(STALE.into());
    }
    Ok([finite(&line["a"], STALE)?, finite(&line["b"], STALE)?])
}

pub(super) fn verified(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Vec<Line>> {
    let (m, p) = (&input["model"], &input["p"]);
    let size = finite(&m["size"], STALE)?;
    let lines = p["profileLines"]
        .as_array()
        .filter(|ls| !ls.is_empty())
        .ok_or("Selecione uma ou mais linhas retas no modelo.")?;
    if lines.len() > 2000 {
        return Err(STALE.into());
    }
    let mut sources = HashMap::new();
    if !m["dxf"].is_null() {
        for (i, e) in m["dxf"]["segments"]
            .as_array()
            .ok_or(STALE)?
            .iter()
            .enumerate()
        {
            if !e["c"].is_null() {
                continue;
            }
            let mut a: Point = finite(&e["a"], STALE)?;
            let mut b: Point = finite(&e["b"], STALE)?;
            if distance(a, b) < 0.001 {
                continue;
            }
            if a > b {
                std::mem::swap(&mut a, &mut b);
            }
            sources.insert(format!("dxf-{i}"), [a, b].map(|[x, y]| [x, y, 0.]));
        }
    } else {
        for l in input["job"]["profileLineSources"].as_array().ok_or(STALE)? {
            let id = l["id"].as_str().ok_or(STALE)?;
            if sources.insert(id.to_owned(), read_line(l)?).is_some() {
                return Err(STALE.into());
            }
        }
    }
    let mut result = Vec::new();
    let mut ids = HashSet::new();
    for l in lines {
        check(cancelled)?;
        let id = l["id"].as_str().ok_or(STALE)?;
        let [a, b] = read_line(l)?;
        if !ids.insert(id) || (a[2] - b[2]).abs() > 1e-7 {
            return Err(STALE.into());
        }
        let shift = displacement([a[0], a[1]], [b[0], b[1]], p)?;
        let source = *sources.get(id).ok_or(STALE)?;
        let reversible = p["operation"] == "profile2d" && p["tool"] == "flat";
        if source != [a, b] && (!reversible || source != [b, a]) {
            return Err(STALE.into());
        }
        let xy = source.map(|[x, y, _]| [x, y]);
        if !touches_stock(xy.map(|[x, y]| [x + shift[0], y + shift[1]]), p, size)? {
            return Err(SIDE.into());
        }
        result.push(Line { xy, shift });
    }
    Ok(result)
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

pub(super) fn generate(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    if p.get("profileDirection").is_some() {
        return Err("Confira a direção de corte do Contorno 2D.".into());
    }
    let lines = verified(input, cancelled)?;
    let top = num(&p["top"])?;
    let bottom = num(&limits["bottom"])?;
    let mode = &p["profilePassMode"];
    let angle = if p["profileRampAngle"].is_null() {
        2.
    } else {
        p["profileRampAngle"].as_f64().ok_or(OPTIONS)?
    };
    let limit = if mode == "multiple" { 89.9 } else { 10. };
    if lateral::undercut(p) {
        if mode != "single"
            || p["profileTabs"] == true
            || p["profileWidth"].as_f64().is_some_and(|w| w != 0.)
            || (num(&limits["top"])? - top).abs() > 0.001001
            || limits.get("spoilboardTop").is_some()
        {
            return Err(OPTIONS.into());
        }
        if top - bottom < 0.001 || !lateral::slot(p) && top - bottom > num(&p["flute"])? + 1e-9 {
            return Err(HEIGHT.into());
        }
        return lateral::generate(input, bottom, cancelled);
    }
    if p["tool"] != "flat"
        || p["profileTabs"] == true
        || p["profileWidth"].as_f64().is_some_and(|w| w != 0.)
        || !mode.is_null() && mode != "multiple" && mode != "single"
        || !(0.1..=limit).contains(&angle)
        || (num(&limits["top"])? - top).abs() > 0.001001
        || limits.get("spoilboardTop").is_some()
    {
        return Err(OPTIONS.into());
    }
    let depth = top - bottom;
    let down = if mode == "single" {
        depth
    } else {
        num(&p["depth"])?
    };
    let count = (depth / down - 1e-9).ceil();
    if depth < 0.001
        || depth > num(&p["flute"])? + 1e-9
        || count < 1.
        || down < 0.001
        || count * (lines.len() as f64) > 50000.
    {
        return Err(HEIGHT.into());
    }
    let oz = origin.position[2];
    let mut levels = Vec::new();
    for i in 1..count as usize {
        levels.push(ceil_z(top - down * i as f64, oz));
    }
    levels.push(bottom);
    let slope = slope_for_angle(2. * angle);
    let entry = ceil_z(top + 0.002, oz);
    let safe = num(&p["safe"])?;
    let rapid = safe.min(entry.max(ceil_z((top + 2.).max(entry), oz)));
    let mut paths = Vec::new();
    let mut heights = Vec::new();
    let mut feeds = Vec::new();
    let mut ramp_ends = Vec::new();
    let mut continuations = Vec::new();
    for line in &lines {
        let [a, b] = line.xy.map(|[x, y]| [x + line.shift[0], y + line.shift[1]]);
        let length = distance(a, b);
        let mut start = entry;
        for &z in &levels {
            check(cancelled)?;
            let d = (start - z) / slope;
            if d > length + 1e-8 {
                return Err("A rampa não cabe na linha selecionada. Aumente o ângulo ou reduza o passo vertical.".into());
            }
            let first = [a[0], a[1], start];
            let end = [
                a[0] + (b[0] - a[0]) * d / length,
                a[1] + (b[1] - a[1]) * d / length,
                z,
            ];
            check_ramp(origin, angle, first, end)?;
            let mut cut = vec![end];
            if length - d > 0.0001 {
                cut.push([b[0], b[1], z]);
            }
            cut.push([a[0], a[1], z]);
            paths.extend([vec![first, end], cut]);
            heights.extend([rapid, safe]);
            feeds.extend([num(&p["plunge"])?, num(&p["feed"])?]);
            ramp_ends.extend([1, 0]);
            continuations.extend([false, true]);
            start = z;
        }
    }
    Ok(
        json!({"paths":paths,"pathFeeds":feeds,"pathRampEnds":ramp_ends,"pathContinuations":continuations,
        "pathEntryHeights":heights,"profileLines":{"count":lines.len(),"levels":levels}}),
    )
}
