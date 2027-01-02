//! P31. The twelve frozen requests and their edits against the JS reference,
//! and directed negatives over their own rows. No test writes a program file.
use super::proof::{Doubt, Evidence};
use super::*;
use crate::machining::setup;
use crate::machining::surface as machine;
use std::io::Write;
use std::process::{Command, Stdio};
use std::sync::OnceLock;

pub(super) struct Case {
    pub(super) id: String,
    pub(super) input: Value,
    /// Result of the reference, or its message when it refuses the request.
    expected: Value,
}

const KEYS: [&str; 7] = [
    "limits",
    "modelSize",
    "motionOptimization",
    "origin",
    "pathEntryHeights",
    "pathRetractHeights",
    "paths",
];

/// Runs JS beside the frozen reference. `body` reads `data` and has the twelve
/// requests at hand. Its value comes back as JSON.
pub(super) fn script(body: &str, data: &Value) -> Value {
    let js = r#"
        import {readFileSync} from 'node:fs';
        import {cases} from './tests/parity/f5/surface.mjs';
        import {generate} from './src/cam/engine.js';
        const path='docs/migracao-rust/inventario/fe9df17/F5-PAINEIS-DADOS.json';
        const twelve=()=>{
            const pending=JSON.parse(readFileSync(path)).pending.filter(r=>/surface-rough/.test(r.id));
            const all=cases();
            return pending.map(({id})=>{
                const input=structuredClone(all.find(c=>c.id===id).input);
                Object.assign(input.p,{meshMode:'adaptive',pathControl:'continuous'});
                return {id,input};
            });
        };
        const data=JSON.parse(readFileSync(0));
        const answer=await(async()=>{BODY})();
        console.log(JSON.stringify(answer));
    "#;
    let mut node = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", &js.replace("BODY", body)])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    let text = data.to_string();
    node.stdin
        .take()
        .unwrap()
        .write_all(text.as_bytes())
        .unwrap();
    let out = node.wait_with_output().unwrap();
    let why = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{why}");
    serde_json::from_slice(&out.stdout).unwrap()
}

/// Results of the reference. `list` is a JS expression with the requests.
fn reference(list: &str) -> Vec<Case> {
    let body = r#"
        return (LIST).map(({id,input})=>{
            try{
                const g=generate(structuredClone(input.model),structuredClone(input.p));
                return {id,input,expected:Object.fromEntries(data.map(k=>[k,g[k]]))};
            }catch(e){
                return {id,input,expected:e.message};
            }
        });
    "#;
    let rows = script(&body.replace("LIST", list), &json!(KEYS));
    let case = |r: &Value| Case {
        id: r["id"].as_str().unwrap().into(),
        input: r["input"].clone(),
        expected: r["expected"].clone(),
    };
    rows.as_array().unwrap().iter().map(case).collect()
}

pub(super) fn twelve() -> &'static [Case] {
    static CASES: OnceLock<Vec<Case>> = OnceLock::new();
    let cases = CASES.get_or_init(|| reference("twelve()"));
    assert_eq!(cases.len(), 12);
    cases
}

fn calculate(input: &Value) -> Checked<Value> {
    machine::calculate(input, &|| false)
}

/// Answers of the twelve requests, as the text which the worker sends.
fn answers() -> &'static [String] {
    static ANSWERS: OnceLock<Vec<String>> = OnceLock::new();
    ANSWERS.get_or_init(|| {
        std::thread::scope(|s| {
            let run = |case: &'static Case| s.spawn(|| calculate(&case.input).unwrap());
            let jobs: Vec<_> = twelve().iter().map(run).collect();
            jobs.into_iter()
                .map(|j| j.join().unwrap().to_string())
                .collect()
        })
    })
}

/// Runs the twelve requests in parallel. Each one is independent.
pub(super) fn each(run: impl Fn(&Case) + Sync) {
    std::thread::scope(|s| {
        for case in twelve() {
            s.spawn(|| run(case));
        }
    });
}

#[derive(Clone)]
pub(super) struct Item {
    pub(super) input: Value,
    pub(super) rows: Paths,
    pub(super) links: Vec<[f64; 2]>,
}

impl Item {
    pub(super) fn request(&self) -> Option<Request> {
        let (origin, limits) = setup(&self.input).ok()?;
        Request::read(&self.input, &origin, &limits)
    }

    pub(super) fn bare(input: &Value) -> Self {
        Self {
            input: input.clone(),
            rows: Vec::new(),
            links: Vec::new(),
        }
    }

    pub(super) fn new(input: &Value) -> Self {
        let mut out = Self::bare(input);
        let q = out.request().unwrap();
        let p = &input["p"];
        let work = Work::new(WORK, &|| false);
        out.rows = plan::rows(&q, raster::profile(p), &work).unwrap().0;
        out.links = heights(&q, p, &out.rows, &work).unwrap();
        out
    }

    fn evidence(&self, work: &Work) -> Option<Evidence> {
        let q = self.request()?;
        let profile = raster::profile(&self.input["p"]);
        let whole = self.rows.iter().all(|r| r.len() > 1);
        let same = self.rows.len() == self.links.len();
        if !whole || !same {
            return None;
        }
        witness::collect(&q, profile, &self.rows, &self.links, work).ok()
    }

    fn verdict(&self, evidence: &Evidence) -> Result<(), Doubt> {
        let q = self.request().ok_or(Doubt::Domain)?;
        let work = Work::new(WORK, &|| false);
        proof::certify(&q, &self.rows, &self.links, evidence, &work)
    }

    /// The best witnesses for these rows, as a wrong planner would have them.
    fn judged(&self, fallback: &Evidence) -> Result<(), Doubt> {
        let found = self.evidence(&Work::new(WORK, &|| false));
        self.verdict(found.as_ref().unwrap_or(fallback))
    }

    fn per(&self) -> usize {
        self.rows.len() / 4
    }

    fn along(&self) -> usize {
        usize::from(!self.request().unwrap().along_x)
    }
}

/// Length of every list, so that no boundary between cuts can move.
fn shape(v: &Value) -> Value {
    let list = |a: &Vec<Value>| json!([a.len(), a.iter().map(shape).collect::<Vec<_>>()]);
    v.as_array().map_or(Value::Null, list)
}

fn bits(v: &Value) -> Vec<u64> {
    match v {
        Value::Array(a) => a.iter().flat_map(bits).collect(),
        v => vec![v.as_f64().unwrap().to_bits()],
    }
}

/// The whole public result, with the motion compared bit by bit.
fn alike(found: &Value, case: &Case) {
    let (id, wanted) = (&case.id, &case.expected);
    for key in ["paths", "pathEntryHeights", "pathRetractHeights"] {
        assert_eq!(shape(&found[key]), shape(&wanted[key]), "{id} {key}");
        assert_eq!(bits(&found[key]), bits(&wanted[key]), "{id} {key}");
    }
    for key in KEYS {
        assert_eq!(plain(&found[key]), plain(&wanted[key]), "{id} {key}");
    }
    assert_eq!(found.as_object().unwrap().len(), KEYS.len(), "{id}");
}

