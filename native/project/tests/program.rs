//! F1 controller contracts only. The Faceamento test below uses the actual kernel.
#![cfg(feature = "host")]
#[path = "program/differential.rs"]
mod differential;
use oficina_parity::editor::commands::{Access, Action, Context, Lease, Origin};
use oficina_project_probe::program::*;
#[cfg(not(target_arch = "wasm32"))]
use oficina_project_probe::{face_host::FaceSession, Example};
use serde_json::{json, Value};
#[cfg(not(target_arch = "wasm32"))]
use std::{fs, path::Path};

fn row(id: u64, family: &str) -> Value {
    json!({"id":id,"toolNumber":1,"name":"A","selected":true,"needsAreaReview":false,
        "parameters":{"operation":family,"diameter":6.5,"tool":"flat","pathControl":"continuous","meshMode":"adaptive"}})
}
fn open(rows: &[Value]) -> Program<u64> {
    Program::open(rows, Guards::default()).unwrap()
}
fn ok(id: u64) -> Result<Outcome<u64>, Failure> {
    Ok(Outcome::checked(id, true, true, true))
}
fn states(p: &Program<u64>) -> Vec<&'static str> {
    p.ordered()
        .map(|r| p.state(r["id"].as_u64().unwrap()).unwrap().key())
        .collect()
}
fn run(p: &mut Program<u64>) {
    let mut job = p.recalculate(None).unwrap();
    loop {
        let id = job.id().unwrap();
        assert!(job.input().is_ok());
        let Some(next) = p.finish(&job, ok(id), None).unwrap() else {
            break;
        };
        job = next;
    }
}

#[cfg(not(target_arch = "wasm32"))]
#[test]
fn portable_unchecked_is_not_a_transient_path_or_permission() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
    let bytes = |s: &str| fs::read(dir.join(s)).unwrap();
    let source =
        Example::from_before(&bytes("project-oracle/sample/classic-before.ofcam")).unwrap();
    let checked = bytes("ref-classic/demo.ofcam");
    let unchecked = bytes("f1-selection/unchecked.ofcam");
    let mut s = FaceSession::open(source.reopen(&unchecked).unwrap()).unwrap();
    assert!(!s.selected() && !s.highlighted() && !s.eligible() && s.result().is_none());
    s.calculate().unwrap();
    assert_eq!(s.state(), "ready");
    assert!(!s.eligible() && s.visible().is_none());
    assert!(s.bytes().unwrap() == unchecked);
    let path = s.result().unwrap().drawing.segments.clone();
    s.select(true).unwrap();
    assert!(s.eligible() && !s.highlighted() && s.bytes().unwrap() == checked);
    assert_eq!(s.visible().unwrap().drawing.segments, path);
    s.select(false).unwrap();
    assert!(!s.eligible() && s.bytes().unwrap() == unchecked);
    for key in [
        "selected",
        "toolNumber",
        "id",
        "result",
        "needsAreaReview",
        "flatDrillAuthorized",
    ] {
        let mut f: Value = serde_json::from_slice(&unchecked).unwrap();
        f["operations"][0][key] = json!(0);
        assert!(
            source.reopen(&serde_json::to_vec(&f).unwrap()).is_err(),
            "{key}"
        );
    }
}

#[test]
fn cancelling_a_parallel_edit_preserves_only_the_original_fixed_result() {
    let mut p = open(&[]);
    let mut initial = row(1, "parallel");
    initial["parameters"]["meshMode"] = json!("fixed");
    initial["parameters"]["parallelAngle"] = json!(-22.5);
    p.start(initial).unwrap();
    let old = p.calculate().unwrap();
    p.finish(&old, ok(42), None).unwrap();
    let id = p.save(|_| true).unwrap();
    let saved = p.operation(id).unwrap().clone();
    assert_eq!(saved["parameters"]["meshMode"], "fixed");
    p.edit(id).unwrap();
    assert!(p.preview().is_none());
    let mut changed = p.active().unwrap()["parameters"].clone();
    changed["parallelAngle"] = json!(37.);
    p.change(changed, None).unwrap();
    let pending = p.calculate().unwrap();
    assert!(p.cancel());
    assert!(p.finish(&pending, ok(43), None).is_err());
    assert!(p.preview().is_none());
    p.discard().unwrap();
    assert_eq!(p.operation(id), Some(&saved));
    assert_eq!(p.result(id), Some(&42));
    p.edit(id).unwrap();
    assert_eq!(p.active().unwrap()["parameters"]["meshMode"], "adaptive");
    assert_eq!(p.active().unwrap()["parameters"]["parallelAngle"], -22.5);
    assert!(p.preview().is_none());
}

