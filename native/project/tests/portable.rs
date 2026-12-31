//! tests/auto/projects/project-persistence.test.mjs L17–21 plus the
//! no-handle cases of project-writer and the real synthetic project.
#![cfg(feature = "host")]
use oficina_project_probe::{
    portable::{suggested_filename, Prepared, Refusal, Revision},
    Confirmed, Error, Example,
};
use std::{fs, path::Path};
fn fixture(name: &str) -> Vec<u8> {
    fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join(format!(
        "../../artifacts/131/project-oracle/sample/classic-{name}.ofcam"
    )))
    .unwrap()
}
fn document() -> Confirmed {
    Example::from_before(&fixture("before"))
        .unwrap()
        .calculate(6.5)
        .unwrap()
        .confirm()
}
const AT: Revision = Revision {
    session: 1,
    version: 8,
};
fn copy(doc: &Confirmed) -> Prepared {
    doc.prepare_copy(AT, Some("Controle131")).unwrap().unwrap()
}

#[test]
fn original_filename_cases() {
    for (title, file) in [
        ("Cruz: São José / teste?", "Cruz- São José - teste-.ofcam"),
        ("  Peça.ofcam  ", "Peça.ofcam"),
        ("", "Projeto CAM.ofcam"),
        ("...", "Projeto CAM.ofcam"),
    ] {
        assert_eq!(
            suggested_filename(title),
            file.encode_utf16().collect::<Vec<_>>()
        );
    }
    assert_eq!(suggested_filename(&"A".repeat(200)).len(), 160);
}

#[test]
fn no_save_on_cancel_or_invalid_name() {
    let doc = document();
    assert_eq!(doc.prompt_default(), "Projeto CAM");
    assert!(doc.prepare_copy(AT, None).unwrap().is_none());
    for bad in ["A\0B".to_string(), "🎯".repeat(61)] {
        assert!(matches!(
            doc.prepare_copy(AT, Some(&bad)),
            Err(Error::InvalidName)
        ));
    }
    assert!(doc.prepare_copy(AT, Some(&"🎯".repeat(60))).is_ok());
    let empty = doc.prepare_copy(AT, Some("\u{feff}\n ")).unwrap().unwrap();
    empty
        .request(AT.session, |name, bytes| {
            assert_eq!(name, "Projeto CAM.ofcam");
            assert!(bytes == fixture("committed"));
            Ok::<_, ()>(())
        })
        .unwrap();
    assert!(doc.bytes().unwrap() == fixture("committed"));
}

#[test]
fn preserve_title_and_request_bytes_before_recovery() {
    let doc = document();
    let named = doc
        .prepare_copy(AT, Some("  Peça: A.OFCAM  "))
        .unwrap()
        .unwrap();
    let issued = named
        .request(AT.session, |file, bytes| {
            assert_eq!(file, "Peça- A.ofcam");
            let obj: serde_json::Value = serde_json::from_slice(bytes).unwrap();
            assert_eq!(obj["name"], "Peça: A.OFCAM");
            Ok::<_, ()>(())
        })
        .unwrap();
    assert_eq!(
        issued.finish(AT, Ok::<_, ()>(())).unwrap().title,
        "Peça: A.OFCAM"
    );
    for change in [false, true] {
        let request = copy(&doc)
            .request(AT.session, |name, bytes| {
                assert_eq!(name, "Controle131.ofcam");
                assert!(bytes == fixture("opened"));
                Ok::<_, ()>(())
            })
            .unwrap();
        let (name, bytes) = request.recovery_record(AT.session).unwrap();
        assert_eq!(name, "Controle131.ofcam");
        assert!(bytes == fixture("opened"));
        let current = Revision {
            version: AT.version + u64::from(change),
            ..AT
        };
        let receipt = request.finish(current, Ok::<_, ()>(())).unwrap();
        assert_eq!(receipt.dirty, change);
    }
}

#[test]
fn no_receipt_on_rejection_or_session_change() {
    let doc = document();
    assert!(matches!(
        copy(&doc).request(2, |_, _| -> Result<(), ()> { panic!("stale download") }),
        Err(Refusal::ChangedSession)
    ));
    assert!(matches!(
        copy(&doc).request(1, |_, _| Err("rejected")),
        Err(Refusal::Download("rejected"))
    ));
    let issued = || copy(&doc).request(1, |_, _| Ok::<_, ()>(())).unwrap();
    assert_eq!(
        issued().finish(AT, Err("quota")),
        Err(Refusal::Recovery("quota"))
    );
    let stale = issued();
    assert!(stale.recovery_record(2).is_none());
    assert_eq!(
        stale.finish(Revision { session: 2, ..AT }, Ok::<_, ()>(())),
        Err(Refusal::ChangedSession)
    );
    assert!(doc.bytes().unwrap() == fixture("committed"));
}