/// Whole numbers arrive from JS without their decimal point.
fn plain(v: &Value) -> Value {
    match v {
        Value::Array(a) => a.iter().map(plain).collect(),
        Value::Object(m) => m.iter().map(|(k, v)| (k.clone(), plain(v))).collect(),
        Value::Number(n) => json!(n.as_f64()),
        v => v.clone(),
    }
}

/// The 88 pairs of heights of the first request, one after the other. The
/// first difference ends the run, before any other request is compared.
#[test]
fn twelve_requests_equal_the_reference() {
    let first = twelve().iter().find(|c| c.id == "surface-rough-x+flat");
    let first = first.unwrap();
    let found = calculate(&first.input).unwrap();
    let pair = |v: &Value, i: usize| {
        ["pathEntryHeights", "pathRetractHeights"].map(|k| v[k][i].as_f64().unwrap().to_bits())
    };
    assert_eq!(found["paths"].as_array().unwrap().len(), 88);
    for i in 0..88 {
        assert_eq!(pair(&found, i), pair(&first.expected, i), "pair {i}");
    }
    each(|case| alike(&calculate(&case.input).unwrap(), case));
}

type Edit = (&'static str, Option<Doubt>, fn(&mut Item));

const MOTION: [Edit; 28] = [
    ("everything 1 um lower", None, |c| {
        c.rows.iter_mut().flatten().for_each(|q| q[2] -= 0.001);
    }),
    ("below the base", Some(Doubt::Base), |c| {
        let i = c.rows.len() - 1;
        c.rows[i].iter_mut().for_each(|q| q[2] = -3.95);
    }),
    ("end 50 um short", Some(Doubt::Bands), |c| {
        let k = c.along();
        let row = &mut c.rows[3];
        let way = (row[row.len() - 1][k] - row[0][k]).signum();
        row[0][k] += way * 0.05;
    }),
    ("band 2 um away", Some(Doubt::Bands), |c| {
        let k = 1 - c.along();
        c.rows[4].iter_mut().for_each(|q| q[k] += 0.002);
    }),
    ("band missing", Some(Doubt::Bands), |c| {
        c.rows.remove(5);
        c.links.remove(5);
    }),
    ("band repeated", Some(Doubt::Bands), |c| {
        c.rows[6] = c.rows[7].clone();
    }),
    ("last level missing", Some(Doubt::Bands), |c| {
        let n = 3 * c.per();
        c.rows.truncate(n);
        c.links.truncate(n);
    }),
    ("empty band", Some(Doubt::Bands), |c| c.rows[4].clear()),
    ("band of one point", Some(Doubt::Bands), |c| {
        c.rows[4].truncate(1);
    }),
    ("band of equal points", Some(Doubt::Bands), |c| {
        let q = c.rows[4][0];
        c.rows[4] = vec![q, q];
    }),
    ("backwards", Some(Doubt::Bands), |c| {
        let row = &mut c.rows[0];
        let (a, b) = (row[0], row[row.len() - 1]);
        let at = |f: f64| -> Point { std::array::from_fn(|k| a[k] + (b[k] - a[k]) * f) };
        *row = vec![a, at(0.5), at(0.3), b];
    }),
    ("whole band the other way", Some(Doubt::Bands), |c| {
        let safe = c.input["p"]["safe"].as_f64().unwrap();
        c.rows[3].reverse();
        c.links.iter_mut().for_each(|v| *v = [safe; 2]);
    }),
    ("floor 0.5 mm high", Some(Doubt::Cover), |c| {
        let i = 3 * c.per();
        c.rows[i].iter_mut().for_each(|q| q[2] += 0.5);
    }),
    ("row 0.2 mm high", Some(Doubt::Cover), |c| {
        let i = c.rows.len() / 2 + 2;
        c.rows[i].iter_mut().for_each(|q| q[2] += 0.2);
    }),
    ("2 um below the level", Some(Doubt::Level), |c| {
        c.rows[0].iter_mut().for_each(|q| q[2] -= 0.002);
    }),
    ("link through the part", None, |c| {
        let i = c.rows.len() - 3;
        let (from, to) = (c.rows[i - 1].last().unwrap()[2], c.rows[i][0][2]);
        c.links[i] = [to, from.max(to)];
    }),
    ("low link between levels", Some(Doubt::Link), |c| {
        let i = 3 * c.per();
        let (from, to) = (c.rows[i - 1].last().unwrap()[2], c.rows[i][0][2]);
        c.links[i] = [to, from.max(to) + 0.01];
    }),
    ("retraction 0.5 mm lower", Some(Doubt::Stock), |c| {
        c.links[1][1] -= 0.5;
        c.links[1][0] = c.links[1][0].min(c.links[1][1]);
    }),
    ("entry 0.5 mm lower", Some(Doubt::Stock), |c| {
        c.links[1][0] -= 0.5
    }),
    ("links missing", Some(Doubt::Bands), |c| c.links.truncate(3)),
    ("position not a number", None, |c| {
        c.rows[3][0][2] = f64::NAN
    }),
    ("position infinite", None, |c| {
        c.rows[3][0][0] = f64::INFINITY;
    }),
    ("contacts 50 um lower", None, |c| {
        let (q, per) = (c.request().unwrap(), c.per());
        for (i, row) in c.rows.iter_mut().enumerate() {
            let level = q.level(i / per + 1).max(-3.86);
            let low = |v: &&mut Point| v[2] > level + 0.06;
            row.iter_mut().filter(low).for_each(|v| v[2] -= 0.05);
        }
    }),
    ("flute shorter than the depth", Some(Doubt::Domain), |c| {
        c.input["p"]["flute"] = json!(3.);
    }),
    (
        "holder under 0.5 mm of the blank",
        Some(Doubt::Domain),
        |c| {
            c.input["p"]["reach"] = json!(4.3);
        },
    ),
    ("wider shank", Some(Doubt::Domain), |c| {
        let d = c.input["p"]["diameter"].as_f64().unwrap();
        c.input["p"]["shankDiameter"] = json!(d + 4.);
    }),
    ("larger allowance", None, |c| {
        let v = c.input["p"]["allowance"].as_f64().unwrap();
        c.input["p"]["allowance"] = json!(v + 0.01);
    }),
    ("lower tolerance", Some(Doubt::Cover), |c| {
        c.input["p"]["meshTolerance"] = json!(0.005);
    }),
];

#[test]
fn directed_negatives_of_the_motion() {
    each(|case| {
        let item = Item::new(&case.input);
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        assert_eq!(item.verdict(&base), Ok(()), "{}", case.id);
        for (what, wanted, edit) in MOTION {
            let mut wrong = item.clone();
            edit(&mut wrong);
            let found = wrong.judged(&base);
            assert!(found.is_err(), "{}: {what}", case.id);
            if let Some(doubt) = wanted {
                assert_eq!(found, Err(doubt), "{}: {what}", case.id);
            }
        }
        // Safe heights need no claim about the remaining stock.
        let mut high = item.clone();
        let safe = high.input["p"]["safe"].as_f64().unwrap();
        high.links.iter_mut().for_each(|v| *v = [safe; 2]);
        assert_eq!(high.judged(&base), Ok(()), "{}", case.id);
    });
}

#[test]
fn directed_negatives_of_the_witnesses() {
    let edits: [(&str, fn(&mut Evidence)); 14] = [
        ("null normals", |e| e.cut.fill([0; 3])),
        ("opposite normals", |e| {
            e.cut.iter_mut().for_each(|n| *n = n.map(|v| -v));
        }),
        ("huge normals", |e| {
            e.cut.iter_mut().for_each(|n| *n = n.map(|v| v * 4));
        }),
        ("least integer in a normal", |e| {
            e.cut.iter_mut().for_each(|n| *n = [i128::MIN, 0, 1]);
        }),
        ("horizontal normals", |e| {
            e.cut.iter_mut().for_each(|n| n[2] = 0);
        }),
        ("no end", |e| e.cover[3].last_mut().unwrap().end += 1),
        ("unknown face", |e| e.cover[3][0].face = Some(99)),
        ("no coverage", |e| e.cover[3].clear()),
        ("one normal less", |e| {
            e.cut.pop();
        }),
        ("one normal more", |e| e.cut.push([0, 0, 1])),
        ("one link more", |e| e.link.push([0, 0, 1])),
        ("one move more", |e| e.cover.push(e.cover[0].clone())),
        ("one move less", |e| {
            e.cover.pop();
        }),
        ("null links", |e| e.link.fill([0; 3])),
    ];
    each(|case| {
        let item = Item::new(&case.input);
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        for (what, edit) in edits {
            let mut wrong = base.clone();
            edit(&mut wrong);
            assert!(item.verdict(&wrong).is_err(), "{}: {what}", case.id);
        }
        // Weights outside a face, without overflow of their sum.
        let mut wrong = base.clone();
        let held = wrong.cover.iter_mut().flatten().find(|s| s.face.is_some());
        if let Some(span) = held {
            span.at[0] = [i128::MAX, i128::MAX];
            assert_eq!(item.verdict(&wrong), Err(Doubt::Cover), "{}", case.id);
        }
    });
}

/// A request is its model and the fields of the contract, and nothing else.
#[test]
fn requests_outside_the_contract_stay_refused() {
    const EDITS: [(&str, fn(&mut Value)); 24] = [
        ("nine faces", |v| {
            let list = v["model"]["triangles"].as_array_mut().unwrap();
            let first = list[0].clone();
            list.resize(9, first);
        }),
        ("narrow blank", |v| v["model"]["size"][1] = json!(0.0099)),
        ("long blank", |v| v["model"]["size"][0] = json!(250.0001)),
        ("unknown source", |v| v["model"]["other"] = json!({})),
        ("empty source", |v| v["model"]["other"] = json!(null)),
        ("unknown part", |v| v["other"] = json!(null)),
        ("holder of the job", |v| v["job"] = json!({})),
        ("empty list of clamps", |v| v["fixtures"] = json!(null)),
        ("clamp", |v| v["fixtures"] = json!([{}])),
        ("bottom 0.1 mm higher", |v| {
            v["p"]["limitBottomOffset"] = json!(0.1)
        }),
        ("top of the blank as a limit", |v| {
            v["p"]["limitTopRef"] = json!("stock-top")
        }),
        ("empty limit", |v| v["p"]["limitTopOffset"] = json!(null)),
        ("limits option", |v| v["p"]["limitHeights"] = json!(false)),
        ("first cutter depth", |v| {
            v["p"]["formRoughStepdown"] = json!(1)
        }),
        ("first cutter", |v| v["p"]["formRoughTool"] = json!({})),
        ("finish number", |v| v["p"]["formFinishNumber"] = json!(2)),
        ("first allowance", |v| {
            v["p"]["formRoughAllowance"] = json!(0.1)
        }),
        ("adaptive engagement", |v| {
            v["p"]["adaptiveEngagement"] = json!(1)
        }),
        ("empty parameter", |v| v["p"]["other"] = json!(null)),
        ("angle", |v| v["p"]["parallelAngle"] = json!(0)),
        ("rest machining", |v| v["p"]["restMachining"] = json!(false)),
        ("both margins", |v| v["p"]["margin"] = json!(1)),
        ("no margin", |v| {
            v["p"].as_object_mut().unwrap().shift_remove("marginX");
        }),
        ("no travel mode", |v| {
            v["p"].as_object_mut().unwrap().shift_remove("pathControl");
        }),
    ];
    let case = &twelve()[0];
    for (what, edit) in EDITS {
        let mut item = Item::bare(&case.input);
        edit(&mut item.input);
        assert!(
            setup(&item.input).is_ok(),
            "{what}: refused by another rule"
        );
        assert!(item.request().is_none(), "{what}");
        assert!(calculate(&item.input).is_err(), "{what}");
    }
}

/// A band of heights clips rows. The limits are the ones of the whole blank.
#[test]
fn only_the_whole_blank_is_planned() {
    let input = &twelve()[0].input;
    let (origin, limits) = setup(input).unwrap();
    assert!(Request::read(input, &origin, &limits).is_some());
    for (key, v) in [
        ("enabled", json!(true)),
        ("top", json!(-0.001)),
        ("bottom", json!(-3.999)),
        ("stockTop", json!(0.001)),
        ("assumesClearedAbove", json!(true)),
        ("spoilboardTop", json!(-4)),
    ] {
        let mut other = limits.clone();
        other[key] = v;
        assert!(Request::read(input, &origin, &other).is_none(), "{key}");
    }
}

/// One kind of value and one closed range for each field.
#[test]
fn every_field_keeps_its_rule() {
    use super::request::{Rule, FIELDS};
    let case = twelve().iter().find(|c| c.id.ends_with("x+tapered-ball"));
    let case = case.unwrap();
    for (key, rule) in &FIELDS {
        let read = |v: Value| {
            let mut input = case.input.clone();
            input["p"][*key] = v;
            // A wrong value may also stop the origin. The rule is read alone.
            let found = setup(&input).or_else(|_| setup(&case.input));
            let (origin, limits) = found.unwrap();
            Request::read(&input, &origin, &limits).is_some()
        };
        for wrong in [json!(true), json!([]), json!({}), json!("?"), json!("1")] {
            assert!(!read(wrong), "{key}");
        }
        let (lo, hi) = match rule {
            Rule::Word(list) => {
                assert!(list.iter().all(|w| read(json!(w))), "{key}");
                assert!(!read(json!(null)) && !read(json!(0)), "{key}");
                continue;
            }
            Rule::Number(lo, hi) | Rule::Measure(lo, hi) => (*lo, *hi),
        };
        assert!(read(json!(lo)) && read(json!(hi)), "{key}");
        assert!(!read(json!(lo.next_down())), "{key}");
        assert!(!read(json!(hi.next_up())), "{key}");
        let optional = matches!(rule, Rule::Measure(..));
        assert_eq!(read(json!(null)), optional, "{key}");
    }
}

/// What the operator may change in the editor, on each of the twelve.
#[test]
fn edits_inside_the_contract_equal_the_reference() {
    let cases = reference(
        r#"twelve().flatMap(({id,input})=>[
            {feed:1201},{plunge:301,rpm:12000,resolution:.25,flutes:2},{depth:.6},{depth:.9},{step:.55},
            {allowance:0},{meshTolerance:.08},{marginX:.4,marginY:0},{safe:9.5},{top:.25},
            {direction:'x'},{originRef:'stock',originPoint:4,originZ:'stock-top'},
            {originRef:'model',originPoint:8,originZ:'bottom'},
            {reach:null,shankDiameter:2,bottomMargin:3,originZ:'stock-bottom'},
        ].map(edit=>({id:id+JSON.stringify(edit),input:{...input,p:{...input.p,...edit}}})))"#,
    );
    assert_eq!(cases.len(), 12 * 14);
    std::thread::scope(|s| {
        for part in cases.chunks(cases.len().div_ceil(6)) {
            s.spawn(move || {
                for case in part {
                    let found = calculate(&case.input);
                    alike(&found.expect(&case.id), case);
                }
            });
        }
    });
}

