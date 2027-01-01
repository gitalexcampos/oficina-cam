//! Side-entry paths from dovetail-trace.js and slot-tools.js.
//! A blind slot must leave along its centreline. The only axial entry
//! here is a hanger with the tool manufacturer's two explicit capabilities.
use super::*;

const MODE: &str = "Configuração de canal ou encaixe incompatível com a ferramenta.";
pub(super) const LINE: &str =
    "Selecione um canal reto e aberto, sem curvas, retornos ou ramificações.";
const ENTRY: &str =
    "O canal deve chegar à borda real do bloco. Confira as margens e a entrada lateral.";
const HANGER: &str = "A cabeça e o rasgo devem ficar dentro do bloco, com espaço para o parafuso.";
const EPS: f64 = 1e-7;
type Channel = [Point; 2];
type Bounds = [[f64; 2]; 2];

pub(super) fn slot(p: &Value) -> bool {
    matches!(p["tool"].as_str(), Some("keyhole" | "t-slot"))
}
pub(super) fn undercut(p: &Value) -> bool {
    slot(p) || p["tool"] == "dovetail"
}

fn top_radius(p: &Value) -> Plan<f64> {
    Ok(num(&p["diameter"])? / 2.
        - num(&p["flute"])? * slope_for_angle(2. * num(&p["dovetailAngle"])?))
}

pub(super) fn validate(p: &Value) -> Plan<()> {
    let contour = p["operation"] == "profile2d";
    if contour && p["areaMode"] != "model-lines" {
        return Err(concat!(
            "Para esta fresa no Contorno 2D, selecione linhas retas com entrada lateral ",
            "e defina a profundidade em Alturas."
        )
        .into());
    }
    if p.get("jointType").is_some()
        && (contour || !matches!(p["jointType"].as_str(), Some("male" | "female")))
    {
        return Err(if slot(p) {
            "Escolha Macho ou Fêmea para o encaixe."
        } else {
            "Escolha Macho ou Fêmea para a fresa rabo de andorinha."
        }
        .into());
    }
    let positive = |key: &str| p[key].as_f64().is_some_and(|x| x > 0. && x <= 2000.);
    if slot(p) {
        let off_center = !p["profileLineSide"].is_null() && p["profileLineSide"] != "center"
            || p["profileOffsetEnabled"] == true
            || p["allowance"].as_f64().is_some_and(|x| x != 0.);
        if !p["slotMode"].is_null() && !matches!(p["slotMode"].as_str(), Some("side" | "hanger"))
            || p["slotMode"] == "hanger"
                && (p["tool"] != "keyhole" || p["jointType"] == "male" || contour && off_center)
            || ["slotReverse", "slotPrepared"]
                .iter()
                .any(|&k| p.get(k).is_some_and(|v| !v.is_boolean()))
        {
            return Err(MODE.into());
        }
        if !positive("diameter") || !positive("flute") {
            return Err("Informe o diâmetro e a espessura da cabeça da fresa.".into());
        }
        if !positive("neckDiameter") || num(&p["neckDiameter"])? >= num(&p["diameter"])? {
            return Err("O diâmetro do pescoço deve ser positivo e menor que o da cabeça.".into());
        }
        if !positive("neckLength") {
            return Err("Informe um comprimento positivo para o pescoço.".into());
        }
        if !positive("shankDiameter") || !positive("reach") {
            return Err("Informe o diâmetro da haste e o comprimento livre reais da fresa.".into());
        }
    } else {
        if p.get("slotMode").is_some() {
            return Err(MODE.into());
        }
        if !positive("diameter") || !positive("flute") {
            return Err(
                "Confira o diâmetro máximo e o corte útil da fresa rabo de andorinha.".into(),
            );
        }
        if p["dovetailAngle"]
            .as_f64()
            .is_none_or(|x| x <= 0. || x >= 90.)
        {
            return Err("O ângulo por lado da fresa rabo de andorinha deve ser maior que 0° e menor que 90°.".into());
        }
        let r = top_radius(p)?;
        if r <= 0. {
            return Err("O ângulo e o corte útil deixam o topo da cabeça sem diâmetro.".into());
        }
        if !positive("neckDiameter") || num(&p["neckDiameter"])? > 2. * r + 1e-9 {
            return Err("O diâmetro do pescoço deve ser positivo e não pode exceder o diâmetro superior da cabeça.".into());
        }
        if p["neckLength"]
            .as_f64()
            .is_none_or(|x| !(0.0..=2000.).contains(&x))
        {
            return Err("Informe o comprimento do pescoço, de 0 a 2000 mm.".into());
        }
        if !positive("shankDiameter") || !positive("reach") {
            return Err("Informe o diâmetro da haste e o comprimento livre reais da fresa rabo de andorinha.".into());
        }
    }
    if num(&p["reach"])? < num(&p["flute"])? + num(&p["neckLength"])? {
        return Err("O comprimento livre deve cobrir o corte útil e o pescoço.".into());
    }
    if slot(p) {
        if ["neckCutting", "keyholePlunge"]
            .iter()
            .any(|&k| p.get(k).is_some_and(|v| !v.is_boolean()))
        {
            return Err(
                "Confira as capacidades de corte do pescoço e de mergulho da ferramenta.".into(),
            );
        }
        if p["keyholePlunge"] == true && (p["tool"] != "keyhole" || p["neckCutting"] != true) {
            return Err(
                "Somente a Keyhole com pescoço cortante pode ser configurada para mergulho axial."
                    .into(),
            );
        }
    }
    Ok(())
}

