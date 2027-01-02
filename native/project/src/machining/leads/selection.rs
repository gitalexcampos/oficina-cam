//! selection.js: which end of which chain a picked position means.
use super::options::{Leads, Spot};
use super::*;

/// Same scaling and order as Math.hypot, on the first two coordinates.
pub(in crate::machining) fn distance<const N: usize, const M: usize>(
    a: [f64; N],
    b: [f64; M],
) -> f64 {
    let (x, y) = ((a[0] - b[0]).abs(), (a[1] - b[1]).abs());
    let m = x.max(y);
    if m == 0. {
        return 0.;
    }
    let (u, v) = (x / m, y / m);
    m * (u * u + v * v).sqrt()
}

fn closed<const N: usize>(row: &[[f64; N]]) -> bool {
    distance(row[0], row[row.len() - 1]) < 1e-7
}

struct Hit<const N: usize> {
    distance: f64,
    at: [f64; N],
    /// End of the segment that was hit.
    i: usize,
}

fn project<const N: usize>(row: &[[f64; N]], point: Point) -> Plan<Hit<N>> {
    let mut best: Option<Hit<N>> = None;
    for (i, ab) in row.windows(2).enumerate() {
        let [a, b] = [ab[0], ab[1]];
        let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
        let l = dx * dx + dy * dy;
        if l == 0. {
            continue;
        }
        let t = (((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / l).clamp(0., 1.);
        let at = std::array::from_fn(|k| a[k] + (b[k] - a[k]) * t);
        let d = distance(point, at);
        if best.as_ref().is_none_or(|best| d < best.distance) {
            best = Some(Hit {
                distance: d,
                at,
                i: i + 1,
            });
        }
    }
    best.ok_or_else(|| UNSAFE.into())
}

/// A position on the chain that it belongs to.
#[derive(Clone)]
pub(in crate::machining) struct Bound {
    pub point: Point,
    pub valid: bool,
    pub required: bool,
    /// The nearest end of an open chain.
    end: usize,
}

impl Bound {
    pub fn new(spot: &Spot, valid: bool) -> Self {
        Self {
            valid,
            ..Self::at(spot.point, spot.required)
        }
    }

    pub fn at(point: Point, required: bool) -> Self {
        Self {
            point,
            valid: true,
            required,
            end: 0,
        }
    }
}

#[derive(Clone, Default)]
pub(in crate::machining) struct Binding {
    pub entry: Option<Bound>,
    pub exit: Option<Bound>,
}

/// bindLeadPositions. Each pick belongs to one original chain.
pub(in crate::machining) fn bind(leads: &Leads, chains: &[&[Point]]) -> Plan<Vec<Binding>> {
    let mut rows = vec![Binding::default(); chains.len()];
    for (entering, list) in [(true, &leads.entries), (false, &leads.exits)] {
        let Some(spot) = list.first() else {
            continue;
        };
        let mut best: Option<(f64, usize, usize)> = None;
        let mut second = f64::INFINITY;
        for (index, chain) in chains.iter().enumerate() {
            let (d, end) = if closed(chain) {
                (project(chain, spot.point)?.distance, 0)
            } else {
                let start = distance(spot.point, chain[0]);
                let end = distance(spot.point, chain[chain.len() - 1]);
                (start.min(end), usize::from(end < start))
            };
            match best {
                Some((least, ..)) if d >= least => second = second.min(d),
                _ => {
                    second = best.map_or(second, |(least, ..)| least);
                    best = Some((d, index, end));
                }
            }
        }
        let (d, index, end) = best.ok_or(REQUIRED)?;
        // DXF and STEP curves were already chorded by the importer.
        let valid = d <= 0.01 && (second - d).abs() >= 1e-7;
        if !valid && spot.required {
            return Err(REQUIRED.into());
        }
        let bound = Some(Bound {
            end,
            ..Bound::new(spot, valid)
        });
        if entering {
            rows[index].entry = bound;
        } else {
            rows[index].exit = bound;
        }
    }
    Ok(rows)
}

/// leadMarkerPair: what was asked for and where the motion really is.
pub(in crate::machining) fn markers(
    binding: &Binding,
    [start, end]: [Pose; 2],
    [entry, exit]: [bool; 2],
) -> Plan<[Value; 2]> {
    let marker = |role: &str, bound: &Option<Bound>, actual: Pose, met: bool| {
        let matched = bound.as_ref().is_none_or(|bound| bound.valid && met);
        if !matched && bound.as_ref().is_some_and(|bound| bound.required) {
            return Err(REQUIRED.to_string());
        }
        let requested = bound.as_ref().map(|bound| bound.point);
        Ok(json!({"role":role,"requested":requested,"actual":actual,"matched":matched}))
    };
    Ok([
        marker("entry", &binding.entry, start, entry)?,
        marker("exit", &binding.exit, end, exit)?,
    ])
}

/// closedLeadSeam: both pieces of the segment at the seam stay.
pub(in crate::machining) fn seam<const N: usize>(
    row: &[[f64; N]],
    binding: &Binding,
    reverse: bool,
) -> Plan<Vec<[f64; N]>> {
    let mut row = row.to_vec();
    if reverse {
        row.reverse();
    }
    let entry = binding.entry.as_ref().filter(|bound| bound.valid);
    let Some(bound) = entry.or(binding.exit.as_ref()).filter(|bound| bound.valid) else {
        return Ok(row);
    };
    let Hit { at, i, .. } = project(&row, bound.point)?;
    let count = row.len() - 1;
    let mut out = vec![at];
    for j in 0..count {
        let next = row[(i + j) % count];
        if distance(out[out.len() - 1], next) > 1e-8 && distance(at, next) > 1e-8 {
            out.push(next);
        }
    }
    out.push(at);
    Ok(out)
}

/// closedLeadExit: the part of the ring cut again to leave somewhere else.
pub(in crate::machining) fn exit<const N: usize>(
    row: &[[f64; N]],
    binding: &Binding,
) -> Plan<Vec<[f64; N]>> {
    let Some(bound) = binding.exit.as_ref().filter(|bound| bound.valid) else {
        return Ok(Vec::new());
    };
    let Hit { at, i, .. } = project(row, bound.point)?;
    if distance(at, row[0]) < 1e-7 {
        return Ok(Vec::new());
    }
    let mut extra = row[..i].to_vec();
    if distance(extra[extra.len() - 1], at) > 1e-8 {
        extra.push(at);
    }
    Ok(extra)
}

/// One way into and out of a cut, as the strategy offers it.
#[derive(Clone, Copy, Default)]
pub(in crate::machining) struct Access {
    pub entry: Option<Point>,
    pub exit: Option<Point>,
    pub reverse: bool,
}

/// The chosen candidate, and if each end is where it was asked to be.
pub(in crate::machining) struct Chosen {
    pub index: usize,
    pub met: [bool; 2],
}

/// chooseLeadAccess. Only the strategy knows which accesses are legal.
pub(in crate::machining) fn choose(
    binding: &Binding,
    candidates: &[Access],
    reverse: bool,
    tolerance: f64,
    verify: &mut dyn FnMut(usize) -> Plan<bool>,
) -> Plan<Chosen> {
    let meets = |bound: &Option<Bound>, q: Option<Point>| {
        bound.as_ref().is_none_or(|bound| {
            bound.valid && q.is_some_and(|q| distance(bound.point, q) <= tolerance)
        })
    };
    let required = |bound: &Option<Bound>| bound.as_ref().is_some_and(|bound| bound.required);
    let mut best: Option<(u8, Chosen)> = None;
    let mut safe = false;
    for (index, access) in candidates.iter().enumerate() {
        if !verify(index)? {
            continue;
        }
        safe = true;
        let entry = meets(&binding.entry, access.entry);
        let exit = meets(&binding.exit, access.exit);
        if !entry && required(&binding.entry) || !exit && required(&binding.exit) {
            continue;
        }
        let same = access.reverse == reverse;
        let score = 4 * u8::from(entry) + 2 * u8::from(exit) + u8::from(same);
        if best.as_ref().is_none_or(|(most, _)| score > *most) {
            let met = [entry, exit];
            best = Some((score, Chosen { index, met }));
        }
        if score == 7 {
            break;
        }
    }
    best.map(|(_, chosen)| chosen)
        .ok_or_else(|| if safe { REQUIRED } else { UNSAFE }.into())
}

/// A chain in the direction and from the seam that the leads ask for.
pub(in crate::machining) struct Oriented {
    pub row: Vec<Point>,
    pub binding: Binding,
    /// Cut once more to leave from another place.
    pub extra: Vec<Point>,
    pub met: [bool; 2],
    /// An open chain that starts at its other end.
    pub flipped: bool,
}

/// orientLeadChains. With `returns` the passes of an open chain end where they
/// began, and it may leave from either end.
pub(in crate::machining) fn orient(
    chains: &[&[Point]],
    leads: &Leads,
    returns: bool,
) -> Plan<Vec<Oriented>> {
    let bindings = bind(leads, chains)?;
    let mut out = Vec::with_capacity(chains.len());
    for (chain, binding) in chains.iter().zip(bindings) {
        if closed(chain) {
            let row = seam(chain, &binding, leads.reverse)?;
            out.push(Oriented {
                extra: exit(&row, &binding)?,
                row,
                binding,
                met: [true; 2],
                flipped: false,
            });
            continue;
        }
        let ends = [chain[0], chain[chain.len() - 1]];
        let wanted = binding.exit.as_ref().filter(|bound| bound.valid);
        let finish = [0, 1].map(|start| {
            if returns {
                wanted.map_or(start, |bound| bound.end)
            } else {
                1 - start
            }
        });
        let choices = [0, 1].map(|start| Access {
            entry: Some(ends[start]),
            exit: Some(ends[finish[start]]),
            reverse: start == 1,
        });
        let chosen = choose(&binding, &choices, leads.reverse, 0.01, &mut |_| Ok(true))?;
        let start = chosen.index;
        let mut row = chain.to_vec();
        if start == 1 {
            row.reverse();
        }
        let again = returns && finish[start] != start;
        out.push(Oriented {
            extra: if again { row.clone() } else { Vec::new() },
            row,
            binding,
            met: chosen.met,
            flipped: start == 1,
        });
    }
    Ok(out)
}
