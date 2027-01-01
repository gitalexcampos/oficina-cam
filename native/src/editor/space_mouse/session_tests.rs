//! Direct session and policy checks between the snapshots in tests/parity/device.
//! No platform callbacks, timers or transport are installed.
use super::automatic::{Action, Controller, Permission};
use super::data::{DEFAULT_BOX, IDENTITY};
use super::session::{Callback, Effect, Failure, Focus, Id, Preflight, Session, Status};

fn frame() -> Preflight<'static> {
    Preflight {
        matrix: &IDENTITY,
        view: &DEFAULT_BOX,
        model: &[0.; 6],
    }
}

fn focus() -> Focus {
    Focus {
        document_focused: true,
        ..Focus::default()
    }
}

fn session() -> Session {
    Session::new(true, 15000., focus())
}

fn begin(s: &mut Session) -> Id {
    s.connect(frame());
    let effects = s.effects();
    let [Effect::Connect(id, delay)] = effects.as_slice() else {
        panic!("{effects:?}");
    };
    assert_eq!(*delay, 15000.);
    assert!(s.gate(id).current);
    assert!(!s.gate(id).available());
    id.clone()
}

fn ready(s: &mut Session) -> Id {
    let id = begin(s);
    s.callback(&id, Callback::Opened);
    s.callback(&id, Callback::Created);
    assert!(matches!(s.effects().as_slice(),
        [Effect::Create(a), Effect::ClearTimeout(b), Effect::Focus(c)]
        if a.matches(&id) && b.matches(&id) && c.matches(&id)));
    assert!(s.gate(&id).available());
    id
}

#[test]
fn window_focus_before_document_focus_requires_a_new_focus_event() {
    let mut s = session();
    let id = ready(&mut s);
    s.refresh(Focus::default(), Some(true));
    s.refresh(focus(), None);
    assert!(!s.gate(&id).available());
    s.refresh(focus(), Some(true));
    assert!(s.gate(&id).available());
}

#[test]
fn preflight_needs_current_matrix_and_both_boxes_after_disconnect() {
    let mut s = session();
    ready(&mut s);
    s.disconnect();
    s.effects();
    for bad in [
        Preflight {
            matrix: &[],
            ..frame()
        },
        Preflight {
            matrix: &[f64::NAN; 16],
            ..frame()
        },
        Preflight {
            view: &[0.; 6],
            ..frame()
        },
        Preflight {
            model: &[1., 0., 0., 0., 0., 0.],
            ..frame()
        },
    ] {
        s.connect(bad);
        assert_eq!(s.status(), Status::Error(Failure::Frame));
        assert!(s.effects().is_empty());
    }
    ready(&mut s);
}

#[test]
fn nonfinite_timeouts_use_the_default_before_any_callbacks() {
    for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
        let mut s = Session::new(true, value, focus());
        let id = begin(&mut s);
        s.callback(&id, Callback::Start);
        s.callback(&id, Callback::PivotVisible(true));
        assert!(matches!(
            s.effects().as_slice(),
            [Effect::PivotVisible(false)]
        ));
        s.destroy();
        assert!(matches!(s.effects().as_slice(),
            [Effect::PivotVisible(false), Effect::ClearTimeout(t), Effect::Blur(b), Effect::Delete(d), Effect::Close(c)]
            if [t,b,d,c].iter().all(|i| i.matches(&id))));
        s.destroy();
        s.connect(frame());
        assert!(s.effects().is_empty());
    }
}

#[test]
fn sessions_do_not_share_identity_even_on_their_first_connection() {
    let mut a = session();
    let mut b = session();
    let first = ready(&mut a);
    let other = ready(&mut b);
    assert!(!first.matches(&other));
    assert!(a.gate(&first.clone()).available());
    assert!(!a.gate(&other).available());
    a.callback(&first, Callback::Start);
    for event in [
        Callback::Stop,
        Callback::Moving(false),
        Callback::PivotVisible(false),
        Callback::Failed(Failure::Lost),
    ] {
        a.callback(&other, event);
    }
    assert!(matches!(a.effects().as_slice(), [Effect::Moving(true)]));
    assert_eq!(a.status(), Status::Motion);
    for event in [Callback::Opened, Callback::Created] {
        a.callback(&other, event);
        assert!(matches!(a.effects().as_slice(),
            [Effect::Blur(x), Effect::Delete(y), Effect::Close(z)]
            if x.matches(&other) && y.matches(&other) && z.matches(&other)));
        assert!(a.gate(&first).available());
    }
}

#[test]
fn moving_and_start_differ_and_each_stop_hides_the_pivot() {
    let mut s = session();
    let id = ready(&mut s);
    s.callback(&id, Callback::Moving(true));
    assert_eq!(s.status(), Status::Connected);
    s.callback(&id, Callback::PivotVisible(true));
    s.callback(&id, Callback::Stop);
    s.callback(&id, Callback::Stop);
    assert!(matches!(
        s.effects().as_slice(),
        [
            Effect::Moving(true),
            Effect::PivotVisible(true),
            Effect::Moving(false),
            Effect::PivotVisible(false),
            Effect::PivotVisible(false),
        ]
    ));
    s.callback(&id, Callback::Start);
    s.callback(&id, Callback::Moving(false));
    assert_eq!(s.status(), Status::Motion);
    assert!(matches!(
        s.effects().as_slice(),
        [
            Effect::Moving(true),
            Effect::Moving(false),
            Effect::PivotVisible(false)
        ]
    ));
}