/// Past the end of the ridge, these cutters climb 0.5 um before reaching it.
/// No contact proves that climb, so the wider margin stays refused for them.
#[test]
fn a_climb_without_contact_stays_refused() {
    let cases = reference(
        r#"twelve().map(({id,input})=>({id,input:{...input,p:{...input.p,marginY:2.5}}}))"#,
    );
    let open = |case: &Case| {
        let ends = ["x+flat", "x-flat", "x+ball", "x-ball"];
        ends.iter().any(|end| case.id.ends_with(end))
    };
    assert_eq!(cases.iter().filter(|case| open(case)).count(), 4);
    std::thread::scope(|s| {
        for case in &cases {
            s.spawn(|| {
                let found = calculate(&case.input);
                if !open(case) {
                    return alike(&found.expect(&case.id), case);
                }
                assert_eq!(found.unwrap_err(), OUTSIDE, "{}", case.id);
                let item = Item::new(&case.input);
                let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
                assert_eq!(item.verdict(&base), Err(Doubt::Cover), "{}", case.id);
            });
        }
    });
}

/// Lists of one answer which follow the order of its bands.
const ROWS: [&str; 3] = ["paths", "pathEntryHeights", "pathRetractHeights"];

fn list<'a>(answer: &'a mut Value, key: &str) -> &'a mut Vec<Value> {
    answer[key].as_array_mut().unwrap()
}

