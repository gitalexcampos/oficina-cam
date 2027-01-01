use oficina_project_probe::document::Document;
use oficina_project_probe::{
    document::{
        open::{Intake, Intent},
        Error, MAX_BYTES,
    },
    portable::Revision,
};
use serde_json::{json, Value};
use std::{env, fs};

#[test]
fn one_read_per_session_and_revision() {
    let mut read = Intake::default();
    let at = Revision {
        session: 1,
        version: 1,
    };
    for name in [
        "file.js",
        "../file.ofcam",
        "..\\evil.ofcam",
        "x:y.ofcam",
        ".ofcam",
    ] {
        assert_eq!(
            read.begin(at, Intent::Project, name, 1),
            Err(Error::Invalid)
        );
    }
    let p = Intent::Project;
    assert_eq!(
        read.begin(at, p, "large.ofcam", MAX_BYTES as u64 + 1),
        Err(Error::Size)
    );
    let first = read.begin(at, p, "a.ofcam", MAX_BYTES as u64).unwrap();
    assert_eq!(read.begin(at, p, "b.ofcam", 1), Err(Error::Busy));
    assert!(read.cancel(first));
    let next = read.begin(at, p, "b.OFCAM", 10).unwrap();
    assert!(!read.cancel(first));
    assert_eq!(read.project(first, at, b"").unwrap_err(), Error::Stale);
    assert_eq!(read.project(next, at, b"{}").unwrap_err(), Error::Size);
    for now in [Revision { version: 2, ..at }, Revision { session: 2, ..at }] {
        let t = read.begin(at, p, "test.ofcam", 2).unwrap();
        assert_eq!(read.project(t, now, b"{}").unwrap_err(), Error::Stale);
        assert_eq!(read.project(t, at, b"{}").unwrap_err(), Error::Stale);
    }
}

#[test]
fn model_replacement_requires_confirmation_and_full_input() {
    let mut read = Intake::default();
    let at = Revision {
        session: 1,
        version: 1,
    };
    let model = b"v 0 0 0\nv 2 0 0\nv 0 2 3\nf 1 2 3";
    let name = "part.obj";
    let size = model.len() as u64;
    assert_eq!(
        read.begin(at, Intent::ReplaceModel { confirmed: false }, name, size),
        Err(Error::Cancelled)
    );
    let p = Intent::ReplaceModel { confirmed: true };
    assert_eq!(
        read.begin(at, p, name, 25 * 1024 * 1024 + 1),
        Err(Error::Size)
    );
    let t = read.begin(at, p, name, size).unwrap();
    assert!(read.cancel(t));
    assert_eq!(
        read.model(t, at, model, "mm", 0., None).unwrap_err(),
        Error::Stale
    );
    let t = read.begin(at, p, name, size).unwrap();
    let accepted = read.model(t, at, model, "mm", 0., None).unwrap();
    assert_eq!(accepted.source["name"], name);
    assert_eq!(accepted.source["fingerprint"], accepted.fingerprint);
}

fn check_drafts(doc: &Document) {
    let before = doc.active();
    let resumed = doc.resume(0).unwrap();
    assert_eq!(resumed.active()["operations"], before["operations"]);
    assert_eq!(resumed.active()["draft"], before["drafts"][0]);
    assert_eq!(doc.resume(2).unwrap_err(), Error::Draft);
    assert_eq!(
        Document::read(doc.bytes(), true).unwrap_err(),
        Error::Authority
    );
    let mut d = before.clone();
    let reject =
        |d: &Value| assert!(Document::read(&serde_json::to_vec(d).unwrap(), false).is_err());
    d["drafts"][1] = before["drafts"][0].clone();
    reject(&d);
    d["drafts"] = json!(vec![&before["drafts"][1]; 20]);
    reject(&d);
    for (k, v) in [
        ("version", json!(55)),
        ("draftBaseVersion", json!(54)),
        ("fileHandle", json!("x")),
        ("permission", json!(true)),
    ] {
        let mut bad = before.clone();
        bad[k] = v;
        reject(&bad);
    }
    for k in [
        "result",
        "trajectory",
        "flatDrillAuthorized",
        "verticalProfileAuthorized",
    ] {
        let mut bad = before.clone();
        bad["drafts"][1]["parameters"][k] = json!(true);
        reject(&bad);
    }
    assert_eq!(doc.active(), before);
}
#[test]
#[ignore = "requires isolated project.js observations"]
fn compare() {
    let root = std::path::PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").unwrap());
    let mut results = vec![];
    let mut drafts_checked = false;
    for item in fs::read_dir(root.join("corpus")).unwrap() {
        let entry = item.unwrap();
        let sample: Value = serde_json::from_slice(&fs::read(entry.path()).unwrap()).unwrap();
        let data = sample["raw"].as_str().unwrap().as_bytes();
        let result = Document::read(data, sample["external"] == true);
        let mut changed = None;
        if let Ok(ref doc) = result {
            if !drafts_checked
                && doc.version() == 54
                && doc.active()["drafts"]
                    .as_array()
                    .is_some_and(|a| a.len() == 2)
                && doc.active()["drafts"][0]["editingId"] == 1
                && doc.active()["drafts"][1]["editingId"].is_null()
                && doc.setups().is_empty()
            {
                check_drafts(doc);
                drafts_checked = true;
            }
            if doc.bytes() != data {
                let clean = std::str::from_utf8(doc.bytes()).unwrap();
                assert!(
                    !clean.contains("\"token\"")
                        && !clean.contains("__proto__")
                        && !clean.contains("\"paths\"")
                );
                changed = Some(clean.to_string());
            }
        }
        let issue = result.err().map(|err| format!("{err:?}"));
        results.push(
            json!({"name":entry.file_name().to_str().unwrap(),"issue":issue,"changed":changed}),
        );
    }
    assert!(drafts_checked);
    results.sort_by_key(|x| x["name"].as_str().unwrap().to_owned());
    fs::write(
        root.join("native.json"),
        serde_json::to_vec(&results).unwrap(),
    )
    .unwrap();
}
