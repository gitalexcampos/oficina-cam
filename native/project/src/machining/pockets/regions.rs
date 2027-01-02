//! contourPocketRegions: a projection may hold several pockets apart at one
//! height. On the way down they shrink or split, and never join again.
use super::boundary::{Cells, Solid};
use super::*;
use std::f64::consts::{FRAC_1_SQRT_2, SQRT_2};

const CELLS: &str = "A verificação de cobertura excede 1,5 milhão de células. Reduza a região ou use uma fresa maior.";

/// The audit may be finer than the support grid. A coarse cell that is only
/// partly blocked may still hold a place for the cutter.
struct Fine<'a> {
    job: &'a Job<'a>,
    z: f64,
    radius: f64,
    solid: Option<Solid>,
    checks: f64,
}

impl Fine<'_> {
    fn holds(&mut self, cells: &Cells, x: usize, y: usize) -> Plan<bool> {
        let h = cells.h;
        if self.radius >= SQRT_2 * h {
            return Ok(false);
        }
        let count = (h / self.radius).ceil();
        let pitch = h / count;
        let limit = self.radius - pitch * FRAC_1_SQRT_2;
        self.checks += count * count;
        if self.checks > 1_500_000. {
            return Err(CELLS.into());
        }
        let solid = match &mut self.solid {
            Some(solid) => solid,
            empty => {
                let allowance = n(self.job.p, "allowance");
                empty.insert(Solid::new(&self.job.mesh, self.z, allowance)?)
            }
        };
        let [x0, y0] = cells.low;
        for j in 0..count as usize {
            for i in 0..count as usize {
                let at = [
                    x0 + x as f64 * h + (i as f64 + 0.5) * pitch,
                    y0 + y as f64 * h + (j as f64 + 0.5) * pitch,
                ];
                if solid.query(at)?.0 >= limit {
                    return Ok(true);
                }
            }
        }
        Ok(false)
    }
}

type Part = (Cells, [Point; 2]);

/// `None`: a single pocket. An empty list: nothing left at this height.
pub(super) fn split(job: &Job, cells: &Cells, z: f64) -> Plan<Option<Vec<Part>>> {
    let Cells { h, nx, ny, .. } = *cells;
    let [x0, y0] = cells.low;
    let [left, front] = cells.place();
    let allowance = n(job.p, "allowance");
    let mut fine = Fine {
        job,
        z,
        radius: job.radius(z) + allowance,
        solid: None,
        checks: 0.,
    };
    let mut free = vec![false; nx * ny];
    for y in 0..ny {
        check(job.cancelled)?;
        for x in 0..nx {
            let k = y * nx + x;
            if !cells.raw[k] {
                continue;
            }
            // The outside of a silhouette has a grid of its own.
            let below = || {
                let top = job.grid.cells[(front + y) * job.grid.nx + left + x];
                top + allowance <= z + 1e-8
            };
            free[k] = cells.outside || below() || fine.holds(cells, x, y)?;
        }
    }
    let mut parts: Vec<Vec<usize>> = Vec::new();
    for k in 0..free.len() {
        if !std::mem::take(&mut free[k]) {
            continue;
        }
        let mut queue = vec![k];
        let mut read = 0;
        while read < queue.len() {
            let i = queue[read];
            read += 1;
            let (x, y) = (i % nx, i / nx);
            let near = [
                (x > 0).then(|| i - 1),
                (x + 1 < nx).then_some(i + 1),
                (y > 0).then(|| i - nx),
                (y + 1 < ny).then_some(i + nx),
            ];
            for next in near.into_iter().flatten() {
                if std::mem::take(&mut free[next]) {
                    queue.push(next);
                }
            }
        }
        parts.push(queue);
    }
    if parts.len() == 1 {
        return Ok(None);
    }
    let part = |list: Vec<usize>| {
        let (mut low, mut high) = ([nx, ny], [0, 0]);
        for &k in &list {
            for (i, v) in [k % nx, k / nx].into_iter().enumerate() {
                low[i] = low[i].min(v);
                high[i] = high[i].max(v);
            }
        }
        let [wide, deep] = [0, 1].map(|i| high[i] - low[i] + 1);
        let mut raw = vec![false; wide * deep];
        for k in list {
            raw[(k / nx - low[1]) * wide + k % nx - low[0]] = true;
        }
        let corner = [x0 + low[0] as f64 * h, y0 + low[1] as f64 * h];
        let bounds = [
            corner,
            [corner[0] + wide as f64 * h, corner[1] + deep as f64 * h],
        ];
        let cells = Cells {
            h,
            nx: wide,
            ny: deep,
            low: corner,
            window: Some([left + low[0], front + low[1]]),
            outside: cells.outside,
            raw,
        };
        (cells, bounds)
    };
    Ok(Some(parts.into_iter().map(part).collect()))
}
