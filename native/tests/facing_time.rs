//! F0 XYZ Faceamento, fe9df17. Only the verified single-path timing model.
#![cfg(feature = "facing-time")]

use oficina_parity::cam::{
    face_validation::{FaceRequest, FaceValue::*},
    facing_time::{estimate, Machine},
};
use oficina_parity::render::{
    face_preview::flat_face_view,
    path_preview::{Category, Motion},
};

fn profile() -> Machine {
    Machine {
        max_feed: 3000.,
        rapid_feed: 3000.,
        acceleration: 150.,
        junction_deviation: 0.02,
        axis_feed: [3000.; 3],
        axis_acceleration: [150.; 3],
    }
}

fn simple() -> [Motion; 3] {
    [
        Motion {
            start: [0., 0., 10.],
            end: [0., 0., 0.],
            category: Category::Entry,
        },
        Motion {
            start: [0., 0., 0.],
            end: [100., 0., 0.],
            category: Category::Cut,
        },
        Motion {
            start: [100., 0., 0.],
            end: [100., 0., 10.],
            category: Category::Travel,
        },
    ]
}

#[test]
fn stopped_linear_profile_includes_spindle_once_and_axis_limits() {
    // Independent constant-acceleration trapezoids from rest to rest, as in
    // benchmarks/machine-timing-benchmark.mjs. No blending at deviation zero.
    let machine = Machine {
        junction_deviation: 0.,
        axis_feed: [1200., 3000., 600.],
        axis_acceleration: [100., 150., 20.],
        ..profile()
    };
    let entry = 10. / 5. + 5. / 20.;
    let cut = 100. / 20. + 20. / 100.;
    let retract = 10. / 10. + 10. / 20.;
    let seconds = estimate(&simple(), &machine, 1800., 300.).unwrap();
    assert!((seconds - (3. + entry + cut + retract)).abs() < 1e-12);
    assert_eq!(estimate(&simple(), &machine, 1800., 300.), Ok(seconds));
}

#[test]
fn invalid_inputs_cannot_reuse_a_partial_plan() {
    let m = profile();
    let good = simple();
    let baseline = estimate(&good, &m, 1800., 300.).unwrap();
    let mut invalid = good;
    invalid[1].category = Category::Travel;
    assert!(estimate(&invalid, &m, 1800., 300.).is_err());
    invalid = good;
    invalid[2].start[0] += 1.;
    assert!(estimate(&invalid, &m, 1800., 300.).is_err());
    assert!(estimate(&good[..2], &m, 1800., 300.).is_err());
    assert!(estimate(&good, &m, f64::NAN, 300.).is_err());
    assert!(estimate(&good, &m, 1800., 0.).is_err());
    let mut bad_profile = m;
    bad_profile.axis_acceleration[2] = 0.;
    assert!(estimate(&good, &bad_profile, 1800., 300.).is_err());
    assert_eq!(estimate(&good, &m, 1800., 300.), Ok(baseline));
}

