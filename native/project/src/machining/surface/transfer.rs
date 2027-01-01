//! adaptive-3d.js::addSweep and retractHeight. Removal requires a complete
//! swept cell. Retraction uses every potentially touched cell, including
//! cells intersecting the stock which cannot be counted towards coverage.
use super::*;

struct Cell {
    center: XY,
    inside: bool,
    height: f64,
}
pub(super) struct Transfer {
    cells: Vec<Cell>,
    pub(super) area: f64,
    h: f64,
    diagonal: f64,
}

impl Transfer {
    pub(super) fn new(
        bounds: &Bounds,
        h: f64,
        pad: f64,
        lines: &[Segment],
        radius: f64,
        top: f64,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Self> {
        let start = bounds.lo.map(|v| -((-v + pad) / h).ceil() * h);
        let count = |i: usize| ((bounds.hi[i] + pad - start[i]) / h).ceil() as usize + 1;
        let mut cells = Vec::new();
        let mut targets = 0;
        for j in 1..count(1) - 1 {
            check(cancelled)?;
            for i in 1..count(0) - 1 {
                let [x, y] = [i as f64, j as f64];
                let [xa, ya] = [start[0] + x * h, start[1] + y * h];
                let [xb, yb] = [xa + h, ya + h];
                if xb <= bounds.lo[0]
                    || yb <= bounds.lo[1]
                    || xa >= bounds.hi[0]
                    || ya >= bounds.hi[1]
                {
                    continue;
                }
                let inside = xa >= bounds.lo[0] - 1e-8
                    && ya >= bounds.lo[1] - 1e-8
                    && xb <= bounds.hi[0] + 1e-8
                    && yb <= bounds.hi[1] + 1e-8;
                if inside {
                    // With no protected section the entire discovery mask
                    // is open. Require physical coverage of every target.
                    let point = [start[0] + h / 2. + x * h, start[1] + h / 2. + y * h];
                    if !lines.iter().any(|s| {
                        let [u, v] = s.delta(point);
                        u * u + v * v <= radius * radius
                    }) {
                        return Err(OUTSIDE.into());
                    }
                    targets += 1;
                }
                let center = [start[0] + (x + 0.5) * h, start[1] + (y + 0.5) * h];
                cells.push(Cell {
                    center,
                    inside,
                    height: top,
                });
            }
        }
        if targets == 0 {
            return Err("Nenhum corte lateral verificado no Adaptativo 3D. Confira a região, a hélice e a carga radial.".into());
        }
        Ok(Self {
            cells,
            area: targets as f64 * h * h,
            h,
            diagonal: h * std::f64::consts::SQRT_2 / 2.,
        })
    }

    pub(super) fn sweep(
        &mut self,
        lines: &[Segment],
        radius: f64,
        z: f64,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<f64> {
        let mut removed = 0.;
        for s in lines {
            check(cancelled)?;
            let mut volume = 0.;
            for cell in &mut self.cells {
                if cell.height <= z
                    || length(s.delta(cell.center)) + self.diagonal > (radius - 0.004).max(0.)
                {
                    continue;
                }
                if cell.inside {
                    volume += (cell.height - z).max(0.) * self.h * self.h;
                }
                cell.height = z;
            }
            removed += volume;
        }
        Ok(removed)
    }

    pub(super) fn highest(&self, from: XY, to: XY, radius: f64) -> f64 {
        let line = Segment::new(from, to);
        let r = radius + 0.004 + self.diagonal;
        self.cells
            .iter()
            .filter(|c| length(line.delta(c.center)) <= r)
            .map(|c| c.height)
            .fold(f64::NEG_INFINITY, f64::max)
    }
}
