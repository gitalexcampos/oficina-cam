//! Closed circular DXF profiles. Geometry is reconstructed from current
//! drawing entities. Only the authored helix retains arc metadata.
use super::lines::{check_ramp, RESOLUTION};
use super::pocket::circle;
use super::*;
#[path = "neighbor_diagnosis.rs"]
mod neighbor_diagnosis;
#[path = "neighbor_proof.rs"]
mod neighbor_proof;
#[path = "tabs.rs"]
mod tabs;
#[path = "vertical.rs"]
mod vertical;
const SIZE:&str="A combinação de passagens laterais e alturas é muito grande. Revise largura, passo lateral e descida máxima.";
const PITCH:&str="A rampa contínua excede o limite de cálculo. Aumente a descida por volta ou o ângulo da rampa.";
const DIRECTION: &str = "Confira a direção de corte do Contorno 2D.";
const BUDGET: usize = 1_500_000;
/// Samples times tab pieces of both profiles of a close pair.
const TAB_WORK: f64 = 5e7;

fn value(p: &Value, key: &str, default: f64) -> f64 {
    if p[key].is_null() {
        default
    } else {
        p[key].as_f64().unwrap_or(f64::NAN)
    }
}

struct Options<'a> {
    slope: f64,
    angle: f64,
    continuous: bool,
    vertical: bool,
    partial: bool,
    step: f64,
    finish: usize,
    ramp_feed: f64,
    width: f64,
    inside: bool,
    offset: f64,
    radius: f64,
    tolerance: f64,
    reverse: bool,
    spindle: Option<&'a str>,
    helix: bool,
    levels: Vec<f64>,
    offsets: Vec<f64>,
}

