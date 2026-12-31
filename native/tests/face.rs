//! Independent Rust assertions from fe9df17. Exact source IDs, projections and
//! outstanding assertions: docs/migracao-rust/inventario/fe9df17/TESTES-FACE.md.
//! Run with cargo test --locked --offline --manifest-path native/Cargo.toml --test face.

use face::{generate_flat_stock_face, resolve_face_passes, ExtraPasses, FlatStockFace};
use face_validation::{validate_resolved_face, FaceRequest, FaceValidationError, FaceValue};
use oficina_parity::cam::{face, face_validation};
use FaceValue::{Bool as B, EmptyList, Number as N, Text as T};

type Field = (&'static str, FaceValue<'static>);

#[derive(Clone, Copy)]
struct Fixture {
    size: [f64; 3],
    fields: [Field; 48],
}

impl Fixture {
    fn with(mut self, values: &[Field]) -> Self {
        for &(key, value) in values {
            self.fields.iter_mut().find(|f| f.0 == key).unwrap().1 = value;
        }
        self
    }
    fn resolve(&self) -> Result<FlatStockFace, FaceValidationError> {
        validate_resolved_face(&FaceRequest {
            mode: "xyz",
            single_mesh: true,
            fixture_count: 0,
            size: self.size,
            parameters: &self.fields,
        })
    }
    fn generate(&self) -> face::FaceSweep {
        generate_flat_stock_face(&self.resolve().unwrap()).unwrap()
    }
    fn rejection(&self) -> &'static str {
        match self.resolve() {
            Err(FaceValidationError::Rejected(why)) => why,
            other => {
                panic!("expected a JS rejection, not a scope refusal or acceptance: {other:?}")
            }
        }
    }
}

// tests/auto/2d/face.test.mjs:5 projected onto the captured 48-key request.
// Symmetric margin:2 expands to X and Y. generate() resets faceZ:-2.5 and
// allowance:.2 to zero upstream. Additional required fields come from COMANDO-F0.
fn skim() -> Fixture {
    Fixture {
        size: [20.0, 12.0, 8.0],
        fields: [
            ("operation", T("face")),
            ("tool", T("flat")),
            ("areaMode", T("stock")),
            ("areaFaces", EmptyList),
            ("diameter", N(6.0)),
            ("step", N(3.5)),
            ("resolution", N(0.4)),
            ("feed", N(800.0)),
            ("plunge", N(120.0)),
            ("rpm", N(12000.0)),
            ("safe", N(10.0)),
            ("depth", N(1.0)),
            ("flute", N(5.0)),
            ("allowance", N(0.0)),
            ("marginX", N(2.0)),
            ("marginY", N(2.0)),
            ("bottomMargin", N(0.0)),
            ("top", N(2.5)),
            ("direction", T("x")),
            ("faceZ", N(0.0)),
            ("faceZRef", T("stock-top")),
            ("faceExtension", N(2.0)),
            ("facePattern", T("zigzag")),
            ("originRef", T("stock")),
            ("originPoint", N(4.0)),
            ("originZ", T("stock-top")),
            ("originX", N(0.0)),
            ("originY", N(0.0)),
            ("originAxis", T("x+")),
            ("originZValue", N(0.0)),
            ("limitTopRef", T("stock-top")),
            ("limitTopOffset", N(0.0)),
            ("limitBottomRef", T("model-bottom")),
            ("limitBottomOffset", N(0.0)),
            ("meshMode", T("adaptive")),
            ("meshTolerance", N(0.1)),
            ("faceMarginX", N(0.0)),
            ("faceMarginY", N(0.0)),
            ("faceMultiPass", B(false)),
            ("faceExtraPasses", N(1.0)),
            ("faceSelectionMode", T("curved")),
            ("faceAngle", N(20.0)),
            ("flutes", N(2.0)),
            ("pathControl", T("continuous")),
            ("reach", N(40.0)),
            ("shankDiameter", N(4.0)),
            ("taperAngle", N(5.0)),
            ("libraryToolId", T("default-flat-4-15")),
        ],
    }
}

