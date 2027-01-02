//! Holding tabs of profile-2d.js. Each one is a strip that follows the contour
//! and crosses every radial pass on the side of the cut.
use super::row::{Metric, Spot};
use super::*;
use crate::machining::region::Stop;

const MANUAL: &str = "Selecione ao menos uma guia manual sobre a silhueta.";
const PIECES: usize = 1_500_000;

/// The options of validateProfile2D for the tabs.
pub(super) fn validate(p: &Value) -> Plan<()> {
    if p.get("profileTabs").is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação das guias inválida.".into());
    }
    if p["profileTabs"] != true {
        return Ok(());
    }
    let one_of = |key: &str, options: &[&str]| {
        p[key].is_null() || p[key].as_str().is_some_and(|v| options.contains(&v))
    };
    if !one_of("profileTabShape", &["rectangular", "triangular"]) {
        return Err("Forma da guia inválida.".into());
    }
    if !one_of("profileTabPosition", &["distance", "count", "manual"]) {
        return Err("Posicionamento das guias inválido.".into());
    }
    within(value(p, "profileTabWidth", 4.), "Largura da guia", 0.1, 1e4)?;
    within(
        value(p, "profileTabHeight", 1.),
        "Altura da guia",
        0.001,
        1e4,
    )?;
    match p["profileTabPosition"].as_str() {
        Some("count") => {
            let count = value(p, "profileTabCount", 4.);
            within(count, "Quantidade de guias", 1., 2000.)?;
            if count.fract() != 0. {
                return Err("Quantidade de guias deve ser inteira.".into());
            }
        }
        Some("manual") => {
            let points = p["profileTabPoints"].as_array();
            let points = points
                .filter(|a| (1..=2000).contains(&a.len()))
                .ok_or(MANUAL)?;
            for point in points {
                finite::<2>(point, MANUAL)?;
            }
        }
        _ => {
            let spacing = value(p, "profileTabSpacing", 32.);
            within(spacing, "Distância entre guias", 0.1, 1e4)?;
        }
    }
    Ok(())
}

struct Piece {
    spot: Spot,
    width: f64,
    relative: f64,
}

pub(super) struct Tab {
    spot: Spot,
    /// Contour that the tab holds.
    pub owner: usize,
    pieces: Vec<Piece>,
}

/// All tabs of the operation, with the measures that they share.
pub(super) struct Tabs {
    pub rows: Vec<Tab>,
    width: f64,
    height: f64,
    triangular: bool,
    reach: f64,
    bottom: f64,
    base: f64,
}

pub(super) fn nearest(metric: &Metric, point: Point) -> (Spot, f64) {
    let mut best = (metric.at(0.), f64::INFINITY);
    for (i, ab) in metric.ring.windows(2).enumerate() {
        let (a, b) = (ab[0], ab[1]);
        let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
        let length = distance(a, b);
        let t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (length * length);
        let t = t.clamp(0., 1.);
        let error = distance(point, [a[0] + t * dx, a[1] + t * dy]);
        if error < best.1 {
            best = (metric.at(metric.along[i] + t * length), error);
        }
    }
    best
}

impl Tabs {
    /// profileTabsForLoops. `reach` is how far the strip goes from the contour.
    pub(super) fn new(
        p: &Value,
        rings: &[&[Point]],
        reach: f64,
        limits: &Value,
        cancelled: Stop,
    ) -> Plan<Self> {
        let bottom = num(&limits["bottom"])?;
        let mut tabs = Self {
            rows: Vec::new(),
            width: value(p, "profileTabWidth", 4.),
            height: value(p, "profileTabHeight", 1.),
            triangular: p["profileTabShape"] == "triangular",
            reach,
            bottom,
            base: value(limits, "spoilboardTop", bottom),
        };
        if p["profileTabs"] != true {
            return Ok(tabs);
        }
        let inside = p["silhouetteSide"] == "inside";
        let metrics: Vec<_> = rings.iter().map(|ring| Metric::new(ring)).collect();
        if p["profileTabPosition"] == "manual" {
            for point in p["profileTabPoints"].as_array().ok_or(MANUAL)? {
                check(cancelled)?;
                let point = finite::<2>(point, MANUAL)?;
                let mut best: Option<(usize, Spot, f64)> = None;
                for (i, metric) in metrics.iter().enumerate() {
                    let (spot, error) = nearest(metric, point);
                    if best.is_none_or(|(.., least)| error < least) {
                        best = Some((i, spot, error));
                    }
                }
                let (i, spot, _) = best.ok_or(MANUAL)?;
                let same = |tab: &Tab| distance(tab.spot.point, spot.point) < 0.001;
                if !tabs.rows.iter().any(same) {
                    tabs.add(&metrics[i], i, spot, inside)?;
                }
            }
            return Ok(tabs);
        }
        for (i, metric) in metrics.iter().enumerate() {
            let count = if p["profileTabPosition"] == "count" {
                value(p, "profileTabCount", 4.)
            } else {
                let spacing = value(p, "profileTabSpacing", 32.);
                (metric.length / spacing).ceil().max(1.)
            };
            if count > 2000. {
                return Err(
                    "A distância entre guias gera mais de 2.000 posições. Aumente a distância."
                        .into(),
                );
            }
            for k in 0..count as usize {
                check(cancelled)?;
                let spot = metric.at((k as f64 + 0.5) * metric.length / count);
                tabs.add(metric, i, spot, inside)?;
            }
        }
        Ok(tabs)
    }

