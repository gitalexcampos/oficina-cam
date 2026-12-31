//! Regression checks for the synthetic single XYZ operation host.
#![cfg(feature = "host")]
use oficina_project_probe::{face_host::Failure, Error, Example};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{fs, path::Path};

fn source() -> Example {
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../artifacts/131/project-oracle/sample/classic-before.ofcam");
    Example::from_before(&fs::read(file).unwrap()).unwrap()
}
fn expect(bytes: &[u8], hash: &str) {
    assert_eq!(format!("{:x}", Sha256::digest(bytes)), hash);
}

#[test]
fn add_before_and_after_calculating_keep_distinct_parameters_and_reopen_without_results() {
    let base = source();
    let pending = base.add_pending(6.5).unwrap();
    let calc = base.calculate(6.5).unwrap();
    let committed = calc.confirm();
    expect(
        &committed.bytes().unwrap(),
        "6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d",
    );
    expect(
        &pending.bytes().unwrap(),
        "9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3",
    );
    for (doc, n) in [(committed, 50), (pending, 53)] {
        let copy = doc.named_copy("Amostra").unwrap();
        let again = base.reopen(&copy).unwrap();
        assert_eq!(again.operation_id(), 1);
        assert!(again.bytes().unwrap() == copy);
        let mut v: Value = serde_json::from_slice(&copy).unwrap();
        assert_eq!(
            v["operations"][0]["parameters"].as_object().unwrap().len(),
            n
        );
        v["operations"][0]["parameters"]["adaptiveLoad"] = json!(987.654);
        assert!(matches!(
            base.reopen(&serde_json::to_vec(&v).unwrap()),
            Err(Error::InconsistentCopy)
        ));
        v["operations"][0]["paths"] = json!([]);
        assert!(matches!(
            base.reopen(&serde_json::to_vec(&v).unwrap()),
            Err(Error::UnexpectedTrajectory)
        ));
    }
    assert_eq!(calc.drawing.segments.len(), 293);
}
#[test]
fn invalid_diameter_rejects_without_a_confirmable_result() {
    let base = source();
    for d in [0., f64::NAN] {
        let error = Failure::Rejected("Parâmetros devem ser números positivos até 1000000.");
        assert_eq!(base.add_pending(d).err(), Some(error));
        assert!(matches!(
            base.calculate(d),
            Err(Failure::Rejected(
                "Parâmetros devem ser números positivos até 1000000."
            ))
        ));
    }
    assert_eq!(base.calculate(66.).err(), Some(Failure::OutsideFixture));
    expect(
        &base.invalid_draft().unwrap(),
        "ff28ba9e2f0c36d19aa23c048bd76c5fa04926edb55c3b5c142ad79c33591f0b",
    );
    expect(
        &base.draft().bytes().unwrap(),
        "8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08",
    );
}
#[cfg(feature = "timing")]
#[test]
fn original_worker_time_and_endpoints_before_screen_clipping() {
    let base = source();
    for (name, d) in [("draft", 6.5), ("edit", 6.35)] {
        let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join(format!(
            "../../artifacts/131/face-command/reference/classic-{name}.json"
        ));
        let reference: Value = serde_json::from_slice(&fs::read(fixture).unwrap()).unwrap();
        let output = base.calculate(d).unwrap();
        let t = output.estimate;
        let estimate = &reference["worker"]["reply"]["estimate"];
        assert_eq!(
            estimate["duration"].as_f64().unwrap().to_bits(),
            t.seconds.to_bits()
        );
        for (key, coords) in [("start", t.start), ("end", t.end)] {
            for (i, v) in coords.into_iter().enumerate() {
                assert_eq!(estimate[key][i].as_f64().unwrap().to_bits(), v.to_bits());
            }
        }
        let stats = &reference["ui"]["stats"];
        assert_eq!(stats[0], t.passes.to_string());
        assert_eq!(stats[1], t.points.to_string());
    }
}