/// Every answer of a worker other than the one of this request is refused.
#[test]
fn only_the_answer_of_the_request_is_confirmed() {
    const EDITS: [(&str, fn(&mut Value)); 37] = [
        ("last band and its heights cut", |v| {
            for key in ROWS {
                list(v, key).pop();
            }
        }),
        ("last layer and its heights cut", |v| {
            for key in ROWS {
                let n = list(v, key).len() / 4 * 3;
                list(v, key).truncate(n);
            }
        }),
        ("last point cut", |v| {
            let last = list(v, "paths").last_mut().unwrap();
            last.as_array_mut().unwrap().pop();
        }),
        ("point inside a band cut", |v| {
            let inner = |r: &&mut Value| r.as_array().unwrap().len() > 2;
            let row = list(v, "paths").iter_mut().find(inner).unwrap();
            row.as_array_mut().unwrap().remove(1);
        }),
        ("first layer 90 um higher", |v| {
            let n = list(v, "paths").len() / 4;
            for row in &mut list(v, "paths")[..n] {
                for q in row.as_array_mut().unwrap() {
                    q[2] = json!(q[2].as_f64().unwrap() + 0.09);
                }
            }
        }),
        ("other sign of a zero", |v| {
            let zero = &mut v["origin"]["axes"][0][0];
            assert_eq!(zero.as_f64().map(f64::to_bits), Some(0));
            *zero = json!(-0.);
        }),
        ("whole number of another kind", |v| {
            let safe = &mut v["pathEntryHeights"][0];
            assert_eq!(safe.as_f64(), Some(7.));
            *safe = if safe.is_f64() { json!(7) } else { json!(7.) };
        }),
        ("one removed point more", |v| {
            let count = &mut v["motionOptimization"]["linearPointsRemoved"];
            *count = json!(count.as_u64().unwrap() + 1);
        }),
        ("nothing planned", |v| {
            for key in ROWS {
                v[key] = json!([]);
            }
        }),
        ("empty band", |v| v["paths"][3] = json!([])),
        ("one point", |v| {
            *v = json!({"paths": [[[0, 0, -9]]], "origin": {"position": [0, 0, 0]},
                "limits": {}, "pathEntryHeights": [-9], "pathRetractHeights": [-9]});
        }),
        ("one point in a whole answer", |v| {
            v["paths"] = json!([[[0, 0, -9]]]);
            v["pathEntryHeights"] = json!([-9]);
            v["pathRetractHeights"] = json!([-9]);
        }),
        ("error", |v| *v = json!({"error": "cancelled"})),
        ("text", |v| *v = json!("paths")),
        ("arcs", |v| v["pathArcs"] = json!([])),
        ("continuations", |v| v["pathContinuations"] = json!(null)),
        ("zero 1 um away", |v| {
            let x = v["origin"]["position"][0].as_f64().unwrap();
            v["origin"]["position"][0] = json!(x + 0.001);
        }),
        ("turned axes", |v| {
            v["origin"]["axes"][0] = json!([0., 0., 1.])
        }),
        ("other name of the zero", |v| {
            v["origin"]["xyLabel"] = json!("Modelo")
        }),
        ("other bottom", |v| v["limits"]["bottom"] = json!(-4.5)),
        ("band of heights", |v| v["limits"]["enabled"] = json!(true)),
        ("other size", |v| v["modelSize"][2] = json!(5.)),
        ("size as text", |v| v["modelSize"][2] = json!("4")),
        ("no count", |v| v["motionOptimization"] = json!({})),
        ("negative count", |v| {
            v["motionOptimization"]["linearPointsRemoved"] = json!(-1)
        }),
        ("other count", |v| {
            v["motionOptimization"]["arcs"] = json!(1)
        }),
        ("one retraction more", |v| {
            list(v, "pathRetractHeights").push(json!(0));
        }),
        ("one entry less", |v| {
            list(v, "pathEntryHeights").pop();
        }),
        ("one retraction less", |v| {
            list(v, "pathRetractHeights").pop();
        }),
        ("no heights", |v| {
            for key in &ROWS[1..] {
                v[key] = json!([]);
            }
        }),
        ("heights of the last band cut", |v| {
            for key in &ROWS[1..] {
                list(v, key).pop();
            }
        }),
        ("no height", |v| v["pathEntryHeights"][1] = json!(null)),
        ("height as text", |v| {
            v["pathRetractHeights"][1] = json!("7")
        }),
        ("higher retraction", |v| {
            let z = v["pathRetractHeights"][1].as_f64().unwrap();
            v["pathRetractHeights"][1] = json!(z + 0.001);
        }),
        ("coordinate as text", |v| v["paths"][0][0][0] = json!("0")),
        ("two coordinates", |v| {
            list(v, "paths")[0][0].as_array_mut().unwrap().pop();
        }),
        ("one name more", |v| v["note"] = json!(0)),
    ];
    // Each request with its answer, the one of the next request and the ones
    // of two near depths. 1.2 mm keeps the number of bands, and 1 mm does not.
    each(|case| {
        let id = &case.id;
        let mine = twelve().iter().position(|c| c.id == *id).unwrap();
        let (answer, next) = (&answers()[mine], &answers()[(mine + 1) % 12]);
        let found = machine::confirm(&case.input, answer).unwrap();
        alike(&found, case);
        let edit = |key: &str, v: Value| {
            let mut input = case.input.clone();
            input["p"][key] = v;
            input
        };
        assert_eq!(case.input["p"]["depth"], json!(1.17), "{id}");
        for (depth, same) in [(1.2, true), (1., false)] {
            let other = calculate(&edit("depth", json!(depth))).unwrap();
            let bands = |v: &Value| v["paths"].as_array().unwrap().len();
            assert_eq!(bands(&other) == bands(&found), same, "{id} {depth}");
            let other = other.to_string();
            assert!(machine::confirm(&case.input, &other).is_err(), "{id}");
            let input = edit("depth", json!(depth));
            assert!(machine::confirm(&input, answer).is_err(), "{id}");
        }
        assert!(machine::confirm(&case.input, next).is_err(), "{id}");
        // The fixed grid answers the same request, and it is another motion.
        let fixed = calculate(&edit("meshMode", json!("fixed"))).unwrap();
        assert!(
            machine::confirm(&case.input, &fixed.to_string()).is_err(),
            "{id}"
        );
    });
    let mine = twelve().iter().position(|c| c.id == "surface-rough-y+flat");
    let (case, text) = (&twelve()[mine.unwrap()], &answers()[mine.unwrap()]);
    let answer: Value = serde_json::from_str(text).unwrap();
    assert_eq!(answer.to_string(), *text);
    let mut wrong: Vec<_> = EDITS
        .iter()
        .map(|(what, edit)| {
            let mut v = answer.clone();
            edit(&mut v);
            (*what, v.to_string())
        })
        .collect();
    for key in KEYS {
        let mut v = answer.clone();
        v.as_object_mut().unwrap().shift_remove(key);
        wrong.push((key, v.to_string()));
    }
    wrong.push(("space", format!("{text} ")));
    wrong.push(("cut text", text[..text.len() - 1].into()));
    assert!(wrong.iter().all(|(_, v)| v != text));
    std::thread::scope(|s| {
        for part in wrong.chunks(wrong.len().div_ceil(8)) {
            s.spawn(move || {
                for (what, text) in part {
                    assert!(machine::confirm(&case.input, text).is_err(), "{what}");
                }
            });
        }
    });
}

