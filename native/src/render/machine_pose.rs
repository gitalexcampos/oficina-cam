//! Translation of the illustrative XYZ router for display.
//! This is neither machine validation nor a source of machining coordinates.

type Point = [f64; 3];

const GEOMETRY: &str = "machineGeometry";

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pose {
    gantry: Point,
    carriage: Point,
    head: Point,
    piece: Point,
    holder: Point,
    tool: Point,
}

impl Pose {
    pub fn translation(&self, id: &str) -> Option<[f64; 3]> {
        Some(match id {
            "base" => [0.; 3],
            "gantry" => self.gantry,
            "carriage" => self.carriage,
            "head" => self.head,
            "piece" | "stock" | "fixtures" | "surface" => self.piece,
            "holder" => self.holder,
            "tool" => self.tool,
            _ => return None,
        })
    }

    /// Convert a display point from the machine view to the piece frame.
    pub fn relative(&self, p: [f64; 3]) -> [f64; 3] {
        std::array::from_fn(|i| p[i] - self.piece[i])
    }
}

/// The deck is zero and the XY frame is aligned with the visual base.
/// Only the stock centre in XY and the bottom in Z place the assembly.
/// The height in `size[2]` belongs to mesh generation.
pub fn router_pose(
    size: [f64; 3],
    bottom: f64,
    tip: [f64; 3],
    reach: f64,
    diameter: f64,
    holder_length: f64,
) -> Result<Pose, &'static str> {
    // machine-motion-view.js:39–49. A valid neutral piece is required
    // before the tool dimensions and the moving assembly are resolved.
    let centre = [size[0] / 2., size[1] / 2., bottom];
    if !centre.into_iter().all(f64::is_finite) {
        return Err(GEOMETRY);
    }
    if !reach.is_finite() || reach <= 0. {
        return Err("reach");
    }
    if !holder_length.is_finite() || holder_length <= 0. {
        return Err("holder");
    }
    if !diameter.is_finite() || diameter <= 0. || !tip.into_iter().all(f64::is_finite) {
        return Err(GEOMETRY);
    }

    let [x, y, z] = std::array::from_fn(|i| tip[i] - centre[i] + 0.);
    let head_z = z + reach + holder_length;
    let holder_z = head_z - holder_length;
    let tool_z = holder_z - reach;
    if ![x, y, z, head_z, holder_z, tool_z]
        .into_iter()
        .all(f64::is_finite)
    {
        return Err(GEOMETRY);
    }

    let pose = Pose {
        gantry: [0., y, 0.],
        carriage: [x, y, 0.],
        head: [x, y, head_z],
        piece: centre.map(|component| 0. - component),
        holder: [x, y, holder_z],
        tool: [x, y, tool_z],
    };

    // machine-chain.js: checkPose. The tool axis is always +Z in this
    // translation-only graph. Check the actual composed point, so floating
    // point cancellation cannot silently separate the tool from the tip.
    let actual = pose.relative(pose.tool);
    let [dx, dy, dz] = std::array::from_fn(|i| actual[i] - tip[i]);
    let error = dx.hypot(dy).hypot(dz);
    if !(error <= 0.01) {
        return Err(GEOMETRY);
    }
    Ok(pose)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn matches(actual: Point, expected: Point) {
        for (a, b) in actual.into_iter().zip(expected) {
            assert!((a - b).abs() <= 1e-12, "actual {a}, expected {b}");
        }
    }

    #[test]
    fn matches_frozen_illustrative_router_at_the_xyz_pause() {
        let bottom = -14.53082010059234;
        let tip = [69.42343671003458, 3., -12.252234367100346];
        let pose = router_pose([72., 72., -bottom], bottom, tip, 40., 4., 35.).unwrap();

        // fe9df17 router() with the identity work transform, origin zero and deck zero.
        let piece = [-36., -36., 14.53082010059234];
        for (id, expected) in [
            ("base", [0., 0., 0.]),
            ("gantry", [0., -33., 0.]),
            ("carriage", [33.42343671003458, -33., 0.]),
            ("head", [33.42343671003458, -33., 77.278585733492]),
            ("piece", piece),
            ("stock", piece),
            ("fixtures", piece),
            ("surface", piece),
            ("holder", [33.42343671003458, -33., 42.278585733491994]),
            ("tool", [33.42343671003458, -33., 2.278585733491994]),
        ] {
            matches(pose.translation(id).unwrap(), expected);
        }
        matches(pose.relative(pose.translation("tool").unwrap()), tip);
        assert_eq!(pose.relative(piece), [0.; 3]);
        assert_eq!(pose.translation("tableY"), None);
        assert_eq!(pose.translation("tableX"), None);
    }

    #[test]
    fn varying_reach_moves_the_head_and_holder_but_leaves_the_tip_stationary() {
        let size = [80., 44., 17.];
        let tip = [12., 35., -9.];
        let short = router_pose(size, -11., tip, 17., 4., 21.).unwrap();
        let long = router_pose(size, -11., tip, 29., 4., 21.).unwrap();
        assert_eq!(short.translation("head"), Some([-28., 13., 40.]));
        assert_eq!(long.translation("head"), Some([-28., 13., 52.]));
        assert_eq!(short.translation("holder"), Some([-28., 13., 19.]));
        assert_eq!(long.translation("holder"), Some([-28., 13., 31.]));
        assert_eq!(short.translation("tool"), Some([-28., 13., 2.]));
        assert_eq!(long.translation("tool"), short.translation("tool"));
        assert_eq!(long.relative(long.tool), tip);
    }

    #[test]
    fn refuses_invalid_dimensions_and_pose_that_cannot_reconstruct_the_tip() {
        let size = [72., 72., 14.53];
        let tip = [69.42, 3., -12.25];
        for invalid in [0., -1., f64::NAN, f64::INFINITY] {
            assert_eq!(
                router_pose(size, -14.53, tip, invalid, 4., 35.),
                Err("reach")
            );
            assert_eq!(
                router_pose(size, -14.53, tip, 40., 4., invalid),
                Err("holder")
            );
            assert_eq!(
                router_pose(size, -14.53, tip, 40., invalid, 35.),
                Err(GEOMETRY)
            );
        }
        assert_eq!(
            router_pose(size, f64::INFINITY, tip, 40., 4., 35.),
            Err(GEOMETRY)
        );
        assert_eq!(
            router_pose([f64::NAN, 72., 14.53], -14.53, tip, 40., 4., 35.),
            Err(GEOMETRY)
        );
        assert_eq!(
            router_pose(size, -14.53, [69.42, 3., f64::NAN], 40., 4., 35.),
            Err(GEOMETRY)
        );
        assert_eq!(router_pose(size, -14.53, tip, 1e17, 4., 1.), Err(GEOMETRY));
        assert_eq!(
            router_pose(size, -14.53, tip, f64::MAX, 4., f64::MAX),
            Err(GEOMETRY)
        );
    }
}