#[test]
fn add_park_resume_discard_update_identity() {
    let mut p = open(&[]);
    p.start(row(1, "face")).unwrap();
    let j = p.calculate().unwrap();
    p.finish(&j, ok(42), None).unwrap();
    assert!(p.result(1).is_none() && p.preview() == Some(&42));
    assert_eq!(p.save(|_| false), Err(Refusal::Sequence));
    assert_eq!(p.preview(), Some(&42));
    assert_eq!(p.save(|_| true), Ok(1));
    p.select(1, false).unwrap();
    assert_eq!(p.highlight(), Some(1));
    p.edit(1).unwrap();
    let mut changed = p.active().unwrap()["parameters"].clone();
    changed["diameter"] = json!(6.35);
    p.change(changed.clone(), Some("diameter")).unwrap();
    assert_eq!(states(&p), ["dirty"]);
    p.start(row(2, "parallel")).unwrap();
    assert_eq!(p.remove(1), Err(Refusal::Pending));
    p.change(row(2, "parallel")["parameters"].clone(), Some("diameter"))
        .unwrap();
    p.metadata("B", 2, None).unwrap();
    p.edit(1).unwrap();
    assert_eq!(p.shelf().count(), 1);
    assert_eq!(p.active().unwrap()["parameters"], changed);
    assert_eq!(p.preview(), None);
    p.discard().unwrap();
    assert_eq!(p.result(1), Some(&42));
    p.resume(0).unwrap();
    assert_eq!(p.active().unwrap()["name"], "B");
    assert_eq!(p.save(|_| true), Ok(2));
    p.edit(1).unwrap();
    p.change(changed.clone(), None).unwrap();
    assert_eq!(
        p.change(row(2, "parallel")["parameters"].clone(), None),
        Err(Refusal::Family)
    );
    let j = p.calculate().unwrap();
    p.finish(&j, ok(43), None).unwrap();
    assert_eq!(p.result(1), Some(&42));
    assert_eq!(p.save(|_| true), Ok(1));
    assert_eq!(p.result(1), Some(&43));
    assert_eq!(p.operation(1).unwrap()["parameters"], changed);
    assert_eq!(p.chosen(), [2]);
    assert_eq!(states(&p), ["ready", "pending"]);
    p.move_row(1, false).unwrap();
    assert_eq!(states(&p), ["pending", "ready"]);
    p.remove(1).unwrap();
    assert_eq!(p.highlight(), None);
    p.clear().unwrap();
    assert_eq!(p.ordered().count(), 0);
}

#[test]
fn generation_cancel_detach_and_independent_preview() {
    let inputs = [row(1, "face"), row(2, "parallel")];
    let mut p = open(&inputs);
    let first = p.recalculate(None).unwrap();
    let second = p.finish(&first, ok(1), None).unwrap().unwrap();
    assert_eq!(second.progress(), (1, 2));
    assert_eq!(states(&p), ["ready", "calculating"]);
    assert_eq!(p.select(1, false), Err(Refusal::Busy));
    assert!(p.cancel());
    let again = p.recalculate(Some(2)).unwrap();
    assert_eq!(p.finish(&second, ok(22), None).unwrap_err(), Refusal::Stale);
    assert_eq!(p.result(1), Some(&1));
    assert_eq!(p.result(2), None);
    let mut other = open(&inputs);
    let own = other.recalculate(Some(2)).unwrap();
    assert_eq!(
        other.finish(&again, ok(22), None).unwrap_err(),
        Refusal::Stale
    );
    other.finish(&own, ok(2), None).unwrap();
    p.set_guards(Guards {
        inactive: true,
        ..Default::default()
    });
    assert_eq!(p.finish(&again, ok(22), None).unwrap_err(), Refusal::Stale);
    p.set_guards(Guards::default());
    assert_eq!(states(&p), ["ready", "stale"]);
    p.start(row(3, "face")).unwrap();
    let draft = p.calculate().unwrap();
    p.finish(&draft, ok(7), None).unwrap();
    run(&mut p);
    assert_eq!(p.preview(), Some(&7));
    let old = p.calculate().unwrap();
    p.change(row(3, "face")["parameters"].clone(), None)
        .unwrap();
    assert_eq!(p.finish(&old, ok(9), None).unwrap_err(), Refusal::Stale);
    assert!(p.preview().is_none());
    assert!(p.eligible(|_| true));
}