#[test]
fn complete_motion_stream_matches_worker_before_formatting() {
    // artifacts/131/face-command/reference/{classic,landscape,portrait}-{draft,edit}.json
    // Inputs: worker.request.p, model.size and context.machine. Independent
    // assertions: worker.reply.estimate.duration, start and end (Mach3).
    for (stage, diameter) in [("draft", 6.5), ("edit", 6.35)] {
        let (feed, plunge) = (1800., 300.);
        let parameters = [
            ("allowance", Number(0.0)),
            ("areaFaces", EmptyList),
            ("areaMode", Text("stock")),
            ("bottomMargin", Number(0.0)),
            ("depth", Number(1.0)),
            ("diameter", Number(diameter)),
            ("direction", Text("x")),
            ("faceAngle", Number(20.0)),
            ("faceExtension", Number(2.0)),
            ("faceExtraPasses", Number(1.0)),
            ("faceMarginX", Number(0.0)),
            ("faceMarginY", Number(0.0)),
            ("faceMultiPass", Bool(false)),
            ("facePattern", Text("zigzag")),
            ("faceSelectionMode", Text("curved")),
            ("faceZ", Number(0.0)),
            ("faceZRef", Text("stock-top")),
            ("feed", Number(feed)),
            ("flute", Number(15.0)),
            ("flutes", Number(2.0)),
            ("libraryToolId", Text("default-flat-4-15")),
            ("limitBottomOffset", Number(0.0)),
            ("limitBottomRef", Text("model-bottom")),
            ("limitTopOffset", Number(0.0)),
            ("limitTopRef", Text("stock-top")),
            ("marginX", Number(0.0)),
            ("marginY", Number(0.0)),
            ("meshMode", Text("adaptive")),
            ("meshTolerance", Number(0.1)),
            ("operation", Text("face")),
            ("originAxis", Text("x+")),
            ("originPoint", Number(0.0)),
            ("originRef", Text("stock")),
            ("originX", Number(0.0)),
            ("originY", Number(0.0)),
            ("originZ", Text("model-top")),
            ("originZValue", Number(0.0)),
            ("pathControl", Text("continuous")),
            ("plunge", Number(plunge)),
            ("reach", Number(40.0)),
            ("resolution", Number(0.5)),
            ("rpm", Number(15000.0)),
            ("safe", Number(10.0)),
            ("shankDiameter", Number(4.0)),
            ("step", Number(1.0)),
            ("taperAngle", Number(5.0)),
            ("tool", Text("flat")),
            ("top", Number(0.0)),
        ];
        let request = FaceRequest {
            mode: "xyz",
            single_mesh: true,
            fixture_count: 0,
            size: [72., 72., 14.53082010059234],
            parameters: &parameters,
        };
        let view = flat_face_view(&request).unwrap();
        let (moves, preview) = (view.moves, view.preview);
        let seconds = estimate(&moves, &profile(), feed, plunge).unwrap();
        for mode in ["classic", "landscape", "portrait"] {
            let (expected, start, end) = worker_estimate(mode, stage);
            assert_eq!(moves.first().unwrap().start, start);
            assert_eq!(moves.last().unwrap().end, end);
            assert_eq!(seconds.to_bits(), expected.to_bits(), "{mode} {stage}");
        }
        let clipped: Vec<_> = preview.segments.into_iter().map(|(_, part)| part).collect();
        assert!(estimate(&clipped, &profile(), feed, plunge).is_err());
    }
}

// Read only the fixed, pretty-printed F0 estimate packet. This test fixture
// reader intentionally fails on a format change. No inputs from the packet
// are passed to plan generation or timing.
fn worker_estimate(mode: &str, stage: &str) -> (f64, [f64; 3], [f64; 3]) {
    let file = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../artifacts/131/face-command/reference")
        .join(format!("{mode}-{stage}.json"));
    let json = std::fs::read_to_string(file).expect("missing F0 face-command reference");
    assert!(json.contains("\"sha\": \"fe9df17bdc9875d3366f924650b79fb10d4da0c5\""));
    let packet = json
        .split_once("\"worker\": {")
        .unwrap()
        .1
        .trim_start()
        .strip_prefix("\"reply\": {")
        .unwrap()
        .trim_start()
        .strip_prefix("\"estimate\": {")
        .unwrap()
        .split_once('}')
        .unwrap()
        .0;
    assert!(packet.contains("\"post\": \"mach3\""));
    assert!(packet.contains("\"timingModel\": \"acceleration-lookahead\""));
    let seconds = packet
        .split_once("\"duration\":")
        .unwrap()
        .1
        .split_once(',')
        .unwrap()
        .0;
    let point = |key: &str| {
        let values = packet.split_once(key).unwrap().1.split_once(']').unwrap().0;
        let mut xyz = values.split(',').map(|x| x.trim().parse::<f64>().unwrap());
        let point = std::array::from_fn(|_| xyz.next().unwrap());
        assert!(xyz.next().is_none());
        point
    };
    (
        seconds.trim().parse().unwrap(),
        point("\"start\": ["),
        point("\"end\": ["),
    )
}
