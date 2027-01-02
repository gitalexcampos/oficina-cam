//! The same requests in both planners, and directed negatives over proven
//! motions. Every refusal names its cause. No test reaches a program file.
use super::super::{circle as ring, draft, generate, sources, visits};
use super::super::{tabs, TAB_WORK as TAB_WORK_OF_THE_PLANNER};
use super::super::{Metric, Options, Plan, UNSUPPORTED};
use super::*;
use crate::machining::setup;
use serde_json::json;
use std::io::Write;
use std::process::{Command, Stdio};

/// Close pairs with the reference motion, except over the tabs.
const PAIRS: [&str; 6] = [
    "multiple",
    "single",
    "steep",
    "directed",
    "continuous",
    "tabs",
];
/// The reference motion of these pairs breaks the margin to the neighbor.
const CLOSE: [&str; 4] = ["boundary", "diagonal-above", "oblique-above", "y-axis"];

/// Height over the tabs of the pair `tabs`, 0.8 mm and 2 um above the bottom.
const SHELF: f64 = -2.198;

/// Results of the frozen planner, in the order of the requests.
const GENERATE: &str = r#"
    import {readFileSync} from 'node:fs';
    import {generate} from './src/cam/engine.js';
    import {cases} from './tests/parity/f5/profile-extra.mjs';
    const fields=['modelSize','limits','origin','mesh','profile2d'];
    const keep=([key])=>key.startsWith('path')||fields.includes(key);
    const all=cases();
    const rows=JSON.parse(readFileSync(0,'utf8')).map(row=>{
     if(typeof row==='string')return all.find(c=>c.id==='profile-extra-'+row);
     try{
      const result=generate(structuredClone(row.model),{...row.p},undefined,row.job);
      return {input:row,expected:Object.fromEntries(Object.entries(result).filter(keep))};
     }catch(e){
      return {input:row,error:e.message};
     }
    });
    process.stdout.write(JSON.stringify(rows));
"#;

struct Case {
    input: Value,
    /// Result of the frozen planner. Null when it refuses the request.
    js: Value,
    /// The motion under proof.
    paths: Paths,
    /// The motion is another tip over the one of the reference.
    tip: bool,
}

/// One process for a list of names of `profile-extra.mjs` or of requests.
fn reference(rows: Value) -> Vec<Case> {
    let mut child = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", GENERATE])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let text = serde_json::to_vec(&rows).unwrap();
    child.stdin.take().unwrap().write_all(&text).unwrap();
    let out = child.wait_with_output().unwrap();
    assert!(out.status.success());
    let rows: Vec<Value> = serde_json::from_slice(&out.stdout).unwrap();
    let build = |row: &Value| Case {
        input: row["input"].clone(),
        js: row["expected"].clone(),
        paths: read(&row["expected"]),
        tip: false,
    };
    rows.iter().map(build).collect()
}

fn load(names: &[&str]) -> Vec<Case> {
    reference(json!(names))
}

/// The pair with the motion that the planner returns.
fn released(name: &str) -> Case {
    let mut case = load(&[name]).remove(0);
    case.paths = read(&planned(&case.input).unwrap());
    case.tip = CLOSE.contains(&name);
    case
}

fn read(result: &Value) -> Paths {
    if result.is_null() {
        return Paths::default();
    }
    let list = |key: &str| serde_json::from_value::<Vec<f64>>(result[key].clone()).unwrap();
    let rows: Vec<Vec<Pose>> = serde_json::from_value(result["paths"].clone()).unwrap();
    let marks = &result["pathContinuations"];
    Paths {
        feeds: list("pathFeeds"),
        ends: list("pathRampEnds").iter().map(|&v| v as usize).collect(),
        continuations: (0..rows.len()).map(|i| marks[i] == true).collect(),
        entry: list("pathEntryHeights"),
        retract: list("pathRetractHeights"),
        arcs: serde_json::from_value(result["pathArcs"].clone()).unwrap(),
        rows,
        ..Paths::default()
    }
}

/// The whole planner, from the request to the returned result.
fn planned(input: &Value) -> Plan<Value> {
    let (origin, limits) = setup(input).unwrap();
    generate(input, &origin, &limits, &|| false)
}

/// The public entry, with every check before and after the planner.
fn public(input: &Value) -> Plan<Value> {
    crate::machining::compare(input.clone(), || false)
}

/// Equal values. JavaScript writes 1 for the number that Rust writes as 1.0.
fn alike(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Number(a), Value::Number(b)) => a.as_f64() == b.as_f64(),
        (Value::Array(a), Value::Array(b)) => {
            a.len() == b.len() && a.iter().zip(b).all(|(a, b)| alike(a, b))
        }
        (Value::Object(a), Value::Object(b)) => {
            let same = |(key, v): (&String, &Value)| b.get(key).is_some_and(|w| alike(v, w));
            a.len() == b.len() && a.iter().all(same)
        }
        _ => a == b,
    }
}

/// Fields of the public result which differ from the reference.
fn changes(result: &Value, js: &Value) -> Vec<String> {
    let (result, js) = (result.as_object().unwrap(), js.as_object().unwrap());
    let missing = js.keys().filter(|key| !result.contains_key(*key));
    let other = |(key, v): &(&String, &Value)| !js.get(*key).is_some_and(|w| alike(v, w));
    let mut out: Vec<_> = result.iter().filter(other).map(|(key, _)| key).collect();
    out.extend(missing);
    out.sort();
    out.into_iter().cloned().collect()
}

fn with(input: &Value, patch: Value) -> Value {
    let mut out = input.clone();
    for (key, v) in patch.as_object().unwrap() {
        out["p"][key] = v.clone();
    }
    out
}

/// Another nominal circle in the drawing of a pair.
fn circle(input: &mut Value, i: usize, center: Point, radius: f64) {
    let circle = &mut input["model"]["dxf"]["segments"][4 + i];
    circle["c"] = json!(center);
    circle["r"] = json!(radius);
    for end in ["a", "b"] {
        circle[end] = json!([center[0] + radius, center[1]]);
    }
}

fn place(input: &Value, circles: [(Point, f64); 2], patch: Value) -> Value {
    let mut out = with(input, patch);
    for (i, (center, radius)) in circles.into_iter().enumerate() {
        self::circle(&mut out, i, center, radius);
    }
    out
}

/// What the proof reads from a request which the planner understands.
fn context(input: &Value) -> Option<(Origin, Value, Vec<Source>)> {
    let (origin, limits) = setup(input).ok()?;
    let o = Options::new(input, &limits, origin.position[2]).ok()?;
    let profiles = sources(input, &o).ok()?;
    Some((origin, limits, profiles))
}

/// The contract of a request which it admits.
fn asked(input: &Value) -> Request {
    let (origin, limits, profiles) = context(input).unwrap();
    Request::read(input, &origin, &limits, &profiles).unwrap()
}

/// The drawn contours, as the proof receives them.
fn rings(profiles: &[Source]) -> [&[Point]; 2] {
    [&profiles[0].target, &profiles[1].target]
}

fn verdict(case: &Case) -> Proof<()> {
    let (origin, limits, profiles) = context(&case.input).ok_or(Doubt::Domain)?;
    let js = case.tip.then(|| read(&case.js));
    let (input, paths) = (&case.input, &case.paths);
    prove(
        input,
        &origin,
        &limits,
        &profiles,
        paths,
        js.as_ref(),
        &|| false,
    )
}

/// The decision of the planner over one motion for the request.
fn settled(input: &Value, paths: Paths) -> Proof<Paths> {
    let (origin, limits, profiles) = context(input).ok_or(Doubt::Domain)?;
    settle(input, &origin, &limits, &profiles, paths, &|| false)
}

/// The motion of the planner before its proof.
fn drafted(input: &Value) -> Paths {
    let (origin, limits) = setup(input).unwrap();
    let mut pending = false;
    let found = draft(input, &origin, &limits, &mut pending, &|| false);
    assert!(pending);
    found.ok().unwrap().paths
}

/// Each request is refused by the planner, and for one cause. The cause is
/// the contract, or the proof of the motion that the planner gives to it.
fn refused(what: &[(&str, Value, Doubt)]) {
    let inputs: Vec<&Value> = what.iter().map(|(_, input, _)| input).collect();
    let before = what.iter().filter(|(_, input, _)| context(input).is_none());
    let before: Vec<_> = before.map(|(name, ..)| name).collect();
    assert!(before.is_empty(), "refused by another rule: {before:?}");
    let mut wrong = Vec::new();
    for (case, (name, input, doubt)) in reference(json!(inputs)).iter().zip(what) {
        let found = planned(input).err();
        assert_eq!(found.as_deref(), Some(UNSUPPORTED), "{name}");
        assert!(public(input).is_err(), "{name}");
        let (origin, limits, profiles) = context(input).unwrap();
        let cause = if admissible(input, &origin, &limits, &profiles) {
            assert!(!case.js.is_null(), "{name}");
            settled(input, drafted(input)).err()
        } else {
            Some(Doubt::Domain)
        };
        if cause != Some(*doubt) {
            wrong.push((name, cause));
        }
    }
    assert!(wrong.is_empty(), "{wrong:?}");
}