fn setup(p: &Value, z: f64, base: f64) -> Plan<()> {
    let depth = num(&p["top"])? - z;
    let flute = num(&p["flute"])?;
    let shoulder = flute + num(&p["neckLength"])?;
    if !slot(p) {
        if depth <= 0.
            || depth > flute + EPS
            || depth >= num(&p["reach"])? - EPS
            || depth >= shoulder - EPS && num(&p["shankDiameter"])? > 2. * top_radius(p)?
        {
            return Err("A haste ou o porta-ferramenta pode tocar o bloco. Reduza a profundidade ou confira a montagem.".into());
        }
        return Ok(());
    }
    if depth <= flute + 0.001 || depth >= shoulder - 0.001 || z <= base + 0.001 {
        return Err(concat!(
            "A profundidade deve superar a espessura da cabeça. ",
            "A haste deve ficar fora do material e a ponta, acima da base do bloco."
        )
        .into());
    }
    if p["slotMode"] == "hanger" {
        if p["neckCutting"] != true || p["keyholePlunge"] != true {
            return Err(concat!(
                "Para pendurar, use uma Keyhole com corte no pescoço ",
                "e mergulho axial autorizados pelo fabricante."
            )
            .into());
        }
    } else {
        let width = p["slotWidth"].as_f64().unwrap_or(0.);
        let male = p["jointType"] == "male";
        if p["neckCutting"] != true
            && (width <= num(&p["neckDiameter"])? + 0.004
                || width >= num(&p["diameter"])? - 0.004
                || !male && p["slotPrepared"] != true)
        {
            return Err(
                "Confirme o pré-rasgo com largura maior que o pescoço e menor que a cabeça.".into(),
            );
        }
        if male && p["jointRoughing"] == "none" && p["slotPrepared"] != true {
            return Err("Confirme o preparo dos dois ombros antes de usinar sem desbaste.".into());
        }
    }
    Ok(())
}

fn as_channel(edge: Edge) -> Plan<Channel> {
    if edge.closed {
        return Err(LINE.into());
    }
    let a = *edge.points.first().ok_or(LINE)?;
    let b = *edge.points.last().ok_or(LINE)?;
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let length = distance(a, b);
    if length < 0.001 {
        return Err(LINE.into());
    }
    let mut last = f64::NEG_INFINITY;
    for q in edge.points {
        let (x, y) = (q[0] - a[0], q[1] - a[1]);
        let along = (x * dx + y * dy) / length;
        if (x * dy - y * dx).abs() > EPS * length || along <= last {
            return Err(LINE.into());
        }
        last = along;
    }
    Ok([a, b])
}

