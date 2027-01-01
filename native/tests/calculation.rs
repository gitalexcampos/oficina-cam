//! Source correspondence in F1-TAREFAS.md. Jobs do not retain paths or models.
use oficina_parity::editor::{calculation::*, commands::Ticket};

fn context() -> Context {
    Context {
        session: Ticket::issue(),
        owner: None,
        generation: 3,
        allow_changes: true,
        aborted: false,
        now: 100,
        expires_at: None,
    }
}

fn target() -> Target {
    Target {
        project: "tab".into(),
        setup: "fixture".into(),
        revision: 5,
    }
}

fn draft(revision: u64) -> Draft {
    Draft {
        target: target(),
        id: "opaque".into(),
        revision,
    }
}

fn stage(jobs: &mut Jobs, c: &Context, targets: &[(u64, bool)]) -> (Ticket, Worker) {
    let job = jobs.start(target(), targets, None, c).unwrap();
    assert!(jobs.acknowledge(&job, true, c));
    assert!(!jobs.acknowledge(&job, true, c));
    jobs.bind(&job, draft(0), c).unwrap();
    let worker = jobs.begin_worker(Some(&job), c).unwrap();
    jobs.report(&job, 17, 0.8, c);
    jobs.result(&worker, 17, 2, Kernel::default(), c).unwrap();
    (job, worker)
}

#[test]
fn attempts_are_opaque_and_replaced_workers_do_not_publish_or_cancel_newer_work() {
    let c = context();
    let mut jobs = Jobs::default();
    let queued = jobs.start(target(), &[(17, false)], None, &c).unwrap();
    let manual = jobs.begin_worker(None, &c).unwrap();
    assert!(!jobs.acknowledge(&queued, true, &c));
    assert_eq!(jobs.get(&queued, &c).unwrap().state, State::Cancelled);
    assert!(jobs.current(&manual, &c));
    jobs.stop(&manual);
    let (first, old) = stage(&mut jobs, &c, &[(17, false)]);
    jobs.cancel(&first, &c).unwrap();
    let (second, next) = stage(&mut jobs, &c, &[(17, false)]);
    jobs.stop(&old);
    assert!(jobs.current(&next, &c));
    assert_eq!(
        jobs.result(&old, 17, 2, Kernel::default(), &c),
        Err(Refusal::Expired)
    );
    assert_eq!(
        jobs.publish(&first, &draft(1), &[17], &c, || unreachable!()),
        Err(Refusal::Expired)
    );
    assert!(!jobs.tick(&first, c.now + 1_800_001));
    assert!(jobs.current(&next, &c));
    let mut other = Jobs::default();
    let (_, other_worker) = stage(&mut other, &c, &[(17, false)]);
    assert!(!other.current(&next, &c));
    assert!(!jobs.current(&other_worker, &c));
    jobs.publish(&second, &draft(1), &[17], &c, || Ok(6))
        .unwrap();
    assert_eq!(jobs.cancel(&second, &c), Ok(State::Completed));
}

#[test]
fn evidence_survives_only_as_an_owned_snapshot_and_requires_every_row() {
    let mut c = context();
    let mut jobs = Jobs::default();
    let (id, _) = stage(&mut jobs, &c, &[(17, false), (18, false)]);
    let mut foreign = c.clone();
    foreign.owner = Some(Ticket::issue());
    assert_eq!(jobs.get(&id, &foreign), Err(Refusal::NotFound));
    assert_eq!(jobs.cancel(&id, &foreign), Err(Refusal::NotFound));
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17, 18], &c, || unreachable!()),
        Err(Refusal::Failed)
    );
    let second = jobs.begin_worker(Some(&id), &c).unwrap();
    jobs.report(&id, 18, 1.5, &c);
    jobs.report(&id, 18, 0.25, &c);
    c.now += 4;
    let kernel = Kernel {
        version: Some(3),
        calls: -1,
        completed: i64::MAX,
        available: None,
        fallback: Some(Fallback::Unavailable),
    };
    jobs.result(&second, 18, 3, kernel, &c).unwrap();
    let mut stale = c.clone();
    stale.allow_changes = false;
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17, 18], &stale, || unreachable!()),
        Err(Refusal::Expired)
    );
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17, 18], &c, || Err(Refusal::Conflict)),
        Err(Refusal::Conflict)
    );
    assert_eq!(jobs.get(&id, &c).unwrap().target.revision, 5);
    jobs.publish(&id, &draft(1), &[17, 18], &c, || Ok(6))
        .unwrap();
    jobs.warn(&id);
    let mut receipt = jobs.get(&id, &c).unwrap();
    assert!(receipt.refresh_warning);
    assert_eq!(receipt.completed, 2);
    let row = &mut receipt.operations[1];
    assert_eq!(row.fraction, Some(0.25));
    let e = row.evidence.as_mut().unwrap();
    assert_eq!(
        (e.calls, e.completed, e.version, e.elapsed_ms, e.path_bytes),
        (0, 0, None, 4, 72)
    );
    assert!(e.accepted);
    e.accepted = false;
    assert!(
        jobs.get(&id, &c).unwrap().operations[1]
            .evidence
            .unwrap()
            .accepted
    );
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17, 18], &c, || unreachable!()),
        Err(Refusal::Expired)
    );
}

