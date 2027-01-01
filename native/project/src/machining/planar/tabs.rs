//! Bridge positions and tool clearance for profile-2d.js. The support strip
//! follows each source segment. Both the seam and the floor use that strip.
use super::*;
const MANUAL: &str = "Selecione ao menos uma guia manual sobre a silhueta.";

pub(super) fn validate(p: &Value) -> Plan<()> {
    if p.get("profileTabs").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação das guias inválida.".into());
    }
    if p["profileTabs"] != true {
        return Ok(());
    }
    if !p["profileTabShape"].is_null()
        && !matches!(
            p["profileTabShape"].as_str(),
            Some("rectangular" | "triangular")
        )
    {
        return Err("Forma da guia inválida.".into());
    }
    let position = &p["profileTabPosition"];
    if !position.is_null() && !matches!(position.as_str(), Some("count" | "distance" | "manual")) {
        return Err("Posicionamento das guias inválido.".into());
    }
    if !(0.1..=10000.).contains(&value(p, "profileTabWidth", 4.)) {
        return Err("Largura da guia fora da faixa permitida.".into());
    }
    if !(0.001..=10000.).contains(&value(p, "profileTabHeight", 1.)) {
        return Err("Altura da guia fora da faixa permitida.".into());
    }
    if position == "count" {
        let count = value(p, "profileTabCount", 4.);
        if !(1.0..=2000.).contains(&count) {
            return Err("Quantidade de guias fora da faixa permitida.".into());
        }
        if count.fract() != 0. {
            return Err("Quantidade de guias deve ser inteira.".into());
        }
    } else if position == "manual" {
        let points = p["profileTabPoints"]
            .as_array()
            .filter(|a| !a.is_empty() && a.len() <= 2000)
            .ok_or(MANUAL)?;
        for point in points {
            finite::<2>(point, MANUAL)?;
        }
    } else if !(0.1..=10000.).contains(&value(p, "profileTabSpacing", 32.)) {
        return Err("Distância entre guias fora da faixa permitida.".into());
    }
    Ok(())
}

struct Piece {
    loc: Location,
    width: f64,
    relative: f64,
}

struct Tab {
    loc: Location,
    pieces: Vec<Piece>,
}

pub(super) struct Set {
    tabs: Vec<Tab>,
    width: f64,
    height: f64,
    triangular: bool,
    reach: f64,
    radius: f64,
    bottom: f64,
    base: f64,
}

