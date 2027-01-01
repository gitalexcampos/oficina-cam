//! Presentation meshes for the generic XYZ router and the mounted tool.
//! Coordinates are in millimetres. Neither mesh supplies a collision envelope.

use std::f64::consts::PI;

const BLUE: [f64; 3] = [0.21, 0.49, 0.81];
const NAVY: [f64; 3] = [0.115, 0.28, 0.49];
const SKY: [f64; 3] = [0.38, 0.67, 0.95];
const DARK: [f64; 3] = [0.14, 0.20, 0.26];
const FRAME: [f64; 3] = [0.30, 0.39, 0.47];
const METAL: [f64; 3] = [0.79, 0.84, 0.90];
const RAIL: [f64; 3] = [0.54, 0.67, 0.77];
const GEOMETRY: &str = "machineGeometry";

#[derive(Clone, Debug)]
pub struct Mesh {
    /// Interleaved position, normal and RGB. Every vertex occupies nine floats.
    pub vertices: Vec<f32>,
    pub ranges: Vec<Range>,
    /// Camera framing points in neutral part coordinates. Empty for a tool mesh.
    pub bounds: Vec<[f64; 3]>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Range {
    pub id: &'static str,
    pub part: &'static str,
    pub first: usize,
    pub count: usize,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ring {
    pub z: f64,
    pub r: f64,
}

pub struct StackPart<'a> {
    pub name: &'static str,
    pub rings: &'a [Ring],
}

#[derive(Default)]
struct Builder {
    vertices: Vec<f32>,
    ranges: Vec<Range>,
}

impl Builder {
    fn group(&mut self, id: &'static str, part: &'static str) {
        let first = self.finish_range();
        self.ranges.push(Range {
            id,
            part,
            first,
            count: 0,
        });
    }

    fn finish_range(&mut self) -> usize {
        let end = self.vertices.len() / 9;
        if let Some(range) = self.ranges.last_mut() {
            range.count = end - range.first;
        }
        end
    }

    fn finish(mut self, bounds: Vec<[f64; 3]>) -> Result<Mesh, &'static str> {
        self.finish_range();
        if !self.vertices.iter().all(|n| n.is_finite())
            || !bounds.iter().flatten().all(|n| n.is_finite())
        {
            return Err(GEOMETRY);
        }
        Ok(Mesh {
            vertices: self.vertices,
            ranges: self.ranges,
            bounds,
        })
    }

    fn triangle(&mut self, a: [f64; 3], b: [f64; 3], c: [f64; 3], rgb: [f64; 3]) {
        let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        let v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let normal = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0],
        ];
        let length = normal[0].hypot(normal[1]).hypot(normal[2]);
        if length < 1e-12 {
            return;
        }
        let normal = normal.map(|n| n / length);
        for point in [a, b, c] {
            self.vertices
                .extend(point.into_iter().chain(normal).chain(rgb).map(|n| n as f32));
        }
    }

    fn quad(&mut self, a: [f64; 3], b: [f64; 3], c: [f64; 3], d: [f64; 3], rgb: [f64; 3]) {
        self.triangle(a, b, c, rgb);
        self.triangle(a, c, d, rgb);
    }

    /// The Z coordinate is the bottom of the box. X and Y are its centre.
    fn box_at(&mut self, rgb: [f64; 3], [x, y, z]: [f64; 3], [w, d, h]: [f64; 3]) {
        let corners: [[f64; 3]; 8] = std::array::from_fn(|i| {
            [
                x + (if i & 1 != 0 { w } else { -w }) / 2.,
                y + (if i & 2 != 0 { d } else { -d }) / 2.,
                z + if i & 4 != 0 { h } else { 0. },
            ]
        });
        for [a, b, c, d] in [
            [0, 2, 3, 1],
            [4, 5, 7, 6],
            [0, 1, 5, 4],
            [2, 6, 7, 3],
            [0, 4, 6, 2],
            [1, 3, 7, 5],
        ] {
            self.quad(corners[a], corners[b], corners[c], corners[d], rgb);
        }
    }

    fn lathe(&mut self, rgb: [f64; 3], rings: &[Ring], capped: bool) {
        let mut path = Vec::with_capacity(rings.len() + 2);
        if capped {
            path.push(Ring {
                z: rings[0].z,
                r: 0.,
            });
        }
        path.extend_from_slice(rings);
        if capped {
            path.push(Ring {
                z: rings[rings.len() - 1].z,
                r: 0.,
            });
        }
        let vertex = |ring: Ring, angle: f64| [ring.r * angle.cos(), ring.r * angle.sin(), ring.z];
        for i in 0..40 {
            let a = f64::from(i) * PI / 20.;
            let b = f64::from(i + 1) * PI / 20.;
            for interval in path.windows(2) {
                let lo = interval[0];
                let hi = interval[1];
                self.quad(
                    vertex(lo, a),
                    vertex(lo, b),
                    vertex(hi, b),
                    vertex(hi, a),
                    rgb,
                );
            }
        }
    }
}