#[test]
fn every_focus_guard_stops_motion_and_blocks_new_input() {
    let mut s = session();
    let id = ready(&mut s);
    let guards: [fn(&mut Focus); 9] = [
        |f| f.document_focused = false,
        |f| f.hidden = true,
        |f| f.writing = true,
        |f| f.startup = true,
        |f| f.project_busy = true,
        |f| f.picking_area = true,
        |f| f.picking_tabs = true,
        |f| f.picking_zero = true,
        |f| f.dialog = true,
    ];
    for block in guards {
        let mut blocked = focus();
        block(&mut blocked);
        s.callback(&id, Callback::Moving(true));
        s.refresh(blocked, None);
        assert!(!s.gate(&id).available());
        assert!(matches!(s.effects().as_slice(), [
            Effect::Moving(true), Effect::Moving(false), Effect::PivotVisible(false), Effect::Blur(i)
        ] if i.matches(&id)));
        s.callback(&id, Callback::Start);
        s.callback(&id, Callback::Moving(true));
        s.callback(&id, Callback::PivotVisible(true));
        assert_eq!(s.status(), Status::Connected);
        assert!(matches!(
            s.effects().as_slice(),
            [Effect::PivotVisible(false), Effect::PivotVisible(false)]
        ));
        s.refresh(focus(), None);
        assert!(matches!(s.effects().as_slice(), [Effect::Focus(i)] if i.matches(&id)));
    }
    s.refresh(focus(), Some(false));
    s.refresh(focus(), None);
    assert!(!s.gate(&id).available());
    s.refresh(focus(), Some(true));
    assert!(s.gate(&id).available());
}

fn inspect(c: &mut Controller) -> Id {
    let actions = c.actions();
    let [Action::Inspect(id)] = actions.as_slice() else {
        panic!("{actions:?}");
    };
    id.clone()
}

#[test]
fn late_permission_cannot_cross_editors_or_replay_during_a_new_query() {
    let mut a = Controller::new(session(), false, None);
    let mut b = Controller::new(session(), false, None);
    a.start(true);
    b.start(true);
    let old = inspect(&mut a);
    let other = inspect(&mut b);
    a.resolve(&other, Some(Permission::Granted), frame());
    assert!(a.actions().is_empty());
    a.resolve(&old, Some(Permission::Unsupported), frame());
    assert!(a.manual());
    a.automatic(true);
    let next = inspect(&mut a);
    a.resolve(&old, Some(Permission::Granted), frame());
    assert!(a.actions().is_empty());
    a.resolve(
        &next,
        Some(Permission::Granted),
        Preflight {
            view: &[],
            ..frame()
        },
    );
    assert_eq!(a.status(), Status::Error(Failure::Frame));
    assert!(a.actions().is_empty());
    b.destroy();
    b.actions();
    b.resolve(&other, Some(Permission::Granted), frame());
    assert!(b.actions().is_empty());
}

#[test]
fn toggling_off_and_on_invalidates_the_already_pending_request() {
    let mut c = Controller::new(session(), false, None);
    c.start(true);
    let old = inspect(&mut c);
    c.set_enabled(false, true);
    c.set_enabled(true, true);
    c.resolve(&old, Some(Permission::Granted), frame());
    assert!(matches!(
        c.actions().as_slice(),
        [Action::Preference(false), Action::Preference(true)]
    ));
    assert_eq!(c.status(), Status::Initial);
    c.automatic(true);
    let actions = c.actions();
    let [Action::Deferred(next)] = actions.as_slice() else {
        panic!("{actions:?}");
    };
    assert!(!old.matches(next));
    c.resolve(next, None, frame());
    assert!(matches!(
        c.actions().as_slice(),
        [Action::Driver(Effect::Connect(..))]
    ));
}

fn connect(c: &mut Controller) -> Id {
    c.connect(frame());
    let actions = c.actions();
    let [Action::Driver(Effect::Connect(id, _))] = actions.as_slice() else {
        panic!("{actions:?}");
    };
    id.clone()
}

fn lose_connection(c: &mut Controller) -> Id {
    let id = connect(c);
    c.callback(&id, Callback::Opened);
    c.callback(&id, Callback::Created);
    c.actions();
    c.callback(&id, Callback::Failed(Failure::Lost));
    let actions = c.actions();
    let [.., Action::Schedule(retry)] = actions.as_slice() else {
        panic!("{actions:?}");
    };
    retry.clone()
}

#[test]
fn cancelled_retry_cannot_consume_a_new_timer_or_restart_after_teardown() {
    let mut c = Controller::new(session(), true, None);
    c.start(false);
    let old = lose_connection(&mut c);
    c.set_enabled(false, true);
    assert!(
        matches!(c.actions().as_slice(), [Action::Preference(false), Action::Cancel(i)] if i.matches(&old))
    );
    c.set_enabled(true, false);
    c.actions();
    let new = lose_connection(&mut c);
    c.retry(&old, true);
    assert!(c.actions().is_empty());
    c.retry(&new, true);
    assert!(matches!(c.actions().as_slice(), [Action::Deferred(_)]));
    c.retry(&new, true);
    c.destroy();
    assert!(!c
        .actions()
        .iter()
        .any(|a| matches!(a, Action::Cancel(_) | Action::Deferred(_))));
    c.retry(&new, true);
    assert!(c.actions().is_empty());
}

#[test]
fn stale_timeout_does_not_end_a_replacement_or_ready_connection() {
    let mut c = Controller::new(session(), true, None);
    let old = connect(&mut c);
    c.timeout(&old);
    assert_eq!(c.status(), Status::Error(Failure::Timeout));
    c.actions();
    let current = connect(&mut c);
    c.timeout(&old);
    assert_eq!(c.status(), Status::Connecting);
    assert!(c.actions().is_empty());
    c.callback(&current, Callback::Opened);
    c.callback(&current, Callback::Created);
    c.actions();
    c.timeout(&current);
    assert!(c.gate(&current).available());
    assert!(c.actions().is_empty());
}