/// Two other motions which the certificate alone would admit. Only the one
/// calculated for the request may leave, so neither is confirmed.
#[test]
fn a_proven_motion_of_another_origin_is_not_confirmed() {
    let answer = |item: &Item, data: &Value| {
        let mut out = data.clone();
        out["paths"] = json!(item.rows);
        for (k, key) in ROWS[1..].iter().enumerate() {
            out[key] = item.links.iter().map(|v| v[k]).collect();
        }
        out.to_string()
    };
    let linked = |item: &Item| {
        let (q, work) = (item.request().unwrap(), Work::new(WORK, &|| false));
        heights(&q, &item.input["p"], &item.rows, &work).unwrap()
    };
    let refuses = |input: &Value, edit: &dyn Fn(&mut Item)| {
        let (mut item, data) = (Item::new(input), calculate(input).unwrap());
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        assert!(machine::confirm(input, &answer(&item, &data)).is_ok());
        edit(&mut item);
        item.links = linked(&item);
        assert_eq!(item.judged(&base), Ok(()));
        assert!(machine::confirm(input, &answer(&item, &data)).is_err());
        item
    };
    // A point inside the last band, 18.7 um under the line which replaces it.
    let case = twelve().iter().find(|c| c.id == "surface-rough-y+flat");
    refuses(&case.unwrap().input, &|item| {
        let points: usize = item.rows.iter().map(Vec::len).sum();
        assert_eq!((points, item.rows[59].len()), (927, 20));
        item.rows[59].remove(9);
    });
    // The first layer 90 um higher would leave 1.085 mm for the second one.
    let (w, d, z) = (1., 1., -2.);
    let floor = json!([0., 0., z, w, 0., z, w, d, z]);
    let input = plate([w, d, 2.], floor, |p| {
        for (key, v) in [("step", 1.), ("depth", 1.), ("allowance", 0.)] {
            p[key] = json!(v);
        }
        p["meshTolerance"] = json!(0.1);
    });
    let item = refuses(&input, &|item| {
        let levels: Vec<_> = item.rows.iter().map(|r| r[0][2]).collect();
        assert_eq!(levels, [-1., -1., -1.995, -1.995]);
        item.rows[..2]
            .iter_mut()
            .flatten()
            .for_each(|q| q[2] = -0.91);
    });
    assert_eq!(item.links, [[2.; 2], [0.5; 2], [-0.406; 2], [-0.406; 2]]);
}

/// Small request of the second review, as the editor would send it.
fn plate(size: [f64; 3], face: Value, edit: impl Fn(&mut Value)) -> Value {
    let z = -size[2];
    let mut p = json!({
        "operation": "rough", "tool": "flat", "diameter": 2, "flute": 10, "reach": 20,
        "step": 1.5, "depth": 0.125, "resolution": 0.5, "feed": 1200, "plunge": 300,
        "rpm": 18000, "safe": 2, "allowance": 0.625, "marginX": 0, "marginY": 0, "top": 0,
        "direction": "x", "areaMode": "stock", "meshMode": "adaptive", "meshTolerance": 0.5,
        "pathControl": "continuous", "originRef": "custom", "originX": 0, "originY": 0,
        "originZ": "custom", "originZValue": 0, "originAxis": "x+",
    });
    edit(&mut p);
    let [w, d, _] = size;
    let floor = [
        [0., 0., z, w, 0., z, w, d, z],
        [0., 0., z, w, d, z, 0., d, z],
    ];
    json!({"model": {"size": size, "triangles": [floor[0], floor[1], face]}, "p": p})
}

/// The same request over its floor alone, with the result of the reference.
fn slab(size: [f64; 3], edit: impl Fn(&mut Value)) -> Case {
    let (w, d, z) = (size[0], size[1], -size[2]);
    let input = plate(size, json!([0, 0, z, w, 0, z, w, d, z]), |p| {
        p["allowance"] = json!(0);
        p["meshTolerance"] = json!(0.1);
        edit(p);
    });
    reference_of(&input)
}

fn reference_of(input: &Value) -> Case {
    reference(&json!([{"id": "one", "input": input}]).to_string()).remove(0)
}

fn refused(input: &Value, what: &str) {
    assert_eq!(calculate(input).unwrap_err(), OUTSIDE, "{what}");
}