impl<'a> Options<'a> {
    fn new(input: &'a Value, limits: &Value, oz: f64) -> Plan<Self> {
        let (p, job) = (&input["p"], &input["job"]);
        let direction = p.get("profileDirection");
        if direction.is_some_and(|v| {
            !matches!(v.as_str(), Some("auto" | "climb" | "conventional")) || p["tool"] != "flat"
        }) {
            return Err(DIRECTION.into());
        }
        let mode = &p["profilePassMode"];
        let continuous = mode == "continuous";
        let vertical = mode == "vertical";
        let mut step = 0.;
        let mut ramp_feed = num(&p["plunge"])?;
        let mut finish = 1;
        if continuous {
            if p["tool"] != "flat" {
                return Err("A rampa contínua exige um contorno fechado e uma fresa compatível com descida axial.".into());
            }
            step = p
                .get("profileRampStep")
                .map_or(0.5, |v| v.as_f64().unwrap_or(f64::NAN));
            if !(0.001..=10000.).contains(&step) {
                return Err("Informe a descida máxima por volta entre 0,001 mm e 10000 mm.".into());
            }
            if let Some(v) = p.get("profileRampFeed") {
                ramp_feed = v
                    .as_f64()
                    .filter(|&x| x > 0. && x <= 1e6)
                    .ok_or("Informe um avanço de rampa positivo de até 1000000 mm/min.")?;
            }
            if let Some(v) = p.get("profileFinishTurns") {
                finish = v
                    .as_f64()
                    .filter(|&x| x.fract() == 0. && (1.0..=10.).contains(&x))
                    .ok_or("Informe de 1 a 10 voltas inteiras de acabamento.")?
                    as usize;
            }
        }
        if p["tool"] != "flat" {
            return Err("Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.".into());
        }
        if p.get("profileOffsetEnabled")
            .is_some_and(|v| !v.is_boolean())
        {
            return Err("Ativação do offset inválida.".into());
        }
        let offset = if p["profileOffsetEnabled"] == true {
            p["profileOffset"]
                .as_f64()
                .filter(|&x| x > 0. && x <= 2000.)
                .ok_or("Informe um offset positivo de até 2000 mm.")?
        } else {
            0.
        };
        let inside = p["silhouetteSide"] == "inside";
        if !mode.is_null()
            && !vertical
            && !matches!(mode.as_str(), Some("continuous" | "multiple" | "single"))
        {
            return Err("Escolha passagem única, múltiplas passagens ou rampa contínua.".into());
        }
        let width = value(p, "profileWidth", 0.);
        if !(0.0..=10000.).contains(&width) {
            return Err("Largura adicional fora da faixa permitida.".into());
        }
        let angle = if vertical {
            0.
        } else {
            value(p, "profileRampAngle", 2.)
        };
        let max = if continuous {
            45.
        } else if mode == "multiple" {
            89.9
        } else {
            10.
        };
        if !vertical && !(0.1..=max).contains(&angle) {
            return Err("Ângulo da rampa fora da faixa permitida.".into());
        }
        tabs::validate(p)?;
        let stock = num(&limits["stockTop"])?;
        let bottom = num(&limits["bottom"])?;
        let thickness = stock - bottom;
        if vertical {
            vertical::check_depth(p, limits, stock, thickness)?;
        }
        let full = mode == "single" || continuous;
        let down = if full { thickness } else { num(&p["depth"])? };
        if down.min(thickness) > num(&p["flute"])? + 1e-9 {
            return Err(concat!(
                "A profundidade da passagem supera o Corte útil da fresa. ",
                "Use múltiplas passagens com descida menor ou uma ferramenta adequada."
            )
            .into());
        }
        if p["profileTabs"] == true
            && value(p, "profileTabHeight", 1.)
                >= stock - value(limits, "spoilboardTop", bottom) - 1e-8
        {
            return Err("A altura da guia deve ser menor que a espessura entre o topo de usinagem e o limite inferior.".into());
        }
        let spindle = if matches!(
            p["profileDirection"].as_str(),
            Some("climb" | "conventional")
        ) {
            Some(match job.get("profileSpindle") {
                None => "cw",
                Some(v) => v
                    .as_str()
                    .filter(|x| matches!(*x, "cw" | "ccw"))
                    .ok_or(DIRECTION)?,
            })
        } else {
            None
        };
        let reverse =
            spindle.is_some_and(|s| ((p["profileDirection"] == "climb") != inside) == (s == "cw"));
        let radial_step = if width > 0. { num(&p["step"])? } else { 1. };
        let passes = (width / radial_step).ceil() + 1.;
        let levels = if vertical {
            vertical::levels(stock, bottom, down, oz)?
        } else {
            let count = if full { 1. } else { (thickness / down).ceil() };
            if count < 1. || count * passes > 100_000. {
                return Err(SIZE.into());
            }
            (1..=count as usize)
                .map(|i| bottom.max(stock - i as f64 * down))
                .collect()
        };
        let offsets = (0..passes as usize)
            .map(|i| 0_f64.max(width - i as f64 * radial_step))
            .collect();
        let tolerance = value(p, "meshTolerance", 0.1);
        if !tolerance.is_finite() {
            return Err(UNSUPPORTED.into());
        }
        Ok(Self {
            levels,
            offsets,
            step,
            finish,
            continuous,
            vertical,
            partial: mode == "multiple" && angle > 10.,
            slope: if vertical {
                0.
            } else {
                slope_for_angle(2. * angle)
            },
            angle,
            ramp_feed,
            width,
            inside,
            offset,
            radius: num(&p["diameter"])? / 2.,
            tolerance,
            reverse,
            spindle,
            helix: continuous && direction.is_some() && p["profileTabs"] != true,
        })
    }
}

struct Metric<'a> {
    xy: &'a [Point],
    d: Vec<f64>,
    length: f64,
}

#[derive(Clone, Copy)]
struct Location {
    point: Point,
    tangent: Point,
    normal: Point,
    d: f64,
}
impl<'a> Metric<'a> {
    fn new(xy: &'a [Point]) -> Self {
        let mut d = vec![0.];
        let mut length = 0.;
        for pair in xy.windows(2) {
            length += distance(pair[0], pair[1]);
            d.push(length);
        }
        Self { xy, d, length }
    }
    fn at(&self, d: f64) -> Location {
        let d = (d % self.length + self.length) % self.length;
        let i = self
            .d
            .partition_point(|&x| x <= d)
            .saturating_sub(1)
            .min(self.d.len() - 2);
        let (a, b) = (self.xy[i], self.xy[i + 1]);
        let length = self.d[i + 1] - self.d[i];
        let t = (d - self.d[i]) / length;
        let point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        let tangent = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
        Location {
            point,
            tangent,
            normal: [tangent[1], -tangent[0]],
            d,
        }
    }
}