// tests/auto/2d/face-passes.test.mjs:7–9. The resolved allowance is also 0
// for the original .4. This stage uses dimensions, never STL triangle topology.
fn passes() -> Fixture {
    skim().with(&[
        ("diameter", N(4.0)),
        ("step", N(2.0)),
        ("resolution", N(0.5)),
        ("feed", N(1800.0)),
        ("plunge", N(300.0)),
        ("rpm", N(15000.0)),
        ("depth", N(0.5)),
        ("flute", N(2.0)),
        ("marginX", N(1.0)),
        ("top", N(1.5)),
    ])
}

fn close(actual: f64, expected: f64) {
    assert!((actual - expected).abs() < 1e-8, "{actual} != {expected}");
}

// ARQ-36787B1264B7 :: tests/auto/2d/face.test.mjs:6–11
#[test]
fn face_stock_top_coverage() {
    for mesh in ["fixed", "adaptive"] {
        for direction in ["x", "y"] {
            for pattern in ["zigzag", "oneway"] {
                let result = skim()
                    .with(&[
                        ("meshMode", T(mesh)),
                        ("direction", T(direction)),
                        ("facePattern", T(pattern)),
                    ])
                    .generate();
                let along = usize::from(direction != "x");
                let cross = 1 - along;
                assert_eq!(result.passes.target, 2.5);
                assert_eq!(result.passes.levels.len(), 1);
                assert_eq!(result.cut_passes, result.lanes);
                assert_eq!(result.offset, 0.0);
                assert_eq!(
                    result.paths.len(),
                    if pattern == "zigzag" {
                        1
                    } else {
                        result.cut_passes
                    }
                );
                for row in &result.paths {
                    assert!(row.iter().all(|p| p[2] == 2.5));
                    for i in (0..row.len()).step_by(2) {
                        let (a, b) = (row[i], row[i + 1]);
                        assert_eq!(a[cross], b[cross]);
                        assert!(a[along].min(b[along]) <= -2.0 - 6.0 / 2.0 - 2.0);
                        assert!(
                            a[along].max(b[along]) >= [20.0, 12.0][along] + 2.0 + 6.0 / 2.0 + 2.0
                        );
                        if i > 0 {
                            assert_eq!(
                                row[i - 1][along],
                                a[along],
                                "zigzag connects outside block"
                            );
                            assert!((a[cross] - row[i - 1][cross]).abs() <= 3.5 + 1e-9);
                        }
                    }
                }
            }
        }
    }
}

// ARQ-36787B1264B7 :: tests/auto/2d/face.test.mjs:15. Ball cutter pending.
#[test]
fn face_rejections() {
    for change in [
        ("faceExtension", N(-1.0)),
        ("faceExtension", N(f64::NAN)),
        ("facePattern", T("invalid")),
        ("safe", N(2.5)),
    ] {
        skim().with(&[change]).rejection();
    }
}

// ARQ-36787B1264B7 :: tests/auto/2d/face.test.mjs:23–25
#[test]
fn face_g54_rounding() {
    for top in [0.0, 2.5, 5.0] {
        for z in [0.0, 0.4567, -3.1234] {
            for enabled in [false, true] {
                let input = if enabled {
                    skim()
                        .with(&[
                            ("top", N(top)),
                            ("originRef", T("custom")),
                            ("originZ", T("custom")),
                            ("originZValue", N(z)),
                        ])
                        .resolve()
                        .unwrap()
                } else {
                    // engine.js:243 supplies -size[2] in the absence of limit fields.
                    FlatStockFace {
                        top,
                        origin_z: z,
                        bottom_limit: -8.0,
                        ..skim().resolve().unwrap()
                    }
                };
                let result = generate_flat_stock_face(&input).unwrap();
                let lift = result.passes.target - top;
                assert_eq!(
                    resolve_face_passes(&input).unwrap().top,
                    result.passes.target
                );
                assert!(lift >= -1e-12 && lift < 0.001);
                assert_eq!(result.passes.rounding_lift, lift.max(0.0));
            }
        }
    }
}

