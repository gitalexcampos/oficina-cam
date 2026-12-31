//! F3 probe, frozen project-oracle/sample. The saved copies are comparison
//! targets only. The explicit opt-in can export three new synthetic artifacts.
//! No test invokes a post.
mod support;
use oficina_project_probe::{Error, Example, FaceInput};
use serde_json::{json, Value};
use std::{fs, io::Write, path::Path};
use support::compute;

fn fixture(mode: &str, stage: &str) -> Vec<u8> {
    let root =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131/project-oracle/sample");
    fs::read(root.join(format!("{mode}-{stage}.ofcam"))).expect("run project-oracle first")
}

fn check(mode: &str, stage: &str, bytes: &[u8]) {
    let expected = fixture(mode, stage);
    assert_eq!(bytes.len(), expected.len(), "{mode} {stage} length");
    if let Some(i) = bytes.iter().zip(expected).position(|(&a, b)| a != b) {
        panic!("{mode} {stage}: first difference at byte {i}");
    }
}

// Use the already ported one-layer XYZ preview, without a second calculation
// algorithm or a saved path supplied by the oracle.
fn calculate(input: FaceInput<'_>) -> Result<(), Error> {
    compute(input).map(drop)
}

// Fixed destination, independent of environment content. A second run must
// fail before writing even if an earlier export was only partially completed.
fn export_once(committed: &[u8], opened: &[u8], recalculated: &[u8]) {
    let mut dir = Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .canonicalize()
        .unwrap();
    for name in ["artifacts", "131", "project-oracle"] {
        dir.push(name);
        assert_eq!(dir.canonicalize().unwrap(), dir);
    }
    dir.push("candidate");
    fs::create_dir(&dir).expect("a fresh candidate directory is required");
    for (stage, bytes) in [
        ("committed", committed),
        ("opened", opened),
        ("recalculated", recalculated),
    ] {
        let path = dir.join(format!("classic-{stage}.ofcam"));
        let mut file = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(path)
            .unwrap();
        file.write_all(bytes).unwrap();
        file.sync_all().unwrap();
    }
}

#[test]
fn draft_preview_commit_copy_and_reopen_match_separate_states() {
    let mut candidate = None;
    for mode in ["classic", "landscape", "portrait"] {
        let before = fixture(mode, "before");
        let run = support::run(&before, 6.5).unwrap();
        let [start, typed, calculated, saved, opened, recalculated] = run.documents;
        check(mode, "before", &start);
        check(mode, "typed", &typed);
        check(mode, "preview", &calculated);
        check(mode, "committed", &saved);
        check(mode, "opened", &opened);
        assert!(
            opened
                == fs::read(
                    Path::new(env!("CARGO_MANIFEST_DIR"))
                        .join(format!("../../artifacts/131/ref-{mode}/demo.ofcam"))
                )
                .unwrap()
        );
        assert_eq!(run.preview.motion_count, 147);
        assert_eq!(run.recalculation.segments.len(), 293);
        check(mode, "recalculated", &recalculated);
        if mode == "classic" {
            candidate = Some((saved, opened, recalculated));
        }
    }
    if std::env::var("OFICINA_EXPORT_SYNTHETIC_131").as_deref() == Ok("1") {
        let (committed, opened, recalculated) = candidate.unwrap();
        export_once(&committed, &opened, &recalculated);
    }
}

#[test]
fn another_command_diameter_and_copy_name_come_from_the_caller() {
    // Additional structural check. No F0 project-byte oracle for this edit.
    let trusted = Example::from_before(&fixture("classic", "before")).unwrap();
    let mut draft = trusted.draft();
    draft.edit_diameter(6.35).unwrap();
    let committed = draft.preview(calculate).unwrap().confirm();
    let bytes = committed.named_copy("Cópia XYZ").unwrap();
    let reopened = trusted.reopen(&bytes).unwrap();
    let doc: Value = serde_json::from_slice(&reopened.bytes().unwrap()).unwrap();
    assert_eq!(doc["name"], "Cópia XYZ");
    for tool in [
        &doc["draft"]["parameters"],
        &doc["operations"][0]["parameters"],
        &doc["tools"][0],
    ] {
        assert_eq!(tool["diameter"], 6.35);
        assert_eq!(tool["shankDiameter"], 4);
    }
    assert_eq!(doc["tools"][0]["name"], "Plana Ø6.35");
    assert_eq!(doc["tools"][0]["id"], "project-tool-0");
    let op = &doc["operations"][0];
    assert_eq!(op["parameters"]["libraryToolId"], "default-flat-4-15");
    assert_eq!(
        op["parameters"]["holderDiameter"],
        doc["machine"]["holderDiameter"]
    );
    assert_eq!(
        op["parameters"]["holderLength"],
        doc["machine"]["holderLength"]
    );
    assert!(op.get("result").is_none() && op.get("paths").is_none());
    for invalid in ["", "   ", "\u{feff}", "a\0b", &"🛠".repeat(61)] {
        assert_eq!(
            committed.named_copy(invalid).err(),
            Some(Error::InvalidName)
        );
    }
}

