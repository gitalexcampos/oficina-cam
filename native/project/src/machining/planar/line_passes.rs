//! profile-lines.js: passes along lines. Straight lines of ordinary end mills
//! go down in a ramp per level. Mills that shape an edge, in the contour and
//! in the trace, ramp along each chain and then cut it at the full level.
use super::lines::{check_ramp, ramp_angle, Line, HEIGHT};
use super::*;

const SHORT: &str = "O traço é curto demais para uma entrada em rampa segura.";

/// Rows of feed moves, each with the metadata that the writer needs.
#[derive(Default)]
pub(super) struct Moves {
    pub rows: Vec<Vec<Pose>>,
    pub ramp_ends: Vec<usize>,
    pub heights: Vec<f64>,
    pub feeds: Vec<f64>,
    pub continuations: Vec<bool>,
}

impl Moves {
    pub(super) fn into_json(self) -> Value {
        json!({"paths":self.rows,"pathFeeds":self.feeds,"pathRampEnds":self.ramp_ends,
            "pathContinuations":self.continuations,"pathEntryHeights":self.heights})
    }

    /// A ramp at the plunge feed and the cut that continues it.
    fn push(
        &mut self,
        p: &Value,
        ramp: Vec<Pose>,
        cut: Vec<Pose>,
        rapid: f64,
        on: bool,
    ) -> Plan<()> {
        self.ramp_ends.extend([ramp.len() - 1, 0]);
        self.rows.extend([ramp, cut]);
        self.feeds.extend([num(&p["plunge"])?, num(&p["feed"])?]);
        self.continuations.extend([on, true]);
        self.heights.extend([rapid, num(&p["safe"])?]);
        Ok(())
    }
}

// profileRapidHeight.
fn rapid_height(p: &Value, oz: f64, start: f64) -> Plan<f64> {
    let rounded = ceil_z((num(&p["top"])? + 2.).max(start), oz);
    Ok(num(&p["safe"])?.min(start.max(rounded)))
}

// Math.round(v*1000)/1000. Ties go towards positive infinity.
fn micron(v: f64) -> f64 {
    let v = v * 1000.;
    let floor = v.floor();
    (if v - floor >= 0.5 { floor + 1. } else { floor }) / 1000.
}

/// roundoverLinePasses for chains that keep their own position.
pub(super) fn edge(
    chains: &[Vec<Point>],
    p: &Value,
    origin: &Origin,
    levels: &[f64],
    cancelled: &dyn Fn() -> bool,
) -> Plan<Moves> {
    let chains = chains
        .iter()
        .map(|chain| (chain.as_slice(), [0.; 2]))
        .collect::<Vec<_>>();
    shaped(&chains, p, origin, levels, cancelled)
}

fn shaped(
    chains: &[(&[Point], Point)],
    p: &Value,
    origin: &Origin,
    levels: &[f64],
    cancelled: &dyn Fn() -> bool,
) -> Plan<Moves> {
    let contour = p["operation"] == "profile2d";
    let angle = if contour { ramp_angle(p) } else { 2. };
    let slope = slope_for_angle(2. * angle);
    let [ox, oy, oz] = origin.position;
    let entry = ceil_z(num(&p["top"])? + 0.002, oz);
    let mut budget = 1_500_000.;
    let mut moves = Moves::default();
    for &(chain, [dx, dy]) in chains {
        check(cancelled)?;
        // Merge only positions that coincide at the precision of the writer.
        let mut xy: Vec<Point> = Vec::new();
        let mut lengths = Vec::new();
        let mut length = 0.;
        for [x, y] in chain {
            let at = [ox + micron(x + dx - ox), oy + micron(y + dy - oy)];
            let d = xy.last().map_or(0., |&last| distance(at, last));
            if !xy.is_empty() && d < 1e-8 {
                continue;
            }
            length += d;
            lengths.push(length);
            xy.push(at);
        }
        if length < 0.001 - 1e-9 {
            return Err(SHORT.into());
        }
        let closed = xy.first() == xy.last();
        let size = xy.len();
        let back = if closed { 0 } else { size - 1 };
        let mut start = entry;
        for &z in levels {
            let drop = start - z;
            if drop < 0.000999 {
                continue;
            }
            let lap = if closed { length } else { 2. * length };
            let turns = (drop / (slope * lap)).ceil();
            budget -= size as f64 * (1. + turns * if closed { 1. } else { 2. });
            if !turns.is_finite() || turns > 500. || budget < 0. {
                return Err(SHORT.into());
            }
            let mut ramp = vec![[xy[0][0], xy[0][1], start]];
            for turn in 0..turns as usize {
                check(cancelled)?;
                let at = |d: f64| start - drop * ((turn as f64 + d / lap) / turns);
                for j in 1..size {
                    ramp.push([xy[j][0], xy[j][1], at(lengths[j])]);
                }
                for j in (0..back).rev() {
                    ramp.push([xy[j][0], xy[j][1], at(lap - lengths[j])]);
                }
            }
            let last = ramp.len() - 1;
            ramp[last][2] = z;
            let cut = xy
                .iter()
                .chain(xy[..back].iter().rev())
                .map(|&[x, y]| [x, y, z])
                .collect();
            let first = start == entry;
            let rapid = if contour && first {
                rapid_height(p, oz, start)?
            } else {
                entry
            };
            moves.push(p, ramp, cut, rapid, !first)?;
            start = z;
        }
    }
    if moves.rows.is_empty() {
        return Err(SHORT.into());
    }
    Ok(moves)
}

/// flatLinePasses, with the levels that it reports.
pub(super) fn contour(
    lines: &[Line],
    p: &Value,
    job: &Job,
    bottom: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<(Moves, Vec<f64>)> {
    let top = num(&p["top"])?;
    let oz = job.origin.position[2];
    let depth = top - bottom;
    let down = if p["profilePassMode"] == "single" {
        depth
    } else {
        num(&p["depth"])?
    };
    let count = (depth / down - 1e-9).ceil();
    if count < 1. || down < 0.001 || count * (lines.len() as f64) > 50000. {
        return Err(HEIGHT.into());
    }
    let mut levels = Vec::new();
    for i in 1..count as usize {
        levels.push(ceil_z(top - down * i as f64, oz));
    }
    levels.push(bottom);
    if matches!(p["tool"].as_str(), Some("roundover" | "form")) {
        let chains = lines
            .iter()
            .map(|line| (line.xy.as_slice(), line.shift))
            .collect::<Vec<_>>();
        let moves = shaped(&chains, p, &job.origin, &levels, cancelled)?;
        return Ok((moves, levels));
    }
    let angle = ramp_angle(p);
    let slope = slope_for_angle(2. * angle);
    let entry = ceil_z(top + 0.002, oz);
    let rapid = rapid_height(p, oz, entry)?;
    let mut moves = Moves::default();
    for line in lines {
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
            check_ramp(&job.origin, angle, first, end)?;
            let mut cut = vec![end];
            if length - d > 0.0001 {
                cut.push([b[0], b[1], z]);
            }
            cut.push([a[0], a[1], z]);
            moves.push(p, vec![first, end], cut, rapid, false)?;
            start = z;
        }
    }
    Ok((moves, levels))
}