/// The diagonal of this G0 is free, and moving X first is not.
#[test]
fn a_rapid_owns_every_order_of_its_axes() {
    let corner = json!([0, 3, 0, 0.125, 3, 0, 0, 2.875, 0]);
    let input = plate([4., 3., 0.25], corner, |_| ());
    let item = Item::new(&input);
    let low = |v: &[f64; 2]| v[1] < 0.629;
    assert!(item.links[1..].iter().any(low), "{:?}", item.links);
    let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
    assert_eq!(item.verdict(&base), Err(Doubt::Link));
    refused(&input, "corner of the rapid");
    // The rapid to the second layer goes from (4, 3) to (0, 0). A plane along
    // it clears the straight way from a face in any of the two corners.
    let faces = [
        (json!([0, 3, 0, 0.125, 3, 0, 0, 2.875, 0]), [-0.6, 0.8]),
        (json!([4, 0, 0, 3.875, 0, 0, 4, 0.125, 0]), [0.6, -0.8]),
    ];
    for (face, side) in faces {
        let item = Item::new(&plate([4., 3., 0.25], face, |_| ()));
        let mut wrong = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        let [x, y] = side.map(|v| (v * proof::NORMAL as f64) as i128);
        wrong.link[2 * 3 + 2] = [x, y, 1];
        assert_eq!(item.verdict(&wrong), Err(Doubt::Link), "{side:?}");
    }

    let side = json!([-0.95, 0.5, 0, -0.95, 0.51, -2, -0.955, 0.5, -2]);
    let input = plate([6., 2., 2.], side, |p| {
        for k in ["step", "depth"] {
            p[k] = json!(1);
        }
        p["allowance"] = json!(0.121);
    });
    refused(&input, "face beside the blank");
}

/// The last position stays above the safe height of the program. Above the
/// faces, 0.635 mm would do. Only the final retraction would go down.
#[test]
fn the_last_retraction_never_descends() {
    for safe in [0.628, 0.635] {
        let corner = json!([0, 1.5, 0, 0.125, 1.5, 0, 0, 1.375, 0]);
        let input = plate([1.5, 1.5, 0.02], corner, |p| {
            p["depth"] = json!(1);
            p["meshTolerance"] = json!(0.15);
            p["safe"] = json!(safe);
        });
        let item = Item::new(&input);
        let ends: Vec<_> = item.rows.iter().map(|r| r[r.len() - 1][2]).collect();
        let (last, before) = ends.split_last().unwrap();
        assert!(
            *last > safe && before.iter().all(|z| *z <= safe),
            "{ends:?}"
        );
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        assert_eq!(item.verdict(&base), Err(Doubt::Link), "{safe}");
        refused(&input, "last retraction");
    }
}

/// The next row would start above the safe height, and its entry goes down.
#[test]
fn no_row_starts_above_the_safe_height() {
    let corner = json!([0, 3, 0, 0.125, 3, 0, 0, 2.875, 0]);
    let input = plate([1.5, 3., 0.02], corner, |p| {
        p["depth"] = json!(1);
        p["meshTolerance"] = json!(0.15);
        p["safe"] = json!(0.635);
    });
    let item = Item::new(&input);
    let below = |v: &Point| v[2] <= 0.635;
    assert!(item.rows.iter().all(|r| below(&r[r.len() - 1])));
    assert!(!below(&item.rows[2][0]), "{:?}", item.rows[2][0]);
    let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
    assert_eq!(item.verdict(&base), Err(Doubt::Link));
    refused(&input, "start of the last row");
}

/// The first and the last rapid cross the part from any place. Their height
/// keeps the allowance and 4 um over the highest face, wherever it is. The
/// only layer here leaves no other rapid over that face.
#[test]
fn the_safe_height_clears_every_face() {
    let middle = json!([1.9, 1.5, 0, 2.1, 1.5, 0, 2, 1.6, 0]);
    let item = |safe: f64| {
        Item::new(&plate([4., 3., 0.25], middle.clone(), |p| {
            p["depth"] = json!(1);
            p["safe"] = json!(safe);
        }))
    };
    let judge = |item: &Item| {
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        item.verdict(&base)
    };
    let low = item(0.628);
    assert!(low.rows.iter().all(|r| r[r.len() - 1][2] <= 0.628));
    assert_eq!(judge(&low), Err(Doubt::Link));
    refused(&low.input, "rapid at the safe height");
    assert_eq!(judge(&item(0.629)), Ok(()));
}

/// More positions than one program accepts end the proof at once.
#[test]
fn the_number_of_positions_is_limited() {
    let item = Item::new(&slab([4., 4., 2.], |_| ()).input);
    let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
    assert_eq!(item.verdict(&base), Ok(()));
    let (used, mut wrong) = (item.rows.iter().flatten().count(), item.clone());
    let last = wrong.rows[0][1];
    let extra = MAX_POINTS - used;
    wrong.rows[0].extend(vec![last; extra]);
    assert_eq!(wrong.verdict(&base), Err(Doubt::Inconclusive));
    wrong.rows[0].push(last);
    assert_eq!(wrong.verdict(&base), Err(Doubt::Budget));
}

/// Past the row budget of the reference, its message replaces this refusal.
#[test]
fn the_row_budget_of_the_reference_speaks_first() {
    let case = slab([250., 250., 4.], |p| {
        p["step"] = json!(0.01);
        p["depth"] = json!(0.5);
    });
    assert!(Item::bare(&case.input).request().is_some());
    assert_eq!(case.expected, json!(calculate(&case.input).unwrap_err()));
}

/// A level near a tie. Exact numbers and binary64 disagree on the last two,
/// and the program follows the reference.
#[test]
fn levels_follow_the_rounding_of_the_reference() {
    for (zero, size, depth, wanted) in [
        (0., 0.2, 0.1239995, -123),
        (0.13, 2., 1.00399999999, -1133),
        (0., 2., 0.99999999999, -1000),
    ] {
        let case = slab([1., 1., size], |p| {
            p["depth"] = json!(depth);
            p["step"] = json!(1);
            p["originZValue"] = json!(zero);
        });
        alike(&calculate(&case.input).unwrap(), &case);
        let item = Item::new(&case.input);
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        let first = (item.rows[0][0][2] - zero) * 1000.;
        assert_eq!(first.round() as i64, wanted);
        let moved = |by: f64| {
            let mut out = item.clone();
            out.rows[..2].iter_mut().flatten().for_each(|q| q[2] += by);
            out.judged(&base)
        };
        assert_eq!(moved(-0.001), Err(Doubt::Level), "{depth}");
        assert_eq!(moved(0.001), Ok(()), "{depth}");
    }
}

