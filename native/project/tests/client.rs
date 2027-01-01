//! P20 + FRT-03, 05–11 and 14–15 against the sealed browser sample.
//! Never load a trajectory into the controller.
#![cfg(feature = "timing")]
use oficina_parity::{
    cam::{
        face::generate_flat_stock_face,
        face_validation::{validate_resolved_face, FaceRequest, FaceValue},
    },
    render::path_preview::pack,
};
use oficina_project_probe::{
    face_host::client::{Client, Error},
    program::Refusal,
    Example,
};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::{fs, path::Path};

fn input(name: &str) -> Vec<u8> {
    fs::read(
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131")
            .join(name),
    )
    .unwrap()
}

fn client() -> Client {
    Client::new(Example::from_before(&input("project-oracle/sample/classic-before.ofcam")).unwrap())
}

fn start(d: f64) -> Client {
    let mut c = client();
    c.edit(None).unwrap();
    assert!(!c.can_commit());
    assert_eq!(c.diameter(), 4.);
    c.change(d).unwrap();
    c
}

fn calculate(c: &mut Client, saved: bool) {
    let request = c.start(saved).unwrap();
    assert!(c.busy());
    assert!(!c.can_commit());
    c.finish(request).unwrap();
    assert!(!c.busy());
}

fn verify(c: &Client, stage: &str) {
    let original: Value = serde_json::from_slice(&input(&format!(
        "face-command/reference/classic-{stage}.json"
    )))
    .unwrap();
    let doc: Value = serde_json::from_slice(&c.bytes().unwrap()).unwrap();
    let row = &doc["operations"][0];
    assert_eq!(doc["operations"].as_array().unwrap().len(), 1);
    for key in ["id", "parameters", "selected"] {
        assert_eq!(row[key], original[key]);
    }
    let p = c.preview().unwrap();
    assert_eq!((p.motion_count, p.count, p.segments.len()), (147, 293, 293));
    let reference = original["result"]["paths"][0].as_array().unwrap();
    let t = c.estimate().unwrap();
    assert_eq!((t.passes, t.points), (73, 146));
    assert_eq!(t.points, reference.len());
    // The raw sweep and the three-decimal movement stream are two separate
    // worker results. Ø6.35 has 77.17699999999999 in paths and 77.177 in preview.
    let mut parameters = Vec::new();
    for (k, v) in row["parameters"].as_object().unwrap() {
        if matches!(k.as_str(), "holderDiameter" | "holderLength") {
            assert_eq!(v, &doc["machine"][k]);
            continue;
        }
        let val = match v {
            Value::String(s) => FaceValue::Text(s),
            Value::Number(n) => FaceValue::Number(n.as_f64().unwrap()),
            Value::Bool(b) => FaceValue::Bool(*b),
            Value::Array(a) if a.is_empty() => FaceValue::EmptyList,
            _ => panic!("unexpected input {k}"),
        };
        parameters.push((k.as_str(), val));
    }
    let face = validate_resolved_face(&FaceRequest {
        single_mesh: true,
        mode: "xyz",
        fixture_count: doc["fixtures"].as_array().unwrap().len(),
        size: std::array::from_fn(|i| doc["model"]["size"][i].as_f64().unwrap()),
        parameters: &parameters,
    })
    .unwrap();
    let sweep = generate_flat_stock_face(&face).unwrap();
    assert_eq!(sweep.paths.len(), 1);
    assert_eq!(sweep.paths[0].len(), reference.len());
    for (point, expected) in sweep.paths[0].iter().zip(reference) {
        for axis in 0..3 {
            assert_eq!(
                point[axis].to_bits(),
                expected[axis].as_f64().unwrap().to_bits()
            );
        }
    }
    let name = if stage == "updated" { "edit" } else { "draft" };
    let original: Value = serde_json::from_slice(&input(&format!(
        "face-command/reference/classic-{name}.json"
    )))
    .unwrap();
    let preview = &original["worker"]["reply"]["preview"];
    let mut transfer = Vec::new();
    for n in [p.count, p.motion_count, p.segments.len()] {
        transfer.extend((n as u32).to_le_bytes());
    }
    for (i, (n, part)) in p.segments.iter().enumerate() {
        assert_eq!(preview["motions"]["values"][i], *n);
        assert_eq!(preview["categories"]["values"][i], part.category as u8);
        transfer.extend((*n as u32).to_le_bytes());
        transfer.push(part.category as u8);
        for (axis, v) in part.start.into_iter().chain(part.end).enumerate() {
            assert_eq!(
                v.to_bits(),
                preview["coordinates"]["values"][i * 6 + axis]
                    .as_f64()
                    .unwrap()
                    .to_bits()
            );
            transfer.extend(v.to_le_bytes());
        }
    }
    transfer.extend(pack(p).unwrap());
    assert!(transfer == input(&format!("gpu-command/classic-{name}-fragments.in.rgba")));
    let timing = &original["worker"]["reply"]["estimate"];
    assert_eq!(
        t.seconds.to_bits(),
        timing["duration"].as_f64().unwrap().to_bits()
    );
    for (key, coords) in [("start", t.start), ("end", t.end)] {
        for (i, v) in coords.iter().enumerate() {
            assert_eq!(v.to_bits(), timing[key][i].as_f64().unwrap().to_bits());
        }
    }
}