struct Router {
    unit: f64,
    pad: f64,
    x: f64,
    base_y: f64,
    beam: f64,
    nose: f64,
    back: f64,
    half_stock: [f64; 2],
    plate_height: f64,
}

impl Router {
    fn base(&self, b: &mut Builder) -> Result<(), &'static str> {
        let Self {
            unit: u,
            pad,
            x,
            base_y,
            half_stock: [sx, sy],
            ..
        } = *self;
        let half = x - 27. * u;
        let count = (half / (18. * u)).ceil().max(6.) as usize;
        let capacity = count
            .checked_add(128)
            .and_then(|n| n.checked_mul(324))
            .ok_or(GEOMETRY)?;
        b.vertices.try_reserve(capacity).map_err(|_| GEOMETRY)?;
        let stride = half * 2. / count as f64;
        b.group("fixtures", "");
        b.group("base", "");
        b.box_at(
            FRAME,
            [0., 0., -45. * u],
            [2. * x + 51. * u, 2. * base_y, 27. * u],
        );
        b.box_at(DARK, [0., 0., -18. * u], [half * 2., 2. * base_y, 4. * u]);
        for i in 0..count {
            b.box_at(
                RAIL,
                [-half + (i as f64 + 0.5) * stride, 0., -14. * u],
                [stride - 2. * u, 2. * base_y - 8. * u, 5. * u],
            );
        }
        b.box_at(
            [0.65, 0.45, 0.31],
            [0., 0., -9. * u],
            [2. * (sx + pad), 2. * (sy + pad), 9. * u],
        );
        for s in [-1., 1.] {
            b.box_at(NAVY, [s * x, 0., -18. * u], [50. * u, 2. * base_y, 18. * u]);
            b.box_at(
                METAL,
                [s * x, 0., 0.],
                [25. * u, 2. * base_y - 8. * u, 7. * u],
            );
            for t in [-1., 1.] {
                b.box_at(
                    DARK,
                    [s * x, t * (base_y - 27. * u), -56. * u],
                    [48. * u, 39. * u, 11. * u],
                );
            }
        }
        Ok(())
    }

    fn gantry(&self, b: &mut Builder) {
        let Self {
            unit: u,
            x,
            back,
            beam,
            ..
        } = *self;
        b.group("gantry", "");
        for s in [-1., 1.] {
            b.box_at(
                DARK,
                [s * x, back - 22. * u, 7. * u],
                [38. * u, 121. * u, 13. * u],
            );
            b.box_at(
                BLUE,
                [s * x, back - 22. * u, 20. * u],
                [48. * u, 135. * u, 14. * u],
            );
            b.box_at(
                BLUE,
                [s * x, back - 12. * u, 34. * u],
                [38. * u, 96. * u, beam + 35. * u],
            );
            b.box_at(
                NAVY,
                [s * (x + 20. * u), back, 40. * u],
                [3. * u, 47. * u, beam + 20. * u],
            );
            b.box_at(
                SKY,
                [s * x, back - 12. * u, beam + 69. * u],
                [41. * u, 98. * u, 6. * u],
            );
            for j in [-1., 1.] {
                b.box_at(
                    METAL,
                    [s * x, back - 12. * u + j * 37. * u, beam + 75. * u],
                    [9. * u, 9. * u, 3. * u],
                );
            }
        }
        b.box_at(BLUE, [0., back, beam], [2. * x - 38. * u, 46. * u, 68. * u]);
        b.box_at(
            NAVY,
            [0., back - 24. * u, beam + 29. * u],
            [2. * x - 42. * u, 3. * u, 10. * u],
        );
        for z in [7., 50.] {
            b.box_at(
                METAL,
                [0., back - 26. * u, beam + z * u],
                [2. * x - 41. * u, 6. * u, 10. * u],
            );
        }
    }

    fn carriage(&self, b: &mut Builder) {
        let Self {
            unit: u,
            back,
            beam,
            ..
        } = *self;
        b.group("carriage", "");
        b.box_at(
            NAVY,
            [0., back - 34. * u, beam - 5. * u],
            [84. * u, 10. * u, 82. * u],
        );
        for s in [-1., 1.] {
            b.box_at(
                RAIL,
                [s * 30. * u, back - 42. * u, beam],
                [10. * u, 6. * u, 72. * u],
            );
        }
    }

    fn head(&self, b: &mut Builder) {
        let Self {
            unit: u,
            nose,
            plate_height,
            ..
        } = *self;
        b.group("head", "");
        b.box_at(FRAME, [0., nose, 4. * u], [72. * u, 6. * u, plate_height]);
        for (color, radius, z, height) in [
            (RAIL, nose * 0.75, 0., 12.),
            (METAL, nose, 12., 92.),
            (DARK, nose * 1.02, 104., 10.),
            (FRAME, nose * 0.8, 114., 15.),
        ] {
            b.lathe(
                color,
                &[
                    Ring {
                        z: z * u,
                        r: radius,
                    },
                    Ring {
                        z: (z + height) * u,
                        r: radius,
                    },
                ],
                true,
            );
        }
        for z in [23., 78.] {
            b.box_at(
                BLUE,
                [0., 0., z * u],
                [nose * 2. + 18. * u, nose * 2. + 4. * u, 13. * u],
            );
            for s in [-1., 1.] {
                b.box_at(
                    METAL,
                    [s * nose, -nose - 3. * u, (z + 3.) * u],
                    [5. * u, 3. * u, 5. * u],
                );
            }
        }
    }

    fn bounds(&self, bottom: f64, highest: f64) -> Vec<[f64; 3]> {
        let Self {
            unit: u,
            x,
            base_y,
            half_stock: [sx, sy],
            plate_height,
            ..
        } = *self;
        let height = highest - bottom + (134. * u).max(plate_height + 5. * u);
        let mut bounds = Vec::with_capacity(8);
        for x in [-x - 27. * u, x + 27. * u] {
            for y in [-base_y, base_y] {
                for z in [-56. * u, height] {
                    bounds.push([x - (-sx), y - (-sy), z - (-bottom)]);
                }
            }
        }
        bounds
    }
}

