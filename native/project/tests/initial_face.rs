//! Initial XYZ facing is a distinct command. Explicit input of the same number remains out of scope.
#![cfg(feature = "host")]

use oficina_project_probe::{face_host::Failure, Error, Example};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::{fs, path::Path};

fn reference(mode: &str, stage: &str) -> Value {
    let dir =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131/default-face/reference");
    let report: Value =
        serde_json::from_slice(&fs::read(dir.join("report.json")).unwrap()).unwrap();
    let run = report["runs"]
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r["variant"] == mode)
        .unwrap();
    assert_eq!(run["passed"], true);
    let snapshot = run["stages"]
        .as_array()
        .unwrap()
        .iter()
        .find(|s| s["stage"] == stage)
        .unwrap();
    let data = fs::read(dir.join(format!("{mode}-{stage}.json"))).unwrap();
    assert_eq!(snapshot["json"], format!("{:x}", Sha256::digest(&data)));
    let value: Value = serde_json::from_slice(&data).unwrap();
    assert_eq!(value["sha"], "fe9df17bdc9875d3366f924650b79fb10d4da0c5");
    assert_eq!(value["variant"], mode);
    assert_eq!(value["stage"], stage);
    assert_eq!(value["state"]["offline"], true);
    value
}

fn document(stage: &Value) -> &[u8] {
    stage["document"]["raw"].as_str().unwrap().as_bytes()
}

#[test]
fn initial_calculation_and_add_match_the_three_offline_references() {
    for mode in ["classic", "landscape", "portrait"] {
        let tool = reference(mode, "tool");
        let draft = reference(mode, "draft");
        let saved = reference(mode, "saved");
        let base = Example::from_before(document(&tool)).unwrap();
        assert_eq!(tool["state"]["draftPending"], false);
        assert_eq!(draft["state"]["draftPending"], true);
        assert_eq!(saved["state"]["draftPending"], false);
        let result = base.calculate_initial().unwrap();
        let reply = &draft["worker"]["reply"];
        assert_eq!(draft["appResult"], reply["result"]);
        assert_eq!(saved["result"], reply["result"]);
        assert_eq!(saved["parameters"], reply["result"]["p"]);
        let preview = &reply["preview"];
        let actual = &result.drawing;
        let count = actual.segments.len();
        assert_eq!((actual.count, actual.motion_count, count), (293, 147, 293));
        assert_eq!(preview["count"], actual.count);
        assert_eq!(preview["motionCount"], actual.motion_count);
        assert_eq!(preview["simplified"], false);
        let ordinates = preview["coordinates"]["values"].as_array().unwrap();
        let categories = preview["categories"]["values"].as_array().unwrap();
        let motions = preview["motions"]["values"].as_array().unwrap();
        assert_eq!(
            (ordinates.len(), categories.len(), motions.len()),
            (6 * count, count, count)
        );
        let mut instances = [0; 3];
        for (i, (ordinal, motion)) in actual.segments.iter().enumerate() {
            assert_eq!(motions[i], *ordinal);
            let kind = motion.category as usize;
            assert_eq!(categories[i], kind);
            instances[kind] += 1;
            for (j, coordinate) in motion.start.iter().chain(&motion.end).enumerate() {
                assert_eq!(
                    coordinate.to_bits(),
                    ordinates[i * 6 + j].as_f64().unwrap().to_bits(),
                    "{mode}, segment {i}, coordinate {j}"
                );
            }
        }
        assert_eq!(instances, [220, 73, 0]);
        #[cfg(feature = "timing")]
        {
            let estimate = &reply["estimate"];
            let t = result.estimate;
            assert_eq!((t.passes, t.points), (73, 146));
            assert_eq!(
                t.seconds.to_bits(),
                estimate["duration"].as_f64().unwrap().to_bits()
            );
            for (key, endpoint) in [("start", t.start), ("end", t.end)] {
                for (j, number) in endpoint.iter().enumerate() {
                    assert_eq!(
                        number.to_bits(),
                        estimate[key][j].as_f64().unwrap().to_bits()
                    );
                }
            }
        }
        let confirmed = result.confirm();
        assert_eq!(confirmed.operation_selection(), (1, true));
        let actual = confirmed.bytes().unwrap();
        assert!(
            actual == document(&saved),
            "{mode}: exact committed project"
        );
        assert_eq!(
            format!("{:x}", Sha256::digest(&actual)),
            "236f0cfcde5a7972b3ccd33c3d4fbad5ce7a45356efdc346c2766d486a52311b"
        );
        assert!(base.draft().bytes().unwrap() == document(&tool));
    }
}

#[test]
fn initial_diameter_never_authorizes_edit_pending_add_copy_or_reopen() {
    let tool = reference("classic", "tool");
    let base = Example::from_before(document(&tool)).unwrap();
    let mut draft = base.draft();
    assert!(matches!(
        draft.preview(|_| Ok(())),
        Err(Error::NoPendingEdit)
    ));
    assert_eq!(draft.edit_diameter(4.), Err(Error::UnsupportedDiameter));
    assert!(draft.bytes().unwrap() == document(&tool));
    for edited in [6.35, 6.5] {
        draft.edit_diameter(edited).unwrap();
        let bytes = draft.bytes().unwrap();
        assert_eq!(draft.edit_diameter(4.), Err(Error::UnsupportedDiameter));
        assert!(draft.bytes().unwrap() == bytes);
    }
    assert_eq!(base.calculate(4.).err(), Some(Failure::OutsideFixture));
    assert_eq!(base.add_pending(4.).err(), Some(Failure::OutsideFixture));
    let added = base.calculate_initial().unwrap().confirm();
    assert_eq!(
        added.named_copy("Controle131").err(),
        Some(Error::UnsupportedDiameter)
    );
    assert_eq!(
        base.reopen(&added.bytes().unwrap()).err(),
        Some(Error::UnsupportedDiameter)
    );
    assert!(Example::from_before(document(&reference("classic", "draft"))).is_err());
    assert!(Example::from_before(document(&reference("classic", "saved"))).is_err());
}
