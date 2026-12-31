//! Synthetic v2 Faceamento copies from tests/parity/view-copy.cjs. No NC or
//! production files. Reopen never supplies a ready operation or a trajectory.
#![cfg(feature = "host")]
use oficina_project_probe::{portable::Revision, simulation_view::SimulationView, Error, Example};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{fs, path::Path};

fn fixture(file: &str) -> Vec<u8> {
    fs::read(
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131")
            .join(file),
    )
    .unwrap()
}
fn input() -> Example {
    Example::from_before(&fixture("project-oracle/sample/classic-before.ofcam")).unwrap()
}
fn hash(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}
fn report() -> Value {
    let bytes = fixture("view-copy/reference.json");
    assert_eq!(
        hash(&bytes),
        "c720f8f3ca0d312fd39d14021b95c46cede2e929fb407bc8247b5f501e697e79"
    );
    serde_json::from_slice(&bytes).unwrap()
}

#[test]
fn calculated_and_pending_reopen_and_recover_the_same_bytes() {
    let base = input();
    let report = report();
    let calc = base.calculate(6.5).unwrap();
    let mut count = 0;
    for (kind, mut doc) in [
        ("ready", calc.confirm()),
        ("pending", base.add_pending(6.5).unwrap()),
    ] {
        assert_eq!(
            doc.simulation_view().unwrap(),
            SimulationView::new(50, true).unwrap()
        );
        for speed in [1, 10, 50, 200] {
            for limits in [false, true] {
                let filename = format!("{kind}-{speed}-{}.ofcam", u8::from(limits));
                let entry = report["variants"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .find(|r| r["name"] == filename)
                    .unwrap();
                let bytes = fixture(&format!("view-copy/{filename}"));
                assert_eq!(entry["hash"], hash(&bytes));
                let view = SimulationView::new(speed, limits).unwrap();
                doc.set_simulation_view(view).unwrap();
                assert!(doc.bytes().unwrap() == bytes, "{filename}");
                let revision = Revision {
                    session: 1,
                    version: count,
                };
                let prepared = doc
                    .prepare_copy(revision, Some("Projeto CAM"))
                    .unwrap()
                    .unwrap();
                let sent = prepared
                    .request(1, |file, payload| {
                        assert_eq!(file, "Projeto CAM.ofcam");
                        assert!(payload == bytes);
                        Ok::<_, ()>(())
                    })
                    .unwrap();
                assert!(sent.recovery_record(2).is_none());
                let (_, payload) = sent.recovery_record(1).unwrap();
                assert!(payload == bytes);
                let reopened = base.reopen(payload).unwrap();
                assert_eq!(reopened.simulation_view().unwrap(), view);
                assert_eq!(reopened.operation_id(), 1);
                assert!(reopened.bytes().unwrap() == bytes);
                assert!(!sent.finish(revision, Ok::<_, ()>(())).unwrap().dirty);
                count += 1;
            }
        }
    }
    assert_eq!(count, 16);
}

#[test]
fn invalid_view_or_unrelated_edits_are_not_trusted() {
    let base = input();
    let report = report();
    let refusals = report["refused"].as_array().unwrap();
    assert_eq!(refusals.len(), 22);
    for kind in ["pending", "ready"] {
        let reference = fixture(&format!("view-copy/{kind}-10-0.ofcam"));
        let opened = base.reopen(&reference).unwrap();
        for case in refusals.iter().filter(|r| r["kind"] == kind) {
            let mut doc: Value = serde_json::from_slice(&reference).unwrap();
            doc["view"][case["field"].as_str().unwrap()] = case["value"].clone();
            assert!(matches!(
                base.reopen(&serde_json::to_vec(&doc).unwrap()),
                Err(Error::InconsistentCopy)
            ));
        }
        for (path, bad, error) in [
            ("/view/yaw", json!(2), Error::InconsistentCopy),
            ("/view/showTool", json!(false), Error::InconsistentCopy),
            (
                "/operations/0/parameters/diameter",
                json!(6.35),
                Error::InconsistentCopy,
            ),
            ("/fixtures", json!([{}]), Error::IncompatibleFixtures),
            ("/machine", json!({}), Error::IncompatibleMachine),
        ] {
            let mut doc: Value = serde_json::from_slice(&reference).unwrap();
            *doc.pointer_mut(path).unwrap() = bad;
            assert_eq!(
                base.reopen(&serde_json::to_vec(&doc).unwrap()).err(),
                Some(error)
            );
        }
        let mut injected: Value = serde_json::from_slice(&reference).unwrap();
        injected["operations"][0]["trajectory"] = json!([]);
        assert!(matches!(
            base.reopen(&serde_json::to_vec(&injected).unwrap()),
            Err(Error::UnexpectedTrajectory)
        ));
        assert!(opened.bytes().unwrap() == reference);
    }
}