#[test]
fn both_refusals_before_dispatch_then_update_the_same_operation() {
    let mut c = start(f64::NAN);
    let rejected = || Error::Rejected("Parâmetros devem ser números positivos até 1000000.");
    assert_eq!(c.commit(), Err(rejected()));
    assert_eq!(c.start(false).err(), Some(rejected()));
    assert!(c.active() && !c.busy() && c.rows().is_empty() && c.preview().is_none());
    assert_eq!(
        format!("{:x}", Sha256::digest(c.bytes().unwrap())),
        "ff28ba9e2f0c36d19aa23c048bd76c5fa04926edb55c3b5c142ad79c33591f0b"
    );
    c.change(6.5).unwrap();
    calculate(&mut c, false);
    assert_eq!(c.commit(), Ok(1));
    verify(&c, "saved");
    let before = c.bytes().unwrap();
    c.edit(Some(1)).unwrap();
    assert!(!c.can_commit());
    c.change(f64::NAN).unwrap();
    assert_eq!(c.start(false).err(), Some(rejected()));
    assert_eq!(c.rows()[0].state, "dirty");
    assert!(c.preview().is_none() && !c.busy() && c.bytes().unwrap() == before);
    c.change(6.35).unwrap();
    calculate(&mut c, false);
    assert_eq!(c.commit(), Ok(1));
    verify(&c, "updated");
}

#[test]
fn pending_add_selection_recalculate_edit_discard_and_reorder() {
    let mut c = start(6.5);
    assert_eq!(c.commit(), Ok(1));
    let raw = c.bytes().unwrap();
    assert_eq!(
        format!("{:x}", Sha256::digest(&raw)),
        "9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3"
    );
    assert_eq!(c.rows()[0].state, "pending");
    assert!(c.reorder(1, 1).is_err() && c.reorder(1, -1).is_err());
    c.select(1, false).unwrap();
    assert!(c.rows()[0].highlighted && !c.rows()[0].selected);
    c.select(1, true).unwrap();
    c.edit(Some(1)).unwrap();
    assert!(!c.can_commit());
    c.discard().unwrap();
    calculate(&mut c, true);
    assert_eq!(c.rows()[0].state, "ready");
    assert!(c.bytes().unwrap() == raw);
    let segments = c.preview().unwrap().segments.clone();
    c.edit(Some(1)).unwrap();
    c.change(6.35).unwrap();
    assert!(c.preview().is_none());
    c.discard().unwrap();
    assert_eq!(c.preview().unwrap().segments, segments);
    c.edit(None).unwrap();
    c.change(6.35).unwrap();
    assert_eq!(c.commit(), Ok(2));
    c.reorder(2, -1).unwrap();
    let rows = c.rows();
    assert_eq!((rows[0].id, rows[1].id), (2, 1));
    assert!(c.confirmed().is_err());
    let second = c.start_row(2).unwrap();
    assert_eq!(c.rows()[0].state, "calculating");
    assert_eq!(c.rows()[1].state, "ready");
    c.finish(second).unwrap();
    assert_eq!(c.rows()[0].state, "ready");
    c.reorder(2, 1).unwrap();
    calculate(&mut c, true);
    assert!(c.rows().iter().all(|r| r.state == "ready"));
    c.remove(2).unwrap();
    assert!(c.bytes().unwrap() == raw);
    c.remove(1).unwrap();
    assert!(c.rows().is_empty() && c.preview().is_none());
}