fn lateral([a, b]: Channel, bounds: Bounds, radius: f64, z: f64, shift: Point) -> Plan<Vec<Pose>> {
    let clearance = radius + 2.;
    let length = distance(a, b);
    if length < 0.001 {
        return Err(LINE.into());
    }
    let outside = |q: Point, other: Point| -> Plan<Option<Pose>> {
        let mut travel = f64::INFINITY;
        for (i, [lo, hi]) in bounds.into_iter().enumerate() {
            let v = (q[i] - other[i]) / length;
            if q[i] < lo - EPS || q[i] > hi + EPS {
                return Err(ENTRY.into());
            }
            if (q[i] - lo).abs() <= EPS && v < 0. || (q[i] - hi).abs() <= EPS && v > 0. {
                travel = travel.min((clearance + shift[i].abs()) / v.abs());
            }
        }
        if !travel.is_finite() {
            return Ok(None);
        }
        if travel > 5. * clearance {
            return Err("Entrada quase tangente à borda. Escolha um canal com aproximação lateral mais direta.".into());
        }
        let at = |i: usize| q[i] + shift[i] + (q[i] - other[i]) * travel / length;
        Ok(Some([at(0), at(1), z]))
    };
    let (entry, end) = match (outside(a, b)?, outside(b, a)?) {
        (Some(x), Some(y)) => return Ok(vec![x, y]),
        (Some(x), None) => (x, b),
        (None, Some(x)) => (x, a),
        _ => return Err(ENTRY.into()),
    };
    let stop = [end[0] + shift[0], end[1] + shift[1], z];
    if bounds
        .into_iter()
        .enumerate()
        .any(|(i, [lo, hi])| (stop[i] - lo).min(hi - stop[i]) <= radius + 0.001)
    {
        return Err("A ponta cega fica perto demais de outra borda do bloco. Verifique o diâmetro e o fim do canal.".into());
    }
    Ok(vec![entry, stop, entry])
}

fn overlaps([a, b]: Channel, [c, d]: Channel, gap: f64) -> bool {
    let near = |q: Point, u: Point, v: Point| {
        let (dx, dy) = (v[0] - u[0], v[1] - u[1]);
        let (x, y) = (q[0] - u[0], q[1] - u[1]);
        let t = ((x * dx + y * dy) / (dx * dx + dy * dy)).clamp(0., 1.);
        distance([x - t * dx, y - t * dy], [0.; 2]) <= gap
    };
    let side = |q: Point, u: Point, v: Point| {
        (q[0] - u[0]) * (v[1] - u[1]) - (q[1] - u[1]) * (v[0] - u[0])
    };
    side(a, c, d) * side(b, c, d) < 0. && side(c, a, b) * side(d, a, b) < 0.
        || near(a, c, d)
        || near(b, c, d)
        || near(c, a, b)
        || near(d, a, b)
}

fn hanger(
    pair: Channel,
    prior: &[Channel],
    bounds: Bounds,
    r: f64,
    z: f64,
    reverse: bool,
) -> Plan<Vec<Pose>> {
    if pair.iter().any(|q| {
        bounds
            .into_iter()
            .enumerate()
            .any(|(i, [lo, hi])| (q[i] - lo).min(hi - q[i]) <= r + 0.002)
    }) || distance(pair[0], pair[1]) <= r + 0.002
    {
        return Err(HANGER.into());
    }
    if prior
        .iter()
        .any(|&other| overlaps(pair, other, 2. * r + 0.002))
    {
        return Err("Espaço insuficiente entre os rasgos para pendurar.".into());
    }
    let [a, b] = pair.map(|[x, y]| [x, y, z]);
    Ok(if reverse {
        vec![b, a, b]
    } else {
        vec![a, b, a]
    })
}

pub(super) fn generate(input: &Value, z: f64, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    let p = &input["p"];
    let size: Pose = finite(&input["model"]["size"], INVALID)?;
    let mut channels = Vec::new();
    let mut shifts = Vec::new();
    if p["areaMode"] == "model-lines" {
        for line in lines::verified(input, cancelled)? {
            channels.push(line.xy);
            shifts.push(line.shift);
        }
    } else {
        for edge in drawing_edges(input, cancelled)? {
            channels.push(as_channel(edge)?);
            shifts.push([0.; 2]);
        }
    }
    let base = -size[2] - p["bottomMargin"].as_f64().unwrap_or(0.);
    setup(p, z, base)?;
    let [mx, my] = margins(p)?;
    let bounds = [[-mx, size[0] + mx], [-my, size[1] + my]];
    let radius = num(&p["diameter"])? / 2.;
    let mut paths = Vec::new();
    let mut trace = json!({"channels":channels});
    if p["jointType"] == "male" {
        let (section, rows) = male(&channels, p, bounds, z, base, cancelled)?;
        trace["section"] = section;
        paths = rows;
    } else {
        let hanging = p["slotMode"] == "hanger";
        if hanging && channels.len() > 500 {
            return Err("Até 500 rasgos para pendurar por operação.".into());
        }
        for (i, &pair) in channels.iter().enumerate() {
            check(cancelled)?;
            paths.push(if hanging {
                hanger(
                    pair,
                    &channels[..i],
                    bounds,
                    radius,
                    z,
                    p["slotReverse"] == true,
                )?
            } else {
                lateral(pair, bounds, radius, z, shifts[i])?
            });
        }
    }
    Ok(json!({"paths":paths,"dovetailTrace":trace,"pathControl":"exact"}))
}