/// Generic moving-gantry router for a fixed, centred XYZ setup with no margin,
/// offset, external geometry or fixture. The model's neutral translation is
/// [-width/2, -depth/2, -bottom].
pub fn router_mesh(
    [w, d, h]: [f64; 3],
    bottom: f64,
    top: f64,
    highest: f64,
    radius: f64,
) -> Result<Mesh, &'static str> {
    if ![w, d, h, bottom, top, highest, radius]
        .into_iter()
        .all(f64::is_finite)
        || w <= 0.
        || d <= 0.
        || h < 0.
        || top < bottom
        || radius < 0.
    {
        return Err(GEOMETRY);
    }
    let [sx, sy, sz] = [w / 2., d / 2., top - bottom];
    let unit = (sx.max(sy) * 0.006).clamp(0.5, 3.);
    let pad = (33. * unit).max(radius + 8. * unit);
    let x = sx + pad + 49. * unit;
    let y = sy + pad + 115. * unit;
    let beam = (sz + 27. * unit).max(highest - bottom - 35. * unit);
    let nose = (26. * unit).max(radius + 4. * unit);
    let back = nose + 48. * unit;
    let router = Router {
        unit,
        pad,
        x,
        base_y: y + (back - 64. * unit).max(0.),
        beam,
        nose,
        back,
        half_stock: [sx, sy],
        plate_height: (106. * unit).max(beam - sz + 42. * unit),
    };
    let mut builder = Builder::default();
    router.base(&mut builder)?;
    router.gantry(&mut builder);
    router.carriage(&mut builder);
    router.head(&mut builder);
    builder.finish(router.bounds(bottom, highest))
}