#[test]
fn cancelled_stale_or_foreign_work_cannot_publish_or_consume_another_generation() {
    let mut c = start(6.5);
    let old = c.start(false).unwrap();
    assert!(c.discard().is_err() && c.change(6.35).is_err() && c.commit().is_err());
    assert!(c.cancel());
    assert!(!c.cancel());
    assert!(c.preview().is_none());
    let valid = c.start(false).unwrap();
    let mut other = start(6.5);
    let foreign = other.start(false).unwrap();
    for incoming in [old, foreign] {
        assert_eq!(c.finish(incoming), Err(Error::Program(Refusal::Stale)));
        assert!(c.busy() && c.preview().is_none());
    }
    c.finish(valid).unwrap();
    let first = c.preview().unwrap().segments.clone();
    let old = c.start(false).unwrap();
    assert!(c.cancel());
    assert!(c.finish(old).is_err());
    assert_eq!(c.preview().unwrap().segments, first);
    c.commit().unwrap();
    let revision = c.revision();
    let old = c.start(true).unwrap();
    assert!(c.select(1, false).is_err() && c.remove(1).is_err() && c.edit(Some(1)).is_err());
    assert!(c.confirmed().is_err());
    assert!(c.cancel());
    assert!(c.finish(old).is_err());
    assert_eq!(c.revision(), revision);
    assert_eq!(c.preview().unwrap().segments, first);
    verify(&c, "saved");
}

#[test]
fn save_reopen_recalculate_session_replacement_and_refused_open() {
    let mut c = start(6.5);
    calculate(&mut c, false);
    assert_eq!(c.commit(), Ok(1));
    let copy = c.confirmed().unwrap().named_copy("Controle131").unwrap();
    assert!(copy == input("ref-classic/demo.ofcam"));
    let old = c.start(true).unwrap();
    c.open(&copy).unwrap();
    assert_eq!(c.revision(), 0);
    assert!(!c.dirty() && !c.rows()[0].highlighted && c.preview().is_none());
    assert_eq!(c.rows()[0].state, "pending");
    let valid = c.start(true).unwrap();
    assert!(c.finish(old).is_err() && c.busy());
    c.finish(valid).unwrap();
    assert!(c.bytes().unwrap() == copy);
    verify(&c, "saved");
    let rev = c.revision();
    for field in [
        "/model/data",
        "/operations/0/parameters/holderLength",
        "/operations/0/parameters/feed",
        "/machine/holderLength",
    ] {
        let mut changed: Value = serde_json::from_slice(&copy).unwrap();
        *changed.pointer_mut(field).unwrap() = 99.into();
        assert!(c.open(&serde_json::to_vec(&changed).unwrap()).is_err());
        assert_eq!(c.revision(), rev);
        assert!(c.bytes().unwrap() == copy);
    }
    let mut injected: Value = serde_json::from_slice(&copy).unwrap();
    injected["operations"][0]["result"] = true.into();
    assert!(c.open(&serde_json::to_vec(&injected).unwrap()).is_err());
    verify(&c, "saved");
    c.select(1, false).unwrap();
    assert!(c.preview().is_none());
    assert_eq!(
        c.estimate().unwrap().seconds.to_bits(),
        227.86602034847934_f64.to_bits()
    );
    assert!(c.bytes().unwrap() == input("f1-selection/unchecked.ofcam"));
    c.select(1, true).unwrap();
    verify(&c, "saved");
}

#[test]
fn unsupported_variants_do_not_become_project_authority() {
    let mut c = start(66.);
    assert!(c.start(false).is_err() && c.commit().is_err() && !c.busy());
    c.change(6.35).unwrap();
    calculate(&mut c, false);
    c.commit().unwrap();
    assert!(c.confirmed().is_err());
    for op in [
        c.source().add_pending(6.5).unwrap(),
        c.source().calculate(6.35).unwrap().confirm(),
    ] {
        let bytes = op.named_copy("Controle131").unwrap();
        assert!(c.open(&bytes).is_err());
        verify(&c, "updated");
    }
}