/// Math.round sends a tie towards +infinity of the model axis, so that the
/// program of a turned zero goes the other way. No neighbour is accepted.
#[test]
fn bands_and_ends_take_the_side_of_the_reference() {
    for axis in ["x+", "x-", "y+", "y-"] {
        let case = slab([1.0005, 1.0005, 0.6], |p| {
            p["originAxis"] = json!(axis);
            p["step"] = json!(0.6);
            p["depth"] = json!(0.3);
            for key in ["originX", "originY"] {
                p[key] = json!(0.25);
            }
        });
        alike(&calculate(&case.input).unwrap(), &case);
        let item = Item::new(&case.input);
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        let k = item.along();
        // Bands at -250, 250.25 and 750.5 um, and ends at -250 and 750.5 um.
        let place = |v: f64| ((v - 0.25) * 1000.).round() as i64;
        assert_eq!(place(item.rows[2][0][1 - k]), 751, "{axis}");
        assert_eq!(place(item.rows[1][0][k]), 751, "{axis}");
        for by in [-0.001, 0.001] {
            for (row, all, side) in [(2, true, 1 - k), (1, false, k)] {
                let mut wrong = item.clone();
                let n = if all { wrong.rows[row].len() } else { 1 };
                wrong.rows[row][..n].iter_mut().for_each(|q| q[side] += by);
                assert_eq!(wrong.judged(&base), Err(Doubt::Bands), "{axis} {by}");
            }
        }
    }
}

/// Bands closer than the contract admits, straight to the proof.
#[test]
fn each_band_keeps_its_own_position() {
    let input = plate(
        [1., 1., 0.2],
        json!([0, 0, -0.2, 1, 0, -0.2, 1, 1, -0.2]),
        |p| {
            p["allowance"] = json!(0);
            p["step"] = json!(1);
            p["depth"] = json!(1);
        },
    );
    let mut q = Item::new(&input).request().unwrap();
    let (w, d, z) = (1., 0.001, -0.2);
    q.size = [w, d, 0.2];
    q.faces = vec![
        [[0., 0., z], [w, 0., z], [w, d, z]],
        [[0., 0., z], [w, d, z], [0., d, z]],
    ];
    q.origin[1] = 0.0005;
    let judge = |q: &Request, rows: &Paths| {
        let work = Work::new(WORK, &|| false);
        let links = vec![[2.; 2]; rows.len()];
        let profile = raster::profile(&input["p"]);
        let found = witness::collect(q, profile, rows, &links, &work).unwrap();
        proof::certify(q, rows, &links, &found, &work)
    };
    q.step = 0.001;
    let row = |y: f64, a: f64, b: f64| vec![[a, y, -0.195], [b, y, -0.195]];
    let two = |y: f64| vec![row(0.0005, 0., 1.), row(y, 1., 0.)];
    assert_eq!(judge(&q, &two(0.0015)), Ok(()));
    assert_eq!(judge(&q, &two(0.0005)), Err(Doubt::Bands));
    // Four bands over two positions.
    q.step = 0.0003;
    let work = Work::new(WORK, &|| false);
    let rows = plan::rows(&q, raster::profile(&input["p"]), &work)
        .unwrap()
        .0;
    assert_eq!(rows.len(), 5);
    assert_eq!(judge(&q, &rows), Err(Doubt::Domain));
}

#[test]
fn interruption_and_budget_never_return_a_path() {
    each(|case| {
        let calls = Cell::new(0_usize);
        let run = |from: usize, to: usize| {
            calls.set(0);
            let stop = || {
                calls.set(calls.get() + 1);
                (from..=to).contains(&calls.get())
            };
            machine::calculate(&case.input, &stop)
        };
        assert!(run(1, 0).is_ok());
        let total = calls.get();
        // Brief signals and permanent ones, spread over the whole work.
        for k in 0..12 {
            let at = 1 + k * (total - 1) / 11;
            assert_eq!(run(at, at).unwrap_err(), "cancelled", "{} {at}", case.id);
            assert_eq!(
                run(at, usize::MAX).unwrap_err(),
                "cancelled",
                "{} {at}",
                case.id
            );
        }
        let item = Item::new(&case.input);
        let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
        let q = item.request().unwrap();
        let used = Work::new(WORK, &|| false);
        assert!(proof::certify(&q, &item.rows, &item.links, &base, &used).is_ok());
        let used = WORK - used.left.get();
        for k in 0..20 {
            let few = Work::new(used * k / 20, &|| false);
            let found = proof::certify(&q, &item.rows, &item.links, &base, &few);
            assert_eq!(found, Err(Doubt::Budget), "{}", case.id);
        }
    });
}

/// Half micrometres up to 20 mm, and both neighbours of each in binary64.
#[test]
fn every_tie_rounds_as_the_reference() {
    let body = r#"
        const view=new DataView(new ArrayBuffer(8)),out=[];
        for(let i=1;i<=40000;i++){
            view.setFloat64(0,i/2000);
            const bits=view.getBigUint64(0);
            for(const by of [-1n,0n,1n]){
                view.setBigUint64(0,bits+by);
                out.push(Number(view.getFloat64(0).toFixed(3)));
            }
        }
        return out;
    "#;
    let wanted = script(body, &json!(null));
    let mut wanted = wanted
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_f64().unwrap());
    for i in 1..=40_000 {
        let v = f64::from(i) / 2000.;
        for v in [v.next_down(), v, v.next_up()] {
            let expected = wanted.next().unwrap();
            for (v, expected) in [(v, expected), (-v, -expected)] {
                assert_eq!(round3(v).to_bits(), expected.to_bits(), "{v:?}");
            }
        }
    }
    assert!(wanted.next().is_none());
}

/// 0.0195 mm is just below its decimal value. The program writes 0.019, which
/// is under an allowance of 15.5 um and its 4 um.
#[test]
fn a_position_is_judged_where_the_program_puts_it() {
    let top = json!([0, 0, 0, 1, 0, 0, 1, 1, 0]);
    let mut input = plate([1., 1., 0.2], top, |p| {
        for (key, v) in [("step", 1.), ("depth", 1.), ("allowance", 0.0155)] {
            p[key] = json!(v);
        }
        p["meshTolerance"] = json!(0.1);
    });
    input["model"]["triangles"] = json!([[0, 0, 0, 1, 0, 0, 1, 1, 0], [0, 0, 0, 1, 1, 0, 0, 1, 0]]);
    let mut item = Item::new(&input);
    assert!(item.rows.iter().flatten().all(|q| q[2] == 0.02));
    let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
    assert_eq!(item.verdict(&base), Ok(()));
    item.rows[0][0][2] = 0.0195;
    assert_eq!(item.judged(&base), Err(Doubt::Sweep));
}

/// The reference keeps 0.5 mm over the blank. In binary64, 0.6 mm is 5.6e-18 mm
/// short of it over 0.1 mm. The program zero neither hides nor causes it.
#[test]
fn the_clearance_is_exact_wherever_the_zero_is() {
    let floor = json!([0, 0, -2, 1, 0, -2, 1, 3, -2]);
    for (top, safe, admitted) in [(0.1, 0.6, false), (0.125, 0.625, true), (0.3, 0.8, true)] {
        for zero in [0., 37., 38., 40., -40., 299.5] {
            let mut input = plate([1., 3., 2.], floor.clone(), |p| {
                p["depth"] = json!(1);
                p["top"] = json!(top);
                p["safe"] = json!(safe);
                p["allowance"] = json!(0);
                p["meshTolerance"] = json!(0.1);
                p["originZValue"] = json!(zero);
            });
            let list = input["model"]["triangles"].as_array_mut().unwrap();
            list.truncate(2);
            let what = format!("blank at {top} and zero at {zero}");
            let item = Item::new(&input);
            let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
            if admitted {
                assert_eq!(item.verdict(&base), Ok(()), "{what}");
                alike(&calculate(&input).unwrap(), &reference_of(&input));
            } else {
                assert_eq!(item.verdict(&base), Err(Doubt::Stock), "{what}");
                refused(&input, &what);
            }
        }
    }
}