/// Revolve the already measured display profiles. The optional guide has no caps.
pub fn stack_mesh(parts: &[StackPart<'_>], guide: Option<&[Ring]>) -> Result<Mesh, &'static str> {
    let valid = |rings: &[Ring]| {
        !rings.is_empty()
            && rings
                .iter()
                .all(|ring| ring.z.is_finite() && ring.r.is_finite() && ring.r >= 0.)
    };
    if guide.is_some_and(|rings| !valid(rings)) || parts.iter().any(|part| !valid(part.rings)) {
        return Err(GEOMETRY);
    }
    let mut builder = Builder::default();
    if let Some(guide) = guide {
        builder.group("tool", "shankGuide");
        builder.lathe(RAIL, guide, false);
    }
    for part in parts {
        let color = match part.name {
            "cutter" => [0.25, 0.9, 0.72],
            "shank" => [0.7, 0.8, 0.89],
            "holder" => [0.29, 0.4, 0.52],
            "bearing" => [0.81, 0.65, 0.35],
            _ => RAIL,
        };
        builder.group("tool", part.name);
        builder.lathe(color, part.rings, true);
    }
    builder.finish(Vec::new())
}

/// Display profile of the ball cutter in the three-component XYZ assembly.
/// The machining envelopes remain the caller's responsibility.
pub fn ball_stack_mesh(
    diameter: f64,
    flute: f64,
    reach: f64,
    shank_radius: f64,
    holder_high: f64,
    holder_radius: f64,
) -> Result<Mesh, &'static str> {
    if !(diameter > 0.
        && flute > 0.
        && reach > flute
        && holder_high > reach
        && shank_radius > 0.
        && holder_radius > 0.)
        || ![
            diameter,
            flute,
            reach,
            shank_radius,
            holder_high,
            holder_radius,
        ]
        .into_iter()
        .all(f64::is_finite)
    {
        return Err(GEOMETRY);
    }
    let r = diameter / 2.;
    let mut cutter = Vec::with_capacity(18);
    cutter.push(Ring { z: 0., r: 0. });
    for step in 1..=16 {
        let z = r * (1. - (PI / 2. * f64::from(step) / 16.).cos());
        if z < flute - 1e-9 && z > cutter.last().unwrap().z {
            cutter.push(Ring {
                z,
                r: ball_radius(r, z),
            });
        }
    }
    cutter.push(Ring {
        z: flute,
        r: ball_radius(r, flute),
    });
    let shank = [
        Ring {
            z: flute,
            r: shank_radius,
        },
        Ring {
            z: reach,
            r: shank_radius,
        },
    ];
    let holder = [
        Ring {
            z: reach,
            r: holder_radius,
        },
        Ring {
            z: holder_high,
            r: holder_radius,
        },
    ];
    stack_mesh(
        &[
            StackPart {
                name: "cutter",
                rings: &cutter,
            },
            StackPart {
                name: "shank",
                rings: &shank,
            },
            StackPart {
                name: "holder",
                rings: &holder,
            },
        ],
        None,
    )
}

fn ball_radius(r: f64, z: f64) -> f64 {
    if z >= r {
        r
    } else {
        (2. * r * z - z * z).max(0.).sqrt()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generic_router_keeps_reference_groups_and_neutral_bounds() {
        let bottom = -14.53082010059234;
        let mesh = router_mesh([72., 72., -bottom], bottom, 0., 85., 14.).unwrap();
        let groups: Vec<_> = mesh
            .ranges
            .iter()
            .map(|r| (r.id, r.first, r.count))
            .collect();
        assert_eq!(
            groups,
            [
                ("fixtures", 0, 0),
                ("base", 0, 684),
                ("gantry", 684, 648),
                ("carriage", 1332, 108),
                ("head", 1440, 2172),
            ]
        );
        assert_eq!(mesh.vertices.len(), 3612 * 9);
        assert_eq!(
            &mesh.vertices[..9],
            &[-91.25, -119.5, -22.5, 0., 0., -1., 0.30, 0.39, 0.47]
        );
        assert_eq!(mesh.bounds.len(), 8);
        assert_eq!(mesh.bounds[0], [-56., -83.5, -28. + bottom]);
        assert_eq!(mesh.bounds[7], [128., 155.5, 176.]);
    }

    #[test]
    fn ball_assembly_keeps_capped_profiles_in_reference_order() {
        let mesh = ball_stack_mesh(4., 12., 40., 2., 75., 14.).unwrap();
        let parts: Vec<_> = mesh
            .ranges
            .iter()
            .map(|r| (r.id, r.part, r.first, r.count))
            .collect();
        assert_eq!(
            parts,
            [
                ("tool", "cutter", 0, 4080),
                ("tool", "shank", 4080, 480),
                ("tool", "holder", 4560, 480),
            ]
        );
        assert_eq!(mesh.vertices.len(), 5040 * 9);
        assert!(mesh.bounds.is_empty());
        assert_eq!(&mesh.vertices[0..3], &[0., 0., 0.]);
    }

    #[test]
    fn invalid_mesh_inputs_are_refused_before_tessellation() {
        assert!(router_mesh([72., f64::NAN, 14.], -14., 0., 85., 14.).is_err());
        assert!(stack_mesh(
            &[StackPart {
                name: "holder",
                rings: &[]
            }],
            None
        )
        .is_err());
    }
}