#[test]
fn reject_untrusted_input_or_failed_preview_without_mutating_the_draft() {
    let before = fixture("classic", "before");
    let trusted = Example::from_before(&before).unwrap();
    assert!(matches!(
        Example::from_before(b"{"),
        Err(Error::InvalidDocument)
    ));
    assert!(matches!(
        Example::from_before(&fixture("classic", "initial")),
        Err(Error::OutsideFixture)
    ));
    let mut altered: Value = serde_json::from_slice(&before).unwrap();
    altered["version"] = json!(3);
    assert!(matches!(
        Example::from_before(&serde_json::to_vec(&altered).unwrap()),
        Err(Error::WrongVersion)
    ));
    let mut draft = trusted.draft();
    assert!(matches!(
        draft.preview(calculate),
        Err(Error::NoPendingEdit)
    ));
    for value in [0., -1., f64::NAN, f64::INFINITY, 7.] {
        assert_eq!(draft.edit_diameter(value), Err(Error::UnsupportedDiameter));
    }
    assert!(draft.bytes().unwrap() == before);
    draft.edit_diameter(6.5).unwrap();
    assert!(matches!(
        draft.preview(|_| Err(Error::PreviewRejected)),
        Err(Error::PreviewRejected)
    ));
    check("classic", "typed", &draft.bytes().unwrap());
}

#[test]
fn reject_changed_host_mesh_tool_operation_and_cached_paths_on_reopen() {
    let trusted = Example::from_before(&fixture("classic", "before")).unwrap();
    let mut draft = trusted.draft();
    draft.edit_diameter(6.5).unwrap();
    let copy = draft
        .preview(calculate)
        .unwrap()
        .confirm()
        .named_copy("Controle131")
        .unwrap();
    let doc: Value = serde_json::from_slice(&copy).unwrap();
    use Error::*;
    for (key, value, expected) in [
        ("/format", json!("other"), WrongVersion),
        ("/version", json!(1), WrongVersion),
        ("/machine/holderDiameter", json!(22), IncompatibleMachine),
        (
            "/machine/rotaryA/chuck/diameter",
            json!(55),
            IncompatibleMachine,
        ),
        ("/fixtures", json!([{}]), IncompatibleFixtures),
        ("/model/data", json!("AAAA"), InconsistentCopy),
        ("/source", json!({"name":"other"}), InconsistentCopy),
        ("/postProcessor", json!("other"), InconsistentCopy),
        ("/units/display", json!("in"), InconsistentCopy),
        ("/draft/pending", json!(true), InconsistentCopy),
        ("/operations/0/id", json!(2), InconsistentCopy),
        ("/operations/0/toolNumber", json!(2), InconsistentCopy),
        (
            "/operations/0/parameters/diameter",
            json!(0),
            UnsupportedDiameter,
        ),
        (
            "/operations/0/parameters/holderLength",
            json!(10),
            InconsistentCopy,
        ),
        (
            "/operations/0/parameters/libraryToolId",
            json!("other"),
            InconsistentCopy,
        ),
        ("/tools/0/diameter", json!(4), InconsistentCopy),
        (
            "/tools",
            json!([doc["tools"][0], doc["tools"][0]]),
            InconsistentCopy,
        ),
    ] {
        let mut other = doc.clone();
        *other.pointer_mut(key).unwrap() = value;
        assert_eq!(
            trusted.reopen(&serde_json::to_vec(&other).unwrap()).err(),
            Some(expected),
            "{key}"
        );
    }
    for field in ["paths", "result", "trajectory"] {
        let mut other = doc.clone();
        other["operations"][0][field] = json!([]);
        assert!(matches!(
            trusted.reopen(&serde_json::to_vec(&other).unwrap()),
            Err(UnexpectedTrajectory)
        ));
    }
    assert!(trusted.reopen(&copy).is_ok());
}
