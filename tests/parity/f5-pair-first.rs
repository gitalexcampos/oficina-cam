//! Private unit experiment for review 5. Include only in an archived test build.
//! No production admission path. Keep every computed coordinate inside this test.
use super::*;
use crate::machining;
use std::process::Command;

fn fixture(part: &str) -> Value {
    let output = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["tests/parity/f5-pair-first.mjs", part])
        .output()
        .expect("node");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    serde_json::from_slice(&output.stdout).expect("reference data")
}

fn require_refusal(input: &Value) {
    match machining::compare(input.clone(), || false) {
        Err(message) => assert_eq!(message, UNSUPPORTED),
        Ok(_) => panic!("public planner admitted the pair"),
    }
}

// Traverse the JS projection in order. The first differing leaf terminates the test.
fn compare_fields(value: &Value, reference: &Value, field: &str, count: &mut usize) {
    if let Some(bits) = reference
        .as_str()
        .and_then(|s| s.strip_prefix("@binary64:"))
    {
        let n = value
            .as_f64()
            .unwrap_or_else(|| panic!("{field}: missing number"));
        assert!(n.is_finite(), "{field}: nonfinite");
        let expected = u64::from_str_radix(bits, 16).unwrap();
        if n.to_bits() != expected {
            panic!(
                "{field}: Rust {n:?} {:016x}, JS {:?} {bits}",
                n.to_bits(),
                f64::from_bits(expected)
            );
        }
        *count += 1;
        return;
    }
    match (value, reference) {
        (Value::Array(a), Value::Array(b)) => {
            assert_eq!(a.len(), b.len(), "{field}: array length");
            for (i, (item, want)) in a.iter().zip(b).enumerate() {
                compare_fields(item, want, &format!("{field}[{i}]"), count);
            }
        }
        (Value::Object(a), Value::Object(b)) => {
            for (key, want) in b {
                let actual = a
                    .get(key)
                    .unwrap_or_else(|| panic!("{field}.{key}: missing field"));
                compare_fields(actual, want, &format!("{field}.{key}"), count);
            }
            if let Some(extra) = a.keys().find(|key| !b.contains_key(*key)) {
                panic!("{field}.{extra}: unexpected field");
            }
        }
        (Value::Null, Value::Null) => (),
        (Value::Bool(a), Value::Bool(b)) => assert_eq!(a, b, "{field}"),
        (Value::String(a), Value::String(b)) => assert_eq!(a, b, "{field}"),
        _ => panic!("{field}: different value types"),
    }
}

#[test]
fn first_multiple_experiment() -> Plan<()> {
    let input = fixture("request");
    require_refusal(&input);
    let p = &input["p"];
    assert_eq!(p["profilePassMode"], "multiple");
    let (origin, limits) = machining::setup(&input)?;
    let oz = origin.position[2];
    let o = Options::new(&input, &limits, oz)?;
    let pair = sources(&input, &o)?;
    assert_eq!(pair.len(), 2);
    assert!(!o.inside && !o.vertical && !o.partial && !o.continuous && !o.reverse);
    assert_eq!(o.offsets, vec![0.]);
    assert_eq!(o.finish, 1);
    assert!(p.get("profileTabs").is_none());
    let tab_sets = tabs::prepare(p, &o, &pair, &limits, &|| false)?;
    let (positions, unsupported) = tabs::report(&tab_sets, &input, &o, &pair)?;
    assert!(positions.is_empty() && unsupported == 0);
    let entry = ceil_z(num(&limits["stockTop"])? + 0.002, oz);
    let mut paths = Paths::default();
    let compensation = o.radius + num(&p["allowance"])? + o.offsets[0];
    // This fixture has a single radial pass and a single ramp turn per layer.
    // Reconstruct only those observations from the existing private primitives.
    for (index, source) in pair.iter().enumerate() {
        let radius = source.radius + (compensation + 0.004);
        let ring = circle(source.center, radius)?;
        let metric = Metric::new(&ring);
        let step = 0.25_f64.min(o.radius / 4.);
        let row = samples(&metric, step, &tab_sets[index], oz, &|| false)?;
        let mut previous = entry;
        for (layer, &target) in o.levels.iter().enumerate() {
            let depth = ceil_z(target, oz);
            let start = previous.max(row[0].floor);
            let drop = start - depth;
            assert!(drop > 0. && drop <= metric.length * o.slope);
            assert!(paths.total + 2 * row.len() <= BUDGET);
            let pitch = drop / metric.length;
            let ramp = row
                .iter()
                .map(|s| s.pose(depth.max(s.floor).max(start - s.d * pitch)))
                .collect();
            let finish = row.iter().map(|s| s.pose(depth.max(s.floor))).collect();
            paths.append(p, &origin, &o, ramp, vec![], true, layer > 0)?;
            paths.append(p, &origin, &o, finish, vec![], false, true)?;
            previous = depth;
        }
    }
    let originals = pair.iter().map(|s| &s.original).collect::<Vec<_>>();
    let targets = pair.iter().map(|s| &s.target).collect::<Vec<_>>();
    let circles = pair
        .iter()
        .map(|s| json!({"center":s.center,"radius":s.radius}))
        .collect::<Vec<_>>();
    let report = json!({
        "silhouetteSide":p["silhouetteSide"],"silhouettes":targets,"originalContours":originals,"targetContours":targets,
        "targetCircles":circles,"targetCircle":null,"tabPositions":positions,"tabs":positions.len(),
        "unsupportedTabs":unsupported,"tabsBelowModelBase":false,"layers":o.levels.len(),"levels":o.levels,
        "radialPasses":o.offsets.len(),"radialOffsets":o.offsets,"width":o.width,"cutLoops":paths.cuts,"rampAngle":o.angle
    });
    let mesh = json!({
        "mode":"adaptive","tolerance":o.tolerance,"method":"external-silhouette-contours",
        "projectedPoints":0,"subdivisions":0,"simplifiedPoints":0,"refinedContours":0,"unrefinedContours":0,
        "minSegmentLength":0,"maxSegmentLength":0,"testedChordError":0,"geometry":{"kind":"closed-profiles","profiles":pair.len()}
    });
    let observed = json!({
        "paths":paths.rows,"pathFeeds":paths.feeds,"pathRampEnds":paths.ends,"pathContinuations":paths.continuations,
        "pathEntryHeights":paths.entry,"pathRetractHeights":paths.retract,"pathArcs":paths.arcs,
        "profile2d":report,"mesh":mesh,"limits":limits,"origin":machining::origin_json(&origin),"modelSize":input["model"]["size"]
    });
    super::super::check_reach(p, &observed, &|| false)?;
    require_refusal(&input);
    let expected = fixture("reference");
    let mut count = 0;
    compare_fields(&observed, &expected, "multiple", &mut count);
    assert_eq!(count, 5596);
    let points = paths.rows.iter().map(Vec::len).sum::<usize>();
    println!(
        "multiple fields=12 f64={count} paths={} points={points} public=refused",
        paths.rows.len()
    );
    Ok(())
}