// ARQ-36787B1264B7 :: tests/auto/2d/face.test.mjs:31–33
#[test]
fn face_height_bounds() {
    let err = skim().with(&[("limitTopOffset", N(-0.1))]).rejection();
    assert!(err.contains("limite superior não pode ficar abaixo"));
    let band = skim().with(&[("limitBottomRef", T("stock-top"))]);
    let err = band.with(&[("limitBottomOffset", N(0.1))]).rejection();
    assert!(err
        .split_once("limite inferior")
        .unwrap()
        .1
        .contains("acima"));
    let zero_band = band.generate();
    assert_eq!(zero_band.passes.target, 2.5);
    assert_eq!(zero_band.passes.levels.len(), 1);
}

// ARQ-7DFDE8BF80DF :: tests/auto/2d/face-passes.test.mjs:15–26
#[test]
fn passes_external_margins() {
    for direction in ["x", "y"] {
        for axis in ["x+", "x-", "y+", "y-"] {
            for pattern in ["zigzag", "oneway"] {
                let setup = passes().with(&[
                    ("direction", T(direction)),
                    ("originAxis", T(axis)),
                    ("facePattern", T(pattern)),
                ]);
                let input = setup
                    .with(&[
                        ("faceMarginX", N(3.0)),
                        ("faceMarginY", N(0.75)),
                        ("faceMultiPass", B(true)),
                        ("faceExtraPasses", N(3.0)),
                    ])
                    .resolve()
                    .unwrap();
                let result = generate_flat_stock_face(&input).unwrap();
                let plain = setup.resolve().unwrap();
                assert_eq!(input.origin_z, plain.origin_z);
                assert_eq!(input.origin_axis_x, plain.origin_axis_x);
                assert_eq!(input.size_xy, [20.0, 12.0]);
                let mut levels: Vec<_> = result
                    .paths
                    .iter()
                    .flatten()
                    .map(|p| format!("{:.6}", p[2]).parse::<f64>().unwrap())
                    .collect();
                levels.sort_by(|a, b| b.total_cmp(a));
                levels.dedup();
                assert_eq!(levels, [1.5, 1.0, 0.5, 0.0]);
                assert_eq!(result.passes.levels.len(), 4);
                assert_eq!(result.passes.extra_passes, 3);
                close(result.passes.removed, 1.5);
                let along_x = (direction == "x") != matches!(axis, "y+" | "y-");
                let along = usize::from(!along_x);
                let cross = 1 - along;
                let margin = [4.0, 2.75];
                let bounds = |i: usize| {
                    result
                        .paths
                        .iter()
                        .flatten()
                        .fold((f64::INFINITY, f64::NEG_INFINITY), |(lo, hi), p| {
                            (lo.min(p[i]), hi.max(p[i]))
                        })
                };
                close(bounds(along).0, -margin[along] - 4.0 / 2.0 - 2.0 - 0.002);
                close(
                    bounds(along).1,
                    [20.0, 12.0][along] + margin[along] + 4.0 / 2.0 + 2.0 + 0.002,
                );
                close(bounds(cross).0, -margin[cross]);
                close(bounds(cross).1, [20.0, 12.0][cross] + margin[cross]);
                assert_eq!(result.cut_passes, result.lanes * 4);
            }
        }
    }
}