#[test]
fn review_collision_stale_fixture_error_and_retry() {
    let mut p = open(&[row(1, "face")]);
    run(&mut p);
    p.model_changed(|params| {
        params["areaMode"] = json!("faces");
        true
    });
    assert_eq!(states(&p), ["review"]);
    let j = p.recalculate(None).unwrap();
    assert_eq!(j.input(), Err(Refusal::Review));
    p.finish(&j, ok(1), None).unwrap();
    assert_eq!(states(&p), ["review"]);
    assert!(p.result(1).is_none());
    p.edit(1).unwrap();
    assert!(matches!(p.review(false), Err(Refusal::Area(_))));
    let mut new = p.active().unwrap()["parameters"].clone();
    new["areaFaces"] = json!([7]);
    p.change(new, None).unwrap();
    p.review(false).unwrap();
    assert_eq!(states(&p), ["review"]);
    p.save(|_| true).unwrap();
    let j = p.recalculate(None).unwrap();
    p.finish(&j, Err(Failure::Collision("fixture".into())), None)
        .unwrap();
    assert_eq!(states(&p), ["collision"]);
    assert!(!p.eligible(|_| true));
    p.fixtures_changed();
    assert_eq!(states(&p), ["stale"]);
    let j = p.recalculate(None).unwrap();
    p.finish(&j, Err(Failure::Calculation("test".into())), None)
        .unwrap();
    assert_eq!(states(&p), ["error"]);
    for (holder, fixture) in [(false, true), (true, false)] {
        let j = p.recalculate(None).unwrap();
        p.finish(&j, Ok(Outcome::checked(1, true, holder, fixture)), None)
            .unwrap();
        assert_eq!(states(&p), ["stale"]);
        assert!(!p.eligible(|_| true));
    }
    run(&mut p);
    assert_eq!(states(&p), ["ready"]);
    assert!(p.eligible(|_| true) && !p.eligible(|_| false));
    p.set_guards(Guards {
        invalid_origin: true,
        ..Default::default()
    });
    assert!(!p.eligible(|_| true));
    p.setup_changed(&json!({"marginX":2}));
    assert_eq!(states(&p), ["stale"]);
    assert!(p.result(1).is_none());
}

fn grant() -> (Lease, Context) {
    (
        Lease {
            origin: Origin::Assistant,
            action: Action::Calculate,
            session: 3,
            generation: 7,
            revision: 0,
            expires: 20,
            allow_changes: true,
            approved: true,
        },
        Context {
            session: 3,
            generation: 7,
            revision: 0,
            now: 3,
            active: true,
            pending_edits: false,
            aborted: false,
            mode: Access::Ask,
        },
    )
}

#[test]
fn no_implicit_access_no_late_publish() {
    let mut p = open(&[row(1, "face")]);
    let (mut lease, c) = grant();
    for denied in [
        Lease {
            approved: false,
            ..lease
        },
        Lease {
            generation: 8,
            ..lease
        },
        Lease {
            revision: 1,
            ..lease
        },
        Lease {
            action: Action::Edit,
            ..lease
        },
        Lease {
            origin: Origin::Plugin,
            approved: false,
            ..lease
        },
    ] {
        assert_eq!(
            p.request_recalculation(None, denied, c).unwrap_err(),
            Refusal::Permission
        );
        assert_eq!(p.changes().revision, 0);
    }
    let live = c;
    for absent in [
        None,
        Some(Context { revision: 1, ..c }),
        Some(Context { session: 4, ..live }),
        Some(Context { now: 20, ..live }),
        Some(Context {
            mode: Access::Read,
            ..live
        }),
        Some(Context {
            aborted: true,
            ..live
        }),
    ] {
        let j = p.request_recalculation(None, lease, c).unwrap();
        assert_eq!(
            p.finish(&j, ok(1), absent).unwrap_err(),
            Refusal::Permission
        );
        assert!(p.result(1).is_none() && p.changes().revision == 0);
        assert_eq!(p.finish(&j, ok(2), Some(live)).unwrap_err(), Refusal::Stale);
    }
    let j = p.request_recalculation(None, lease, c).unwrap();
    p.finish(&j, ok(2), Some(live)).unwrap();
    let live = Context { revision: 1, ..c };
    lease.action = Action::Selection;
    lease.revision = 1;
    assert_eq!(
        p.select_request(&[1, 9], lease, live),
        Err(Refusal::Missing)
    );
    assert_eq!(p.chosen(), [1]);
    p.select_request(&[], lease, live).unwrap();
    assert_eq!(p.changes().revision, 2);
    assert!(p.chosen().is_empty() && p.result(1) == Some(&2));
    assert!(external_dependency(
        &[
            json!({"id":1,"stockFrom":2}),
            json!({"id":2,"externalOperation":{"id":"x"}})
        ],
        json!(1)
    ));
    p.set_guards(Guards {
        external_dependency: true,
        ..Default::default()
    });
    assert_eq!(p.recalculate(None).unwrap_err(), Refusal::External);
}

