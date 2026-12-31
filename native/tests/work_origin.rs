//! fe9df17 tests/auto/core/{origin,zero-axes}.test.mjs, pure G54 assertions only.
//! CAM generation, NC, simulation, programs and screen projection are out of scope.
use oficina_parity::cam::work_origin::{resolve_origin, OriginError, Parameters};

const SIZE: [f64; 3] = [10., 20., 5.];

fn base() -> Parameters<'static> {
    Parameters {
        margin: Some(2.),
        top: Some(1.),
        ..Default::default()
    }
}

fn custom([x, y, z]: [f64; 3]) -> Parameters<'static> {
    Parameters {
        origin_ref: Some("custom"),
        origin_x: Some(x),
        origin_y: Some(y),
        origin_z: Some("custom"),
        origin_z_value: Some(z),
        ..base()
    }
}

// origin.test.mjs:5–8. Explicit coordinates keep the oracle independent
// of the implementation's margin and point interpolation arithmetic.
#[test]
fn defaults_and_all_72_presets() {
    let default = resolve_origin(SIZE, &base()).unwrap();
    assert_eq!(default.position, [0.; 3]);
    assert_eq!(default.xy_label, "Modelo · X mínimo / Y mínimo");
    assert_eq!(default.z_label, "Topo do modelo");
    assert_eq!(default.axis_x, "x+");
    let names = ["mínimo", "centro", "máximo"];
    for (reference, label, xs, ys) in [
        ("model", "Modelo", [0., 5., 10.], [0., 10., 20.]),
        ("stock", "Bloco", [-2., 5., 12.], [-2., 10., 22.]),
    ] {
        for point in 0..9 {
            let (i, j) = (point % 3, point / 3);
            for (mode, z, z_label) in [
                ("model-top", 0., "Topo do modelo"),
                ("stock-top", 1., "Topo do bloco"),
                ("bottom", -5., "Base do modelo STL"),
                ("stock-bottom", -8., "Base do bloco"),
            ] {
                let p = Parameters {
                    bottom_margin: Some(3.),
                    origin_ref: Some(reference),
                    origin_point: Some(point as f64),
                    origin_z: Some(mode),
                    ..base()
                };
                let o = resolve_origin(SIZE, &p).unwrap();
                assert_eq!(o.position, [xs[i], ys[j], z], "{p:?}");
                assert_eq!(o.z_label, z_label);
                assert_eq!(
                    o.xy_label,
                    format!("{label} · X {} / Y {}", names[i], names[j])
                );
            }
        }
    }
    let xyz = [-3.5, 7.2, 20.];
    let o = resolve_origin(SIZE, &custom(xyz)).unwrap();
    assert_eq!(o.position, xyz);
    assert_eq!(o.xy_label, "XY personalizado");
    assert_eq!(o.z_label, "Z personalizado");
}

// src/geometry/stock.js:2–4. A zero margin overrides the legacy value.
#[test]
fn independent_margins_and_legacy_fallback() {
    for (margin, margin_x, margin_y, expected) in [
        (None, None, None, [10., 20., -5.]),
        (Some(2.), Some(0.), None, [10., 22., -5.]),
        (Some(2.), None, Some(0.), [12., 20., -5.]),
        (Some(2.), Some(1.), Some(3.), [11., 23., -5.]),
    ] {
        let p = Parameters {
            margin,
            margin_x,
            margin_y,
            origin_ref: Some("stock"),
            origin_point: Some(8.),
            origin_z: Some("stock-bottom"),
            ..Default::default()
        };
        assert_eq!(resolve_origin(SIZE, &p).unwrap().position, expected);
    }
    let mut p = Parameters {
        origin_z: Some("bottom"),
        ..base()
    };
    assert_eq!(
        resolve_origin(SIZE, &p).unwrap().z_label,
        "Base do modelo/bloco"
    );
    p.bottom_margin = Some(3.);
    let model = resolve_origin(SIZE, &p).unwrap();
    p.origin_z = Some("stock-bottom");
    let stock = resolve_origin(SIZE, &p).unwrap();
    assert_eq!(model.position, [0., 0., -5.]);
    assert_eq!(stock.position, [0., 0., -8.]);
    let point = [1., 2., -4.];
    assert_eq!(stock.to_work(point)[2] - model.to_work(point)[2], 3.);
}