fn nearest(metric: &Metric, point: Point) -> (Location, f64) {
    let mut best = (metric.at(0.), f64::INFINITY);
    for (i, ab) in metric.xy.windows(2).enumerate() {
        let (a, b) = (ab[0], ab[1]);
        let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
        let len = distance(a, b);
        let t = (((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (len * len)).clamp(0., 1.);
        let q = [a[0] + t * dx, a[1] + t * dy];
        let err = distance(point, q);
        if err < best.1 {
            best = (metric.at(metric.d[i] + t * len), err);
        }
    }
    best
}

impl Set {
    fn add(
        &mut self,
        metric: &Metric,
        item: Location,
        inside: bool,
        remaining: &mut usize,
    ) -> Plan<()> {
        let side = if inside { -1. } else { 1. };
        let orient = |mut loc: Location| {
            loc.normal = loc.normal.map(|n| n * side);
            loc
        };
        let half = self.width.min(metric.length) / 2.;
        let (begin, end) = (item.d - half, item.d + half);
        let mut knots = vec![begin, end];
        for lap in (begin / metric.length).floor() as isize..=(end / metric.length).floor() as isize
        {
            for &distance in &metric.d[..metric.d.len() - 1] {
                let d = distance + lap as f64 * metric.length;
                if d > begin + 1e-8 && d < end - 1e-8 {
                    knots.push(d);
                }
            }
        }
        knots.sort_by(f64::total_cmp);
        *remaining = remaining.checked_sub(knots.len() - 1).ok_or(SIZE)?;
        let pieces = knots
            .windows(2)
            .map(|ab| {
                let d = (ab[0] + ab[1]) / 2.;
                Piece {
                    loc: orient(metric.at(d)),
                    width: ab[1] - ab[0],
                    relative: d - item.d,
                }
            })
            .collect();
        self.tabs.push(Tab {
            loc: orient(item),
            pieces,
        });
        Ok(())
    }

    pub(super) fn floor(&self, q: Point, guard: f64) -> f64 {
        let mut floor = self.bottom;
        let r = self.radius + guard;
        for tab in &self.tabs {
            for piece in &tab.pieces {
                let loc = piece.loc;
                let dx = q[0] - loc.point[0];
                let dy = q[1] - loc.point[1];
                let u = dx * loc.tangent[0] + dy * loc.tangent[1];
                let v = dx * loc.normal[0] + dy * loc.normal[1];
                let dv = (-v).max(0.).max(v - self.reach);
                if dv > r {
                    continue;
                }
                let du = (r * r - dv * dv).max(0.).sqrt();
                let low = (-piece.width / 2.).max(u - du);
                let high = (piece.width / 2.).min(u + du);
                if low > high {
                    continue;
                }
                let peak = low.max(high.min(-piece.relative));
                let h = if self.triangular {
                    self.height * (1. - (piece.relative + peak).abs() / (self.width / 2.)).max(0.)
                } else {
                    self.height
                };
                floor = floor.max(self.base + h + 0.002);
            }
        }
        floor
    }
}

pub(super) fn prepare(
    p: &Value,
    o: &Options,
    sources: &[Source],
    limits: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Set>> {
    let bottom = num(&limits["bottom"])?;
    let reach = o.radius * 2. + num(&p["allowance"])? + o.width + 0.02;
    let mut sets = sources
        .iter()
        .map(|_| Set {
            tabs: Vec::new(),
            width: value(p, "profileTabWidth", 4.),
            height: value(p, "profileTabHeight", 1.),
            triangular: p["profileTabShape"] == "triangular",
            reach,
            radius: o.radius,
            bottom,
            base: value(limits, "spoilboardTop", bottom),
        })
        .collect::<Vec<_>>();
    if p["profileTabs"] != true {
        return Ok(sets);
    }
    let metrics = sources
        .iter()
        .map(|s| Metric::new(&s.target))
        .collect::<Vec<_>>();
    let mut remaining = BUDGET;
    if p["profileTabPosition"] == "manual" {
        // Preserve insertion order of the manual marks in profile2d.tabPositions.
        if sources.len() != 1 {
            return Err(UNSUPPORTED.into());
        }
        for point in p["profileTabPoints"].as_array().ok_or(MANUAL)? {
            check(cancelled)?;
            let (loc, _) = nearest(&metrics[0], finite::<2>(point, MANUAL)?);
            if !sets[0]
                .tabs
                .iter()
                .any(|t| distance(t.loc.point, loc.point) < 0.001)
            {
                sets[0].add(&metrics[0], loc, o.inside, &mut remaining)?;
            }
        }
    } else {
        for (metric, set) in metrics.iter().zip(sets.iter_mut()) {
            let count = if p["profileTabPosition"] == "count" {
                value(p, "profileTabCount", 4.)
            } else {
                (metric.length / value(p, "profileTabSpacing", 32.))
                    .ceil()
                    .max(1.)
            };
            if count > 2000. {
                return Err(
                    "A distância entre guias gera mais de 2.000 posições. Aumente a distância."
                        .into(),
                );
            }
            for i in 0..count as usize {
                check(cancelled)?;
                set.add(
                    metric,
                    metric.at((i as f64 + 0.5) * metric.length / count),
                    o.inside,
                    &mut remaining,
                )?;
            }
        }
    }
    Ok(sets)
}

pub(super) fn report(
    sets: &[Set],
    input: &Value,
    o: &Options,
    sources: &[Source],
) -> Plan<(Vec<Value>, usize)> {
    let p = &input["p"];
    let [mx, my] = margins(p)?;
    let [x, y, _] = finite::<3>(&input["model"]["size"], INVALID)?;
    let extent = o.radius * 2. + num(&p["allowance"])? + o.width + 0.01;
    let beyond = |loc: Location| {
        [
            loc.point[0] + loc.normal[0] * extent,
            loc.point[1] + loc.normal[1] * extent,
        ]
    };
    let mut positions = Vec::new();
    let mut unsupported = 0;
    for (set, source) in sets.iter().zip(sources) {
        for tab in &set.tabs {
            let invalid = if o.inside {
                tab.pieces
                    .iter()
                    .any(|piece| !pocket::contains(beyond(piece.loc), &source.target))
            } else {
                let [a, b] = beyond(tab.loc);
                a < -mx || a > x + mx || b < -my || b > y + my
            };
            if invalid {
                unsupported += 1;
            }
            positions.push(json!({"point":tab.loc.point,"tangent":tab.loc.tangent,"normal":tab.loc.normal,
                "width":set.width,"height":set.height,"shape":if set.triangular{"triangular"}else{"rectangular"}}));
        }
    }
    Ok((positions, unsupported))
}
