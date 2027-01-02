//! Private unit experiment for review 5. Include only in an archived test build.
//! No production admission path. Keep every computed coordinate inside this test.
use super::*;
use crate::machining;
use std::process::Command;

fn fixture(part: &str, name: &str) -> Value {
    let output = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["tests/parity/f5-pair-first.mjs", part, name])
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

fn observe(name: &str) -> Plan<()> {
    let input = fixture("request", name);
    require_refusal(&input);
    let p = &input["p"];
    let (origin, limits) = machining::setup(&input)?;
    let oz = origin.position[2];
    let o = Options::new(&input, &limits, oz)?;
    let pair = sources(&input, &o)?;
    assert_eq!(pair.len(), 2);
    assert!(!o.inside && !o.vertical);
    assert_eq!(o.offsets, vec![0.]);
    assert_eq!(o.finish, 1);
    let tab_sets = tabs::prepare(p, &o, &pair, &limits, &|| false)?;
    let (positions, unsupported) = tabs::report(&tab_sets, &input, &o, &pair)?;
    let top = num(&limits["stockTop"])?;
    let entry = ceil_z(if o.continuous { top } else { top + 0.002 }, oz);
    let mut paths = Paths::default();
    let compensation = o.radius + num(&p["allowance"])? + o.offsets[0];
    // Test observations only for two external profiles, one radial pass, no helix.
    for (index, source) in pair.iter().enumerate() {
        let radius = source.radius + (compensation + 0.004);
        let mut ring = circle(source.center, radius)?;
        if o.reverse {
            ring.reverse();
        }
        let metric = Metric::new(&ring);
        let mut step = 0.25_f64.min(o.radius / 4.);
        if p["profileTabs"] == true {
            step = step.min(num(&p["profileTabWidth"])? / 8.);
        }
        let row = samples(&metric, step, &tab_sets[index], oz, &|| false)?;
        let mut previous = entry;
        let mut at = 0.;
        for (layer, &target) in o.levels.iter().enumerate() {
            let depth = ceil_z(target, oz);
            let start = previous.max(row[0].floor);
            let drop = start - depth;
            assert!(drop > 0.);
            let (ramp, finish) = if o.partial {
                let (r, c, end) = partial(
                    &row,
                    at,
                    start,
                    depth,
                    o.slope,
                    BUDGET - paths.total,
                    &|| false,
                )?;
                at = end;
                (r, c)
            } else {
                let max_drop = metric.length * o.slope;
                let turns = if o.continuous {
                    (drop / max_drop.min(o.step) - 1e-9).ceil().max(1.)
                } else {
                    (drop / max_drop).ceil().max(1.)
                };
                assert!(
                    turns.is_finite()
                        && (turns + 1.) * row.len() as f64 <= (BUDGET - paths.total) as f64
                );
                if o.continuous {
                    paths
                        .ramps
                        .push(json!({"turns":turns as usize,"pitch":drop/turns}));
                }
                let slope = drop / (turns * metric.length);
                let mut ramp = Vec::new();
                for lap in 0..turns as usize {
                    for point in row.iter().skip(usize::from(lap > 0)) {
                        let distance = lap as f64 * metric.length + point.d;
                        ramp.push(point.pose(depth.max(point.floor).max(start - distance * slope)));
                    }
                }
                let finish = row.iter().map(|s| s.pose(depth.max(s.floor))).collect();
                (ramp, finish)
            };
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
    let mut report = json!({
        "silhouetteSide":p["silhouetteSide"],"silhouettes":targets,"originalContours":originals,"targetContours":targets,
        "targetCircles":circles,"targetCircle":null,"tabPositions":positions,"tabs":positions.len(),
        "unsupportedTabs":unsupported,"tabsBelowModelBase":false,"layers":o.levels.len(),"levels":o.levels,
        "radialPasses":o.offsets.len(),"radialOffsets":o.offsets,"width":o.width,"cutLoops":paths.cuts,"rampAngle":o.angle
    });
    if !positions.is_empty() {
        let stock_bottom = value(&limits, "spoilboardTop", num(&limits["bottom"])?);
        let height = num(&p["profileTabHeight"])?;
        report["tabsBelowModelBase"] =
            json!(stock_bottom + height <= -num(&input["model"]["size"][2])? + 1e-9);
    }
    if let Some(spindle) = o.spindle {
        report["spindle"] = json!(spindle);
    }
    if o.continuous {
        report["ramps"] = json!(paths.ramps);
        report["finishTurns"] = json!(o.finish);
    }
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
    let expected = fixture("reference", name);
    let mut count = 0;
    compare_fields(&observed, &expected, name, &mut count);
    let points = paths.rows.iter().map(Vec::len).sum::<usize>();
    println!(
        "{name} fields=12 f64={count} paths={} points={points} public=refused",
        paths.rows.len()
    );
    Ok(())
}

#[test]
fn first_multiple_experiment() -> Plan<()> {
    observe("multiple")
}

#[test]
fn conditional_pair_sequence() -> Plan<()> {
    for name in [
        "multiple",
        "single",
        "steep",
        "directed",
        "continuous",
        "tabs",
    ] {
        observe(name).map_err(|reason| format!("{name}: {reason}"))?;
    }
    Ok(())
}