#[test]
fn assisted_batch_publishes_once_and_never_partially() {
    let mut p = open(&[row(1, "face"), row(2, "parallel")]);
    run(&mut p);
    p.edit(1).unwrap();
    let (grant, c) = grant();
    let lease = Lease {
        revision: p.changes().revision,
        ..grant
    };
    let live = Some(Context {
        revision: lease.revision,
        ..c
    });
    let epoch = p.simulation_epoch();
    for attempt in 0..=4 {
        let j = p.request_recalculation(None, lease, live.unwrap()).unwrap();
        let second = p.finish(&j, ok(11), live).unwrap().unwrap();
        assert_eq!(
            (p.result(1), p.result(2), p.preview()),
            (Some(&1), Some(&2), Some(&1))
        );
        assert_eq!(
            (p.changes().revision, p.simulation_epoch()),
            (lease.revision, epoch)
        );
        match attempt {
            0 => {
                assert!(p.cancel());
            }
            1 => assert_eq!(
                p.finish(&second, Err(Failure::Collision("fixture".into())), live)
                    .unwrap_err(),
                Refusal::Sequence
            ),
            2 => assert_eq!(
                p.finish(&second, Ok(Outcome::checked(22, true, false, true)), live)
                    .unwrap_err(),
                Refusal::Sequence
            ),
            3 => assert_eq!(
                p.finish(&second, ok(22), None).unwrap_err(),
                Refusal::Permission
            ),
            _ => {
                assert!(p.finish(&second, ok(22), live).unwrap().is_none());
            }
        }
        assert_eq!(p.finish(&second, ok(33), live).unwrap_err(), Refusal::Stale);
    }
    assert_eq!(
        (p.result(1), p.result(2), p.preview()),
        (Some(&11), Some(&22), Some(&11))
    );
    assert_eq!(
        (p.changes().revision, p.simulation_epoch()),
        (lease.revision + 1, epoch + 1)
    );
    p.set_guards(Guards {
        cavity_worker: true,
        ..Default::default()
    });
    assert_eq!(p.recalculate(None).unwrap_err(), Refusal::Busy);
}

#[test]
fn journal_bound_to_session_and_revision_without_cached_paths() {
    let mut p = open(&[row(1, "face")]);
    let mut journal = Journal::default();
    run(&mut p);
    p.edit(1).unwrap();
    let (_, key) = journal.record(&mut p, 1, |p| p.select(1, false).unwrap());
    let key = key.unwrap();
    let (_, next) = journal.record(&mut p, 1, |p| p.remove(1).unwrap());
    assert_eq!(
        journal.restore(&mut p, &key, false),
        Err(UndoError::Changed)
    );
    journal.restore(&mut p, &next.unwrap(), false).unwrap();
    assert_eq!(journal.restore(&mut p, &key, true), Err(UndoError::Busy));
    assert_eq!(
        journal.restore(&mut open(&[]), &key, false),
        Err(UndoError::Tab)
    );
    journal.restore(&mut p, &key, false).unwrap();
    assert!(
        p.autosave_paused() && p.changes().dirty && p.preview().is_none() && p.result(1).is_none()
    );
    assert_eq!(p.chosen(), [1]);
    p.metadata("B", 1, None).unwrap();
    p.metadata("A", 1, None).unwrap();
    assert!(!p.editing_dirty());
    let mut keys = vec![];
    for i in 0..9 {
        keys.push(
            journal
                .record(&mut p, 2, |p| p.select(1, i % 2 == 0).unwrap())
                .1
                .unwrap(),
        );
    }
    assert_eq!(
        journal.restore(&mut p, &keys[0], false),
        Err(UndoError::Expired)
    );
}

