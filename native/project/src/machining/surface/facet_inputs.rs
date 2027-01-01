//! surface-resolution.js, surfaceFacet and the cardinal strip input.
//! Immutable model geometry only. No contact query, interval or motion.
use super::*;
use crate::machining::indexed_hypot;

struct Face {
    points: [Point; 3],
    lo: f64,
    hi: f64,
    shift: Option<f64>,
}

fn support(kind: u8, profile: [f64; 5], gx: f64, gy: f64) -> [f64; 4] {
    let norm = indexed_hypot(gx, gy);
    if norm == 0. {
        return [0.; 4];
    }
    let [outer, tip, tangent, join, slope] = profile;
    let mut radius = outer;
    if kind != 0 {
        radius = tip * norm / (1. + norm * norm).sqrt();
        if kind == 2 && radius > tangent {
            radius = outer;
        }
    }
    let offset = if kind == 0 {
        0.
    } else if kind == 2 && radius > tangent {
        join + (radius - tangent) / slope
    } else {
        tip - (tip * tip - radius * radius).max(0.).sqrt()
    };
    [
        gx / norm * radius,
        gy / norm * radius,
        norm * radius - offset,
        offset,
    ]
}

fn coefficients([a, b, c]: [Point; 3], kind: u8, profile: [f64; 5]) -> Checked<Vec<f64>> {
    let (ux, uy) = (b[0] - a[0], b[1] - a[1]);
    let (vx, vy) = (c[0] - a[0], c[1] - a[1]);
    let det = ux * vy - uy * vx;
    let mut out = vec![det];
    if det.abs() > 1e-18 {
        let gx = ((b[2] - a[2]) * vy - (c[2] - a[2]) * uy) / det;
        let gy = (ux * (c[2] - a[2]) - vx * (b[2] - a[2])) / det;
        let scale = [a, b, c]
            .iter()
            .fold(1_f64, |s, v| s.max(v[0].abs()).max(v[1].abs()));
        let roundoff = 64. * f64::EPSILON * scale * (1. + gx.abs() + gy.abs());
        out.extend([gx, gy, a[2] - gx * a[0] - gy * a[1], roundoff]);
        out.extend(support(kind, profile, gx, gy));
    }
    if !out.iter().all(|v| v.is_finite()) {
        return Err(OUTSIDE.into());
    }
    Ok(out)
}

pub(super) fn review(
    faces: &[Value],
    bands: &Bands,
    kind: u8,
    profile: [f64; 5],
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    // Limit the offline comparison to small meshes. SurfaceIndex has a single
    // leaf here, so candidate order is exactly the triangle order.
    if faces.len() > 8 || !profile.iter().all(|v| v.is_finite()) {
        return Err(OUTSIDE.into());
    }
    let axis = bands.cross_axis;
    let along = 1 - axis;
    let mut planes = Sha256::new();
    let mut planar = 0;
    let mut parsed = Vec::new();
    for data in faces {
        check(cancelled)?;
        let points = triangle(data)?;
        let coeffs = coefficients(points, kind, profile)?;
        let shift = coeffs.get(5 + axis).copied();
        planar += usize::from(coeffs.len() > 1);
        planes.update([coeffs.len() as u8]);
        for v in coeffs {
            planes.update(v.to_le_bytes());
        }
        let [a, b, c] = points.map(|p| p[axis]);
        parsed.push(Face {
            points,
            shift,
            lo: a.min(b).min(c),
            hi: a.max(b).max(c),
        });
    }
    let mut strips = Sha256::new();
    let mut nearby = 0;
    let mut edges = 0;
    let mut counts = Vec::new();
    let reach = profile[0] + 1e-9;
    bands.visit(cancelled, |cross, _| {
        strips.update(cross.to_le_bytes());
        let mut distinct = Vec::new();
        let mut spans = 0;
        for face in &parsed {
            let candidate = face.lo <= cross + reach && face.hi >= cross - reach;
            nearby += usize::from(candidate);
            let mut mask = u8::from(candidate);
            if candidate {
                // Projection onto the transverse axis only. Neither this count
                // nor the edge count proves coverage of any part of the row.
                if face
                    .shift
                    .is_some_and(|dv| (face.lo..=face.hi).contains(&(cross + dv)))
                {
                    spans += 1;
                }
                for (i, a) in face.points.iter().enumerate() {
                    let b = face.points[(i + 1) % 3];
                    if (a[axis] - b[axis]).abs() <= 1e-12
                        && a[along] != b[along]
                        && (a[axis] - cross).abs() <= reach
                    {
                        mask |= 2 << i;
                        edges += 1;
                        let key = if a[along] < b[along] {
                            [*a, b]
                        } else {
                            [b, *a]
                        };
                        if !distinct.contains(&key) {
                            distinct.push(key);
                        }
                    }
                }
            }
            strips.update([mask]);
        }
        counts.push([spans, distinct.len()]);
    })?;
    Ok(
        json!({"planar":planar,"nearby":nearby,"edges":edges,"counts":counts,
        "planes":format!("{:x}",planes.finalize()),"strips":format!("{:x}",strips.finalize())}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strict_determinant_and_finite_coefficients() {
        let plane = |x| coefficients([[0.; 3], [x, 0., 1.], [0., 1., 0.]], 1, [1.; 5]);
        for det in [1e-18, -1e-18] {
            assert_eq!(plane(det).unwrap(), [det]);
        }
        assert_eq!(plane(1e-18_f64.next_up()).unwrap().len(), 9);
        assert_eq!(plane((-1e-18_f64).next_down()).unwrap().len(), 9);
        assert!(plane(f64::INFINITY).is_err());
    }

    #[test]
    fn strict_spherical_join() {
        let radius = 2. / 5_f64.sqrt();
        let at = |r| support(2, [1.5, 1., r, 0.5, 0.5], 2., 0.);
        assert_eq!(at(radius), at(radius.next_up()));
        assert_eq!(at(radius)[0], radius);
        assert_eq!(at(radius.next_down())[0], 1.5);
    }
}
