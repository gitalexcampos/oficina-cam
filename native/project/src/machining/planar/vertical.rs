//! Vertical DXF/SVG profiles in profile-2d.js. The trusted selection is checked
//! at dispatch. Depth, the tab envelope and neighboring contours are checked
//! again for the current drawing, cutter and work origin on each calculation.
use super::*;

pub(super) const DEPTH: &str =
    "A descida vertical exige o topo do bloco e alcance suficiente até o fundo do corte.";
pub(super) const CLEARANCE: &str =
    "Não há espaço livre para a descida vertical. Confira as guias e a folga da fresa.";
const NEIGHBOR: &str =
    "Há outra borda selecionada dentro do alcance da fresa. Confira a distância entre os perfis.";

pub(super) fn check_depth(p: &Value, limits: &Value, stock: f64, thickness: f64) -> Plan<()> {
    let diameter = num(&p["diameter"])?;
    let margin = |key| {
        if value(p, key, 0.) > diameter {
            0.001
        } else {
            0.
        }
    };
    let flute = num(&p["flute"])?;
    let reach = value(p, "reach", flute);
    if limits["assumesClearedAbove"] == true
        || (stock - num(&p["top"])?).abs() > 1e-9
        || thickness
            > (flute - margin("shankDiameter")).min(reach - margin("holderDiameter")) + 1e-9
    {
        return Err(DEPTH.into());
    }
    Ok(())
}

// Quantize the requested maximum step once, before counting the layers.
// Independent rounding of nominal depths can repeat the final layer.
pub(super) fn levels(stock: f64, bottom: f64, step: f64, oz: f64) -> Plan<Vec<f64>> {
    let top = ((stock - oz) * 1000. - 1e-8).ceil();
    let bottom = ((bottom - oz) * 1000.).round();
    let step = (step * 1000. + 1e-8).floor();
    let count = ((top - bottom) / step).ceil();
    if !count.is_finite() || count > 100_000. {
        return Err(SIZE.into());
    }
    if count < 1. {
        return Err(DEPTH.into());
    }
    Ok((1..=count as usize)
        .map(|i| oz + (top - i as f64 * step).max(bottom) / 1000.)
        .collect())
}

// cavity.js computes the projected point and then subtracts it. Keep this
// evaluation order, including the translation to the neighbor's lower bound.
fn nearest_squared(p: Point, a: Point, b: Point) -> f64 {
    let (x, y) = (b[0] - a[0], b[1] - a[1]);
    let q = x * x + y * y;
    let t = if q == 0. {
        0.
    } else {
        (((p[0] - a[0]) * x + (p[1] - a[1]) * y) / q).clamp(0., 1.)
    };
    let dx = p[0] - (a[0] + t * x);
    let dy = p[1] - (a[1] + t * y);
    dx * dx + dy * dy
}

fn segment_gap(a: Point, b: Point, c: Point, d: Point) -> f64 {
    let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
    let (vx, vy) = (d[0] - c[0], d[1] - c[1]);
    let cross = ux * vy - uy * vx;
    if cross != 0. {
        let (qx, qy) = (c[0] - a[0], c[1] - a[1]);
        let t = (qx * vy - qy * vx) / cross;
        let u = (qx * uy - qy * ux) / cross;
        if (0.0..=1.0).contains(&t) && (0.0..=1.0).contains(&u) {
            return 0.;
        }
    }
    nearest_squared(c, a, b)
        .min(nearest_squared(d, a, b))
        .min(nearest_squared(a, c, d))
        .min(nearest_squared(b, c, d))
        .sqrt()
}

pub(super) fn neighbors(
    row: &[Point],
    sources: &[Source],
    index: usize,
    radius: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<()> {
    for (i, other) in sources.iter().enumerate() {
        if i == index {
            continue;
        }
        check(cancelled)?;
        let inside = pocket::contains(row[0], &other.target);
        let mut min = [f64::INFINITY; 2];
        for point in &other.target {
            for k in 0..2 {
                min[k] = min[k].min(point[k]);
            }
        }
        let shift = |p: Point| [p[0] - min[0], p[1] - min[1]];
        let wire: Vec<Point> = other.target.iter().copied().map(shift).collect();
        let mut a = shift(row[0]);
        if pocket::contains(a, &wire) != inside {
            return Err(NEIGHBOR.into());
        }
        for &point in &row[1..] {
            check(cancelled)?;
            let b = shift(point);
            if pocket::contains(b, &wire) != inside
                || wire
                    .windows(2)
                    .any(|cd| segment_gap(a, b, cd[0], cd[1]) < radius + 0.003)
            {
                return Err(NEIGHBOR.into());
            }
            a = b;
        }
    }
    Ok(())
}