// ARQ-7DFDE8BF80DF :: tests/auto/2d/face-passes.test.mjs:38–42. null pending.
#[test]
fn passes_disabled() {
    let legacy = passes().generate();
    for invalid in [f64::NAN, -10.0, 0.0, f64::INFINITY, 1e12] {
        let disabled = passes()
            .with(&[
                ("faceMultiPass", B(false)),
                ("faceExtraPasses", N(invalid)),
                ("depth", N(invalid)),
                ("faceMarginX", N(0.0)),
                ("faceMarginY", N(0.0)),
            ])
            .generate();
        assert_eq!(disabled.paths, legacy.paths);
        assert_eq!(disabled.passes.target, 1.5);
        assert_eq!(disabled.passes.levels.len(), 1);
    }
}

// ARQ-7DFDE8BF80DF :: tests/auto/2d/face-passes.test.mjs:46–51
#[test]
fn passes_quantization() {
    for z in [0.45678, -3.1234, 20.00049] {
        for depth in [0.3333, 0.9999, 1.00001] {
            let input = passes()
                .with(&[
                    ("originRef", T("custom")),
                    ("originX", N(0.1234)),
                    ("originY", N(-0.1234)),
                    ("originZ", T("custom")),
                    ("originZValue", N(z)),
                    ("depth", N(depth)),
                    ("flute", N(depth)),
                    ("faceMultiPass", B(true)),
                    ("faceExtraPasses", N(4.0)),
                ])
                .resolve()
                .unwrap();
            let r = generate_flat_stock_face(&input).unwrap();
            let levels = &r.passes.levels;
            assert_eq!(levels.len(), 5);
            assert!(levels[0] >= 1.5 - 1e-10 && levels[0] < 1.5 + 0.001);
            for pair in levels.windows(2) {
                let delta = pair[0] - pair[1];
                assert!(
                    delta > 0.0
                        && delta <= depth + 1e-10
                        && delta <= input.extra.unwrap().flute + 1e-10
                );
                let work_z = pair[1] - input.origin_z;
                close(work_z, format!("{work_z:.3}").parse().unwrap());
            }
            assert_eq!(r.passes.target, *levels.last().unwrap());
            assert!(r.passes.target >= -8.0);
        }
    }
}

// ARQ-7DFDE8BF80DF :: tests/auto/2d/face-passes.test.mjs:54. First four nulls pending.
#[test]
fn passes_rejections() {
    let extra = ("faceMultiPass", B(true));
    for changes in [
        vec![("faceMarginX", N(-1.0))],
        vec![("faceMarginY", N(f64::NAN))],
        vec![("faceMarginX", N(10001.0))],
        vec![("faceMultiPass", T("true"))],
        vec![extra, ("faceExtraPasses", N(0.0))],
        vec![extra, ("faceExtraPasses", N(1.5))],
        vec![extra, ("faceExtraPasses", N(f64::NAN))],
        vec![extra, ("depth", N(0.0))],
        vec![extra, ("depth", N(0.0009))],
        vec![extra, ("depth", N(3.0))],
        vec![extra, ("faceExtraPasses", N(20.0))],
        vec![extra, ("faceExtraPasses", N(100001.0))],
    ] {
        passes().with(&changes).rejection();
    }
}

// ARQ-7DFDE8BF80DF :: tests/auto/2d/face-passes.test.mjs:55–56
#[test]
fn passes_bottom_and_budget() {
    let err = passes()
        .with(&[
            ("faceMultiPass", B(true)),
            ("faceExtraPasses", N(2.0)),
            ("limitBottomRef", T("stock-top")),
            ("limitBottomOffset", N(-0.5)),
        ])
        .rejection();
    assert!(err.contains("ultrapassam o limite inferior"));
    let mut tall = passes();
    tall.size = [20.0, 12.0, 2000.0];
    let input = FlatStockFace {
        extra: Some(ExtraPasses {
            count: 90000.0,
            depth: 0.001,
            flute: 2.0,
        }),
        ..tall.resolve().unwrap()
    };
    assert!(resolve_face_passes(&input)
        .unwrap_err()
        .contains("350 mil pontos"));
}

