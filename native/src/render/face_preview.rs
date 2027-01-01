//! Display and timing only, from a resolved Faceamento request in the qualified F0 subset.
//! One path, no local links or compaction, entry and retract at safe Z. The
//! caller must confirm these facts against the host planner before using this.
//! This projection cannot certify a plan or supply machine coordinates.
use super::path_preview::{sample, Category, Envelope, Motion, Preview};
use crate::cam::{
    face::{generate_face_until, Pattern},
    face_validation::{validate_resolved_face, FaceRequest, FaceValidationError, FaceValue},
};
use FaceValidationError::{Rejected, Unsupported};

/// ECMAScript Number(x.toFixed(3)) for finite coordinates in the supported
/// range. Multiply the integer significand before rounding so that values
/// such as 1.2345 do not cross the midpoint by double rounding.
fn decimal3(x: f64) -> Result<f64, FaceValidationError> {
    if !x.is_finite() || x.abs() > 1e9 {
        return Err(Unsupported);
    }
    let bits = x.abs().to_bits();
    let shift = 1075 - ((bits >> 52) as u32);
    if shift >= 64 {
        return Ok(0.);
    }
    let significand = (1_u64 << 52) | (bits & ((1_u64 << 52) - 1));
    let scaled = significand * 1000;
    let units = (scaled >> shift) + ((scaled >> (shift - 1)) & 1);
    if units == 0 {
        return Ok(0.);
    } // zero origin and axis reduction in fromWork()
    Ok((units as f64 / 1000.).copysign(x))
}

pub fn flat_face_preview(req: &FaceRequest<'_>) -> Result<Preview, FaceValidationError> {
    let (moves, stock, _, _) = resolved_motion(req, &|| false)?;
    Ok(sample(stock, moves.into_iter(), 40000))
}

/// All rounded moves in the admitted host frame, before clipping or sampling.
pub fn flat_face_motions(req: &FaceRequest<'_>) -> Result<Vec<Motion>, FaceValidationError> {
    resolved_motion(req, &|| false).map(|(moves, ..)| moves)
}

pub struct FaceView {
    pub moves: Vec<Motion>,
    pub preview: Preview,
    pub passes: usize,
    pub points: usize,
}

/// One validated sequence feeds both the timing model and the display.
pub fn flat_face_view(req: &FaceRequest<'_>) -> Result<FaceView, FaceValidationError> {
    flat_face_view_until(req, &|| false)
}

pub fn flat_face_view_until(
    req: &FaceRequest<'_>,
    stop: &dyn Fn() -> bool,
) -> Result<FaceView, FaceValidationError> {
    let (moves, stock, passes, points) = resolved_motion(req, stop)?;
    let preview = sample(stock, moves.iter().copied(), 40000);
    Ok(FaceView {
        moves,
        preview,
        passes,
        points,
    })
}

fn resolved_motion(
    req: &FaceRequest<'_>,
    stop: &dyn Fn() -> bool,
) -> Result<(Vec<Motion>, Envelope, usize, usize), FaceValidationError> {
    let face = validate_resolved_face(req)?;
    let value = |name: &str| {
        req.parameters
            .iter()
            .find(|(k, _)| *k == name)
            .map(|(_, v)| *v)
    };
    // Reject translated or rotated frames instead of silently projecting them
    // as the identity. Guard the one-path geometry and default host settings.
    if face.pattern != Pattern::Zigzag
        || face.extra.is_some()
        || face.stock_margin != [0., 0.]
        || face.origin_z != 0.
        || !matches!(value("originRef"), Some(FaceValue::Text("stock")))
        || !matches!(value("originPoint"), Some(FaceValue::Number(0.)))
        || !matches!(value("originAxis"), Some(FaceValue::Text("x+")))
        || !matches!(value("originZ"), Some(FaceValue::Text("model-top")))
    {
        return Err(Unsupported);
    }
    let Some(FaceValue::Number(flute)) = value("flute") else {
        return Err(Unsupported);
    };
    let Some(FaceValue::Number(bottom_margin)) = value("bottomMargin") else {
        return Err(Unsupported);
    };
    let sweep = generate_face_until(&face, stop).map_err(Rejected)?;
    let [path] = sweep.paths.as_slice() else {
        return Err(Unsupported);
    };
    let first = path.first().ok_or(Unsupported)?;
    let mut pos = [
        decimal3(first[0])?,
        decimal3(first[1])?,
        decimal3(face.safe)?,
    ];
    let mut moves = Vec::with_capacity(path.len() + 1);
    let mut push = |end: [f64; 3], category| {
        let [x, y, z] = std::array::from_fn(|i| end[i] - pos[i]);
        if x.hypot(y).hypot(z) > 1e-9 {
            moves.push(Motion {
                start: pos,
                end,
                category,
            });
        }
        pos = end;
    };
    for (i, &[x, y, z]) in path.iter().enumerate() {
        push(
            [decimal3(x)?, decimal3(y)?, decimal3(z)?],
            if i == 0 {
                Category::Entry
            } else {
                Category::Cut
            },
        );
    }
    let last = path.last().ok_or(Unsupported)?;
    push(
        [decimal3(last[0])?, decimal3(last[1])?, decimal3(face.safe)?],
        Category::Travel,
    );
    let r = face.diameter / 2.;
    let [w, d, h] = req.size;
    let stock = Envelope {
        low: [-r, -r, -h - bottom_margin - flute],
        high: [w + r, d + r, face.top],
    };
    Ok((moves, stock, sweep.cut_passes, path.len()))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn decimal_rounding_in_identity_frame() {
        for (n, expected) in [
            (0.0625, 0.063),
            (-0.0625, -0.063),
            (1.2345, 1.234),
            (-1.2345, -1.234),
            (0.00049, 0.0),
            (-0.00049, 0.0),
            (5.252, 5.252),
            (1e9, 1e9),
        ] {
            assert_eq!(decimal3(n).unwrap(), expected);
        }
        assert!(decimal3(f64::NAN).is_err());
        assert!(decimal3(f64::INFINITY).is_err());
    }
}
