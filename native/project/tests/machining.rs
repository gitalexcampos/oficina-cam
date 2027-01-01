#![cfg(feature = "host")]
use oficina_parity::editor::{calculation::Target, commands::Ticket};
use oficina_project_probe::machining::{Executor, Selection};
use serde_json::{json, Value};
use std::{cell::Cell, sync::mpsc, thread};

fn input() -> (Selection, Value) {
    let file = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../artifacts/131/default-face/reference/classic-draft.json"
    );
    let source: Value = serde_json::from_slice(&std::fs::read(file).unwrap()).unwrap();
    let data = source["worker"]["request"].clone();
    let selected = Selection {
        session: Ticket::issue(),
        target: Target {
            project: "same".into(),
            setup: "setup".into(),
            revision: 2,
        },
        operation: 1,
        draft_revision: 1,
        tool: data["p"]["libraryToolId"].as_str().unwrap().into(),
    };
    (selected, data)
}

#[test]
fn interleave_cancel_during_generation_then_accept_only_the_current_attempt() {
    let (a, input) = input();
    let mut other = a.clone();
    other.session = Ticket::issue();
    let mut heavy = input.clone();
    heavy["p"]["step"] = json!(0.001);
    let mut left = Executor::default();
    let mut right = Executor::default();
    let job = left.begin(a.clone(), heavy).unwrap();
    let (entered, wait) = mpsc::sync_channel(0);
    let (proceed, release) = mpsc::sync_channel(0);
    let old = thread::spawn(move || {
        let count = Cell::new(0);
        let reply = job.run(|| {
            count.set(count.get() + 1);
            if count.get() == 80 {
                entered.send(()).unwrap();
                release.recv().unwrap();
            }
            false
        });
        (reply, count.get())
    });
    wait.recv().unwrap();
    let second = right
        .begin(other.clone(), input.clone())
        .unwrap()
        .run(|| false);
    left.cancel();
    let new = left.begin(a.clone(), input).unwrap();
    proceed.send(()).unwrap();
    let (reply, visits) = old.join().unwrap();
    assert_eq!(visits, 80, "generation continued after the signal");
    assert!(left.deliver(&a, reply).is_none());
    let b = right.deliver(&other, second).unwrap().unwrap();
    let result = left.deliver(&a, new.run(|| false)).unwrap().unwrap();
    assert_eq!(b, result);
    assert_eq!(b["face"]["cutPasses"], 73);
    assert_eq!(b["paths"][0].as_array().unwrap().len(), 146);
}

#[test]
fn late_success_and_failure_after_tab_setup_tool_and_draft_changes() {
    let (selection, request) = input();
    for failure in [false, true] {
        for event in 0..9 {
            let mut jobs = Executor::default();
            let mut current = selection.clone();
            let mut data = request.clone();
            if failure {
                data["p"]["diameter"] = json!(0);
            }
            let reply = jobs.begin(current.clone(), data).unwrap().run(|| false);
            match event {
                0 => current.session = Ticket::issue(),
                1 => current.target.project.push('x'),
                2 => current.target.setup.push('2'),
                3 => current.target.revision += 1,
                4 => current.operation += 1,
                5 => current.draft_revision += 1,
                6 => current.tool.push('2'),
                7 => jobs.cancel(),
                _ => {
                    let replacement = jobs.begin(current.clone(), request.clone()).unwrap();
                    assert!(jobs.deliver(&current, reply).is_none());
                    assert!(jobs
                        .deliver(&current, replacement.run(|| false))
                        .unwrap()
                        .is_ok());
                    continue;
                }
            }
            assert!(jobs.deliver(&current, reply).is_none());
        }
    }
}

#[test]
fn reject_missing_identity_and_review_without_replacing_the_live_request() {
    let (selection, request) = input();
    let mut jobs = Executor::default();
    let job = jobs.begin(selection.clone(), request.clone()).unwrap();
    let mut data = request.clone();
    data["needsAreaReview"] = json!(true);
    assert!(matches!(jobs.begin(selection.clone(),data),Err(e) if e=="GEOMETRY_REVIEW_REQUIRED"));
    let mut wrong = selection.clone();
    wrong.tool.push('X');
    assert!(jobs.begin(wrong, request).is_err());
    assert!(jobs.deliver(&selection, job.run(|| false)).unwrap().is_ok());
}
