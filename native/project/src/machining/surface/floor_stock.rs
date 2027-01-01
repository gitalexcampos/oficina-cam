//! Conservative disk and chord coverage before each link and transfer.
use super::*;

pub(super) struct Stock<'a> {
    g: &'a Grid,
    heights: &'a mut [f64],
    z: f64,
    disk: Option<(XY, f64)>,
    sweeps: Vec<(XY, XY, f64)>,
    cancelled: &'a dyn Fn() -> bool,
    pub(super) removed: f64,
}

impl Grid {
    pub(super) fn center(&self, k: usize) -> XY {
        [
            self.x0 + ((k % self.nx) as f64 + 0.5) * self.h,
            self.y0 + ((k / self.nx) as f64 + 0.5) * self.h,
        ]
    }

    pub(super) fn index(&self, p: XY) -> Option<usize> {
        let i = ((p[0] - self.x0) / self.h).floor();
        let j = ((p[1] - self.y0) / self.h).floor();
        if !(i >= 0. && j >= 0. && i < self.nx as f64 && j < self.ny as f64) {
            return None;
        }
        Some(j as usize * self.nx + i as usize)
    }
}

impl<'a> Stock<'a> {
    pub(super) fn new(
        g: &'a Grid,
        heights: &'a mut [f64],
        z: f64,
        cancelled: &'a dyn Fn() -> bool,
    ) -> Self {
        Self {
            g,
            heights,
            z,
            disk: None,
            sweeps: Vec::new(),
            cancelled,
            removed: 0.,
        }
    }

    fn bounds(&self, a: XY, b: XY, r: f64) -> [usize; 4] {
        let g = self.g;
        let lo = |u: f64, v: f64, x: f64| ((u.min(v) - r - x) / g.h).floor() as usize;
        let hi = |u: f64, v: f64, x: f64, n: usize| {
            (((u.max(v) + r - x) / g.h).ceil() as usize).min(n - 1)
        };
        [
            lo(a[0], b[0], g.x0),
            hi(a[0], b[0], g.x0, g.nx),
            lo(a[1], b[1], g.y0),
            hi(a[1], b[1], g.y0, g.ny),
        ]
    }

    pub(super) fn highest(&self, a: XY, b: XY, r: f64) -> Checked<f64> {
        let [left, right, start, end] = self.bounds(a, b, r);
        let mut highest = f64::NEG_INFINITY;
        for j in start..=end {
            check(self.cancelled)?;
            for i in left..=right {
                let k = j * self.g.nx + i;
                if gap(self.g.center(k), a, b) <= r + self.g.h * SQRT_2 / 2. {
                    highest = highest.max(self.heights[k]);
                }
            }
        }
        Ok(highest)
    }

    pub(super) fn cleared(&self, p: XY) -> bool {
        self.g
            .index(p)
            .is_some_and(|k| self.heights[k] <= self.z + 1e-8)
            || self.disk.is_some_and(|(c, r)| dist(p, c) <= r)
            || self.sweeps.iter().any(|&(a, b, r)| gap(p, a, b) <= r)
    }

    pub(super) fn clear(&self, p: XY, r: f64) -> Checked<bool> {
        if self
            .disk
            .is_some_and(|(c, radius)| dist(p, c) + r <= radius)
        {
            return Ok(true);
        }
        Ok(self.highest(p, p, r)? <= self.z + 1e-8)
    }

    pub(super) fn air(&self, a: XY, b: XY, r: f64) -> Checked<bool> {
        let span = dist(a, b);
        let n = (span / self.g.h.min(r / 4.)).ceil().max(1.);
        if !(n <= 4096.) {
            return Err(OUTSIDE.into());
        }
        let margin = span / n / 2. + 0.004;
        for i in 0..=n as usize {
            if !self.clear(mix(a, b, i as f64 / n), r + margin)? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    pub(super) fn disk(&mut self, c: XY, r: f64) -> Checked<()> {
        self.disk = Some((c, r));
        self.remove(c, c, r)
    }

    pub(super) fn sweep(&mut self, a: XY, b: XY, r: f64) -> Checked<()> {
        self.sweeps.push((a, b, r));
        self.remove(a, b, r)
    }

    fn remove(&mut self, a: XY, b: XY, r: f64) -> Checked<()> {
        let [left, right, start, end] = self.bounds(a, b, r);
        let g = self.g;
        let mut volume = 0.;
        for j in start..=end {
            check(self.cancelled)?;
            for i in left..=right {
                let k = j * g.nx + i;
                if gap(g.center(k), a, b) + g.h * SQRT_2 / 2. <= r {
                    if g.selected[k] != 0 {
                        volume += (self.heights[k] - self.z).max(0.) * g.h * g.h;
                    }
                    self.heights[k] = self.heights[k].min(self.z);
                }
            }
        }
        self.removed += volume;
        Ok(())
    }

    pub(super) fn compact(&self, row: &[XY], r: f64) -> Checked<Vec<XY>> {
        let mut out = vec![row[0]];
        let mut i = 1;
        while i < row.len() {
            check(self.cancelled)?;
            let first = i - 1;
            if self.air(row[first], row[i], r)? {
                while i + 1 < row.len() && self.air(row[i], row[i + 1], r)? {
                    i += 1;
                }
            }
            let mut stack = vec![(first, i)];
            while let Some((start, end)) = stack.pop() {
                if end - start <= 1 || self.air(row[start], row[end], r)? {
                    out.push(row[end]);
                } else {
                    let mid = (start + end) / 2;
                    stack.push((mid, end));
                    stack.push((start, mid));
                }
            }
            i += 1;
        }
        Ok(out)
    }
}