    fn add(&mut self, metric: &Metric, owner: usize, spot: Spot, inside: bool) -> Plan<()> {
        let facing = |mut spot: Spot| {
            if inside {
                spot.normal = spot.normal.map(|v| -v);
            }
            spot
        };
        let length = metric.length;
        let half = self.width.min(length) / 2.;
        let (begin, end) = (spot.d - half, spot.d + half);
        let mut knots = vec![begin, end];
        for turn in (begin / length).floor() as i64..=(end / length).floor() as i64 {
            for &d in &metric.along[..metric.along.len() - 1] {
                let d = d + turn as f64 * length;
                if d > begin + 1e-8 && d < end - 1e-8 {
                    knots.push(d);
                }
            }
        }
        knots.sort_by(f64::total_cmp);
        let piece = |ab: &[f64]| {
            let d = (ab[0] + ab[1]) / 2.;
            Piece {
                spot: facing(metric.at(d)),
                width: ab[1] - ab[0],
                relative: d - spot.d,
            }
        };
        self.rows.push(Tab {
            spot: facing(spot),
            owner,
            pieces: knots.windows(2).map(piece).collect(),
        });
        if self.rows.iter().map(|tab| tab.pieces.len()).sum::<usize>() > PIECES {
            return Err(UNSUPPORTED.into());
        }
        Ok(())
    }

    pub(super) fn any(&self, owner: Option<usize>) -> bool {
        let held = |tab: &Tab| owner.is_none_or(|owner| owner == tab.owner);
        self.rows.iter().any(held)
    }

    /// profileTabFloor. The tabs of one contour, or all of them.
    pub(super) fn floor(&self, owner: Option<usize>, q: Point, radius: f64, guard: f64) -> f64 {
        let mut floor = self.bottom;
        let r = radius + guard;
        for tab in &self.rows {
            if owner.is_some_and(|owner| owner != tab.owner) {
                continue;
            }
            for piece in &tab.pieces {
                let spot = piece.spot;
                let (dx, dy) = (q[0] - spot.point[0], q[1] - spot.point[1]);
                let u = dx * spot.tangent[0] + dy * spot.tangent[1];
                let v = dx * spot.normal[0] + dy * spot.normal[1];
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
                let height = if self.triangular {
                    let peak = low.max(high.min(-piece.relative));
                    let away = (piece.relative + peak).abs() / (self.width / 2.);
                    self.height * (1. - away).max(0.)
                } else {
                    self.height
                };
                floor = floor.max(self.base + height + 0.002);
            }
        }
        floor
    }

    /// Tabs without enough stock behind them, seen `extent` away.
    pub(super) fn unsupported(
        &self,
        extent: f64,
        holds: &dyn Fn(Point, usize) -> bool,
        pieces: bool,
    ) -> usize {
        let beyond = |spot: Spot| [0, 1].map(|i| spot.point[i] + spot.normal[i] * extent);
        let loose = |tab: &&Tab| {
            if pieces {
                let outside = |piece: &Piece| !holds(beyond(piece.spot), tab.owner);
                tab.pieces.iter().any(outside)
            } else {
                !holds(beyond(tab.spot), tab.owner)
            }
        };
        self.rows.iter().filter(loose).count()
    }

    pub(super) fn positions(&self) -> Vec<Value> {
        let shape = if self.triangular {
            "triangular"
        } else {
            "rectangular"
        };
        let record = |tab: &Tab| {
            let Spot {
                point,
                tangent,
                normal,
                ..
            } = tab.spot;
            json!({"point":point,"tangent":tangent,"normal":normal,"width":self.width,
                "height":self.height,"shape":shape})
        };
        self.rows.iter().map(record).collect()
    }
}