// zero-axes.test.mjs:7–9,17–19. demoFaces() has size [40,32,12].
#[test]
fn four_right_handed_bases_and_inverse() {
    let point = [12.3456, 7.8912, -3.4567];
    let offset = [0.1234, -0.2345, 0.3456];
    let [x, y, z]: [f64; 3] = std::array::from_fn(|i| point[i] - offset[i]);
    for (axis, y_axis, expected) in [
        ("x+", "Y+", [x, y, z]),
        ("y+", "X-", [y, -x, z]),
        ("x-", "Y-", [-x, -y, z]),
        ("y-", "X+", [-y, x, z]),
    ] {
        let p = Parameters {
            origin_axis: Some(axis),
            margin: Some(1.),
            ..custom(offset)
        };
        let o = resolve_origin([40., 32., 12.], &p).unwrap();
        assert_eq!(o.position, offset);
        assert_eq!(o.axis_x, axis);
        assert_eq!(
            o.axis_label,
            format!(
                "X+ → {} da peça / Y+ → {y_axis} da peça / Z+ para cima",
                axis.to_uppercase()
            )
        );
        assert_eq!(o.to_work(point), expected);
        for (v, original) in o.from_work(expected).into_iter().zip(point) {
            assert!((v - original).abs() < 1e-12, "{axis}: {v} vs {original}");
        }
        let [u, v, w] = o.axes;
        assert_eq!(w, [0., 0., 1.]);
        assert_eq!(
            [
                u[1] * v[2] - u[2] * v[1],
                u[2] * v[0] - u[0] * v[2],
                u[0] * v[1] - u[1] * v[0],
            ],
            w
        );
    }
}

// origin.test.mjs:9 and zero-axes.test.mjs:24, plus validation precedence
// and missing inputs from src/cam/engine.js:227–238.
#[test]
fn invalid_selection_then_coordinates_then_orientation() {
    use OriginError::{Axis, Coordinates, Selection};
    let rejects = |p, error| assert_eq!(resolve_origin(SIZE, &p), Err(error), "{p:?}");
    let mut p = base();
    p.origin_ref = Some("invalid");
    rejects(p, Selection);
    p = base();
    p.origin_z = Some("bad");
    rejects(p, Selection);
    for point in [-1., 9., 1.5, f64::NAN, f64::INFINITY] {
        p = base();
        p.origin_point = Some(point);
        rejects(p, Selection);
    }
    p = base();
    p.origin_ref = Some("custom");
    p.origin_y = Some(0.);
    for x in [None, Some(f64::NAN)] {
        p.origin_x = x;
        rejects(p, Coordinates);
    }
    p = base();
    p.origin_z = Some("custom");
    for z in [None, Some(f64::INFINITY)] {
        p.origin_z_value = z;
        rejects(p, Coordinates);
    }
    p = Parameters::default();
    p.origin_z = Some("stock-top");
    rejects(p, Coordinates);
    p = base();
    p.origin_axis = Some("flip-y");
    rejects(p, Axis);
    p.origin_ref = Some("custom");
    rejects(p, Coordinates);
    p.origin_point = Some(9.);
    rejects(p, Selection);
    assert_eq!(Selection.to_string(), "Seleção do ponto zero inválida.");
    assert_eq!(Axis.to_string(), "Orientação dos eixos do zero inválida.");
    assert_eq!(
        Coordinates.to_string(),
        "Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm."
    );
}

#[test]
fn each_resolved_coordinate_includes_both_endpoints() {
    for axis in 0..3 {
        for bound in [-100_000_f64, 100_000.] {
            let mut xyz = [0.; 3];
            xyz[axis] = bound;
            assert_eq!(resolve_origin(SIZE, &custom(xyz)).unwrap().position, xyz);
            // The adjacent representable value away from zero, on either side.
            xyz[axis] = f64::from_bits(bound.to_bits() + 1);
            assert_eq!(
                resolve_origin(SIZE, &custom(xyz)),
                Err(OriginError::Coordinates)
            );
        }
    }
    let mut p = Parameters {
        origin_z: Some("stock-bottom"),
        bottom_margin: Some(99_995.),
        ..base()
    };
    assert_eq!(resolve_origin(SIZE, &p).unwrap().position[2], -100_000.);
    p.bottom_margin = Some(99_996.);
    assert_eq!(resolve_origin(SIZE, &p), Err(OriginError::Coordinates));
}