#[test]
fn live_model_restricts_plunging_and_checks_assembly_before_dispatch() {
    use oficina_project_probe::{drafts::plunge::Selection, tooling::Library};
    let lib = Library::factory().unwrap();
    let flat = lib.tools().iter().find(|t| t["toolNumber"] == 25).unwrap();
    for assembly in [false, true] {
        let mut drill = row(1, "drill");
        drill["parameters"]["drillCycle"] = json!("simple");
        let mut p = open(&[drill]);
        let mut flags = Guards::default();
        flags.model.assembly = assembly;
        flags.model.indexed = !assembly;
        p.set_guards(flags);
        p.edit(1).unwrap();
        let key = p.editor_ticket().unwrap();
        assert!(matches!(
            p.use_tool(&key, &lib, flat, true),
            Err(Refusal::Plunge(_))
        ));
        assert!(matches!(p.choose(Selection::Tool), Err(Refusal::Plunge(_))));
        assert_eq!(p.changes().revision, 0);
        assert!(matches!(p.calculate(), Err(Refusal::Plunge(_))));
        p.discard().unwrap();
        assert!(matches!(p.recalculate(None), Err(Refusal::Plunge(_))));
        assert!(p.running().is_none());
    }
    let mut inputs = [row(1, "face"), row(2, "parallel"), row(3, "parallel")];
    inputs[2]["parameters"]["assemblyIds"] = json!(["piece"]);
    let mut p = open(&inputs);
    let mut flags = Guards::default();
    flags.model.assembly = true;
    p.set_guards(flags);
    assert_eq!(p.recalculate(Some(1)).unwrap_err(), Refusal::Invalid);
    p.assembly_targets(Some(&[json!("other")]));
    assert_eq!(p.recalculate(Some(2)).unwrap_err(), Refusal::Invalid);
    assert_eq!(p.recalculate(Some(3)).unwrap_err(), Refusal::Invalid);
    let face = p.recalculate(Some(1)).unwrap();
    p.finish(&face, ok(1), None).unwrap();
    assert_eq!(p.result(1), Some(&1));
    p.assembly_targets(Some(&[json!("piece")]));
    assert!(p.result(1).is_none());
    let job = p.recalculate(Some(3)).unwrap();
    p.assembly_targets(None);
    assert_eq!(p.finish(&job, ok(3), None).unwrap_err(), Refusal::Stale);
}

#[test]
fn changing_a_finish_number_invalidates_only_the_coupled_sweeps() {
    for tool in ["form", "t-slot", "keyhole", "dovetail", "flat"] {
        let mut input = row(1, if tool == "form" { "parallel" } else { "trace" });
        let p = &mut input["parameters"];
        p["tool"] = json!(tool);
        let field = if tool == "form" {
            p["formRoughTool"] = json!({"tool":"flat","diameter":6.35});
            "formFinishNumber"
        } else {
            p["jointType"] = json!("male");
            "jointFinishNumber"
        };
        p[field] = json!(1);
        let mut p = open(&[input]);
        run(&mut p);
        p.edit(1).unwrap();
        p.metadata("B", 1, None).unwrap();
        assert_eq!(p.preview(), Some(&1));
        p.metadata("B", 7, None).unwrap();
        assert_eq!(p.preview().is_some(), tool == "flat");
        if tool != "flat" {
            assert_eq!(p.active().unwrap()["parameters"][field], 7);
        }
        p.save(|_| true).unwrap();
        assert_eq!(p.result(1).is_some(), tool == "flat");
    }
}

#[test]
fn family_and_review_guards_precede_dispatch() {
    let mut p = open(&[]);
    for family in ["zContour", "scallop"] {
        p.start(row(1, family)).unwrap();
        assert_eq!(p.calculate().unwrap_err(), Refusal::Preclear);
        p.discard().unwrap();
    }
    let mut drill = row(1, "drill");
    drill["parameters"]["flatDrillAuthorized"] = json!(true);
    assert_eq!(p.start(drill).unwrap_err(), Refusal::Invalid);
    p.start(row(1, "drill")).unwrap();
    assert!(matches!(p.calculate(), Err(Refusal::Plunge(_))));
    assert!(p.running().is_none() && p.pending());
    assert!(Program::<u64>::open(&[row(1, "face"), row(1, "drill")], Guards::default()).is_err());
    let twenty: Vec<_> = (1..=20).map(|i| row(i, "face")).collect();
    let mut full = open(&twenty);
    assert_eq!(full.start(row(21, "parallel")), Err(Refusal::Limit));
    full.edit(7).unwrap();
    assert_eq!(full.metadata("B", 1000, None), Err(Refusal::Invalid));
    assert_eq!(full.editing_id(), Some(7));
}