fn male(
    channels: &[Channel],
    p: &Value,
    bounds: Bounds,
    z: f64,
    base: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<(Value, Vec<Vec<Pose>>)> {
    const AXIS:&str="Para o macho, selecione uma única linha central reta em X ou Y que atravesse o bloco de borda a borda.";
    if p["jointRoughing"] != "none" {
        if !matches!(p["jointRoughing"].as_str(), Some("full" | "limited")) {
            return Err("Escolha desbaste completo, limitado ou nenhum para o macho.".into());
        }
        // A second tool requires a joint program, never emit finish alone.
        return Err(UNSUPPORTED.into());
    }
    if channels.len() != 1 {
        return Err(AXIS.into());
    }
    let [a, b] = channels[0];
    let axis = usize::from((a[1] - b[1]).abs() > EPS);
    let cross = 1 - axis;
    let center = a[cross];
    let [start, end] = bounds[axis];
    if (center - b[cross]).abs() > EPS
        || end - start < 0.001
        || (a[axis].min(b[axis]) - start).abs() > EPS
        || (a[axis].max(b[axis]) - end).abs() > EPS
    {
        return Err(AXIS.into());
    }
    let height = num(&p["top"])? - z;
    let clear = p
        .get("jointClearance")
        .map(|v| v.as_f64().unwrap_or(f64::NAN))
        .unwrap_or(0.);
    let r = num(&p["diameter"])? / 2.;
    let flute = num(&p["flute"])?;
    let mouth = if slot(p) {
        if p["neckCutting"] == true {
            num(&p["neckDiameter"])? / 2.
        } else {
            num(&p["slotWidth"])? / 2.
        }
    } else {
        let end = top_radius(p)?;
        if height >= flute {
            end
        } else {
            r + (end - r) * height / flute
        }
    };
    let top = 2. * (r - clear);
    let root = 2. * (mouth - clear);
    let offset = top / 2. + mouth;
    if !clear.is_finite() || clear < 0. || root < 0.004 {
        return Err("Confira a folga por lado e a altura do macho. O pé do encaixe precisa ter largura positiva.".into());
    }
    if z <= base + 0.001
        || (center - bounds[cross][0]).min(bounds[cross][1] - center) <= top / 2. + 0.002
    {
        return Err(
            "O macho precisa caber no bloco e deixar material na base e nos dois lados.".into(),
        );
    }
    let mut section =
        json!({"height":height,"topWidth":top,"rootWidth":root,"clearance":clear,"offset":offset});
    let mut rows = Vec::new();
    let mut layer = |h: f64| {
        for reverse in [false, true] {
            let transverse = if reverse {
                center + offset
            } else {
                center - offset
            };
            let air = r + 2.;
            let mut row = [start - air, end + air].map(|x| {
                if axis == 0 {
                    [x, transverse, h]
                } else {
                    [transverse, x, h]
                }
            });
            if (a[axis] > b[axis]) != reverse {
                row.reverse();
            }
            rows.push(row.to_vec());
        }
    };
    if slot(p) {
        let first = 2. * flute;
        let step = (flute * 1000. - 2.).floor() / 1000.;
        if step <= 0. || height < first - EPS || ((height - first) / step).ceil() > 49999. {
            return Err("O macho em T precisa de profundidade de pelo menos duas vezes a espessura da cabeça.".into());
        }
        section["capHeight"] = json!(flute);
        let mut i = 0_f64;
        while first + i * step < height - EPS {
            check(cancelled)?;
            layer(num(&p["top"])? - first - i * step);
            i += 1.;
        }
    }
    layer(z);
    Ok((section, rows))
}