#[derive(Clone, Copy)]
struct Sample {
    point: Point,
    d: f64,
    floor: f64,
    /// Floor of the cut, also over the tabs of a close neighbor. The seam and
    /// the ramp always keep the floor of profile-2d.js.
    rise: f64,
}
impl Sample {
    fn pose(&self, z: f64) -> Pose {
        [self.point[0], self.point[1], z]
    }
}

/// Positions that `samples` takes, rounded up in each chord, times the tab
/// pieces which each one visits.
fn visits(metric: &Metric, step: f64, tabs: [&tabs::Set; 2]) -> f64 {
    let sides = metric.xy.windows(2).map(|ab| distance(ab[0], ab[1]));
    let count: f64 = sides.map(|length| (length / step).ceil().max(1.)).sum();
    count * tabs::pieces(tabs) as f64
}

fn samples(
    metric: &Metric,
    step: f64,
    tabs: &tabs::Set,
    near: Option<&tabs::Set>,
    oz: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Sample>> {
    if metric.length / step > BUDGET as f64 {
        return Err(SIZE.into());
    }
    let mut row: Vec<Sample> = Vec::new();
    let mut seam = 0;
    for (i, pair) in metric.xy.windows(2).enumerate() {
        let length = distance(pair[0], pair[1]);
        let n = (length / step).ceil().max(1.) as usize;
        for j in 0..n {
            if row.len() % 128 == 0 {
                check(cancelled)?;
            }
            let d = metric.d[i] + length * j as f64 / n as f64;
            let point = metric.at(d).point;
            let over = |tabs: &tabs::Set| ceil_z(tabs.floor(point, step + 0.004), oz);
            let floor = over(tabs);
            let rise = near.map_or(floor, |other| floor.max(over(other)));
            if !row.is_empty() && floor < row[seam].floor {
                seam = row.len();
            }
            row.push(Sample {
                point,
                d,
                floor,
                rise,
            });
        }
    }
    row.rotate_left(seam);
    let start = row[0].d;
    for s in &mut row {
        s.d = ((s.d - start) % metric.length + metric.length) % metric.length;
    }
    row.push(Sample {
        d: metric.length,
        ..row[0]
    });
    Ok(row)
}

fn norm(v: Pose) -> f64 {
    let scale = v[0].abs().max(v[1].abs()).max(v[2].abs());
    if scale == 0. {
        return 0.;
    }
    let (mut sum, mut compensation) = (0., 0.);
    for x in v {
        let q = x / scale;
        let part = q * q - compensation;
        let next = sum + part;
        compensation = (next - sum) - part;
        sum = next;
    }
    sum.sqrt() * scale
}
fn compact(row: Vec<Pose>) -> Vec<Pose> {
    let mut out: Vec<Pose> = Vec::new();
    for point in row {
        while out.len() >= 2 {
            let (a, b) = (out[out.len() - 2], out[out.len() - 1]);
            let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            let v = [point[0] - b[0], point[1] - b[1], point[2] - b[2]];
            let (lu, lv) = (norm(u), norm(v));
            let cross = [
                u[1] * v[2] - u[2] * v[1],
                u[2] * v[0] - u[0] * v[2],
                u[0] * v[1] - u[1] * v[0],
            ];
            if lu == 0.
                || lv == 0.
                || norm(cross) > 1e-10 * lu * lv
                || u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0.
            {
                break;
            }
            out.pop();
        }
        out.push(point);
    }
    out
}

fn partial(
    samples: &[Sample],
    start: f64,
    from: f64,
    to: f64,
    slope: f64,
    budget: usize,
    cancelled: &dyn Fn() -> bool,
) -> Plan<(Vec<Pose>, Vec<Pose>, f64)> {
    let size = samples.len() - 1;
    let perimeter = samples[size].d;
    let run = (from - to) / slope;
    let turns = (run / perimeter).floor();
    if run < 0.0015 || !run.is_finite() || size as f64 * (turns + 2.) > budget as f64 {
        return Err(RESOLUTION.into());
    }
    let at = |d: f64, z: f64| {
        let i = samples
            .partition_point(|s| s.d <= d)
            .saturating_sub(1)
            .min(size - 1);
        let (a, b) = (samples[i], samples[i + 1]);
        if d == a.d {
            return a.pose(z);
        }
        let t = (d - a.d) / (b.d - a.d);
        [
            a.point[0] + (b.point[0] - a.point[0]) * t,
            a.point[1] + (b.point[1] - a.point[1]) * t,
            z,
        ]
    };
    let mut ramp = vec![at(start, from)];
    let mut previous = start;
    for lap in 0..=turns as usize + 2 {
        check(cancelled)?;
        for item in &samples[..size] {
            let d = lap as f64 * perimeter + item.d;
            if d <= previous + 1e-10 {
                continue;
            }
            let z = ramp[ramp.len() - 1][2];
            let reach = (z - to) / slope;
            if item.floor <= to && reach <= d - previous {
                let end = (previous + reach) % perimeter;
                let point = at(end, to);
                ramp.push(point);
                let mut cut = vec![point];
                for turn in 0..2 {
                    for s in &samples[..size] {
                        let d = turn as f64 * perimeter + s.d - end;
                        if d > 1e-10 && d < perimeter - 1e-10 {
                            cut.push(s.pose(to.max(s.rise)));
                        }
                    }
                }
                cut.push(point);
                if ramp.len() + cut.len() > budget {
                    return Err(RESOLUTION.into());
                }
                return Ok((ramp, cut, end));
            }
            ramp.push(item.pose(item.floor.max(z - (d - previous) * slope)));
            if ramp.len() + size > budget {
                return Err(RESOLUTION.into());
            }
            previous = d;
        }
    }
    Err(RESOLUTION.into())
}

#[derive(Clone, Default)]
struct Paths {
    rows: Vec<Vec<Pose>>,
    feeds: Vec<f64>,
    ends: Vec<usize>,
    continuations: Vec<bool>,
    entry: Vec<f64>,
    retract: Vec<f64>,
    arcs: Vec<Vec<Value>>,
    ramps: Vec<Value>,
    cuts: usize,
    total: usize,
}
impl Paths {
    fn append(
        &mut self,
        p: &Value,
        origin: &Origin,
        o: &Options,
        row: Vec<Pose>,
        arcs: Vec<Value>,
        entry: bool,
        continuation: bool,
    ) -> Plan<()> {
        let row = if arcs.is_empty() { compact(row) } else { row };
        if row.len() < 2 {
            return Ok(());
        }
        let ramp = entry && !o.vertical;
        if ramp && o.angle > 10. {
            for ab in row.windows(2) {
                check_ramp(origin, o.angle, ab[0], ab[1])?;
            }
        }
        let safe = num(&p["safe"])?;
        let start = row[0][2];
        let rapid = safe.min(start.max(ceil_z(
            (num(&p["top"])? + 2.).max(start),
            origin.position[2],
        )));
        self.total += row.len();
        if self.total > BUDGET {
            return Err(SIZE.into());
        }
        self.feeds
            .push(if entry { o.ramp_feed } else { num(&p["feed"])? });
        self.ends.push(if ramp { row.len() - 1 } else { 0 });
        self.continuations.push(continuation);
        self.entry.push(if continuation { safe } else { rapid });
        self.retract.push(safe);
        self.arcs.push(arcs);
        self.rows.push(row);
        if !entry {
            self.cuts += 1;
        }
        Ok(())
    }
}

struct Source {
    center: Point,
    radius: f64,
    original: Vec<Point>,
    target: Vec<Point>,
}

fn sources(input: &Value, o: &Options) -> Plan<Vec<Source>> {
    let d = &input["model"]["dxf"];
    let ids = input["p"]["dxfProfileIds"]
        .as_array()
        .filter(|v| !v.is_empty())
        .ok_or("Selecione um perfil fechado do DXF.")?;
    let paths = drawing_paths(d).map_err(|_| "Selecione um perfil fechado do DXF.")?;
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    let mut total = 0;
    if o.levels.len() * o.offsets.len() > 100_000 / ids.len() {
        return Err(SIZE.into());
    }
    for id in ids {
        let path = paths
            .iter()
            .find(|x| Some(x.id as u64) == id.as_u64() && x.kind == "closed")
            .ok_or("O perfil DXF está aberto ou ramificado.")?;
        let c = path.circle.as_ref().ok_or(UNSUPPORTED)?;
        if !seen.insert(path.id) || path.segment_ids.len() != 1 && !d["vectorPaths"].is_array() {
            return Err(UNSUPPORTED.into());
        }
        let original = circle(c.center, c.radius)?;
        let radius = c.radius + if o.inside { -o.offset } else { o.offset };
        let target = circle(c.center, radius)?;
        total += target.len() + original.len();
        if total > BUDGET {
            return Err(SIZE.into());
        }
        out.push(Source {
            center: c.center,
            radius,
            original,
            target,
        });
    }
    Ok(out)
}

pub(super) fn generate(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let mut pending = false;
    let result = plan(input, origin, limits, &mut pending, cancelled);
    match result {
        // A close pair that does not reach its proof keeps the same refusal.
        Err(why) if pending && why != "cancelled" => Err(UNSUPPORTED.into()),
        result => result,
    }
}

/// Planned motion with what it was planned from.
struct Draft<'a> {
    o: Options<'a>,
    sources: Vec<Source>,
    tabs: Vec<tabs::Set>,
    paths: Paths,
}

