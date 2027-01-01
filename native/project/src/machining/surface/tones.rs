//! photo-finish.js and photo-mask.js. Preserve transparent boundaries on both axes.
use super::*;

fn mask(
    r: &Raster,
    bytes: &[u8],
    finish: &Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<f64>> {
    let (nx, ny) = (r.cols, r.rows);
    let (dx, dy) = (r.width / (nx - 1) as f64, r.height / (ny - 1) as f64);
    let guard = length([dx, dy]) / 2. + 0.001 + (r.tip + number(&finish["tipError"])) / 2.;
    let margin = 0.005 + number(&finish["zError"]);
    let mut limits = vec![f64::INFINITY; nx * ny];
    if !bytes.chunks_exact(2).any(|v| v[1] == 0) {
        return Ok(limits);
    }
    for row in 0..ny {
        let mut last = f64::NEG_INFINITY;
        for x in 0..nx {
            let i = row * nx + x;
            if bytes[2 * i + 1] == 0 {
                last = x as f64;
            }
            limits[i] = ((x as f64 - last - 0.5).max(0.) * dx).powi(2);
        }
        last = f64::INFINITY;
        for x in (0..nx).rev() {
            let i = row * nx + x;
            if bytes[2 * i + 1] == 0 {
                last = x as f64;
            }
            limits[i] = limits[i].min(((last - x as f64 - 0.5).max(0.) * dx).powi(2));
        }
    }
    let n = 2 * ny - 1;
    let scale = (dy / 2.).powi(2);
    let mut costs = vec![0.; n];
    let mut sites: Vec<(usize, f64)> = Vec::new();
    for x in 0..nx {
        check(cancelled)?;
        sites.clear();
        for j in 0..n {
            let i = (j / 2) * nx + x;
            costs[j] = if j % 2 == 1 {
                limits[i].min(limits[i + nx])
            } else {
                limits[i]
            };
            if !costs[j].is_finite() {
                continue;
            }
            let mut at = f64::NEG_INFINITY;
            while let Some(&(k, start)) = sites.last() {
                at = (j + k) as f64 / 2. + (costs[j] - costs[k]) / (2. * scale * (j - k) as f64);
                if at > start {
                    break;
                }
                sites.pop();
            }
            sites.push((
                j,
                if sites.is_empty() {
                    f64::NEG_INFINITY
                } else {
                    at
                },
            ));
        }
        let mut k = 0;
        for y in 0..ny {
            while k + 1 < sites.len() && sites[k + 1].1 <= (2 * y) as f64 {
                k += 1;
            }
            let j = sites[k].0;
            let d = (costs[j] + scale * ((2 * y) as f64 - j as f64).powi(2)).sqrt();
            limits[y * nx + x] = ((d - guard) / (r.slope / 2.) - margin).max(0.);
        }
    }
    Ok(limits)
}

fn blur(
    r: &Raster,
    bytes: &[u8],
    mut src: Vec<f64>,
    fraction: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Vec<f64>> {
    let radius = r.spacing * fraction;
    for (length, count, stride, size) in [
        (r.cols, r.rows, 1, r.width),
        (r.rows, r.cols, r.cols, r.height),
    ] {
        let sigma = radius * (length - 1) as f64 / size;
        if sigma < 0.16 {
            continue;
        }
        let window = length.min((3. * sigma).ceil() as usize);
        let weights: Vec<_> = (0..=window)
            .map(|i| (-0.5 * (i as f64 / sigma).powi(2)).exp())
            .collect();
        let mut dst = vec![0.; src.len()];
        for line in 0..count {
            check(cancelled)?;
            let base = if stride == 1 { line * r.cols } else { line };
            let alpha = |x: usize| f64::from(bytes[2 * (base + x * stride) + 1]);
            let mut x = 0;
            while x < length {
                if alpha(x) == 0. {
                    x += 1;
                    continue;
                }
                let start = x;
                while x < length && alpha(x) != 0. {
                    x += 1;
                }
                for q in start..x {
                    let (mut sum, mut total) = (0., 0.);
                    for d in 0..=2 * window {
                        let j = (q + d).saturating_sub(window).clamp(start, x - 1);
                        let weight = weights[d.abs_diff(window)] * alpha(j);
                        sum += src[base + j * stride] * weight;
                        total += weight;
                    }
                    dst[base + q * stride] = sum / total;
                }
            }
        }
        src = dst;
    }
    Ok(src)
}

pub(super) fn fill(
    r: &mut Raster,
    f: &Value,
    bytes: &[u8],
    coverage: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<usize> {
    let invert = f["invert"] == true;
    let contrast = number(&f["contrast"]);
    let adjust = |y: f64| (0.5 + (y - 0.5) * contrast).clamp(0., 1.);
    let sign = |v: f64| if invert { v } else { 1. - v };
    let Some(finish) = f.get("finish") else {
        r.values = bytes
            .chunks_exact(2)
            .map(|q| r.depth * sign(adjust(f64::from(q[0]) / 255.)) * f64::from(q[1]) / 255.)
            .collect();
        return Ok(0);
    };
    let ink: Vec<_> = bytes
        .chunks_exact(2)
        .map(|q| adjust(sign(f64::from(q[0]) / 255.)))
        .collect();
    let (near, far) = if finish["filter"] == true {
        let near = blur(r, bytes, ink.clone(), 0.32, cancelled)?;
        let far = blur(r, bytes, near.clone(), 1.15, cancelled)?;
        (near, far)
    } else {
        (ink.clone(), ink.clone())
    };
    let limits = if finish["protect"] == true {
        mask(r, bytes, finish, cancelled)?
    } else {
        vec![f64::INFINITY; ink.len()]
    };
    let bend = (1. / 3f64).min(1. - coverage);
    let gain = coverage / (1. - bend);
    let mut protected = 0;
    r.values = vec![0.; ink.len()];
    for i in 0..ink.len() {
        let alpha = bytes[2 * i + 1];
        if alpha == 0 || ink[i] == 0. {
            continue;
        }
        let edge = (0.23 * (near[i] - far[i])).clamp(-0.048, 0.048);
        let tone = (near[i] + edge).clamp(0., 1.);
        if tone <= 1e-12 || finish["mode"] == "p2" && tone < 0.095 && far[i] < 0.12 {
            continue;
        }
        let width = r.spacing * gain * tone * (1. - bend * tone * tone);
        let z = number(&finish["minDepth"]).max(r.depth.min((width - r.tip) / r.slope))
            * f64::from(alpha)
            / 255.;
        if z > limits[i] {
            protected += 1;
        }
        r.values[i] = z.min(limits[i]);
    }
    Ok(protected)
}
