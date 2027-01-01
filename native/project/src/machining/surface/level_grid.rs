//! P31 conventional raster preparation for a grid-aligned rectangular floor.
//! Discrete fields do not certify clearance. The planner checks every segment.
use super::*;
#[path = "floor_selection.rs"]
mod selection;
#[cfg(feature = "geometry-review")]
pub(super) use selection::replay;
#[path = "floor_plan.rs"]
mod plan;
#[cfg(feature = "geometry-review")]
pub(super) use plan::inspect;
pub(super) use plan::run;
#[path = "level_front.rs"]
mod front;

struct Grid {
    nx: usize,
    ny: usize,
    h: f64,
    x0: f64,
    y0: f64,
    model: Vec<f64>,
    selected: Vec<u8>,
}

#[cfg(feature = "geometry-review")]
fn reals(values: &[f64]) -> String {
    let mut sum = Sha256::new();
    for v in values {
        sum.update(v.to_le_bytes());
    }
    format!("{:x}", sum.finalize())
}

// Every edge must be exactly on a grid line. Never snap a nearly aligned edge.
fn tile(v: f64, h: f64) -> Checked<usize> {
    let index = v / h;
    if !(0.0..=180000.).contains(&index) || index.fract() != 0. || index * h != v {
        return Err(OUTSIDE.into());
    }
    Ok(index as usize)
}

impl Grid {
    fn new(model: &Value, p: &Value, cancelled: &dyn Fn() -> bool) -> Checked<Self> {
        let [w, d, depth] = size(model)?;
        let [mx, my] = margins(p);
        let h = number(&p["resolution"])
            .min(number(&p["adaptiveLoad"]) / 3.)
            .min(number(&p["diameter"]) / 16.);
        // Subset where boundedResolution returns its request and all integer
        // grid coordinates are exact in binary64, including the padded border.
        let cols = ((w + 2. * mx) / h).ceil() + 4.;
        let rows = ((d + 2. * my) / h).ceil() + 4.;
        if !h.is_finite()
            || h < 0.02
            || h.to_bits() & ((1 << 52) - 1) != 0
            || cols * rows > 65000.
            || p["top"] != 0
            || p["restMachining"] == true
        {
            return Err(OUTSIDE.into());
        }
        let faces = triangles(model)?;
        let ids = p["areaFaces"].as_array().ok_or(OUTSIDE)?;
        let [a, b] = ids.as_slice() else {
            return Err(OUTSIDE.into());
        };
        let at = |id: &Value| -> Checked<[Point; 3]> {
            let index = usize::try_from(id.as_u64().ok_or(OUTSIDE)?).map_err(|_| OUTSIDE)?;
            triangle(faces.get(index).ok_or(OUTSIDE)?)
        };
        let ([lo, hi], floor) = scallop::rectangle(&[at(a)?, at(b)?])?;
        if floor >= 0. || floor < -depth || hi[0] > w || hi[1] > d {
            return Err(OUTSIDE.into());
        }
        let x = tile(lo[0], h)?..tile(hi[0], h)?;
        let y = tile(lo[1], h)?..tile(hi[1], h)?;
        let x0 = -((mx + h) / h).ceil() * h;
        let y0 = -((my + h) / h).ceil() * h;
        let nx = ((w + mx + h - x0) / h).ceil() as usize + 1;
        let ny = ((d + my + h - y0) / h).ceil() as usize + 1;
        if nx.saturating_mul(ny) > 180000 || nx < 3 || ny < 3 {
            return Err(OUTSIDE.into());
        }
        let (width, height, cells) = raster::model_cells(model, h, cancelled)?;
        let mut grid = Self {
            nx,
            ny,
            h,
            x0,
            y0,
            model: vec![-depth; nx * ny],
            selected: vec![0; nx * ny],
        };
        // adaptive-3d.js indexes the unpadded height grid in model coordinates.
        // All tiles of this face lie in the stock, so stockCell == selected.
        for j in 1..ny - 1 {
            check(cancelled)?;
            let gy = ((y0 + j as f64 * h) / h + 1e-7).floor();
            if gy < 0. || gy >= height as f64 {
                continue;
            }
            for i in 1..nx - 1 {
                let gx = ((x0 + i as f64 * h) / h + 1e-7).floor();
                if gx < 0. || gx >= width as f64 {
                    continue;
                }
                let (u, v) = (gx as usize, gy as usize);
                let k = j * nx + i;
                grid.model[k] = cells[v * width + u];
                grid.selected[k] = u8::from(x.contains(&u) && y.contains(&v));
            }
        }
        Ok(grid)
    }

