//! planLeadChains of lead-motion.js: independent chains of a trace or straight
//! edges, each with its approach and withdrawal around the whole group.
use super::line_passes::Moves;
use super::*;
use crate::machining::leads::motion::transition;
use crate::machining::leads::options::{Leads, Side};
use crate::machining::leads::selection::{markers, orient};
use crate::machining::leads::{INVALID as MEASURES, UNSAFE};

/// Passes along the oriented chains, and how many levels each one has.
pub(super) type Planned = (Moves, Vec<f64>);

struct Writer<'a> {
    p: &'a Value,
    moves: Moves,
    total: usize,
}

impl Writer<'_> {
    fn add(&mut self, row: Vec<Pose>, on: bool, [ramp, feed, height]: [f64; 3]) -> Plan<()> {
        self.total += row.len();
        if self.total > 1_500_000 {
            return Err(MEASURES.into());
        }
        let moves = &mut self.moves;
        moves.rows.push(row);
        moves.continuations.push(on);
        moves.ramp_ends.push(ramp as usize);
        moves.feeds.push(feed);
        moves.heights.push(height);
        Ok(())
    }

    fn cut(&mut self, row: Vec<Pose>, on: bool) -> Plan<()> {
        let plain = [0., num(&self.p["feed"])?, num(&self.p["safe"])?];
        self.add(row, on, plain)
    }

    fn last(&self) -> Plan<&[Pose]> {
        let row = self.moves.rows.last().filter(|row| !row.is_empty());
        Ok(row.ok_or(UNSAFE)?)
    }

    fn end(&self) -> Plan<Pose> {
        let row = self.last()?;
        Ok(row[row.len() - 1])
    }
}

/// `planner` cuts in a ramp per level and comes back to the start of each
/// chain. Without one, the chains are cut as they are at the height `z`.
pub(super) fn plan(
    chains: &[&[Point]],
    p: &Value,
    leads: &Leads,
    z: f64,
    planner: Option<&dyn Fn(&[Vec<Point>]) -> Plan<Planned>>,
    cancelled: &dyn Fn() -> bool,
) -> Plan<(Value, Vec<f64>)> {
    let choices = orient(chains, leads, planner.is_some())?;
    let rows: Vec<_> = choices.iter().map(|choice| choice.row.clone()).collect();
    let mut plan = planner.map(|planner| planner(&rows)).transpose()?;
    let stride = plan.as_ref().map_or(1, |(_, levels)| levels.len() * 2);
    if let Some((moves, _)) = &plan {
        if moves.rows.len() != stride * choices.len() {
            return Err(UNSAFE.into());
        }
    }
    let (safe, plunge) = (num(&p["safe"])?, num(&p["plunge"])?);
    let side = match p["profileLineSide"].as_str() {
        Some("left") if p["operation"] == "profile2d" => Some(Side::Left),
        Some("right") if p["operation"] == "profile2d" => Some(Side::Right),
        _ => None,
    };
    let mut out = Writer {
        p,
        moves: Moves::default(),
        total: 0,
    };
    let mut marks = Vec::new();
    for (i, choice) in choices.iter().enumerate() {
        check(cancelled)?;
        let source = choice.row[0];
        let flat: Vec<Pose> = choice.row.iter().map(|&[x, y]| [x, y, z]).collect();
        let first = i * stride;
        let head = match &plan {
            Some((moves, _)) => moves.rows[first].clone(),
            None => flat.clone(),
        };
        let a = head[0];
        let offset = [a[0] - source[0], a[1] - source[1]];
        let line = &p["profileLines"][i];
        let edge = if line.is_null() {
            None
        } else {
            let (a, b) = (
                finite::<3>(&line["a"], UNSAFE)?,
                finite::<3>(&line["b"], UNSAFE)?,
            );
            Some([[a[0], a[1]], [b[0], b[1]]])
        };
        // A lead of a compensated edge never leaves the side of the waste.
        let mut verify = |u: Pose, v: Pose| {
            let Some(([from, to], side)) = edge.zip(side) else {
                return Ok(true);
            };
            let sign = if side == Side::Right { -1. } else { 1. };
            let cross = |q: Pose| {
                sign * ((to[0] - from[0]) * (q[1] - a[1]) - (to[1] - from[1]) * (q[0] - a[0]))
            };
            Ok(cross(u).min(cross(v)) >= -1e-7)
        };
        // The arrow sets the side and may oppose the direction of the cut.
        let against = match edge.zip(side) {
            Some(([_, to], _)) => source == to,
            None => choice.flipped,
        };
        let auto = if (side == Some(Side::Right)) != against {
            Side::Right
        } else {
            Side::Left
        };
        let approach = transition(leads, safe, &head, true, auto, &mut verify)?;
        let mut on = approach.is_some();
        if let Some(row) = approach {
            let ramp = (row.len() - 1) as f64;
            out.add(row, false, [ramp, plunge, safe])?;
        }
        if let Some((moves, _)) = &mut plan {
            for j in first..first + stride {
                let row = std::mem::take(&mut moves.rows[j]);
                if on {
                    let end = out.end()?;
                    if (0..3).any(|k| (row[0][k] - end[k]).abs() > 1e-7) {
                        return Err(UNSAFE.into());
                    }
                }
                let data = [moves.ramp_ends[j] as f64, moves.feeds[j], moves.heights[j]];
                out.add(row, on, data)?;
                on = true;
            }
        } else {
            out.cut(flat, on)?;
        }
        let again = choice.extra.len() > 1;
        if again {
            let end = out.end()?;
            let mut row: Vec<Pose> = choice
                .extra
                .iter()
                .map(|q| [q[0] + offset[0], q[1] + offset[1], end[2]])
                .collect();
            row[0] = end;
            out.cut(row, true)?;
        }
        // A line cut in a ramp comes back along the opposite tangent.
        let back = plan.is_some() && edge.is_some() && choice.extra.is_empty();
        let auto = if back { auto.other() } else { auto };
        let withdrawal = transition(leads, safe, out.last()?, false, auto, &mut verify)?;
        marks.extend(markers(&choice.binding, [a, out.end()?], choice.met)?);
        if let Some(row) = withdrawal {
            out.cut(row, true)?;
        }
    }
    let mut result = out.moves.into_json();
    result["leadMarkers"] = Value::Array(marks);
    Ok((result, plan.map_or_else(Vec::new, |(_, levels)| levels)))
}
