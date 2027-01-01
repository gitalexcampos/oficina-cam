//! P20, state exercised from the saved and the detached editors. The differential
//! harness is private to this integration test, not part of the host API.
use oficina_project_probe::drafts::{
    confirm_region,
    plunge::{Denied, Intent, PlungeChoices, Selection},
    DraftError, ReviewError, Shelf,
};
use serde_json::{json, Value};

fn draft(id: Option<u64>) -> Value {
    json!({"name":"A","parameters":{"operation":"parallel","diameter":6.5,"margin":2,
          "leads":{"precleared":true},"zPrecleared":true}, "toolNumber":1,
          "editingId":id,"editingDirty":id.is_some(),"pending":id.is_none()})
}

#[test]
fn copies_are_inputs_and_never_carry_consent_or_results() {
    let mut shelf = Shelf::default();
    let mut d = draft(Some(1));
    d["result"] = json!({"paths":[1]});
    d["parameters"]["flatDrillAuthorized"] = json!(true);
    d["collisionBlocked"] = json!(true);
    shelf.park(d, 1, false).unwrap();
    shelf.park(draft(None), 1, false).unwrap();
    let copy = shelf.clone();
    assert_eq!(shelf.len(), 2);
    assert_eq!(shelf.count(), 1);
    assert!(shelf.edited(None));
    assert!(shelf.edited(Some(&[1])));
    assert!(!shelf.edited(Some(&[])));
    assert!(!shelf.edited(Some(&[2])));
    let saved = shelf.take_edit(1).unwrap();
    assert_eq!(saved["collisionBlocked"], true);
    assert!(saved.get("result").is_none());
    assert!(saved["parameters"].get("flatDrillAuthorized").is_none());
    assert!(shelf.take_new(1).is_none());
    assert_eq!(shelf.take_new(0), Some(draft(None)));
    assert_eq!(shelf.snapshot(), json!({}));
    assert_eq!(copy.len(), 2);
}

#[test]
fn setup_stock_and_geometry_are_different_transitions() {
    let mut shelf = Shelf::default();
    shelf.park(draft(Some(2)), 2, false).unwrap();
    let original = shelf.clone();
    shelf.update_setup(&json!({"originX":12,"marginX":2,"diameter":10}));
    let p = &shelf.edit(2).unwrap()["parameters"];
    assert_eq!(p["originX"], 12);
    assert_eq!(p["diameter"], 6.5);
    assert_eq!(p["leads"]["precleared"], true);
    shelf.update_setup(&json!({"marginY":3,"top":null}));
    let edited = shelf.edit(2).unwrap();
    assert_eq!(edited["parameters"]["top"], Value::Null);
    assert_eq!(edited["parameters"]["zPrecleared"], false);
    assert!(edited["parameters"]["leads"].get("precleared").is_none());
    assert!(edited.get("needsAreaReview").is_none());
    shelf.transform(true, |p| p["areaFaces"] = json!([]));
    assert_eq!(shelf.edit(2).unwrap()["needsAreaReview"], true);
    assert_eq!(original.edit(2).unwrap(), &draft(Some(2)));
    assert_eq!(
        confirm_region(
            &json!({"operation":"parallel","areaMode":"faces","cadFaces":[],"areaFaces":[4]}),
            false
        ),
        Err(ReviewError::Region)
    );
}

#[test]
fn the_twentieth_slot_allows_saved_edits_but_not_a_new_operation() {
    let mut shelf = Shelf::default();
    shelf.park(draft(Some(1)), 20, false).unwrap();
    let untouched = shelf.clone();
    assert_eq!(shelf.park(draft(None), 20, false), Err(DraftError::Limit));
    assert_eq!(
        shelf.park(draft(Some(1)), 20, false),
        Err(DraftError::Duplicate)
    );
    let mut rotating = draft(Some(2));
    rotating["rotationPending"] = json!(true);
    assert_eq!(
        shelf.park(rotating, 20, false),
        Err(DraftError::RotationPending)
    );
    assert_eq!(shelf, untouched);
    let saved = [json!({"id":1,"parameters":{"operation":"parallel"}})];
    let items = shelf.snapshot();
    let items = items.get("drafts");
    assert_eq!(Shelf::restore(items, &Value::Null, &saved), Ok(untouched));
    assert_eq!(
        Shelf::restore(items, &draft(Some(1)), &saved),
        Err(DraftError::Duplicate)
    );
    assert_eq!(
        Shelf::restore(items, &Value::Null, &[]),
        Err(DraftError::Invalid)
    );
}

fn drill() -> Value {
    json!({"operation":"drill","tool":"flat","drillCycle":"simple","diameter":4,"flute":15,
           "limitBottomRef":"custom","limitBottomOffset":-3,"feed":125,"plunge":125,"drillHoles":[{"kind":"manual"}]})
}

#[test]
fn operator_choice_stays_in_its_live_setup_and_operation() {
    let mut session = PlungeChoices::default();
    let mut p = drill();
    p["flatDrillAuthorized"] = json!(true);
    let denied = Err(Denied::Choice(Intent::FlatDrill));
    assert_eq!(session.authorize(&p, 1, None), denied);
    session.select(Selection::OperationLibraryUse, &p, 1);
    assert_eq!(session.authorize(&p, 1, None), Ok(Some(Intent::FlatDrill)));
    session.save(11, &p, 1);
    session.edit(None);
    assert_eq!(session.authorize(&p, 1, None), denied);
    assert_eq!(session.authorize(&p, 1, Some(12)), denied);
    assert_eq!(session.authorize(&p, 2, Some(11)), denied);
    assert_eq!(PlungeChoices::default().authorize(&p, 1, Some(11)), denied);
    session.edit(Some(11));
    let mut changed = p.clone();
    changed["diameter"] = json!(5);
    session.change(Some("diameter"), &changed, 1);
    assert!(!session.matches(&p, 1, None));
    assert!(session.matches(&p, 1, Some(11)));
    session.edit(Some(11));
    session.save(11, &changed, 1);
    assert!(!session.matches(&p, 1, Some(11)));
    session.save(11, &p, 1);
    session.retain_matching([(11, &changed, 1)]);
    assert!(!session.matches(&p, 1, Some(11)));
}

#[test]
fn manual_entry_may_complete_one_trusted_field_until_first_use() {
    let mut session = PlungeChoices::default();
    let mut p = drill();
    p["diameter"] = Value::Null;
    p["flute"] = Value::Null;
    session.select(Selection::Tool, &p, 1);
    let mut untrusted = session.clone();
    p["diameter"] = json!(4);
    untrusted.change(None, &p, 1);
    assert!(!untrusted.matches(&p, 1, None));
    let mut two = session.clone();
    session.change(Some("diameter"), &p, 1);
    p["flute"] = json!(15);
    two.change(Some("flute"), &p, 1);
    assert!(!two.matches(&p, 1, None));
    session.change(Some("flute"), &p, 1);
    assert_eq!(session.authorize(&p, 1, None), Ok(Some(Intent::FlatDrill)));
    p["feed"] = json!(99);
    assert_eq!(
        session.authorize(&p, 1, None),
        Err(Denied::Feed(Intent::FlatDrill))
    );
    p["diameter"] = json!(5);
    session.change(Some("diameter"), &p, 1);
    assert!(!session.matches(&p, 1, None));
}

#[cfg(feature = "host")]
#[path = "drafts/differential.rs"]
mod differential;
