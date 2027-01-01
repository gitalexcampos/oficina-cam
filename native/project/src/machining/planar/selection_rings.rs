//! P24. Reconstruct DXF boundaries and optional individual radial samples.
//! No neighbour tests, distances between rings, motion or planner decisions.
use super::*;
use sha2::{Digest, Sha256};

type Vertex = [i128; 2];

// Preserve the exact binary coordinates for the winding check. The bound
// keeps even the difference of two products of differences within i128.
fn lattice(point: Point) -> Plan<Vertex> {
    let scaled = point.map(|v| v * (1_u64 << 52) as f64);
    if scaled
        .iter()
        .any(|x| !(x.abs() < (1_u64 << 61) as f64 && x.fract() == 0.))
    {
        return Err(UNSUPPORTED.into());
    }
    Ok(scaled.map(|x| x as i128))
}

fn one_turn(center: Point, ring: &[Point]) -> Plan<()> {
    let [x, y] = lattice(center)?;
    let relative = |p| lattice(p).map(|[u, v]| [u - x, v - y]);
    let upper = |[u, v]: Vertex| v > 0 || (v == 0 && u > 0);
    if ring.len() < 4 || ring[0].map(f64::to_bits) != ring[ring.len() - 1].map(f64::to_bits) {
        return Err(UNSUPPORTED.into());
    }
    let mut a = relative(ring[0])?;
    if a[0] <= 0 || a[1] != 0 {
        return Err(UNSUPPORTED.into());
    }
    let mut turns = 0;
    for &point in &ring[1..] {
        let b = relative(point)?;
        if a[0] * b[1] <= a[1] * b[0] {
            return Err(UNSUPPORTED.into());
        }
        // Positive turns smaller than pi can enter this half-plane only at +X.
        if !upper(a) && upper(b) {
            turns += 1;
        }
        a = b;
    }
    if turns != 1 {
        return Err(UNSUPPORTED.into());
    }
    Ok(())
}

fn boundary(center: Point, radius: f64, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    check(cancelled)?;
    let ring = pocket::circle(center, radius)?;
    one_turn(center, &ring)?;
    let mut ordered = Sha256::new();
    let mut sagitta = 0_f64;
    let mut radial_error = 0_f64;
    for (i, &point) in ring.iter().enumerate() {
        if i % 64 == 0 {
            check(cancelled)?;
        }
        for coordinate in point {
            ordered.update(coordinate.to_le_bytes());
        }
        radial_error = radial_error.max((distance(point, center) - radius).abs());
        if i > 0 {
            let mid = std::array::from_fn(|j| (ring[i - 1][j] + point[j]) * 0.5);
            sagitta = sagitta.max(radius - distance(mid, center));
        }
    }
    if sagitta > 0.001 {
        return Err(UNSUPPORTED.into());
    }
    Ok(
        json!({"radius":radius, "edges":ring.len()-1, "ordered":format!("{:x}",ordered.finalize()),
        "sagitta":sagitta, "radialError":radial_error}),
    )
}

/// Geometry-only report. Never accepts sampled vertices as an input.
pub fn review_rings(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    check(cancelled)?;
    let p = &input["p"];
    let drawing = &input["model"]["dxf"];
    if p["operation"] != "profile2d"
        || p["areaMode"] != "dxf-profile"
        || p["silhouetteSide"] != "outside"
        || drawing.get("vectorPaths").is_some()
        || p.get("profileOffsetEnabled")
            .is_some_and(|v| !v.is_boolean())
    {
        return Err(UNSUPPORTED.into());
    }
    let offset = if p["profileOffsetEnabled"] == true {
        p["profileOffset"]
            .as_f64()
            .filter(|&v| v > 0. && v <= 2000.)
            .ok_or(UNSUPPORTED)?
    } else {
        0.
    };
    let ids = p["dxfProfileIds"]
        .as_array()
        .filter(|a| a.len() == 2 && a[0] != a[1])
        .ok_or(UNSUPPORTED)?;
    let paths = drawing_paths(drawing).map_err(|_| UNSUPPORTED)?;
    // First offset of profile-2d.js for an outside flat-tool profile. The
    // radius belongs to the individual ring. No pairwise measurement here.
    let compensation = match input.get("geometry") {
        None => None,
        Some(mode) if mode == "outer-rings" && p["tool"] == "flat" => {
            let diameter = num(&p["diameter"])?;
            let allowance = num(&p["allowance"])?;
            let width = num(&p["profileWidth"])?;
            if diameter <= 0.
                || allowance < 0.
                || !(0.0..=10000.).contains(&width)
                || !matches!(
                    p["profilePassMode"].as_str(),
                    Some("single" | "multiple" | "continuous")
                )
            {
                return Err(UNSUPPORTED.into());
            }
            Some(diameter / 2. + allowance + width + 0.004)
        }
        Some(_) => return Err(UNSUPPORTED.into()),
    };
    let mut rings = Vec::new();
    for id in ids {
        let id = id.as_u64().ok_or(UNSUPPORTED)?;
        let path = paths
            .iter()
            .find(|path| path.id as u64 == id)
            .ok_or(UNSUPPORTED)?;
        if path.kind != "closed" || path.segment_ids.len() != 1 {
            return Err(UNSUPPORTED.into());
        }
        let c = path.circle.as_ref().ok_or(UNSUPPORTED)?;
        if let Some(extra) = compensation {
            let shape = boundary(c.center, (c.radius + offset) + extra, cancelled)?;
            rings.push(json!({"id":id,"shape":shape}));
            continue;
        }
        let original = boundary(c.center, c.radius, cancelled)?;
        let target = if offset == 0. {
            original.clone()
        } else {
            boundary(c.center, c.radius + offset, cancelled)?
        };
        rings.push(json!({"id":id, "center":c.center,"original":original,"target":target}));
    }
    check(cancelled)?;
    Ok(Value::Array(rings))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exact_winding_and_closure() {
        let c = [0., 0.];
        let ring = [[1., 0.], [0., 1.], [-1., 0.], [0., -1.], [1., 0.]];
        assert!(one_turn(c, &ring).is_ok());
        assert!(one_turn(c, &[&ring[..], &ring[1..]].concat()).is_err());
        assert!(one_turn(c, &ring[..4]).is_err());
        let mut reversed = ring;
        reversed.reverse();
        assert!(one_turn(c, &reversed).is_err());
        for (index, value) in [
            (1, c),
            (1, ring[0]),
            (1, ring[2]),
            (2, [f64::NAN, 0.]),
            (4, [1., -0.]),
        ] {
            let mut bad = ring;
            bad[index] = value;
            assert!(one_turn(c, &bad).is_err());
        }
        assert!(lattice([512., 0.]).is_err());
        assert!(lattice([f64::from_bits(1), 0.]).is_err());
        assert_eq!(boundary(c, 4., &|| true).unwrap_err(), "cancelled");
    }
}