fn draft<'a>(
    input: &'a Value,
    origin: &Origin,
    limits: &Value,
    pending: &mut bool,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Draft<'a>> {
    let p = &input["p"];
    let oz = origin.position[2];
    let o = Options::new(input, limits, oz)?;
    let sources = sources(input, &o)?;
    let top = num(&limits["stockTop"])?;
    let allowance = num(&p["allowance"])?;
    let step = 0.25_f64
        .min(o.radius / 4.)
        .min(if p["profileTabs"] == true {
            value(p, "profileTabWidth", 4.) / 8.
        } else {
            f64::INFINITY
        });
    let tabs = tabs::prepare(p, &o, &sources, limits, cancelled)?;
    let entry_top = ceil_z(top + 0.002, oz);
    if o.vertical && num(&p["safe"])? < entry_top - 1e-9 {
        return Err(vertical::DEPTH.into());
    }
    let mut vertical_samples = 0.;
    let mut work = 0.;
    let mut paths = Paths::default();
    let mut remaining = BUDGET;
    for &offset in &o.offsets {
        let compensation = o.radius + allowance + offset;
        for (index, source) in sources.iter().enumerate() {
            check(cancelled)?;
            let center = source.center;
            let r = source.radius + (if o.inside { -1. } else { 1. }) * (compensation + 0.004);
            let mut xy = circle(center, r)?;
            // For separate circles a strict bounding disk proves independence.
            // Otherwise require the full neighbor query before admitting the cut.
            if o.vertical {
                vertical::neighbors(&xy, &sources, index, o.radius, cancelled)?;
            } else if !o.inside
                && sources.iter().enumerate().any(|(j, b)| {
                    j != index && distance(center, b.center) <= r + b.radius + o.radius + 0.0015
                })
            {
                // P24: the diagnosis only names a refusal. Past it, the whole
                // motion must be proven below before anything is returned.
                // A diagnosis without a conclusion never gets that far.
                match neighbor_diagnosis::refusal(&sources, compensation, o.radius, cancelled) {
                    neighbor_diagnosis::Verdict::Refused(why) => return Err(why),
                    neighbor_diagnosis::Verdict::Clear => {}
                }
                if !neighbor_proof::admissible(input, origin, limits, &sources) {
                    return Err(UNSUPPORTED.into());
                }
                *pending = true;
            }
            if o.reverse {
                xy.reverse();
            }
            let metric = Metric::new(&xy);
            if o.vertical {
                if metric.length < 0.001 || distance(xy[0], xy[xy.len() - 1]) > 1e-8 {
                    return Err(vertical::CLEARANCE.into());
                }
                vertical_samples +=
                    (metric.length / step + xy.len() as f64 + 3.) * o.levels.len() as f64;
                if !vertical_samples.is_finite() || vertical_samples > BUDGET as f64 {
                    return Err(SIZE.into());
                }
            }
            // A close pair has two profiles and shares one channel. The cut
            // of each one also rises over the tabs of the other.
            let near = pending.then(|| &tabs[1 - index]);
            if let Some(other) = near {
                work += visits(&metric, step, [&tabs[index], other]);
                if work > TAB_WORK {
                    return Err(UNSUPPORTED.into());
                }
            }
            let row = samples(&metric, step, &tabs[index], near, oz, cancelled)?;
            if o.vertical
                && (row[0].floor > num(&limits["bottom"])? + 1e-9
                    || row.iter().any(|s| s.floor > entry_top))
            {
                return Err(vertical::CLEARANCE.into());
            }
            let mut previous = if o.continuous {
                ceil_z(top, oz)
            } else {
                entry_top
            };
            let mut ramp_start = 0.;
            for (layer, &level) in o.levels.iter().enumerate() {
                check(cancelled)?;
                let depth = ceil_z(level, oz);
                let start = previous.max(row[0].floor);
                let drop = (start - depth).max(0.);
                let mut arcs = Vec::new();
                let (ramp, cut) = if o.vertical {
                    if previous <= depth {
                        return Err(vertical::DEPTH.into());
                    }
                    (
                        vec![row[0].pose(previous), row[0].pose(depth)],
                        row.iter().map(|s| s.pose(depth.max(s.floor))).collect(),
                    )
                } else if o.partial {
                    let (ramp, cut, end) = partial(
                        &row, ramp_start, start, depth, o.slope, remaining, cancelled,
                    )?;
                    ramp_start = end;
                    remaining -= ramp.len() + cut.len();
                    (ramp, cut)
                } else {
                    let pitch = metric.length * o.slope;
                    let turns = if o.continuous {
                        (drop / o.step.min(pitch) - 1e-9).ceil()
                    } else {
                        (drop / pitch).ceil()
                    }
                    .max(1.);
                    if (turns + o.finish as f64) * row.len() as f64 > remaining as f64 {
                        return Err(if o.continuous { PITCH } else { SIZE }.into());
                    }
                    let turns = turns as usize;
                    let mut ramp = Vec::new();
                    if o.continuous {
                        remaining -= (turns + o.finish) * row.len();
                        paths
                            .ramps
                            .push(json!({"turns":turns,"pitch":drop/turns as f64}));
                        let divisions = (PI * (r / (8. * (0.003 - 3_f64.sqrt() * 0.0005))).sqrt())
                            .ceil()
                            .max(4.) as usize;
                        let allowed = remaining + turns * row.len();
                        if o.helix
                            && (o.inside || sources.len() == 1)
                            && o.tolerance >= 0.004
                            && start - depth >= turns as f64 * 0.002
                            && 1 + 2 * turns * divisions <= allowed
                        {
                            (ramp, arcs) = super::super::holes::circular_helix(
                                center, r, turns, o.reverse, start, depth, cancelled,
                            )?;
                            let seam = xy[0];
                            ramp[0] = [seam[0], seam[1], start];
                            for (i, arc) in arcs.iter().enumerate() {
                                let j = arc["end"].as_u64().ok_or(INVALID)? as usize;
                                let opposite = [2. * center[0] - seam[0], 2. * center[1] - seam[1]];
                                let [x, y] = if i % 2 == 1 { seam } else { opposite };
                                ramp[j] = [x, y, num(&arc["zEnd"])?];
                            }
                            remaining = allowed.checked_sub(ramp.len()).ok_or(PITCH)?;
                        }
                    }
                    if ramp.is_empty() {
                        let slope = drop / (turns as f64 * metric.length);
                        for turn in 0..turns {
                            check(cancelled)?;
                            for s in &row[usize::from(turn > 0)..] {
                                let d = turn as f64 * metric.length + s.d;
                                ramp.push(s.pose(depth.max(s.floor).max(start - d * slope)));
                            }
                        }
                    }
                    (
                        ramp,
                        row.iter().map(|s| s.pose(depth.max(s.rise))).collect(),
                    )
                };
                paths.append(p, origin, &o, ramp, arcs, true, layer > 0)?;
                for _ in 0..o.finish {
                    paths.append(p, origin, &o, cut.clone(), Vec::new(), false, true)?;
                }
                previous = depth;
            }
        }
    }
    if paths.rows.is_empty() {
        return Err("O Contorno 2D não gerou passagens.".into());
    }
    Ok(Draft {
        o,
        sources,
        tabs,
        paths,
    })
}

