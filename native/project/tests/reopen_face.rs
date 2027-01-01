//! P07/P22. Source documents and independent after-states come from the
//! real browser. The kernel only receives the copy and trusted setup.
#![cfg(feature = "host")]
use oficina_project_probe::{face_host::Failure, Error, Example};
use serde_json::Value;
use std::{fs, path::Path};

fn input(name: &str) -> Vec<u8> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
    fs::read(root.join(name)).unwrap()
}

#[test]
fn fresh_host_reads_one_operation_without_rewriting_or_adding() {
    for mode in ["classic", "landscape", "portrait"] {
        let before = input(&format!("project-oracle/sample/{mode}-before.ofcam"));
        let source = Example::from_before(&before).unwrap();
        let first = source.calculate(6.5).unwrap();
        let bytes = first.confirm().named_copy("Controle131").unwrap();
        assert!(bytes == input(&format!("ref-{mode}/demo.ofcam")));
        let pending = Example::from_before(&before)
            .unwrap()
            .reopen(&bytes)
            .unwrap();
        let saved = pending.saved_face().unwrap();
        assert_eq!(
            (pending.operation_id(), saved.tool, saved.diameter),
            (1, 1, 6.5)
        );
        assert_eq!(
            (saved.project, saved.name, saved.model),
            ("Controle131", "Faceamento", "Superfície de exemplo")
        );
        assert!(pending.bytes().unwrap() == bytes);
        let actual = pending.recalculate_face().unwrap();
        assert_eq!(
            (actual.drawing.motion_count, actual.drawing.segments.len()),
            (147, 293)
        );
        assert_eq!(actual.drawing.segments, first.drawing.segments);
        #[cfg(feature = "timing")]
        {
            let info = actual.estimate;
            assert_eq!((info.passes, info.points), (73, 146));
            assert_eq!(info.seconds.to_bits(), first.estimate.seconds.to_bits());
            assert_eq!(info.seconds.round(), 228.);
            assert_eq!(
                (info.start, info.end),
                (first.estimate.start, first.estimate.end)
            );
        }
        assert!(
            pending.bytes().unwrap()
                == input(&format!("project-oracle/sample/{mode}-recalculated.ofcam"))
        );
    }
}

#[test]
fn no_recovery_from_unqualified_or_injected_fields() {
    let source =
        Example::from_before(&input("project-oracle/sample/classic-before.ofcam")).unwrap();
    for op in [
        source.add_pending(6.5).unwrap(),
        source.calculate(6.35).unwrap().confirm(),
    ] {
        let bytes = op.named_copy("Controle131").unwrap();
        let pending = source.reopen(&bytes).unwrap();
        assert!(matches!(
            pending.recalculate_face(),
            Err(Failure::OutsideFixture)
        ));
        assert!(pending.bytes().unwrap() == bytes);
    }
    let copy = input("ref-classic/demo.ofcam");
    for (path, expected) in [
        ("/machine/holderDiameter", Error::IncompatibleMachine),
        (
            "/operations/0/parameters/holderDiameter",
            Error::InconsistentCopy,
        ),
        ("/operations/0/parameters/feed", Error::InconsistentCopy),
        ("/model/triangleCount", Error::InconsistentCopy),
    ] {
        let mut doc: Value = serde_json::from_slice(&copy).unwrap();
        *doc.pointer_mut(path).unwrap() = 999.into();
        assert_eq!(
            source.reopen(&serde_json::to_vec(&doc).unwrap()).err(),
            Some(expected),
            "{path}"
        );
    }
    let mut doc: Value = serde_json::from_slice(&copy).unwrap();
    doc["operations"][0]["result"] = true.into();
    assert!(matches!(
        source.reopen(&serde_json::to_vec(&doc).unwrap()),
        Err(Error::UnexpectedTrajectory)
    ));
}
