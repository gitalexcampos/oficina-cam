//! State-only tests. The opaque result marker carries no machining authority.
#![cfg(feature = "host")]
use oficina_project_probe::program::{Guards, Outcome, Program, Refusal};
use serde_json::json;

fn saved(mesh: &str, control: &str) -> Program<u64> {
    let row = json!({"id":6,"toolNumber":3,"selected":true,"parameters":{
        "operation":"rough","tool":"flat","diameter":2,"pathControl":"continuous","meshMode":"adaptive"
    }});
    let mut program = Program::open(&[row], Guards::default()).unwrap();
    program.edit(6).unwrap();
    let mut params = program.active().unwrap()["parameters"].clone();
    params["meshMode"] = json!(mesh);
    params["pathControl"] = json!(control);
    program.change(params, None).unwrap();
    let job = program.calculate().unwrap();
    let marker = Outcome::checked(17, true, false, false);
    program.finish(&job, Ok(marker), None).unwrap();
    assert_eq!(program.preview(), Some(&17));
    assert_eq!(program.save(|_| true), Ok(6));
    assert_eq!(program.result(6), Some(&17));
    assert!(!program.eligible(|_| true));
    program
}

#[test]
fn restored_roughing_cannot_reuse_a_result_after_normalization() {
    for (mesh, control) in [
        ("fixed", "continuous"),
        ("adaptive", "exact"),
        ("fixed", "exact"),
    ] {
        let mut program = saved(mesh, control);
        let original = program.operation(6).unwrap().clone();
        program.edit(6).unwrap();
        let params = &program.active().unwrap()["parameters"];
        assert_eq!(params["meshMode"], "adaptive");
        assert_eq!(params["pathControl"], "continuous");
        assert_eq!(program.preview(), None, "{mesh} {control}");
        assert_eq!(program.save(|_| true), Err(Refusal::Pending));
        program.discard().unwrap();
        assert_eq!(program.operation(6), Some(&original));
        assert_eq!(program.result(6), Some(&17));
        program.edit(6).unwrap();
        assert_eq!(program.preview(), None);
        let late = program.calculate().unwrap();
        assert!(program.cancel());
        let marker = Outcome::checked(18, true, false, false);
        assert!(matches!(
            program.finish(&late, Ok(marker), None),
            Err(Refusal::Stale)
        ));
        assert_eq!(program.preview(), None);
        let fresh = program.calculate().unwrap();
        let marker = Outcome::checked(19, true, false, false);
        program.finish(&fresh, Ok(marker), None).unwrap();
        assert_eq!(program.preview(), Some(&19));
        assert_eq!(program.save(|_| true), Ok(6));
        assert_eq!(program.result(6), Some(&19));
        assert!(!program.eligible(|_| true));
    }
}

#[test]
fn unchanged_roughing_keeps_its_result_on_edit() {
    let mut program = saved("adaptive", "continuous");
    program.edit(6).unwrap();
    assert_eq!(program.preview(), Some(&17));
    program.metadata("Finishing name", 3, None).unwrap();
    assert_eq!(program.preview(), Some(&17));
    assert_eq!(program.save(|_| true), Ok(6));
    assert_eq!(program.result(6), Some(&17));
    assert!(!program.eligible(|_| true));
}

#[test]
fn changed_metadata_cannot_restore_the_fixed_result() {
    let mut program = saved("fixed", "continuous");
    program.edit(6).unwrap();
    program.metadata("Renamed", 3, None).unwrap();
    assert_eq!(program.preview(), None);
    // This lower-level API permits saving changed fields without paths.
    assert_eq!(program.save(|_| true), Ok(6));
    assert_eq!(program.result(6), None);
    assert!(!program.eligible(|_| true));
    program.edit(6).unwrap();
    assert_eq!(program.preview(), None);
}

#[test]
fn an_expired_roughing_does_not_replace_the_new_draft() {
    let mut program = saved("fixed", "continuous");
    program.edit(6).unwrap();
    let old = program.calculate().unwrap();
    let mut params = program.active().unwrap()["parameters"].clone();
    params["depth"] = json!(1.5);
    program.change(params, Some("depth")).unwrap();
    let next = program.calculate().unwrap();
    let marker = Outcome::checked(20, true, false, false);
    assert!(matches!(
        program.finish(&old, Ok(marker), None),
        Err(Refusal::Stale)
    ));
    assert!(program.running().is_some());
    assert_eq!(program.preview(), None);
    let marker = Outcome::checked(21, true, false, false);
    program.finish(&next, Ok(marker), None).unwrap();
    assert_eq!(program.save(|_| true), Ok(6));
    program.edit(6).unwrap();
    assert_eq!(program.preview(), Some(&21));
    assert!(!program.eligible(|_| true));
}