#[test]
fn one_revision_per_calculation_and_save_as_in_the_original_typed_face() {
    for (kind, edits) in [("same", &[4.][..]), ("return", &[6., 6., 6.5, 4.][..])] {
        let mut c = client();
        c.edit(None).unwrap();
        let check = |stage: &str, c: &Client| {
            let expected = String::from_utf8(input(&format!(
                "typed-check/classic-{kind}-{stage}.changes"
            )))
            .unwrap();
            let actual = format!(
                "{},{},{}",
                c.revision(),
                u8::from(c.dirty()),
                u8::from(c.can_commit())
            );
            assert_eq!(actual, expected.trim(), "{kind} {stage}");
        };
        check("tool", &c);
        for &d in edits {
            c.change(d).unwrap();
        }
        check("edited", &c);
        calculate(&mut c, false);
        check("draft", &c);
        c.commit().unwrap();
        check("saved", &c);
    }
    let mut c = start(6.5);
    assert_eq!(c.revision(), 1);
    calculate(&mut c, false);
    assert_eq!(c.revision(), 2);
    c.commit().unwrap();
    assert_eq!(c.revision(), 3);
    c.edit(Some(1)).unwrap();
    c.change(6.35).unwrap();
    assert_eq!(c.revision(), 4);
    c.commit().unwrap();
    assert_eq!(c.revision(), 5);
}

#[test]
fn save_acknowledgement_needs_current_bytes_and_revision_and_retains_paths() {
    let mut c = start(6.5);
    calculate(&mut c, false);
    c.commit().unwrap();
    let before = c.bytes().unwrap();
    let expected = c.preview().unwrap().segments.clone();
    let revision = c.revision();
    let copy = c.confirmed().unwrap().named_copy("Controle131").unwrap();
    assert!(c.saved(revision, b"{}").is_err());
    assert!(c
        .saved(revision, &input("f1-selection/unchecked.ofcam"))
        .is_err());
    assert!(c.dirty() && c.bytes().unwrap() == before);
    c.select(1, false).unwrap();
    c.select(1, true).unwrap();
    assert_eq!(
        c.saved(revision, &copy),
        Err(Error::Program(Refusal::Stale))
    );
    assert!(c.dirty() && c.bytes().unwrap() == before);
    let revision = c.revision();
    assert_eq!(c.saved(revision, &copy), Ok(()));
    assert!(!c.dirty() && c.bytes().unwrap() == copy);
    assert_eq!(c.revision(), revision);
    assert_eq!(c.preview().unwrap().segments, expected);
    assert!(c.rows()[0].highlighted && c.rows()[0].selected);
    assert_eq!(c.confirmed().unwrap().prompt_default(), "Controle131");
    c.select(1, false).unwrap();
    assert!(c.dirty());
    assert!(c.bytes().unwrap() == input("f1-selection/unchecked.ofcam"));
}

#[test]
fn camera_is_saved_independently_of_work_and_restored_without_paths() {
    use std::f64::consts::{FRAC_PI_2, PI};
    let original = input("ref-classic/demo.ofcam");
    let mut c = client();
    c.open(&original).unwrap();
    let initial = c.camera();
    c.navigate(initial).unwrap();
    assert!(!c.dirty() && c.revision() == 0 && c.bytes().unwrap() == original);

    let work = c.start(true).unwrap();
    let mut moved = initial;
    moved.angles = [-0., FRAC_PI_2, -PI];
    moved.projection.zoom = 1.75;
    moved.projection.pan_x = 15.;
    moved.projection.pan_y = -8.25;
    c.navigate(moved).unwrap();
    c.navigate(moved).unwrap();
    assert!(c.dirty() && c.busy() && c.revision() == 1);
    c.finish(work).unwrap();
    verify(&c, "saved");
    let copy = c.confirmed().unwrap().named_copy("Controle131").unwrap();
    let mut expected: Value = serde_json::from_slice(&original).unwrap();
    let view = &mut expected["view"];
    view["yaw"] = 0.into();
    view["pitch"] = FRAC_PI_2.into();
    view["roll"] = (-PI).into();
    view["zoom"] = 1.75.into();
    view["panX"] = 15.into();
    view["panY"] = (-8.25).into();
    assert!(copy == serde_json::to_vec(&expected).unwrap());
    assert!(c.source().reopen(&copy).is_err());
    let revision = c.revision();
    assert_eq!(c.saved(0, &copy), Err(Error::Program(Refusal::Stale)));
    assert!(c.saved(revision, &original).is_err() && c.dirty());
    c.saved(revision, &copy).unwrap();
    assert!(!c.dirty() && c.revision() == revision && c.camera() == moved);
    verify(&c, "saved");
    c.select(1, false).unwrap();
    assert_eq!(c.revision(), revision + 1);
    let unchecked = c.confirmed().unwrap().named_copy("Controle131").unwrap();
    c.saved(c.revision(), &unchecked).unwrap();
    assert!(!c.dirty());

    c.open(&copy).unwrap();
    assert!(!c.dirty() && c.revision() == 0 && c.camera() == moved);
    assert!(c.preview().is_none() && c.bytes().unwrap() == copy);
    calculate(&mut c, true);
    verify(&c, "saved");
    c.navigate(initial).unwrap();
    assert!(c.bytes().unwrap() == original);
    c.open(&original).unwrap();
    assert!(!c.dirty() && c.revision() == 0 && c.camera() == initial);
}

