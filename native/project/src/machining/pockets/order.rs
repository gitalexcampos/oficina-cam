//! adaptive-order.js: nearby branches of the offsets finish before the cutter
//! crosses the stock. An offset still waits for the ones that hold it.
use super::*;

pub(super) const LIMIT: &str =
    "A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.";

/// checkRoughingSteps. One lateral sweep, never the whole operation.
pub(super) fn check_steps(count: f64, advances: bool) -> Plan<()> {
    if !advances || !count.is_finite() || count > 1_500_000. {
        return Err(LIMIT.into());
    }
    Ok(())
}

/// Closed contours of one distance to the boundary.
pub(super) struct Group {
    pub offset: f64,
    pub pass: usize,
    pub rows: Vec<Vec<Pose>>,
}

struct Task {
    row: Vec<Pose>,
    pass: usize,
    offset: f64,
    /// Lowest and highest corner.
    low: Point,
    high: Point,
    children: Vec<usize>,
    waiting: usize,
}

impl Task {
    fn gap(&self, low: Point, high: Point) -> f64 {
        let side = |i: usize| (self.low[i] - high[i]).max(low[i] - self.high[i]).max(0.);
        length(side(0), side(1))
    }
}

pub(super) fn travel<'a>(
    rows: impl IntoIterator<Item = &'a Vec<Pose>>,
    mut position: Option<Pose>,
) -> f64 {
    let mut total = 0.;
    for row in rows {
        if let Some(v) = position {
            total += length(row[0][0] - v[0], row[0][1] - v[1]);
        }
        position = row.last().copied();
    }
    total
}

/// contourNearestSeam. The vertices and the direction stay the same.
pub(super) fn seam(row: &mut [Pose], position: Option<Pose>) {
    let Some(position) = position.filter(|_| row.len() >= 3) else {
        return;
    };
    let last = row.len() - 1;
    let (mut chosen, mut best) = (0, f64::INFINITY);
    for (i, v) in row[..last].iter().enumerate() {
        let distance = length(v[0] - position[0], v[1] - position[1]);
        if distance < best - 1e-9 {
            (chosen, best) = (i, distance);
        }
    }
    row[..last].rotate_left(chosen);
    row[last] = row[0];
}

fn tasks(groups: Vec<Group>, padding: f64) -> Vec<Task> {
    let mut list: Vec<Task> = Vec::new();
    let mut previous = 0..0;
    for Group { offset, pass, rows } in groups {
        let first = list.len();
        for row in rows {
            let pick = |f: fn(f64, f64) -> f64, from: f64| {
                row.iter()
                    .fold([from; 2], |a, q| [f(a[0], q[0]), f(a[1], q[1])])
            };
            let (low, high) = (
                pick(f64::min, f64::INFINITY),
                pick(f64::max, f64::NEG_INFINITY),
            );
            let held = |i: &usize| {
                let parent = &list[*i];
                parent.gap(low, high) <= (parent.offset - offset).abs() + padding
            };
            let mut parents: Vec<_> = previous.clone().filter(held).collect();
            // No proven separate parent: the whole offset before this one.
            if parents.is_empty() {
                parents = previous.clone().collect();
            }
            let id = list.len();
            for &parent in &parents {
                list[parent].children.push(id);
            }
            list.push(Task {
                row,
                pass,
                offset,
                low,
                high,
                children: Vec::new(),
                waiting: parents.len(),
            });
        }
        if list.len() > first {
            previous = first..list.len();
        }
    }
    list
}

/// visitAdaptiveFronts for the closed contours of a pocket. Each one starts at
/// its vertex nearest to the end of the last.
pub(super) fn visit(
    groups: Vec<Group>,
    mut position: Option<Pose>,
    padding: f64,
    reverse: bool,
    cancelled: &dyn Fn() -> bool,
) -> Plan<(Vec<Vec<Pose>>, Vec<usize>)> {
    let mut list = tasks(groups, padding);
    let mut ready: Vec<_> = (0..list.len()).filter(|&i| list[i].waiting == 0).collect();
    let (mut rows, mut passes) = (Vec::new(), Vec::new());
    while !ready.is_empty() {
        check(cancelled)?;
        let (mut chosen, mut best) = (0, f64::INFINITY);
        if let Some(at) = position {
            for (i, &id) in ready.iter().enumerate() {
                let task = &list[id];
                if task.gap([at[0], at[1]], [at[0], at[1]]) > best {
                    continue;
                }
                let near = |least: f64, q: &Pose| least.min(length(q[0] - at[0], q[1] - at[1]));
                let distance = task.row.iter().fold(f64::INFINITY, near);
                if distance < best - 1e-9 {
                    (chosen, best) = (i, distance);
                }
            }
        }
        let id = ready.remove(chosen);
        let mut row = std::mem::take(&mut list[id].row);
        seam(&mut row, position);
        if reverse {
            row.reverse();
        }
        position = row.last().copied();
        rows.push(row);
        passes.push(list[id].pass);
        for child in std::mem::take(&mut list[id].children) {
            list[child].waiting -= 1;
            if list[child].waiting == 0 {
                ready.push(child);
            }
        }
    }
    if rows.len() != list.len() {
        return Err("Dependência circular na ordenação dos contornos.".into());
    }
    Ok((rows, passes))
}