    // Initial stock from the live editor limits. A fractional work zero can
    // move stockTop below top even when limitTopOffset is exactly zero.
    fn initial(
        &self,
        model: &Value,
        p: &Value,
        limits: &Value,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Vec<f64>> {
        let [w, d, _] = size(model)?;
        let [mx, my] = margins(p);
        let top = number(&limits["stockTop"]);
        let allowance = number(&p["allowance"]);
        let above = limits["assumesClearedAbove"].as_bool().ok_or(OUTSIDE)?;
        if !top.is_finite() || !allowance.is_finite() {
            return Err(OUTSIDE.into());
        }
        let mut initial = vec![f64::NEG_INFINITY; self.model.len()];
        for j in 1..self.ny - 1 {
            check(cancelled)?;
            let y = self.y0 + j as f64 * self.h;
            for i in 1..self.nx - 1 {
                let x = self.x0 + i as f64 * self.h;
                if x + self.h > -mx && y + self.h > -my && x < w + mx && y < d + my {
                    let k = j * self.nx + i;
                    initial[k] = if above {
                        top.max(self.model[k] + allowance)
                    } else {
                        number(&p["top"])
                    };
                }
            }
        }
        Ok(initial)
    }

    #[cfg(feature = "geometry-review")]
    fn layer(&self, p: &Value, z: f64, cancelled: &dyn Fn() -> bool) -> Checked<Value> {
        let allowance = number(&p["allowance"]);
        let mut mask = self.selected.clone();
        for (k, value) in mask.iter_mut().enumerate() {
            if k % self.nx == 0 {
                check(cancelled)?;
            }
            *value &= u8::from(self.model[k] + allowance + 0.002 <= z + 1e-8);
        }
        let field = rectangle_field(&mask, self.nx, self.ny, self.h, cancelled)?;
        let r = number(&p["diameter"]) / 2.;
        let diag = self.h * std::f64::consts::SQRT_2 / 2.;
        let threshold = r + allowance + diag + 0.004;
        // The superlevel set of the rectangular field is another rectangle.
        // The first maximum in breadth-first order from its low corner is
        // also the first in row order (the nearest corner of the plateau).
        let mut labels = Sha256::new();
        let mut peak = 0.;
        let mut seed = 0;
        let mut stock = 0;
        for (k, &v) in field.iter().enumerate() {
            if k % self.nx == 0 {
                check(cancelled)?;
            }
            if v >= threshold {
                labels.update(0i32.to_le_bytes());
                stock += 1;
                if v > peak {
                    peak = v;
                    seed = k;
                }
            } else {
                labels.update((-1i32).to_le_bytes());
            }
        }
        if stock == 0 {
            return Err(OUTSIDE.into());
        }
        let min = r + allowance + 2. * diag + 0.006;
        let orbit = number(&p["adaptiveHelixDiameter"]) / 2.;
        let mut offset = min.max(peak - orbit * 0.75);
        let mut contours = Vec::new();
        loop {
            check(cancelled)?;
            if (contours.len() + 1) * mask.len() > 2_000_000 {
                return Err(OUTSIDE.into());
            }
            let last = offset <= min + 0.001;
            contours.push(front::summary(
                self,
                &field,
                if last { min } else { offset },
                cancelled,
            )?);
            if last {
                break;
            }
            let next = offset - number(&p["adaptiveLoad"]);
            if !next.is_finite() || next >= offset {
                return Err(OUTSIDE.into());
            }
            offset = next;
        }
        Ok(json!({"z":z,"mask":format!("{:x}",Sha256::digest(&mask)),
            "cells":mask.iter().filter(|&&v|v!=0).count(),"field":reals(&field),
            "labels":format!("{:x}",labels.finalize()),"component":[0,peak,seed,stock],
            "fronts":contours}))
    }
}

// Specialization of squaredBoundaryDistance to a *verified* solid rectangle
// with an excluded border. The closest excluded cell is on an axis through
// the sample. A missing interior tile invalidates the entire specialization.
fn rectangle_field(
    mask: &[u8],
    nx: usize,
    ny: usize,
    h: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<f64>> {
    let (mut x0, mut y0, mut x1, mut y1, mut count) = (nx, ny, 0, 0, 0);
    for (k, &v) in mask.iter().enumerate() {
        if k % nx == 0 {
            check(cancelled)?;
        }
        if v == 0 {
            continue;
        }
        count += 1;
        x0 = x0.min(k % nx);
        y0 = y0.min(k / nx);
        x1 = x1.max(k % nx);
        y1 = y1.max(k / nx);
    }
    if count == 0
        || x0 == 0
        || y0 == 0
        || x1 + 1 >= nx
        || y1 + 1 >= ny
        || count != (x1 + 1 - x0) * (y1 + 1 - y0)
    {
        return Err(OUTSIDE.into());
    }
    let mut field = vec![0.; mask.len()];
    for y in y0..=y1 {
        check(cancelled)?;
        let dy = (y - y0 + 1).min(y1 + 1 - y);
        for x in x0..=x1 {
            field[y * nx + x] = dy.min(x - x0 + 1).min(x1 + 1 - x) as f64 * h;
        }
    }
    Ok(field)
}

#[cfg(feature = "geometry-review")]
pub(super) fn review(
    model: &Value,
    p: &Value,
    schedule: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let levels = schedule["levels"].as_array().ok_or(OUTSIDE)?;
    if levels.len() != 2 || !schedule["limits"]["assumesClearedAbove"].is_boolean() {
        return Err(OUTSIDE.into());
    }
    let g = Grid::new(model, p, cancelled)?;
    let initial = reals(&g.initial(model, p, &schedule["limits"], cancelled)?);
    let mut layers = Vec::new();
    for level in levels {
        layers.push(g.layer(p, number(&level["z"]), cancelled)?);
    }
    check(cancelled)?;
    Ok(
        json!({"initial":initial,"grid":[g.nx,g.ny,g.h,g.x0,g.y0],"selected":format!("{:x}",Sha256::digest(&g.selected)),
        "tiles":g.selected.iter().filter(|&&v|v!=0).count(),"heights":reals(&g.model),"layers":layers}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_whole_rectangles_and_exact_edges() {
        assert!(tile(6_f64.next_up(), 0.25).is_err());
        assert!(tile(6_f64.next_down(), 0.25).is_err());
        let mut mask = vec![0; 25];
        for i in 1..4 {
            mask[5 * i + 1..5 * i + 4].fill(1);
        }
        assert_eq!(
            rectangle_field(&mask, 5, 5, 0.25, &|| false).unwrap()[12],
            0.5
        );
        assert_eq!(
            rectangle_field(&mask, 5, 5, 0.25, &|| true).unwrap_err(),
            "cancelled"
        );
        mask[12] = 0;
        assert!(rectangle_field(&mask, 5, 5, 0.25, &|| false).is_err());
        mask[12] = 1;
        mask[0] = 1;
        assert!(rectangle_field(&mask, 5, 5, 0.25, &|| false).is_err());
    }
}