fn plan(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    pending: &mut bool,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    let Draft {
        o,
        sources,
        tabs,
        mut paths,
    } = draft(input, origin, limits, pending, cancelled)?;
    if *pending {
        let proven = neighbor_proof::settle(input, origin, limits, &sources, paths, cancelled);
        check(cancelled)?;
        paths = proven.map_err(|doubt| doubt.message())?;
    }
    let (positions, unsupported) = tabs::report(&tabs, input, &o, &sources)?;
    if o.vertical && unsupported > 0 {
        return Err(vertical::CLEARANCE.into());
    }
    let original = sources.iter().map(|s| &s.original).collect::<Vec<_>>();
    let targets = sources.iter().map(|s| &s.target).collect::<Vec<_>>();
    let circles = sources
        .iter()
        .map(|s| json!({"center":s.center,"radius":s.radius}))
        .collect::<Vec<_>>();
    let below = !positions.is_empty()
        && value(limits, "spoilboardTop", num(&limits["bottom"])?)
            + value(p, "profileTabHeight", 1.)
            <= -num(&input["model"]["size"][2])? + 1e-9;
    let mut report = json!({"silhouetteSide":if o.inside{"inside"}else{"outside"},"silhouettes":targets,
        "originalContours":original,"targetContours":targets,"targetCircles":circles,
        "targetCircle":if circles.len()==1{circles[0].clone()}else{Value::Null},
        "tabPositions":positions,"tabs":positions.len(),"unsupportedTabs":unsupported,"tabsBelowModelBase":below,
        "layers":o.levels.len(),"levels":o.levels,"radialPasses":o.offsets.len(),"radialOffsets":o.offsets,"width":o.width,
        "cutLoops":paths.cuts});
    if o.vertical {
        report["vertical"] = json!(true);
    } else {
        report["rampAngle"] = json!(o.angle);
    }
    if let Some(spindle) = o.spindle {
        report["spindle"] = json!(spindle);
    }
    if o.continuous {
        report["ramps"] = Value::Array(paths.ramps);
        report["finishTurns"] = json!(o.finish);
    }
    let mesh = json!({"mode":"adaptive","tolerance":o.tolerance,
        "method":if o.inside{"internal-silhouette-contours"}else{"external-silhouette-contours"},
        "projectedPoints":0,"subdivisions":0,"simplifiedPoints":0,"refinedContours":0,"unrefinedContours":0,
        "minSegmentLength":0,"maxSegmentLength":0,"testedChordError":0,"geometry":{"kind":"closed-profiles","profiles":sources.len()}});
    Ok(
        json!({"paths":paths.rows,"pathFeeds":paths.feeds,"pathRampEnds":paths.ends,"pathContinuations":paths.continuations,
        "pathEntryHeights":paths.entry,"pathRetractHeights":paths.retract,"pathArcs":paths.arcs,"profile2d":report,"mesh":mesh}),
    )
}
