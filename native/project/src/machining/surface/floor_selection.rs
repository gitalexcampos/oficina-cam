//! The exact rectangular face and the conservative grid test are separate.
//! No interpolation of grid values is used as an STL distance.
#[cfg(feature = "geometry-review")]
use super::corridor::{Budget, Corridor};
use super::*;

type XY = [f64; 2];

pub(super) struct Selection {
    pub(super) bounds: [XY; 2],
    pub(super) bottom: f64,
    field: Vec<f64>,
}

impl Selection {
    pub(super) fn new(
        g: &Grid,
        model: &Value,
        p: &Value,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<Self> {
        let faces = triangles(model)?;
        let ids = p["areaFaces"].as_array().ok_or(OUTSIDE)?;
        let at = |index: usize| -> Checked<[Point; 3]> {
            let i = usize::try_from(ids.get(index).and_then(Value::as_u64).ok_or(OUTSIDE)?)
                .map_err(|_| OUTSIDE)?;
            triangle(faces.get(i).ok_or(OUTSIDE)?)
        };
        let (bounds, bottom) = scallop::rectangle(&[at(0)?, at(1)?])?;
        let field = rectangle_field(&g.selected, g.nx, g.ny, g.h, cancelled)?;
        Ok(Self {
            bounds,
            bottom,
            field,
        })
    }

    pub(super) fn room(&self, g: &Grid, [x, y]: XY) -> Checked<f64> {
        let i = ((x - g.x0) / g.h).floor();
        let j = ((y - g.y0) / g.h).floor();
        if !(i >= 1. && j >= 1. && i < (g.nx - 1) as f64 && j < (g.ny - 1) as f64) {
            return Err(OUTSIDE.into());
        }
        let mut bound = 0_f64;
        let diag = g.h * std::f64::consts::SQRT_2 / 2.;
        for v in (j as usize - 1)..=(j as usize + 1) {
            for u in (i as usize - 1)..=(i as usize + 1) {
                let dx = x - (g.x0 + (u as f64 + 0.5) * g.h);
                let dy = y - (g.y0 + (v as f64 + 0.5) * g.h);
                bound = bound.max(self.field[v * g.nx + u] - diag - length([dx, dy]));
            }
        }
        Ok(bound)
    }

    pub(super) fn safe(
        &self,
        g: &Grid,
        a: XY,
        b: XY,
        r: f64,
        allowance: f64,
        extra: f64,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<bool> {
        let [lo, hi] = self.bounds;
        // Convexity certifies the entire rounded chord. Retain the original
        // conservative sample test as well, with its half-spacing reserve.
        let required = r + allowance + 0.004 + extra;
        for q in [a, b] {
            if !(0..2).all(|i| q[i] - lo[i] >= required && hi[i] - q[i] >= required) {
                return Ok(false);
            }
        }
        let span = length([b[0] - a[0], b[1] - a[1]]);
        let parts = (span / (g.h / 2.).min(r / 4.)).ceil().max(1.);
        if !parts.is_finite() || parts > 4096. {
            return Err(OUTSIDE.into());
        }
        let margin = span / parts / 2. + 0.004 + extra;
        for k in 0..=parts as usize {
            if k % 32 == 0 {
                check(cancelled)?;
            }
            let t = k as f64 / parts;
            let q = std::array::from_fn(|i| a[i] + t * (b[i] - a[i]));
            if self.room(g, q)? < r + allowance + margin {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

// This read-only harness cannot supply a path or an editor result.
#[cfg(feature = "geometry-review")]
pub(in super::super) fn replay(
    model: &Value,
    p: &Value,
    schedule: &Value,
    queries: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let g = Grid::new(model, p, cancelled)?;
    let sel = Selection::new(&g, model, p, cancelled)?;
    let levels = schedule["levels"].as_array().ok_or(OUTSIDE)?;
    let batches = queries.as_array().ok_or(OUTSIDE)?;
    if levels.len() != 2 || batches.len() != levels.len() {
        return Err(OUTSIDE.into());
    }
    let mut budget = Budget::default();
    let mut results = Vec::new();
    let r = number(&p["diameter"]) / 2.;
    let allowance = number(&p["allowance"]);
    for (level, batch) in levels.iter().zip(batches) {
        let cutoff = number(&level["cutoff"]);
        let shape = Corridor::new(
            triangles(model)?,
            sel.bounds,
            sel.bottom,
            cutoff,
            &mut budget,
            cancelled,
        )?;
        let mut answers = Vec::new();
        let rows = batch
            .as_array()
            .filter(|v| v.len() <= 8000)
            .ok_or(OUTSIDE)?;
        for row in rows {
            let a = [number(&row[0]), number(&row[1])];
            let b = [number(&row[2]), number(&row[3])];
            let answer = match row.as_array().ok_or(OUTSIDE)?.len() {
                2 => {
                    let (distance, nearest) = shape.query(a, None, &mut budget, cancelled)?;
                    json!([distance, nearest, sel.room(&g, a)?])
                }
                4 => json!(shape.query(a, Some(b), &mut budget, cancelled)?.0),
                5 => {
                    let extra = number(&row[4]);
                    if !extra.is_finite() || extra < 0. {
                        return Err(OUTSIDE.into());
                    }
                    json!(sel.safe(&g, a, b, r, allowance, extra, cancelled)?)
                }
                _ => return Err(OUTSIDE.into()),
            };
            answers.push(answer);
        }
        results.push(json!({"cutoff":cutoff,"answers":answers,"active":budget.active,"nodes":budget.nodes,"leaves":budget.leaves}));
    }
    Ok(
        json!({"layers":results,"checks":budget.checks,"queries":budget.queries,"segments":budget.segments}),
    )
}
