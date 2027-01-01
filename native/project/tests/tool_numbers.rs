//! Host-independent boundaries for the read-only T preview.
#![cfg(feature = "host")]
use oficina_project_probe::{
    program::{Guards, Program, Refusal, ToolNumberRequest::*},
    tooling::Library,
};
use serde_json::{json, Value};

fn row(id: u64, t: u64) -> Value {
    json!({"id":id, "name":format!("hole {id}"), "toolNumber":t, "selected":false,
        "parameters":{"operation":"drill","drillCycle":"simple","tool":"drill"}})
}

#[test]
fn editing_reserves_its_own_number_but_excludes_itself_from_the_warning() {
    let lib = Library::default();
    let mut p = Program::<()>::open(&[row(8, 1), row(6, 2), row(3, 1)], Guards::default()).unwrap();
    p.edit(6).unwrap();
    let key = p.editor_ticket().unwrap();
    let revision = p.changes().revision;
    let current = p
        .preview_tool_number(&key, &lib, DrillCycle("peck"))
        .unwrap();
    assert!(current.retained && current.other_operations.is_empty());
    assert_eq!(current.number, 2);
    let plan = p
        .preview_tool_number(&key, &lib, DrillCycle("center"))
        .unwrap();
    assert_eq!(plan.number, 3);
    assert!(!plan.retained && plan.library_id.is_none());
    assert_eq!(p.changes().revision, revision);
    assert_eq!(p.active().unwrap()["toolNumber"], 2);
    assert!(!p.editing_dirty());
    p.start(row(9, 1)).unwrap();
    let key = p.editor_ticket().unwrap();
    let shared = p
        .preview_tool_number(&key, &lib, DrillCycle("dwell"))
        .unwrap();
    assert_eq!(shared.other_operations, [8, 3]);
}

#[test]
fn flat_drill_requires_replacement_outside_simple_and_peck() {
    let mut flat = row(1, 999);
    flat["parameters"]["tool"] = json!("flat");
    let mut p = Program::<()>::open(&[], Guards::default()).unwrap();
    p.start(flat).unwrap();
    let key = p.editor_ticket().unwrap();
    let lookup = |cycle| {
        p.preview_tool_number(&key, &Library::default(), DrillCycle(cycle))
            .unwrap()
    };
    assert_eq!(lookup("peck").number, 999);
    for cycle in ["dwell", "chipBreak"] {
        let plan = lookup(cycle);
        assert_eq!(plan.number, 1);
        assert!(!plan.retained && plan.library_id.is_none());
    }
}

#[test]
fn scope_ticket_and_busy_guards_precede_lookup() {
    let lib = Library::default();
    let mut p = Program::<()>::open(&[row(1, 4), row(2, 3)], Guards::default()).unwrap();
    p.edit(1).unwrap();
    let old = p.editor_ticket().unwrap();
    p.edit(2).unwrap();
    let key = p.editor_ticket().unwrap();
    assert_eq!(
        p.preview_tool_number(&old, &lib, DrillCycle("center")),
        Err(Refusal::Stale)
    );
    for request in [SeatExample, SeatType("spotface"), DrillCycle("boring")] {
        assert_eq!(
            p.preview_tool_number(&key, &lib, request),
            Err(Refusal::Invalid)
        );
    }
    for (guards, kind) in [
        (
            Guards {
                io: true,
                ..Guards::default()
            },
            Refusal::Busy,
        ),
        (
            Guards {
                library_dirty: true,
                ..Guards::default()
            },
            Refusal::Library,
        ),
        (
            Guards {
                rotation: true,
                ..Guards::default()
            },
            Refusal::Rotation,
        ),
    ] {
        p.set_guards(guards);
        assert_eq!(
            p.preview_tool_number(&key, &lib, DrillCycle("center")),
            Err(kind)
        );
    }
    for k in [
        "assemblyIds",
        "rotaryAngle",
        "cylinderTrace",
        "rotaryFinish",
        "workbench",
    ] {
        let mut value = row(1, 1);
        value["parameters"][k] = json!(1);
        let mut p = Program::<()>::open(&[value], Guards::default()).unwrap();
        p.edit(1).unwrap();
        assert_eq!(
            p.preview_tool_number(&p.editor_ticket().unwrap(), &lib, DrillCycle("center")),
            Err(Refusal::Invalid)
        );
    }
}

#[test]
fn only_the_explicit_90_degree_example_uses_the_program_for_the_v_bit() {
    let mut cone = row(3, 1);
    cone["parameters"] =
        json!({"operation":"screwSeat","tool":"vbit","seatType":"countersink","seatAngle":90});
    let lib = Library::default();
    let mut p = Program::<()>::open(&[row(1, 1)], Guards::default()).unwrap();
    p.start(cone).unwrap();
    let key = p.editor_ticket().unwrap();
    let example = p.preview_tool_number(&key, &lib, SeatExample).unwrap();
    assert_eq!(example.number, 2);
    assert!(example.library_id.is_none());
    let mut changed = p.active().unwrap()["parameters"].clone();
    changed["seatAngle"] = json!(82);
    p.change(changed, Some("seatAngle")).unwrap();
    assert_eq!(
        p.preview_tool_number(&key, &lib, SeatExample),
        Err(Refusal::Invalid)
    );
}

#[test]
fn full_library_and_program_still_have_a_free_example_number() {
    let mut lib = Library::default();
    let mut cutter = Library::factory().unwrap().tools()[0].clone();
    for i in 1..=500 {
        cutter["toolNumber"] = json!(i);
        lib.save_tool(&cutter, None, &format!("flat-{i}")).unwrap();
    }
    let rows: Vec<_> = (1..=20).map(|i| row(i, 500 + i)).collect();
    let mut p = Program::<()>::open(&rows, Guards::default()).unwrap();
    p.edit(20).unwrap();
    let plan = p
        .preview_tool_number(&p.editor_ticket().unwrap(), &lib, DrillCycle("center"))
        .unwrap();
    assert_eq!(plan.number, 521);
    assert!(plan.library_id.is_none() && plan.other_operations.is_empty());
}
