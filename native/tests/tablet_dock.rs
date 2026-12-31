use oficina_parity::editor::tablet_dock::{Drawer::*, Request::*};

#[test]
fn restore_and_cancel_leave_simulation_open() {
    let mut dock = Inspector;
    for (request, expected) in [
        (FoldInspector, Folded),
        (ShowProject, Project),
        (RestoreInspector, Inspector),
        (BeginSelection, Folded),
        (ShowProject, Project),
        (FoldProject, Folded),
        (RestoreInspector, Inspector),
        (FoldInspector, Folded),
        (EndSelection, Inspector),
    ] {
        dock = dock.transition(request, true);
        assert_eq!(dock, expected);
    }
}

#[test]
fn no_hidden_inspector_or_stale_button() {
    assert_eq!(Folded.transition(RestoreInspector, false), Folded);
    assert_eq!(Project.transition(EndSelection, false), Project);
    assert_eq!(Project.transition(FoldInspector, true), Project);
    assert_eq!(Inspector.transition(FoldProject, true), Inspector);
}

#[test]
fn columns_for_frozen_profiles_and_overlay_breakpoint() {
    for (w, h) in [(1024, 638), (768, 894)] {
        assert_eq!(Inspector.columns(w, h).viewport, [0., f64::from(w - 316)]);
        assert_eq!(Project.columns(w, h).viewport, [328., f64::from(w)]);
        assert_eq!(Folded.columns(w, h).viewport, [0., f64::from(w)]);
    }
    assert_eq!(Inspector.columns(600, 800).viewport, [0., 288.]);
    assert_eq!(Project.columns(600, 800).viewport, [276., 600.]);
    assert_eq!(Inspector.columns(599, 800).viewport, [0., 599.]);
    assert_eq!(Project.columns(599, 800).viewport, [0., 599.]);
    assert_eq!(Project.columns(300, 800).tree, 300.);
}