#[test]
fn memory_counts_inputs_without_reserving_them_and_cancellation_discards_staging() {
    let c = context();
    let mut jobs = Jobs::new(Limits {
        max_bytes: 96,
        ..Limits::default()
    })
    .unwrap();
    let (id, _) = stage(&mut jobs, &c, &[(17, false)]);
    for _ in 0..2 {
        jobs.check_input(&id, 0, 2, &c).unwrap();
    }
    assert_eq!(jobs.check_input(&id, 1, 0, &c), Err(Refusal::Memory));
    assert_eq!(jobs.check_input(&id, 0, 4, &c), Err(Refusal::Memory));
    assert_eq!(
        jobs.check_input(&id, u64::MAX, u64::MAX, &c),
        Err(Refusal::Memory)
    );
    assert_eq!(jobs.reserve(&id, 49, &c), Err(Refusal::Memory));
    jobs.reserve(&id, 48, &c).unwrap();
    assert_eq!(jobs.reserve(&id, 1, &c), Err(Refusal::Memory));
    jobs.cancel(&id, &c).unwrap();
    let row = jobs.get(&id, &c).unwrap().operations.remove(0);
    assert_eq!(row.state, RowState::Discarded);
    assert!(!row.evidence.unwrap().accepted);
}

#[test]
fn hard_deadlines_mask_expired_sessions_and_release_the_slot() {
    let mut c = context();
    let mut jobs = Jobs::new(Limits {
        max_ms: 10,
        ..Limits::default()
    })
    .unwrap();
    let (id, worker) = stage(&mut jobs, &c, &[(17, false)]);
    assert!(!jobs.tick(&id, 109));
    c.now = 110;
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17], &c, || unreachable!()),
        Err(Refusal::Time)
    );
    assert!(jobs.tick(&id, c.now));
    assert_eq!(
        jobs.get(&id, &c).unwrap().state,
        State::Failed(Refusal::Time)
    );
    assert!(!jobs.current(&worker, &c));
    assert_eq!(
        jobs.publish(&id, &draft(1), &[17], &c, || unreachable!()),
        Err(Refusal::Expired)
    );
    c.expires_at = Some(112);
    let (next, _) = stage(&mut jobs, &c, &[(17, false)]);
    c.now = 112;
    assert!(jobs.tick(&next, c.now));
    assert_eq!(jobs.get(&next, &c), Err(Refusal::NotFound));
    c.now += 1_800_000;
    assert_eq!(jobs.get(&id, &c), Err(Refusal::NotFound));
}

#[test]
fn input_lease_and_explicit_revocation_are_scoped() {
    let c = context();
    let mut jobs = Jobs::default();
    let input = jobs.reserve_input().unwrap();
    assert!(matches!(
        jobs.start(target(), &[], None, &c),
        Err(Refusal::Busy)
    ));
    jobs.begin_worker(None, &c).unwrap();
    let next = jobs.reserve_input().unwrap();
    jobs.release_input(&input);
    assert!(jobs.input_current(&next));
    jobs.release_input(&next);
    let (id, w) = stage(&mut jobs, &c, &[(17, false)]);
    jobs.revoke(&id, c.now);
    assert!(!jobs.current(&w, &c));
    assert_eq!(jobs.get(&id, &c), Err(Refusal::NotFound));
}

#[test]
fn transient_and_unknown_failures_do_not_leak_diagnostics() {
    let c = context();
    for code in [
        Refusal::Expired,
        Refusal::NotFound,
        Refusal::InvalidArgument,
    ] {
        let mut jobs = Jobs::default();
        let (id, _) = stage(&mut jobs, &c, &[(17, false)]);
        jobs.settle(&id, false, Some(code), &c);
        assert_eq!(
            jobs.get(&id, &c).unwrap().state,
            State::Failed(Refusal::Failed)
        );
    }
    assert!(Jobs::new(Limits {
        history: 0,
        ..Limits::default()
    })
    .is_err());
    assert!(Jobs::new(Limits {
        max_ms: 0,
        ..Limits::default()
    })
    .is_err());
}

#[test]
fn progress_remains_monotone_across_unknown_and_reverse_reports_until_reset() {
    let mut bar = ProgressBar::default();
    bar.update(None, 0., 0.);
    assert!(bar.visible && bar.value.is_none());
    bar.update(None, 3., 4.);
    for value in [0.2, -1., f64::NAN, 0.5] {
        bar.update(Some(value), 0., 0.);
        assert_eq!(bar.value, Some(0.75));
    }
    bar.update(Some(1.5), 0., 0.);
    assert_eq!(bar.value, Some(1.));
    bar.clear();
    assert!(!bar.visible && bar.value.is_none());
}