#[test]
fn invalid_camera_or_injected_bytes_leave_the_live_ticket_intact() {
    use std::f64::consts::{FRAC_PI_2, PI};
    let mut c = client();
    c.open(&input("ref-classic/demo.ofcam")).unwrap();
    let work = c.start(true).unwrap();
    let mut moved = c.camera();
    moved.angles = [100_000_000., -FRAC_PI_2, PI];
    moved.projection.zoom = 0.25;
    moved.projection.pan_x = -100_000_000.;
    moved.projection.pan_y = 100_000_000.;
    c.navigate(moved).unwrap();
    let copy = c.bytes().unwrap();
    for (key, n) in [
        ("yaw", f64::NAN),
        ("yaw", 100_000_001.),
        ("pitch", -FRAC_PI_2 - 0.001),
        ("roll", PI + 0.001),
        ("zoom", 0.249),
        ("zoom", 20.001),
        ("panX", f64::NEG_INFINITY),
        ("panY", -100_000_001.),
    ] {
        let mut bad = moved;
        match key {
            "yaw" => bad.angles[0] = n,
            "pitch" => bad.angles[1] = n,
            "roll" => bad.angles[2] = n,
            "zoom" => bad.projection.zoom = n,
            "panX" => bad.projection.pan_x = n,
            "panY" => bad.projection.pan_y = n,
            _ => unreachable!(),
        }
        assert!(c.navigate(bad).is_err());
        let mut doc: Value = serde_json::from_slice(&copy).unwrap();
        doc["view"][key] = n.into();
        assert!(c.open(&serde_json::to_vec(&doc).unwrap()).is_err());
    }
    let raw = std::str::from_utf8(&copy).unwrap();
    for replacement in [
        "",
        r#""zoom":"0.25","#,
        r#""zoom":0.250,"#,
        r#""zoom":20,"zoom":0.25,"#,
        r#""zoom":0.25,"result":[],"#,
    ] {
        let forged = raw.replacen(r#""zoom":0.25,"#, replacement, 1);
        assert!(forged != raw && c.open(forged.as_bytes()).is_err());
    }
    for path in [
        "/view/showTool",
        "/view/simulationSpeed",
        "/machine/holderLength",
        "/model/data",
    ] {
        let mut doc: Value = serde_json::from_slice(&copy).unwrap();
        *doc.pointer_mut(path).unwrap() = 99.into();
        assert!(c.open(&serde_json::to_vec(&doc).unwrap()).is_err());
    }
    let mut doc: Value = serde_json::from_slice(&copy).unwrap();
    doc["operations"][0]["result"] = true.into();
    assert_eq!(
        c.open(&serde_json::to_vec(&doc).unwrap()),
        Err(Error::Document(
            oficina_project_probe::Error::UnexpectedTrajectory
        ))
    );
    assert!(c.dirty() && c.revision() == 1 && c.busy());
    assert!(c.camera() == moved && c.bytes().unwrap() == copy);
    c.finish(work).unwrap();
    verify(&c, "saved");
    let stale = c.start(true).unwrap();
    moved.projection.zoom = 20.;
    c.navigate(moved).unwrap();
    assert!(c.cancel() && c.finish(stale).is_err());
    assert_eq!(c.camera(), moved);
    verify(&c, "saved");
}