// ARQ-52058F739A06 :: tests/auto/core/heights.test.mjs:7–11,46,84–88,97
#[test]
fn heights_face_limits() {
    let mut base = skim().with(&[
        ("diameter", N(1.0)),
        ("step", N(0.5)),
        ("resolution", N(0.2)),
        ("safe", N(8.0)),
        ("flute", N(20.0)),
        ("marginX", N(0.0)),
        ("marginY", N(0.0)),
        ("top", N(1.5)),
        ("originRef", T("model")),
        ("originPoint", N(0.0)),
        ("originZ", T("model-top")),
        ("faceExtension", N(1.0)),
        ("meshMode", T("fixed")),
    ]);
    base.size = [12.0, 12.0, 6.0];
    let custom = base.with(&[
        ("originZ", T("custom")),
        ("originZValue", N(3.45678)),
        ("originRef", T("custom")),
        ("originX", N(1.23456)),
        ("originY", N(-2.34567)),
        ("limitTopRef", T("stock-top")),
        ("limitTopOffset", N(0.0)),
        ("limitBottomRef", T("custom")),
        ("limitBottomOffset", N(-7.65432)),
    ]);
    let face = custom.generate();
    assert!(face.passes.target >= 1.5 && face.passes.target < 1.5 + 0.001);
    assert!(
        face.paths.iter().all(|row| row[0][2] >= 1.5),
        "face never enters the block"
    );
    let positive = base
        .with(&[
            ("facePattern", T("oneway")),
            ("limitBottomRef", T("model-top")),
            ("limitBottomOffset", N(0.5)),
        ])
        .generate();
    close(positive.passes.target, 1.5);
    base.with(&[
        ("limitTopRef", T("model-top")),
        ("limitTopOffset", N(-1.0)),
        ("limitBottomRef", T("model-top")),
        ("limitBottomOffset", N(-5.0)),
    ])
    .rejection();
}

// ARQ-BA78A0A62DCD :: tests/auto/core/tolerance-operations.test.mjs:12–13,82–96,119,135,196
#[test]
fn tolerance_face_modes() {
    let mut base = skim().with(&[
        ("diameter", N(2.0)),
        ("flute", N(20.0)),
        ("step", N(1.4)),
        ("resolution", N(1.0)),
        ("feed", N(900.0)),
        ("plunge", N(180.0)),
        ("depth", N(2.0)),
        ("marginX", N(0.0)),
        ("marginY", N(0.0)),
        ("top", N(1.0)),
        ("originRef", T("custom")),
        ("originX", N(0.1234)),
        ("originY", N(-0.4321)),
        ("originPoint", N(0.0)),
        ("originZ", T("custom")),
        ("originZValue", N(0.3456)),
        ("originAxis", T("y+")),
        ("meshMode", T("fixed")),
    ]);
    base.size = [32.0, 20.0, 8.0];
    // The implicit legacy mesh mode is outside the explicit 48-field schema.
    // Use the unmodified straight sweep for the comparisons it can represent.
    let fixed = base.generate();
    let tight = base.with(&[("meshTolerance", N(0.00001))]).generate();
    assert_eq!(
        tight.paths, fixed.paths,
        "turn tolerance cannot change fixed-mode cutting passes"
    );
    assert!(fixed
        .paths
        .iter()
        .flatten()
        .all(|p| p[2] >= 1.0 && p[2] <= 1.0 + 0.0011));
    let error = base
        .with(&[("meshMode", T("invalid"))])
        .rejection()
        .to_lowercase();
    assert!(error.contains("resolu") || error.contains("modo"));
    assert!(base
        .with(&[("meshMode", T("adaptive")), ("meshTolerance", N(0.0))])
        .rejection()
        .to_lowercase()
        .contains("tolerância"));
    let adaptive = base
        .with(&[("meshMode", T("adaptive")), ("meshTolerance", N(0.08))])
        .generate();
    assert_eq!(
        adaptive.paths, fixed.paths,
        "unrestricted straight facing is already exact and must not gain decorative subdivision"
    );
}