fn middle(paths: &Paths, row: usize) -> usize {
    paths.rows[row].len() / 2
}

/// Moves one position along the radius of the first profile, in mm.
fn push(c: &mut Case, row: usize, by: f64) {
    let center = context(&c.input).unwrap().2[0].center;
    let i = middle(&c.paths, row);
    let q = &mut c.paths.rows[row][i];
    let d = (q[0] - center[0]).hypot(q[1] - center[1]);
    for k in 0..2 {
        q[k] += (q[k] - center[k]) / d * by;
    }
}

type Edit = (&'static str, Doubt, fn(&mut Case));

const EDITS: [Edit; 39] = [
    ("mark added to the first row", Doubt::Link, |c| {
        c.paths.continuations[0] = true
    }),
    ("entry below its row", Doubt::Link, |c| {
        c.paths.entry[0] = c.paths.rows[0][0][2] - 0.1
    }),
    ("retraction below the entry", Doubt::Link, |c| {
        c.paths.retract[0] = c.paths.entry[0] - 0.1
    }),
    ("retraction above the safe height", Doubt::Link, |c| {
        c.paths.retract[0] = 11.
    }),
    // The first retraction starts at the safe height and would go down.
    ("descent before the first crossing", Doubt::Link, |c| {
        c.paths.entry[0] = 5.;
        c.paths.retract[0] = 5.;
    }),
    ("mark removed", Doubt::Link, |c| {
        c.paths.continuations[1] = false
    }),
    ("mark added between profiles", Doubt::Link, |c| {
        let i = c.paths.rows.len() / 2;
        c.paths.continuations[i] = true;
    }),
    ("joint z raised", Doubt::Lap, |c| {
        c.paths.rows[1][0][2] += 0.0006
    }),
    // The whole turn starts 1 nm beside the end of its ramp.
    ("joint xy moved", Doubt::Link, |c| {
        let n = c.paths.rows[1].len();
        for i in [0, n - 1] {
            c.paths.rows[1][i][1] += 1e-6;
        }
    }),
    ("low rapid between profiles", Doubt::Link, |c| {
        let i = c.paths.rows.len() / 2;
        c.paths.retract[i] = 0.;
        c.paths.entry[i] = 0.;
        c.paths.rows[i][0][2] = 0.;
    }),
    ("entry above the safe height", Doubt::Link, |c| {
        c.paths.entry[0] = 11.
    }),
    ("entry not a number", Doubt::Link, |c| {
        c.paths.entry[0] = f64::NAN
    }),
    ("plunge into stock", Doubt::Link, |c| {
        c.paths.rows[0][0][2] = -0.5;
        c.paths.rows[0][1][2] = -0.5;
    }),
    ("last row missing", Doubt::Rows, |c| {
        c.paths.rows.pop();
    }),
    (
        "second profile repeats the first",
        Doubt::Neighbor { rounded: false },
        |c| {
            let n = c.paths.rows.len() / 2;
            for i in 0..n {
                c.paths.rows[n + i] = c.paths.rows[i].clone();
            }
        },
    ),
    ("last turn 1 um deep", Doubt::Level, |c| {
        let n = c.paths.rows.len();
        c.paths.rows[n - 1].iter_mut().for_each(|q| q[2] -= 0.001);
        c.paths.rows[n - 2].last_mut().unwrap()[2] -= 0.001;
    }),
    ("one position 0.49 um deep", Doubt::Level, |c| {
        let n = c.paths.rows.len();
        let i = middle(&c.paths, n - 1);
        c.paths.rows[n - 1][i][2] -= 0.00049;
    }),
    ("one position 0.49 um high", Doubt::Level, |c| {
        let n = c.paths.rows.len();
        let i = middle(&c.paths, n - 1);
        c.paths.rows[n - 1][i][2] += 0.00049;
    }),
    ("last turn 0.1 mm high", Doubt::Ramp, |c| {
        let n = c.paths.rows.len();
        c.paths.rows[n - 1].iter_mut().for_each(|q| q[2] += 0.1);
        c.paths.rows[n - 2].last_mut().unwrap()[2] += 0.1;
    }),
    ("open turn", Doubt::Lap, |c| {
        let i = middle(&c.paths, 1);
        c.paths.rows[1].truncate(i);
    }),
    ("double turn", Doubt::Lap, |c| {
        let again = c.paths.rows[1][1..].to_vec();
        c.paths.rows[1].extend(again);
    }),
    ("backtracking", Doubt::Lap, |c| {
        let i = middle(&c.paths, 1);
        let back = [c.paths.rows[1][i - 1], c.paths.rows[1][i]];
        c.paths.rows[1].splice(i + 1..i + 1, back);
    }),
    ("direction reversed", Doubt::Lap, |c| {
        for row in c.paths.rows.iter_mut().skip(1).step_by(2) {
            row.reverse();
        }
    }),
    ("ramp rises", Doubt::Ramp, |c| {
        let i = middle(&c.paths, 0);
        c.paths.rows[0][i][2] = c.paths.rows[0][i - 1][2] + 0.01;
    }),
    ("ramp falls at once", Doubt::Ramp, |c| {
        let end = c.paths.rows[0].last().unwrap()[2];
        let i = middle(&c.paths, 0);
        c.paths.rows[0][i..].iter_mut().for_each(|q| q[2] = end);
    }),
    ("ramp feed replaced", Doubt::Feed, |c| {
        c.paths.feeds[0] = 1200.
    }),
    ("cut feed replaced", Doubt::Feed, |c| {
        c.paths.feeds[1] = 300.
    }),
    ("ramp end moved", Doubt::Feed, |c| c.paths.ends[0] = 0),
    ("arc declared", Doubt::Domain, |c| {
        c.paths.arcs[0].push(json!({"start":0,"end":2}))
    }),
    (
        "position leaves the cap",
        Doubt::Excess { rounded: false },
        |c| push(c, 1, 0.002),
    ),
    (
        "position enters the own margin",
        Doubt::Own { rounded: false },
        |c| push(c, 1, -0.002),
    ),
    ("position not a number", Doubt::Inconclusive, |c| {
        c.paths.rows[1][5][0] = f64::NAN
    }),
    ("position infinite", Doubt::Inconclusive, |c| {
        c.paths.rows[1][5][2] = f64::INFINITY
    }),
    ("position out of range", Doubt::Inconclusive, |c| {
        c.paths.rows[1][5][0] = 1e9
    }),
    ("row of one position", Doubt::Rows, |c| {
        c.paths.rows[1].truncate(1)
    }),
    ("no rows", Doubt::Rows, |c| c.paths = Paths::default()),
    ("marks shorter than rows", Doubt::Rows, |c| {
        c.paths.continuations.pop();
    }),
    ("flute too short", Doubt::Domain, |c| {
        c.input["p"]["flute"] = json!(2.9)
    }),
    ("reach too short", Doubt::Domain, |c| {
        c.input["p"]["flute"] = json!(3);
        c.input["p"]["reach"] = json!(3.4);
    }),
];

fn ramps(paths: &Paths) -> impl Iterator<Item = &Vec<Pose>> {
    paths.rows.iter().step_by(2)
}

/// Five results are those of the reference in every field. In the others the
/// reference cuts a tab of the neighbor or breaks the margin to it. The ramps
/// are always those of the reference, except with another tip.
#[test]
fn public_result_has_every_field_of_the_reference() {
    for name in PAIRS.into_iter().chain(CLOSE) {
        let mut case = load(&[name]).remove(0);
        let result = public(&case.input).unwrap();
        let found = changes(&result, &case.js);
        let expected: &[&str] = match name {
            "tabs" => &["paths"],
            _ if CLOSE.contains(&name) => &["pathRampEnds", "paths"],
            _ => &[],
        };
        assert_eq!(found, expected, "{name}");
        assert_eq!(verdict(&case).is_ok(), expected.is_empty(), "{name}");
        let js = std::mem::replace(&mut case.paths, read(&result));
        if !CLOSE.contains(&name) {
            assert!(ramps(&js).eq(ramps(&case.paths)), "{name}");
        }
        case.tip = CLOSE.contains(&name);
        assert_eq!(verdict(&case), Ok(()), "{name}");
        assert_eq!(read(&planned(&case.input).unwrap()).rows, case.paths.rows);
    }
}

/// Height of a row where it passes over a position of another one.
fn over(row: &[Pose], q: &Pose) -> f64 {
    let hit = |ab: &[Pose]| {
        let d = [ab[1][0] - ab[0][0], ab[1][1] - ab[0][1]];
        let t = (q[0] - ab[0][0]) * d[0] + (q[1] - ab[0][1]) * d[1];
        let t = t / (d[0] * d[0] + d[1] * d[1]);
        let p = [ab[0][0] + t * d[0], ab[0][1] + t * d[1]];
        let holds = (0.0..=1.).contains(&t) && distance(p, [q[0], q[1]]) < 1e-9;
        holds.then(|| ab[0][2] + t * (ab[1][2] - ab[0][2]))
    };
    row.windows(2).find_map(hit).unwrap()
}

/// A pair adds only the neighbor to the accepted planner. Each profile moves
/// as it does with the other one far away, where nothing else is proven.
/// Over a tab of the neighbor the same curve passes higher.
#[test]
fn each_profile_moves_as_in_a_distant_pair() {
    for name in PAIRS {
        let case = released(name);
        let half = case.paths.rows.len() / 2;
        let mut lifted = 0;
        for own in 0..2 {
            let mut far = case.input.clone();
            circle(&mut far, 1 - own, [60., 45.], 4.);
            let far = read(&planned(&far).unwrap());
            for i in own * half..(own + 1) * half {
                let what = format!("{name} {i}");
                assert_eq!(far.feeds[i], case.paths.feeds[i], "{what}");
                assert_eq!(far.entry[i], case.paths.entry[i], "{what}");
                assert_eq!(far.retract[i], case.paths.retract[i], "{what}");
                assert_eq!(far.arcs[i], case.paths.arcs[i], "{what}");
                let (old, new) = (&far.rows[i], &case.paths.rows[i]);
                if old == new {
                    assert_eq!(far.ends[i], case.paths.ends[i], "{what}");
                    continue;
                }
                lifted += 1;
                assert!(old.iter().all(|q| over(new, q) >= q[2] - 1e-12), "{what}");
                assert!(new.iter().all(|q| q[2] >= over(old, q) - 1e-12), "{what}");
                let kept = |q: &&Pose| !old.contains(q) && q[2] != SHELF;
                assert_eq!(new.iter().find(kept), None, "{what}");
            }
        }
        assert_eq!(lifted, usize::from(name == "tabs"), "{name}");
    }
}

#[test]
fn accepted_pairs_and_every_directed_negative() {
    for name in PAIRS.into_iter().chain(CLOSE) {
        let case = released(name);
        assert_eq!(verdict(&case), Ok(()), "{name}");
        for (what, doubt, edit) in EDITS {
            let mut wrong = Case {
                input: case.input.clone(),
                js: case.js.clone(),
                paths: case.paths.clone(),
                tip: case.tip,
            };
            edit(&mut wrong);
            assert_eq!(verdict(&wrong), Err(doubt), "{name}: {what}");
        }
    }
}

#[test]
fn neighbor_margin_in_both_stages() {
    let reasons: Vec<_> = load(&CLOSE).iter().map(|c| verdict(c).err()).collect();
    let stages = [true, false, false, false];
    let expected = stages.map(|rounded| Some(Doubt::Neighbor { rounded }));
    assert_eq!(reasons, expected);
}

/// The tip changes only beside the limit, with the heights of the reference.
#[test]
fn another_tip_keeps_everything_else() {
    for case in load(&CLOSE) {
        let paths = settled(&case.input, read(&case.js)).unwrap();
        let profiles = context(&case.input).unwrap().2;
        assert_eq!(paths.feeds, case.paths.feeds);
        assert_eq!(paths.entry, case.paths.entry);
        assert_eq!(paths.retract, case.paths.retract);
        assert_eq!(paths.continuations, case.paths.continuations);
        assert_eq!(paths.arcs, case.paths.arcs);
        let half = paths.rows.len() / 2;
        let mut changed = 0;
        for (i, (new, old)) in paths.rows.iter().zip(&case.paths.rows).enumerate() {
            let (a, b) = (&profiles[i / half], &profiles[1 - i / half]);
            let d = [b.center[0] - a.center[0], b.center[1] - a.center[1]];
            let length = d[0].hypot(d[1]);
            let limit = length - b.radius - 1. - 0.0015 - 0.00071;
            let fixed = |row: &[Pose]| -> Vec<Pose> {
                let along =
                    |q: &Pose| ((q[0] - a.center[0]) * d[0] + (q[1] - a.center[1]) * d[1]) / length;
                row.iter().filter(|q| along(q) <= limit).copied().collect()
            };
            assert_eq!(fixed(new), fixed(old), "{i}");
            changed += usize::from(new != old);
            assert!(new.len() - fixed(new).len() <= 24, "{i}");
        }
        assert!(changed > 0);
    }
}

/// New steps of the program stay within the requested angle, without any
/// tolerance. The other steps are those of the reference program.
#[test]
fn another_tip_never_makes_the_ramp_steeper() {
    // Program origin of these pairs, at the corner of the drawing.
    let work = |q: &Pose| q.map(|v| grid(v).unwrap());
    let slope = 5_f64.to_radians().tan();
    let mut short = None;
    for name in CLOSE {
        let case = released(name);
        assert_eq!(case.input["p"]["profileRampAngle"], 5);
        let mut new = 0;
        for i in (0..case.paths.rows.len()).step_by(2) {
            let before: Vec<Grid> = read(&case.js).rows[i].iter().map(work).collect();
            let after: Vec<Grid> = case.paths.rows[i].iter().map(work).collect();
            for (k, ab) in after.windows(2).enumerate() {
                let d = [0, 1, 2].map(|k| (ab[1][k] - ab[0][k]) as f64);
                let advance = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if before.windows(2).any(|old| old == ab) {
                    continue;
                }
                assert!(-d[2] <= slope * advance, "{name} {i} {k}");
                new += 1;
                if d[2] == 0. && advance > 3. && advance * slope < 0.5 {
                    short = Some((name, i, k));
                }
            }
        }
        assert!(new > 0, "{name}");
    }
    // The same short step 1 um lower, and a fall that only rounding shows.
    let (name, i, k) = short.unwrap();
    for (from, to) in [(0., -0.001), (-0.000_45, -0.000_55)] {
        let mut wrong = released(name);
        let row = &mut wrong.paths.rows[i];
        let z = grid(row[k][2]).unwrap() as f64 / 1000.;
        row[k][2] = z + from;
        row[k + 1][2] = z + to;
        assert_eq!(verdict(&wrong), Err(Doubt::Ramp), "{from}");
    }
}

/// A raised position never goes below the one that it replaces.
#[test]
fn another_tip_only_raises_the_ramp() {
    let row = [[0., 0., 0.], [0.003, 0., -0.001], [1., 0., -0.02]];
    let q = asked(&load(&["multiple"])[0].input);
    let mut eased = row;
    trim::ease(&q, &Steps::new(), 0.1, &mut eased).unwrap();
    assert_eq!(eased, [row[0], [0.003, 0., 0.], row[2]]);
}

/// Another tip is only for a plain ramp. With a tab to leave, or with a limit
/// for each turn, the pair keeps the refusal of its own motion.
#[test]
fn another_tip_is_only_for_a_plain_ramp() {
    let case = load(&["boundary"]).remove(0);
    let tabs = json!({"profileTabs":true,"profileTabPosition":"count"});
    let turns = json!({"profilePassMode":"continuous","profileRampStep":1});
    let inputs = [tabs, turns].map(|patch| with(&case.input, patch));
    refused(&[
        ("tabs", inputs[0].clone(), Doubt::Neighbor { rounded: true }),
        (
            "step of each turn",
            inputs[1].clone(),
            Doubt::Neighbor { rounded: true },
        ),
    ]);
}

#[test]
fn tabs_are_kept_and_nothing_rises_elsewhere() {
    // The reference keeps the own tabs only and cuts one of the neighbor.
    assert_eq!(verdict(&load(&["tabs"])[0]), Err(Doubt::Tab));
    let low = -3.;
    let edits: [(&str, Doubt, fn(&mut Paths)); 5] = [
        ("ramp drops to its end", Doubt::Ramp, |w| {
            let end = w.rows[0].last().unwrap()[2];
            let third = w.rows[0].len() / 3;
            w.rows[0].iter_mut().skip(third).for_each(|q| q[2] = end);
        }),
        ("last turn cuts the tabs", Doubt::Tab, |w| {
            let last = w.rows.len() - 1;
            w.rows[last].iter_mut().for_each(|q| q[2] = -3.);
        }),
        ("tabs 3 um thinner", Doubt::Level, |w| {
            let last = w.rows.len() - 1;
            let over = w.rows[last].iter_mut().filter(|q| q[2] > -3.);
            over.for_each(|q| q[2] -= 0.003);
        }),
        ("rise away from the tabs", Doubt::Level, |w| {
            let last = w.rows.len() - 1;
            let row = &mut w.rows[last];
            let flat = |i: &usize| (i - 3..=i + 3).all(|k| row[k][2] == -3.);
            let i = (4..row.len() - 4).find(flat).unwrap();
            row[i][2] += 0.5;
        }),
        ("shelf away from the tabs", Doubt::Level, |w| {
            let last = w.rows.len() - 1;
            let row = &mut w.rows[last];
            let shelf = row.iter().map(|q| q[2]).fold(-3., f64::max);
            let flat = |i: &usize| (i - 9..=i + 9).all(|k| row[k][2] == -3.);
            let i = (9..row.len() - 9).find(flat).unwrap();
            row[i][2] = shelf;
        }),
    ];
    for (what, doubt, edit) in edits {
        let mut case = released("tabs");
        assert!(case.paths.rows.iter().flatten().all(|q| q[2] >= low));
        edit(&mut case.paths);
        assert_eq!(verdict(&case), Err(doubt), "{what}");
    }
}

/// Past a tab the pass returns to the line of its own ramp. The allowance is
/// the same at the first and at the last position of a ramp.
#[test]
fn leaving_a_tab_never_falls_below_the_ramp() {
    let case = released("tabs");
    let steps = |row: &[Pose]| -> Vec<usize> {
        let leaves = |i: &usize| row[i - 1][2] == SHELF && row[*i][2] < SHELF - 0.1;
        (1..row.len()).filter(leaves).collect()
    };
    let found = steps(&case.paths.rows[2]);
    assert!(!found.is_empty() && !found.contains(&(case.paths.rows[2].len() - 1)));
    for i in found {
        for (by, kept) in [(0., true), (1e-11, false), (0.05, false)] {
            let mut lower = released("tabs");
            lower.paths.rows[2][i][2] -= by;
            let expected = if kept { Ok(()) } else { Err(Doubt::Ramp) };
            assert_eq!(verdict(&lower), expected, "{i} {by}");
        }
    }
}

/// Every accepted cut falls where the one of the reference falls, and nowhere
/// else. The neighbor only makes a pass rise earlier over its own tab.
#[test]
fn a_cut_falls_only_where_the_reference_falls() {
    let input = load(&["tabs"]).remove(0).input;
    let mut inputs = vec![input.clone()];
    for i in 0..72 {
        let (sine, cosine) = trig(f64::from(i) * 5_f64.to_radians());
        let other = [32. + 10.0054 * cosine, 32. + 10.0054 * sine];
        for (count, width) in [(1, 3.), (2, 1.), (5, 1.)] {
            let tabs = json!({"profileTabCount":count,"profileTabWidth":width});
            inputs.push(place(&input, [([32., 32.], 4.), (other, 4.)], tabs));
        }
    }
    let falls = |row: &[Pose]| -> Vec<[Pose; 2]> {
        let steps = row.windows(2).map(|ab| [ab[0], ab[1]]);
        steps.filter(|ab| ab[1][2] < ab[0][2]).collect()
    };
    let (mut accepted, mut lifted) = (0, 0);
    for case in reference(json!(inputs)) {
        let Ok(result) = public(&case.input) else {
            continue;
        };
        assert!(!case.js.is_null());
        accepted += 1;
        let paths = read(&result);
        for (i, (new, old)) in paths.rows.iter().zip(&case.paths.rows).enumerate() {
            if i % 2 == 1 {
                assert_eq!(falls(new), falls(old), "{i}");
                lifted += usize::from(new != old);
            }
        }
    }
    assert!(accepted > 20 && lifted > 0, "{accepted} {lifted}");
}

/// Slope, layer and feed of one row, where the rest of the proof would also
/// refuse the motion.
fn alone(q: &Request, paths: &Paths, i: usize) -> Proof<()> {
    let rows: Vec<_> = paths.rows.iter().map(|r| emitted(q, r).unwrap()).collect();
    heights(q, paths, &rows, None, None, i)
}

#[test]
fn every_rule_of_a_ramp_holds_alone() {
    let case = load(&["multiple"]).remove(0);
    let q = asked(&case.input);
    for i in 0..case.paths.rows.len() {
        assert_eq!(alone(&q, &case.paths, i), Ok(()), "{i}");
    }
    // A start 0.4 um inside the stock, then one below the cut before, and an
    // end above its own cut.
    let last = case.paths.rows[0].len() - 1;
    let low = q.top - 0.0004;
    let mut paths = case.paths.clone();
    paths.rows[0].iter_mut().for_each(|p| p[2] = p[2].min(low));
    assert_eq!(alone(&q, &paths, 0), Err(Doubt::Ramp));
    for (row, at, by) in [(2, 0, -0.0004), (0, last, 0.0004)] {
        let mut paths = case.paths.clone();
        paths.rows[row][at][2] += by;
        assert_eq!(alone(&q, &paths, row), Err(Doubt::Ramp), "{row} {at}");
    }
    // Each step stays within the allowance of one step, and the ramp does not.
    let mut steep = asked(&case.input);
    let raw = &case.paths.rows[0];
    let along = lengths(raw);
    let drop = raw[0][2] - raw[last][2];
    for (excess, kept) in [(0., true), (0.5 * RAMP, false)] {
        steep.slope = (drop - excess * last as f64) / along[last];
        let mut paths = case.paths.clone();
        for (q, s) in paths.rows[0].iter_mut().zip(&along).skip(1).take(last - 1) {
            q[2] = raw[0][2] - drop * s / along[last];
        }
        let step = |ab: &[Pose]| ab[0][2] - ab[1][2] <= steep.slope * run(ab[0], ab[1]) + RAMP;
        assert!(paths.rows[0].windows(2).all(step));
        let expected = if kept { Ok(()) } else { Err(Doubt::Ramp) };
        assert_eq!(alone(&steep, &paths, 0), expected, "{excess}");
    }
}

/// Without tabs nothing rises, even where the slope has room to fall again.
#[test]
fn a_ramp_never_rises() {
    let case = load(&["continuous"]).remove(0);
    let q = asked(&case.input);
    let along = lengths(&case.paths.rows[0]);
    let turn = lengths(&case.paths.rows[1])[case.paths.rows[1].len() - 1];
    let i = middle(&case.paths, 0);
    for (rise, kept) in [(0., true), (0.001, false)] {
        let mut paths = case.paths.clone();
        let row = &mut paths.rows[0];
        row[i][2] = row[i - 1][2] + rise;
        for k in i + 1..row.len() {
            let fall = 0.79 / turn * (along[k] - along[k - 1]);
            row[k][2] = row[k][2].max(row[k - 1][2] - fall);
        }
        let expected = if kept { Ok(()) } else { Err(Doubt::Ramp) };
        assert_eq!(alone(&q, &paths, 0), expected, "{rise}");
    }
}

/// Each rule of the tabs, with a motion which the other ones would accept.
#[test]
fn every_rule_of_a_tab_holds_alone() {
    let input = load(&["tabs"]).remove(0).input;
    let q = asked(&input);
    let tabs = q.tabs.as_ref().unwrap();
    let profiles = context(&input).unwrap().2;
    let guard = Guard::new(&q, tabs, rings(&profiles), 10, &|| false).unwrap();
    // Away from the neighbor, over a tab and between two of them.
    let axis = [0, 1].map(|k| q.centers[0][k] - q.centers[1][k]);
    let back = axis[1].atan2(axis[0]);
    let share = TAU / tabs.count as f64;
    let first = (back / share).floor();
    let place = |turn: f64, height: i64| -> (Pose, Grid) {
        let angle = (first + turn) * share;
        let r = q.radii[0] + q.cutter + 0.003;
        let plane = [angle.cos(), angle.sin()].map(|v| r * v);
        let raw = [0, 1].map(|k| q.centers[0][k] + plane[k]);
        let raw = [raw[0], raw[1], q.stored(height)];
        (raw, q.work(raw).unwrap())
    };
    let (tab, free) = (0.5, 1.);
    let (shelf, roof) = (tabs.shelf, tabs.roof);
    assert!(guard.reached(place(tab, shelf).1) && !guard.reached(place(free, shelf).1));
    let check = |raw: &[(f64, i64)], row: &[(f64, i64)]| {
        let raw: Vec<Pose> = raw.iter().map(|&(t, z)| place(t, z).0).collect();
        let row: Vec<Grid> = row.iter().map(|&(t, z)| place(t, z).1).collect();
        guard.check(&raw, &row)
    };
    let refused = Err(Doubt::Tab);
    let low = roof - 1;
    let (beside, over) = ([(free, low); 2], [(tab, low); 2]);
    assert_eq!(check(&beside, &beside), Ok(()));
    // The tab is cut as planned only, and as emitted only.
    assert_eq!(check(&over, &beside), refused);
    assert_eq!(check(&beside, &over), refused);
    assert_eq!(check(&[(tab, roof); 2], &[(tab, roof); 2]), Ok(()));
    // A rise to the shelf, to another height and back to a higher one.
    for (path, kept) in [
        ([(free, roof), (tab, shelf), (free, roof)], true),
        ([(free, roof), (tab, shelf + 1), (free, roof)], false),
        ([(free, roof), (tab, shelf), (free, roof + 1)], false),
    ] {
        let expected = if kept { Ok(()) } else { refused };
        assert_eq!(check(&path, &path), expected, "{path:?}");
    }
}

/// Each step may be within the slope while a whole turn falls too much.
#[test]
fn every_turn_keeps_the_requested_step() {
    let case = load(&["continuous"]).remove(0);
    let (raw, cut) = (&case.paths.rows[0], &case.paths.rows[1]);
    let along = lengths(raw);
    let turn = lengths(cut)[cut.len() - 1];
    // Four turns of 0.75 mm, where 0.8 mm were requested.
    for (limit, holds) in [(0.8, true), (0.75 + 1e-13, true), (0.749_999, false)] {
        assert_eq!(gradual(raw, &along, turn, limit), holds, "{limit}");
    }
    // The first turn falls 1e-12 mm more than it may, step by step.
    let share = (0.75 + 1e-12) / turn;
    let fast: Vec<Pose> = raw
        .iter()
        .zip(&along)
        .map(|(q, s)| {
            [
                q[0],
                q[1],
                raw[0][2] - share * s.min(turn) - 0.5 / turn * (s - turn).max(0.),
            ]
        })
        .collect();
    let step = |ab: &[Pose]| ab[0][2] - ab[1][2] <= 0.75 / turn * run(ab[0], ab[1]) + RAMP;
    assert!(fast.windows(2).all(step));
    assert!(!gradual(&fast, &along, turn, 0.75 + RAMP));
    // The same first turn in a ramp which ends at its level.
    let mut q = asked(&case.input);
    q.pitch = 0.75;
    let drop = raw[0][2] - raw[raw.len() - 1][2];
    let rest = (drop - 0.75 - 1e-12) / (along[raw.len() - 1] - turn);
    for (first, kept) in [(0.75 / turn, true), (share, false)] {
        let mut paths = case.paths.clone();
        let inner = 1..raw.len() - 1;
        for k in inner {
            let (s, after) = (along[k].min(turn), (along[k] - turn).max(0.));
            let slope = if kept { first } else { rest };
            paths.rows[0][k][2] = raw[0][2] - first * s - slope * after;
        }
        let expected = if kept { Ok(()) } else { Err(Doubt::Ramp) };
        assert_eq!(alone(&q, &paths, 0), expected, "{first}");
    }
}

/// Requests with another meaning, each one from a proven pair.
#[test]
fn requests_outside_the_contract_are_refused() {
    let case = load(&["directed"]).remove(0);
    let edit = |change: fn(&mut Value)| {
        let mut input = case.input.clone();
        change(&mut input);
        input
    };
    let patch = |v: Value| with(&case.input, v);
    // What grows the contour needs the same room between the circles.
    let apart = |by: f64, v: Value| {
        // Same side of the chords as in the pair.
        let turn = 17_f64.to_radians();
        let other = [turn.cos(), turn.sin()].map(|v| 20. + (10.0054 + by) * v);
        place(&case.input, [([20., 20.], 4.), (other, 4.)], v)
    };
    let rows = [
        (
            "two finishing turns",
            patch(json!({"profileFinishTurns":2})),
        ),
        (
            "wide channel",
            apart(0.05, json!({"profileWidth":0.05,"step":1})),
        ),
        (
            "offset",
            apart(
                0.1,
                json!({"profileOffsetEnabled":true,"profileOffset":0.05}),
            ),
        ),
        ("turned axis", patch(json!({"originAxis":"y+"}))),
        (
            "tabs by distance",
            patch(json!({"profileTabs":true,"profileTabPosition":"distance"})),
        ),
        (
            "triangular tabs",
            patch(json!({"profileTabs":true,"profileTabPosition":"count",
                "profileTabShape":"triangular"})),
        ),
        (
            "stock left on the walls",
            apart(0.05, json!({"allowance":0.05})),
        ),
        ("unknown parameter", patch(json!({"other":null}))),
        ("selected faces", patch(json!({"areaFaces":[1]}))),
        ("number as text", patch(json!({"adaptiveLoad":"0.4"}))),
        ("text as number", patch(json!({"libraryToolId":1}))),
        ("unread reach", patch(json!({"reach":"25"}))),
        ("plunge below the program", patch(json!({"plunge":0.0001}))),
        ("feed below the program", patch(json!({"feed":0.0009}))),
        (
            "empty reach",
            patch(json!({"flute":3,"shankDiameter":2,"reach":""})),
        ),
        (
            "missing reach",
            patch(json!({"flute":3,"shankDiameter":2,"reach":null})),
        ),
        (
            "empty shank",
            patch(json!({"flute":3,"shankDiameter":"","reach":25})),
        ),
        ("wide shank", patch(json!({"flute":3,"shankDiameter":4}))),
        ("close holder", patch(json!({"flute":3,"reach":3.4}))),
        (
            "spindle in another job",
            edit(|v| {
                v["jobContext"] = json!({"profileSpindle":"ccw"});
            }),
        ),
        (
            "loose spindle",
            edit(|v| v["profileSpindle"] = json!("ccw")),
        ),
        (
            "assembly issues",
            edit(|v| {
                v["model"]["assemblyIssues"] = json!({"overlaps":[1]});
            }),
        ),
        (
            "assembly without issues",
            edit(|v| {
                v["model"]["assemblyIssues"] = json!(null);
            }),
        ),
        (
            "assembly in the job",
            edit(|v| {
                v["job"] = json!({"assemblyProfile":true});
            }),
        ),
        (
            "unknown drawing",
            edit(|v| v["model"]["dxf"]["other"] = json!(1)),
        ),
        (
            "turned model",
            edit(|v| v["model"]["orientation"] = json!([0, 0, 90])),
        ),
        (
            "solid beside the drawing",
            edit(|v| {
                v["model"]["triangles"] = json!([[[0, 0, 0], [1, 0, 0], [0, 1, 0]]]);
            }),
        ),
    ];
    refused(&rows.map(|(what, input)| (what, input, Doubt::Domain)));
}

/// Each rule of the contract, where the planner may refuse for another one.
#[test]
fn every_rule_of_the_contract_holds_alone() {
    type Change = fn(&mut Value, &mut Value);
    let edits: [(&str, &str, Change); 14] = [
        ("single", "inside", |v, _| {
            v["p"]["silhouetteSide"] = json!("inside")
        }),
        ("single", "round cutter", |v, _| {
            v["p"]["tool"] = json!("ball")
        }),
        ("single", "region above already cleared", |_, limits| {
            limits["assumesClearedAbove"] = json!(true)
        }),
        ("single", "stock above the contour", |_, limits| {
            limits["stockTop"] = json!(1)
        }),
        ("single", "safe height at the top", |v, _| {
            v["p"]["safe"] = v["p"]["top"].clone()
        }),
        ("single", "bottom above the top", |_, limits| {
            limits["bottom"] = json!(1)
        }),
        (
            "single",
            "top between two heights of the program",
            |v, limits| {
                v["p"]["top"] = json!(0.0005);
                limits["stockTop"] = json!(0.0005);
            },
        ),
        ("single", "unknown pass mode", |v, _| {
            v["p"]["profilePassMode"] = json!("other")
        }),
        ("single", "clamp", |v, _| v["fixtures"] = json!([1])),
        ("single", "orientation of two angles", |v, _| {
            v["model"]["orientation"] = json!([0, 0])
        }),
        ("multiple", "no layer", |v, _| v["p"]["depth"] = json!(-1)),
        ("multiple", "1035 layers", |v, _| {
            v["p"]["depth"] = json!(0.0029)
        }),
        ("tabs", "tab wider than a third of the turn", |v, _| {
            v["p"]["profileTabWidth"] = json!(8.001)
        }),
        ("tabs", "tab over another base", |_, limits| {
            limits["spoilboardTop"] = json!(-4)
        }),
    ];
    for case in load(&["single", "multiple", "tabs"]) {
        let (origin, limits, profiles) = context(&case.input).unwrap();
        assert!(admissible(&case.input, &origin, &limits, &profiles));
        let name = if case.input["p"]["profileTabs"] == true {
            "tabs"
        } else {
            case.input["p"]["profilePassMode"].as_str().unwrap()
        };
        for (pair, what, edit) in edits {
            if pair != name {
                continue;
            }
            let (mut input, mut limits) = (case.input.clone(), limits.clone());
            edit(&mut input, &mut limits);
            let found = admissible(&input, &origin, &limits, &profiles);
            assert!(!found, "{what}");
        }
    }
}

/// One kind of value for each field. Only a missing one may replace it.
#[test]
fn every_field_has_one_kind_of_value() {
    use request::Kind::{Flag, List, Measure, Number, Text};
    let values = [
        json!(null),
        json!(1),
        json!(""),
        json!("1"),
        json!(true),
        json!([]),
        json!({}),
    ];
    let expected = [
        (Number, [true, true, false, false, false, false, false]),
        (Measure, [true, true, true, false, false, false, false]),
        (Flag, [true, false, false, false, true, false, false]),
        (Text, [true, false, true, true, false, false, false]),
        (List, [true, false, false, false, false, true, false]),
    ];
    for (kind, holds) in expected {
        assert_eq!(values.each_ref().map(|v| kind.holds(v)), holds);
    }
}

/// Measures of the tool, with and without them. An empty field is a missing
/// one, and the room for the shank and the holder stays.
#[test]
fn tool_measures_at_their_limits() {
    let case = load(&["directed"]).remove(0);
    let rows = [
        json!({"flute":3.5,"reach":null}),
        json!({"flute":3.5,"reach":""}),
        json!({"flute":3.5,"reach":"","shankDiameter":""}),
        json!({"flute":3,"reach":3.5,"shankDiameter":2}),
        json!({"flute":3.5,"reach":3.5,"shankDiameter":4}),
    ];
    for patch in rows {
        let input = with(&case.input, patch.clone());
        let result = public(&input).unwrap();
        assert_eq!(changes(&result, &case.js), [""; 0], "{patch}");
        // One micrometre less of flute leaves no room.
        let mut short = input.clone();
        let flute = input["p"]["flute"].as_f64().unwrap() - 0.001;
        short["p"]["flute"] = json!(flute);
        let found = public(&short).err();
        assert_eq!(found.as_deref(), Some(UNSUPPORTED), "{patch}");
    }
    // The program rounds the last layer 5e-12 mm down. The measures leave the
    // room for the depth asked for, and not for the one of the program.
    let mut deeper = case.input.clone();
    let p = deeper["p"].as_object_mut().unwrap();
    for key in ["limitTopRef", "limitBottomRef", "limitBottomOffset"] {
        p.remove(key);
    }
    for (thickness, kept) in [(3., true), (2.999_999_999_995, false)] {
        deeper["model"]["size"][2] = json!(thickness);
        deeper["model"]["dxf"]["thickness"] = json!(thickness);
        for reach in [json!(""), json!(thickness + 0.5)] {
            let tool = json!({"flute":thickness + 0.5,"shankDiameter":2,"reach":reach});
            let found = public(&with(&deeper, tool)).err();
            let expected = (!kept).then_some(UNSUPPORTED);
            assert_eq!(found.as_deref(), expected, "{thickness} {reach}");
        }
    }
    // Here the program ends 0.4 um above the depth asked for. Both need room.
    deeper["model"]["size"][2] = json!(3.0004);
    deeper["model"]["dxf"]["thickness"] = json!(3.0004);
    for (flute, kept) in [(3.5006, true), (3.5002, false)] {
        let tool = json!({"flute":flute,"shankDiameter":2,"reach":""});
        let found = public(&with(&deeper, tool)).err();
        assert_eq!(found.as_deref(), (!kept).then_some(UNSUPPORTED), "{flute}");
    }
    // The smallest cutter of the form, and the next one under it.
    for (diameter, kept) in [(0.1, true), (0.0999, false)] {
        let (sine, cosine) = trig(0.35);
        let apart = 0.6 + diameter + 0.0052;
        let other = [20. + apart * cosine, 20. + apart * sine];
        let small = place(
            &case.input,
            [([20., 20.], 0.3), (other, 0.3)],
            json!({"diameter":diameter,"step":0.05,"depth":0.05,"limitBottomOffset":-0.05,
                "flute":1,"reach":1,"shankDiameter":diameter}),
        );
        let found = public(&small).err();
        assert_eq!(
            found.as_deref(),
            (!kept).then_some(UNSUPPORTED),
            "{diameter}"
        );
    }
}

/// Fields that app.js sends with every contour, one by one. The reference
/// and this planner give the same result for each value.
#[test]
fn fields_of_other_operations_change_no_motion() {
    let case = load(&["multiple"]).remove(0);
    let values = json!({"adaptiveFineStep":0.3,"adaptiveHelixDiameter":5,"adaptiveLoad":0.4,
        "adaptiveRampAngle":3,"areaFaces":[],"contourHeight":"previous","faceAngle":45,
        "faceExtension":2,"facePattern":"zigzag","faceSelectionMode":"curved","faceZ":-1,
        "libraryToolId":"flat-2","meshMode":"adaptive","meshTolerance":0.02,"taperAngle":5});
    let values = values.as_object().unwrap();
    let names: Vec<_> = request::OTHERS.iter().map(|(name, _)| *name).collect();
    assert_eq!(values.keys().collect::<Vec<_>>(), names);
    let one = |(key, v): (&String, &Value)| {
        let field = |v: &Value| Value::Object([(key.clone(), v.clone())].into_iter().collect());
        [
            with(&case.input, field(v)),
            with(&case.input, field(&Value::Null)),
        ]
    };
    let mut inputs: Vec<Value> = values.iter().flat_map(one).collect();
    // The application never sends a tool without at least an empty text.
    inputs.retain(|input| input["p"].get("libraryToolId") != Some(&Value::Null));
    assert_eq!(inputs.len(), 2 * names.len() - 1);
    inputs.push(with(&case.input, json!(values)));
    for found in reference(json!(inputs)) {
        let what = &found.input["p"];
        assert_eq!(found.paths.rows, case.paths.rows, "{what}");
        assert_eq!(
            changes(&public(&found.input).unwrap(), &found.js),
            [""; 0],
            "{what}"
        );
    }
}

/// The request as app.js builds it for a contour, before and after the
/// project is saved and opened again.
#[test]
fn a_complete_request_of_the_application() {
    let case = load(&["multiple"]).remove(0);
    let sent = json!({"libraryToolId":"","faceSelectionMode":"curved","faceAngle":0,
        "pathControl":"continuous","meshMode":"adaptive","meshTolerance":0.1,"adaptiveLoad":0.2,
        "adaptiveFineStep":0,"adaptiveHelixDiameter":null,"adaptiveRampAngle":2,
        "contourHeight":"previous","profileRampStep":0.5,
        "profileRampFeed":300,"profileFinishTurns":1,"profileTabs":false,
        "profileTabShape":"rectangular","profileTabWidth":4,"profileTabHeight":1,
        "profileTabPosition":"count","profileTabSpacing":50,"profileTabCount":4,
        "profileTabPoints":[],"originAxis":"x+","taperAngle":null,"reach":null,
        "shankDiameter":null,"originX":0,"originY":0,"originZValue":0,"faceZ":null,
        "faceExtension":null,"facePattern":"zigzag","limitTopOffset":0,"areaFaces":[]});
    let mut input = with(&case.input, sent);
    input["fixtures"] = json!([]);
    input["model"]["dxf"]["sketchPoints"] = json!([[1, 1]]);
    let found = reference(json!([input])).remove(0);
    assert_eq!(found.paths.rows, case.paths.rows);
    assert_eq!(changes(&public(&input).unwrap(), &found.js), [""; 0]);
}

/// Requests of the reviews. The reference accepts each of them.
#[test]
fn margins_which_the_planner_cannot_keep_are_refused() {
    let [multiple, continuous] = ["multiple", "continuous"].map(|name| {
        let case = load(&[name]).remove(0);
        case.input
    });
    let small = |a: Point, b: Point| [(a, 4.), (b, 4.)];
    let fall = |step: f64| {
        let patch = json!({"profileRampAngle":10,"profileRampStep":step});
        with(&continuous, patch)
    };
    let tab = json!({"profileTabs":true,"profileTabPosition":"count","profileTabCount":1,
        "profileTabWidth":0.1176,"profileTabHeight":0.8});
    let deep = json!({"top":20,"safe":30,"flute":30,"reach":32,"limitBottomOffset":-26.3,
        "profilePassMode":"multiple","depth":26.3,"profileRampAngle":40});
    let near = small([20.0005, 20.00025], [20.0057, 30.004752]);
    refused(&[
        (
            "a limit for each turn beside the neighbor",
            place(
                &multiple,
                small([20.0005, 20.00025], [20.0005, 30.0047504]),
                json!({"profilePassMode":"continuous","limitBottomOffset":-5.917,
                    "profileRampAngle":10.66,"profileRampStep":6}),
            ),
            Doubt::Neighbor { rounded: false },
        ),
        (
            "63 degrees after rounding, where 40 were requested",
            place(&multiple, near, deep),
            Doubt::Ramp,
        ),
        ("2 pm more in a turn", fall(2.999_999_998), Doubt::Ramp),
        (
            "128 turns with 2e-13 mm more in each",
            with(
                &continuous,
                json!({"top":120,"safe":130,"limitBottomOffset":-128,"flute":129,"reach":130,
                    "profileRampStep":0.999_999_999_999_8}),
            ),
            Doubt::Ramp,
        ),
        (
            "tab touched before rounding",
            place(&multiple, small([20., 20.], [20., 30.005]), tab),
            Doubt::Tab,
        ),
    ]);
    assert!(public(&fall(3.)).is_ok());
}

/// The neighbor never changes a ramp, because rising over its tab would ask
/// for another fall. Where the ramp of the reference meets this tab, or ends
/// where the cut has to pass over it, the pair is refused.
#[test]
fn the_neighbor_never_changes_a_ramp() {
    let input = load(&["tabs"]).remove(0).input;
    let degree = 1_f64.to_radians();
    let other = [degree.cos(), degree.sin()].map(|v| 20. + 10.0054 * v);
    let rows = [
        (
            "58.98 degrees before the tab, where 58.8 were requested",
            with(&input, json!({"profileRampAngle":58.8})),
            Doubt::Tab,
        ),
        (
            "82.9 degrees after the tab, where 5 were requested",
            place(
                &input,
                [([20., 20.], 4.), (other, 4.)],
                json!({"profileTabCount":1}),
            ),
            Doubt::Link,
        ),
        (
            "76 degrees after a wider tab",
            with(&input, json!({"profileTabCount":1,"profileTabWidth":3})),
            Doubt::Link,
        ),
        (
            "238 um in a turn of 237",
            with(
                &input,
                json!({"profilePassMode":"continuous","profileDirection":"climb",
                    "profileTabCount":1,"profileTabWidth":4,"profileTabHeight":0.1,
                    "profileRampStep":0.237,"limitBottomOffset":-0.474}),
            ),
            Doubt::Link,
        ),
        // Here the reference stays at -3 mm and cuts the tab of the neighbor.
        (
            "83 degrees in the cut, past a tab which the profile does not have",
            place(
                &input,
                [([30., 30.], 4.), ([39.598, 32.826], 4.)],
                json!({"profileTabCount":1,"profileTabWidth":1}),
            ),
            Doubt::Fall,
        ),
        // The corner of the strip is outside of the nominal sector.
        (
            "9 um into the support strip of the neighbor",
            place(
                &input,
                [
                    ([20., 20.], 4.),
                    ([25.61809042902782, 11.720803837855634], 4.),
                ],
                json!({"profileTabCount":1,"profileTabWidth":3.1,"profileTabHeight":0.8,
                    "profileRampAngle":5}),
            ),
            Doubt::Tab,
        ),
    ];
    let inputs: Vec<_> = rows.iter().map(|(_, input, _)| input).collect();
    for (case, (what, input, _)) in reference(json!(inputs)).iter().zip(&rows) {
        assert!(ramps(&case.paths).eq(ramps(&drafted(input))), "{what}");
    }
    refused(&rows);
}

/// The strips come from the drawn contour alone. The planner finds a tab under
/// the cutter exactly where one of them is, and not only in the sector.
#[test]
fn the_strips_are_those_of_the_planner() {
    let case = load(&["tabs"]).remove(0);
    let mut beyond = 0;
    for (count, width) in [(1, 3.1), (3, 1.), (5, 0.1), (2, 8.)] {
        let patch = json!({"profileTabCount":count,"profileTabWidth":width});
        let input = with(&case.input, patch);
        let (origin, limits, profiles) = context(&input).unwrap();
        let q = asked(&input);
        let o = Options::new(&input, &limits, origin.position[2]).unwrap();
        let sets = tabs::prepare(&input["p"], &o, &profiles, &limits, &|| false).unwrap();
        let all = Tab::all(&q, q.tabs.as_ref().unwrap(), rings(&profiles));
        assert_eq!(all.len(), 2 * count);
        for (k, set) in sets.iter().enumerate() {
            let own = &all[k * count..(k + 1) * count];
            for i in 0..60_000 {
                // A spiral over the part, its tabs and the stock around them.
                let (sine, cosine) = trig(f64::from(i) * 0.0101);
                let r = 0.5 + f64::from(i) * 1.2e-4;
                let p = [q.centers[k][0] + r * cosine, q.centers[k][1] + r * sine];
                let at = [p[0] - q.origin[0], p[1] - q.origin[1]];
                let parts = own.iter().flat_map(|tab| &tab.parts);
                let near = parts.map(|s| s.distance(at)).fold(f64::INFINITY, f64::min);
                if (near - q.cutter).abs() < 1e-9 {
                    continue;
                }
                let raised = set.floor(p, 0.) > limits["bottom"].as_f64().unwrap();
                assert_eq!(raised, near < q.cutter, "{count} {width} {p:?}");
                let sector = own.iter().map(|tab| tab.sector(at));
                let outside = sector.fold(f64::INFINITY, f64::min) > q.cutter;
                beyond += usize::from(raised && outside);
            }
        }
    }
    assert!(beyond > 0);
}

/// A step down keeps some advance in the program. The end of a ramp may be
/// just after the last position over the tab of the neighbor.
#[test]
fn a_step_is_never_a_plunge() {
    let input = load(&["tabs"]).remove(0).input;
    let steps = |angle: f64| {
        with(
            &input,
            json!({"profilePassMode":"multiple","profileRampAngle":angle,"depth":0.1,
                "profileDirection":"conventional","profileTabCount":1}),
        )
    };
    // Length from the start of the first ramp to the tab, along the cut.
    let paths = drafted(&steps(25.));
    let cut = &paths.rows[paths.rows.len() / 2 - 1];
    let along = lengths(cut);
    let plane = |q: Pose| [q[0], q[1]];
    let start = cut
        .iter()
        .position(|&q| plane(q) == plane(paths.rows[0][0]))
        .unwrap();
    let leaves = |i: &usize| cut[*i][2] == SHELF && cut[i + 1][2] < SHELF - 0.1;
    let to = |i: usize| (along[i] - along[start]).rem_euclid(along[cut.len() - 1]);
    let exits = (0..cut.len() - 1).filter(leaves).map(to);
    let exit = exits.fold(f64::INFINITY, f64::min);
    // The layer 22 is the first one under the shelf.
    let angle = |beyond: f64| (2.202 / (exit + beyond)).atan().to_degrees();
    assert!(angle(0.) > 10.);
    // The same place in the program, 2 um lower.
    let falls = |input: &Value| {
        let row = emitted(&asked(input), &drafted(input).rows[43]).unwrap();
        let down = |ab: &[Grid]| ab[0][..2] == ab[1][..2] && ab[1][2] < ab[0][2];
        row.windows(2).any(down)
    };
    let mut near = (1..20).map(|k| steps(angle(f64::from(k) * 5e-5)));
    let near = near.find(falls).unwrap();
    // Under the smallest cutter of the form, and 32 um straight down.
    let tiny = place(
        &input,
        [
            ([20., 20.], 0.3),
            ([20.578286838831648, 20.210479196202616], 0.3),
        ],
        json!({"diameter":0.01,"step":0.005,"depth":0.05,"limitBottomOffset":-0.05,
            "profileTabCount":1,"profileTabWidth":0.1,"profileTabHeight":0.03,"plunge":3,
            "feed":12,"flute":0.05,"reach":0.6,"shankDiameter":0.01}),
    );
    refused(&[
        ("2 um down in less than 1 um", near, Doubt::Plunge),
        ("2 um down in 50 um", steps(angle(0.05)), Doubt::Fall),
        ("32 um down in 1.2 um", tiny, Doubt::Domain),
    ]);
}

/// Changes which the program rounding hides or which only it shows.
#[test]
fn both_stages_of_a_ramp_are_checked() {
    let case = load(&["multiple"]).remove(0);
    let center = context(&case.input).unwrap().2[0].center;
    let between =
        |a: Pose, b: Pose, t: f64| -> Pose { std::array::from_fn(|k| a[k] + t * (b[k] - a[k])) };
    let i = middle(&case.paths, 0);
    let ab = [case.paths.rows[0][i], case.paths.rows[0][i + 1]];
    let work = |q: Pose| q.map(|v| grid(v).unwrap());
    // Two positions of the ramp, equal in XY and 1 um apart in Z.
    let steps = (1..200_000).map(|k| f64::from(k) / 200_000.);
    let t = steps
        .into_iter()
        .find(|t| work(between(ab[0], ab[1], *t))[2] < work(between(ab[0], ab[1], t - 5e-6))[2])
        .unwrap();
    let pair = [t - 5e-6, t].map(|t| between(ab[0], ab[1], t));
    assert_eq!(work(pair[0])[..2], work(pair[1])[..2]);
    let mut plunge = load(&["multiple"]).remove(0);
    plunge.paths.rows[0].splice(i + 1..i + 1, pair);
    plunge.paths.ends[0] += 2;
    assert_eq!(verdict(&plunge), Err(Doubt::Plunge));
    // A step back of 0.04 um, invisible in the program.
    let q = case.paths.rows[0][i];
    let d = (q[0] - center[0]).hypot(q[1] - center[1]);
    let turn = [(q[1] - center[1]) / d, -(q[0] - center[0]) / d];
    let mut back = case;
    let next = [q[0] + 4e-5 * turn[0], q[1] + 4e-5 * turn[1], q[2]];
    back.paths.rows[0].insert(i + 1, next);
    back.paths.ends[0] += 1;
    assert_eq!(verdict(&back), Err(Doubt::Lap));
}

/// A rapid may not go down to the last micrometre over the stock.
#[test]
fn rapids_stop_two_micrometres_above_the_stock() {
    let case = load(&["continuous"]).remove(0);
    for (height, kept) in [(0.001, false), (0.002, true)] {
        let mut low = load(&["continuous"]).remove(0);
        low.paths.entry[0] = height;
        let expected = if kept { Ok(()) } else { Err(Doubt::Link) };
        assert_eq!(verdict(&low), expected, "{height}");
    }
    let low = |safe: f64| with(&case.input, json!({"safe":safe}));
    assert_eq!(planned(&low(0.001)).err().as_deref(), Some(UNSUPPORTED));
    assert!(public(&low(0.001)).is_err());
    assert!(public(&low(0.003)).is_ok());
}

/// The budget of the proof, and the one of the planner over both profiles.
#[test]
fn tabs_have_a_bounded_cost() {
    let case = load(&["tabs"]).remove(0);
    let q = asked(&case.input);
    let tabs = q.tabs.as_ref().unwrap();
    let profiles = context(&case.input).unwrap().2;
    let shapes = |tab: &Tab| 1 + tab.parts.len();
    let all = Tab::all(&q, tabs, rings(&profiles));
    let most = TAB_WORK / 4 / all.iter().map(shapes).sum::<usize>();
    let build = |points: usize| Guard::new(&q, tabs, rings(&profiles), points, &|| false).err();
    assert_eq!(build(most), None);
    assert_eq!(build(most + 1), Some(Doubt::Inconclusive));
    // 1000 tabs in each profile fit in the budget of one, not of two.
    let many = json!({"profileTabs":true,"profileTabPosition":"count","profileTabCount":1000,
        "profileTabWidth":12,"profileTabHeight":0.8});
    let circles = [([20., 20.], 7.), ([20., 36.0054], 7.)];
    let input = place(&case.input, circles, many);
    let (origin, limits, profiles) = context(&input).unwrap();
    assert!(admissible(&input, &origin, &limits, &profiles));
    let o = Options::new(&input, &limits, origin.position[2]).unwrap();
    let sets = tabs::prepare(&input["p"], &o, &profiles, &limits, &|| false).unwrap();
    let work = circles.map(|(center, radius)| {
        let turn = ring(center, radius + 1.004).unwrap();
        visits(&Metric::new(&turn), 0.25, [&sets[0], &sets[1]])
    });
    assert!(work
        .iter()
        .all(|&w| w < TAB_WORK_OF_THE_PLANNER && 2. * w > TAB_WORK_OF_THE_PLANNER));
    assert_eq!(planned(&input).err().as_deref(), Some(UNSUPPORTED));
    // The second profile is refused before any of its positions is visited.
    // With fewer tabs both are visited, and then more signals are asked for.
    let signals = |count: usize| {
        let mut fewer = input.clone();
        fewer["p"]["profileTabCount"] = json!(count);
        let calls = std::cell::Cell::new(0);
        let ask = || {
            calls.set(calls.get() + 1);
            false
        };
        let result = generate(&fewer, &origin, &limits, &ask);
        assert_eq!(result.err().as_deref(), Some(UNSUPPORTED), "{count}");
        // Each tab asks once for its place.
        calls.get() - 2 * count
    };
    assert!(work[0] + work[1] < TAB_WORK_OF_THE_PLANNER / 0.6);
    assert!(signals(1000) < signals(600));
}

/// The diagnosis ends without a conclusion. The geometry would be provable.
#[test]
fn exhausted_diagnosis_is_not_a_success() {
    let case = load(&["multiple"]).remove(0);
    let wide = [([70., 70.], 61.), ([70., 194.0054], 61.)];
    let mut input = place(&case.input, wide, json!({}));
    let corners = [[0., 0.], [140., 0.], [140., 265.], [0., 265.]];
    for i in 0..4 {
        input["model"]["dxf"]["segments"][i]["a"] = json!(corners[i]);
        input["model"]["dxf"]["segments"][i]["b"] = json!(corners[(i + 1) % 4]);
    }
    input["model"]["size"] = json!([140., 265., 8.]);
    let (origin, limits, profiles) = context(&input).unwrap();
    assert!(admissible(&input, &origin, &limits, &profiles));
    assert_eq!(public(&input).err().as_deref(), Some(UNSUPPORTED));
}

/// Equal in the program, but not the position which the proof measured.
#[test]
fn joints_are_equal_before_rounding() {
    let mut case = load(&["multiple"]).remove(0);
    let end = case.paths.rows[0].last_mut().unwrap();
    end[0] -= 0.000_02;
    end[1] -= 0.000_48;
    assert_eq!(verdict(&case), Err(Doubt::Link));
}

/// The ramp takes the requested side of the cut, as the turn does.
#[test]
fn ramps_keep_the_requested_direction() {
    for mut case in load(&["continuous", "multiple"]) {
        let row = &mut case.paths.rows[0];
        let heights: Vec<f64> = row.iter().map(|q| q[2]).collect();
        row.reverse();
        for (q, z) in row.iter_mut().zip(heights) {
            q[2] = z;
        }
        assert_eq!(verdict(&case), Err(Doubt::Lap));
    }
}

/// The closest representable distance on each side of every limit. One unit
/// is 2^-72 um, far below any binary64 position.
#[test]
fn every_margin_is_exact_at_its_limit() {
    let wall = exact(5.).unwrap();
    let up = |pm: i128| (pm * UNIT + 999_999).div_euclid(1_000_000);
    let down = |pm: i128| (pm * UNIT).div_euclid(1_000_000);
    let check = |rounded: bool, x: i128, gap: i128| {
        let plane = Plane {
            centers: [[0, 0], [x + wall + gap, 0]],
            radii: [exact(4.).unwrap(); 2],
            cutter: exact(1.).unwrap(),
            own: OWN,
        };
        plane.check(&[[x, 0], [x, 0]], 0, rounded)
    };
    for (rounded, near, far) in [(false, OWN[0], EXCESS[0]), (true, OWN[1], EXCESS[1])] {
        let (near, far, gap) = (wall + up(near), wall + down(far), up(NEIGHBOR));
        assert_eq!(check(rounded, near, gap), Ok(()));
        assert_eq!(check(rounded, near - 1, gap), Err(Doubt::Own { rounded }));
        assert_eq!(check(rounded, far, gap), Ok(()));
        assert_eq!(check(rounded, far + 1, gap), Err(Doubt::Excess { rounded }));
        let close = Err(Doubt::Neighbor { rounded });
        assert_eq!(check(rounded, near, gap - 1), close);
        // As far from the neighbor, but on its other side.
        assert_eq!(check(rounded, near, -2 * wall - gap), close);
    }
}

/// The program rounds halves away from zero and keeps every coordinate small.
#[test]
fn program_coordinates_have_a_range() {
    let rows = [
        (0.0005, Some(1)),
        (-0.0005, Some(-1)),
        (0.000_499, Some(0)),
        (1e5, Some(100_000_000)),
        (-1e5, Some(-100_000_000)),
        (100_000.001, None),
        (f64::INFINITY, None),
        (f64::NEG_INFINITY, None),
        (f64::NAN, None),
    ];
    for (v, expected) in rows {
        assert_eq!(grid(v), expected, "{v}");
    }
}

/// The residue belongs to pairs which miss the distance by less than 1 pm.
#[test]
fn residue_of_one_picometre() {
    for name in ["oblique-above", "diagonal-above", "multiple"] {
        let case = load(&[name]).remove(0);
        let (origin, limits, mut profiles) = context(&case.input).unwrap();
        let read = |profiles: &[Source]| {
            let q = Request::read(&case.input, &origin, &limits, profiles).unwrap();
            Plane::new(&q).unwrap()
        };
        let plane = read(&profiles);
        let given = name == "oblique-above";
        let own = [OWN[0] - i128::from(given), OWN[1]];
        assert_eq!((plane.own, plane.fits()), (own, Some(true)), "{name}");
        if !given {
            continue;
        }
        // Along the same line of centers, in picometres short of both margins.
        let turn = 17_f64.to_radians();
        for (short, fits) in [(-1., true), (0.5, true), (1.5, false), (1000., false)] {
            let d = 10.0045 - short * 1e-9;
            profiles[1].center = [20. + d * turn.cos(), 20. + d * turn.sin()];
            let plane = read(&profiles);
            assert_eq!(plane.fits(), Some(fits), "{short}");
            assert_eq!(plane.own == OWN, short != 0.5, "{short}");
        }
    }
}

/// Two picometres closer, the whole planner still refuses the pair.
#[test]
fn closer_pair_stays_refused() {
    let mut input = load(&["oblique-above"]).remove(0).input;
    let turn = 17_f64.to_radians();
    let d = 10.0045 - 2e-9;
    let center = [20. + d * turn.cos(), 20. + d * turn.sin()];
    circle(&mut input, 1, center, 4.);
    refused(&[("2 pm closer", input, Doubt::Inconclusive)]);
}

/// Every point of the calculation, in four independent threads per pair. A
/// signal that disappears later still interrupts it.
#[test]
fn interruption_never_returns_a_pair() {
    std::thread::scope(|s| {
        for case in load(&["multiple", "boundary", "tabs"]) {
            for part in 0..4 {
                let input = case.input.clone();
                s.spawn(move || interrupted(&input, part));
            }
        }
    });
}

fn interrupted(input: &Value, part: usize) {
    let (origin, limits) = setup(input).unwrap();
    let calls = std::cell::Cell::new(0);
    let run = |first: usize, last: usize| {
        calls.set(0);
        let stop = || {
            calls.set(calls.get() + 1);
            (first..=last).contains(&calls.get())
        };
        generate(input, &origin, &limits, &stop)
    };
    assert!(run(1, 0).is_ok());
    let total = calls.get();
    for at in (1 + part..=total).step_by(4) {
        for last in [at, usize::MAX] {
            assert_eq!(run(at, last).unwrap_err(), "cancelled", "{at}/{total}");
        }
    }
}