/// Contacts, sweeps, and intervals by band, in the reference and here.
fn counted(rows: &Value) -> Vec<[Value; 2]> {
    let body = r#"
        const {createSurfaceOracle,generateToleranceSurface}=await import('./src/cam/3d/surface-resolution.js');
        return (data.length?data:twelve()).map(({id,input:{model,p}})=>{
            const {origin,limits}=generate(structuredClone(model),structuredClone(p));
            const real=createSurfaceOracle(model,p);
            const seen={contacts:0,sweeps:0,intervals:[]};
            const oracle={...real,
                contact(...at){seen.contacts++;return real.contact(...at);},
                violation(...at){seen.sweeps++;return real.violation(...at);},
                rowCertificates(...at){
                    const list=real.rowCertificates(...at);
                    seen.intervals.push(list.length);
                    return list;
                },
            };
            generateToleranceSurface(model,p,{origin,limits,clipLimits:row=>[row],oracle});
            return {id,input:{model,p},...seen};
        });
    "#;
    let found = script(body, rows);
    let pair = |r: &Value| {
        let input = json!({"model": r["input"]["model"], "p": r["input"]["p"]});
        let (q, work) = (
            Item::bare(&input).request().unwrap(),
            Work::new(WORK, &|| false),
        );
        let (contacts, sweeps, intervals) =
            plan::census(&q, raster::profile(&input["p"]), &work).unwrap();
        let mine = json!({"id": r["id"], "input": r["input"], "contacts": contacts,
            "sweeps": sweeps, "intervals": intervals});
        [mine, r.clone()]
    };
    found.as_array().unwrap().iter().map(pair).collect()
}

#[test]
fn the_planner_measures_what_the_reference_measures() {
    let rows = counted(&json!([]));
    let mut total = [0; 4];
    for [mine, reference] in &rows {
        assert_eq!(mine, reference);
        let bands = mine["intervals"].as_array().unwrap();
        let intervals: u64 = bands.iter().map(|v| v.as_u64().unwrap()).sum();
        let count = |key: &str| mine[key].as_u64().unwrap();
        let found = [
            count("contacts"),
            count("sweeps"),
            intervals,
            bands.len() as u64,
        ];
        (0..4).for_each(|i| total[i] += found[i]);
    }
    assert_eq!(rows.len(), 12);
    assert_eq!(total, [5582, 21108, 1130, 222]);
}

/// Every angle of the form with one decimal place, and others between them.
#[test]
fn the_cone_is_the_one_of_the_reference() {
    let body = r#"
        const {cutterProfile}=await import('./src/tools/cutter.js');
        const angles=[];
        for(let i=1;i<450;i++)angles.push(i/10);
        for(let i=0;i<20000;i++)angles.push(0.1+44.8*((i*0.6180339887498949)%1));
        return angles.map(taperAngle=>{
            const p={tool:'tapered-ball',diameter:2,flute:10,taperAngle};
            const {radius,tangentRadius,tangentZ}=cutterProfile(p);
            return [taperAngle,radius,1,tangentRadius,tangentZ,Math.tan(taperAngle*Math.PI/180)];
        });
    "#;
    let rows = script(body, &json!(null));
    let rows = rows.as_array().unwrap();
    assert_eq!(rows.len(), 20_449);
    let mut system = 0;
    for row in rows {
        let row: Vec<f64> = row.as_array().unwrap().iter().map(number).collect();
        let p = json!({"tool": "tapered-ball", "diameter": 2, "flute": 10, "taperAngle": row[0]});
        let found = raster::profile(&p).map(f64::to_bits);
        let wanted: Vec<_> = row[1..].iter().map(|v| v.to_bits()).collect();
        assert_eq!(found[..], wanted[..], "{}", row[0]);
        system += usize::from((row[0] * std::f64::consts::PI / 180.).tan() != row[5]);
    }
    // The system function would not do on Windows.
    assert!(system > 0 || !cfg!(windows));
}

/// One bit of this tangent moves two passes and six heights by 1 um.
#[test]
fn a_cone_at_the_border_of_a_micrometre() {
    let face = json!([6, 0, -0.5, 12, 0, -0.5, 12, 2, -0.5]);
    let mut input = plate([12., 2., 4.], face, |p| {
        for (key, v) in [
            ("taperAngle", 22.4),
            ("step", 0.7),
            ("feed", 1000.),
            ("rpm", 12000.),
            ("safe", 7.),
            ("depth", 4.),
            ("allowance", 0.10017642570336109),
            ("meshTolerance", 0.1),
        ] {
            p[key] = json!(v);
        }
        p["tool"] = json!("tapered-ball");
        p["direction"] = json!("y");
    });
    let p = input["p"].as_object_mut().unwrap();
    p.remove("reach");
    input["model"]["triangles"] = json!([
        [6, 0, -0.5, 12, 0, -0.5, 12, 2, -0.5],
        [6, 0, -0.5, 12, 2, -0.5, 6, 2, -0.5],
    ]);
    let found = calculate(&input).unwrap();
    assert_eq!(found["paths"][6][0][2], json!(-3.623));
    alike(&found, &reference_of(&input));
}

/// Two faces placed alike on both sides of one band give five candidates and
/// four intervals, as in the reference. The count never admits a motion.
#[test]
fn equal_intervals_are_counted_once() {
    let case = twelve().iter().find(|c| c.id == "surface-rough-x+ball");
    let mut input = case.unwrap().input.clone();
    let bands: Vec<_> = Item::new(&input).rows.iter().map(|r| r[0][0]).collect();
    let center = bands
        .iter()
        .copied()
        .find(|v| (5.0..7.).contains(v))
        .unwrap();
    let face = |d: f64| json!([center + d, 0, -4, center + d, 8, -4, center, 4, -4]);
    input["model"]["triangles"] = json!([face(-0.5), face(0.5)]);
    let rows = counted(&json!([{"id": "symmetric", "input": input}]));
    let [mine, reference] = &rows[0];
    assert_eq!(mine, reference);
    let intervals: Vec<_> = mine["intervals"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_u64().unwrap())
        .collect();
    let band = bands.iter().position(|v| *v == center).unwrap();
    assert_eq!((intervals[band], intervals.iter().sum::<u64>()), (4, 29));
    let case = reference_of(&input);
    alike(&calculate(&input).unwrap(), &case);
    let mut item = Item::new(&input);
    let base = item.evidence(&Work::new(WORK, &|| false)).unwrap();
    assert_eq!(item.verdict(&base), Ok(()));
    item.rows
        .iter_mut()
        .flatten()
        .filter(|q| q[2] < -3.8)
        .for_each(|q| q[2] -= 0.01);
    assert_eq!(item.judged(&base), Err(Doubt::Base));
}
