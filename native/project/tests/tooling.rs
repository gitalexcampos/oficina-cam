//! P18/P48. In-memory library transitions and safety boundaries. No OS or production storage.
use oficina_project_probe::tooling::{reference_cutter, same_project_tool, validate_tool, Library};
use serde_json::{json, Value};

fn row(i: usize) -> Value {
    json!({"description":format!("T{i}"),"type":"flat end mill","unit":"inches",
        "geometry":{"DC":0.25,"LB":1,"LCF":0.5,"SFDM":0.25,"NOF":2},
        "post-process":{"number":3},"start-values":{"presets":[{"n":12000,"v_f":25,"v_f_plunge":5,"name":"A",
            "use-stepdown":true,"stepdown":0.125,"use-stepover":true,"stepover":0.0625}]}})
}

fn file(rows: &[Value]) -> String {
    json!({"data":rows}).to_string()
}
fn params(lib: &Library) -> Value {
    let tool = &lib.tools()[0];
    lib.copy_tool(
        tool["id"].as_str().unwrap(),
        tool,
        &json!({"operation":"face","step":1}),
    )
    .unwrap()
}

#[test]
fn import_is_atomic_even_on_failed_flush_or_rollback() {
    let mut lib = Library::default();
    let mut bytes = None;
    let report = lib
        .import_file(&file(&[row(1)]), String::new, |b| {
            bytes = Some(b.clone());
            Ok(())
        })
        .unwrap();
    assert_eq!(report["renumbered"], 0);
    let mut reopened = bytes.unwrap().open().unwrap();
    assert_eq!(lib, reopened);
    reopened.sync().unwrap();
    let p = params(&reopened);
    let material = report["presets"][0]["material"].as_str().unwrap();
    let next = reopened.apply_preset(material, &p, false).unwrap();
    assert_eq!(next["feed"].as_f64(), Some(635.0));
    assert_eq!(next["plunge"].as_f64(), Some(127.0));
    assert_eq!(next["step"].as_f64(), Some(1.587));
    assert_eq!(p["step"], 1);
    for err in ["storage", "restore"] {
        let before = lib.clone();
        let result = lib.import_file(&file(&[row(2)]), String::new, |_| Err(err.into()));
        assert_eq!(result.unwrap_err(), err);
        assert_eq!(lib, before);
    }
    let removed = lib.tools()[0].clone();
    lib.delete_tool(&removed).unwrap();
    let again = lib.import_file(&file(&[row(1)]), String::new, |_| Ok(())).unwrap();
    assert_eq!(again["skipped"][0]["reason"], "conflict");
    assert_eq!(again["presets"], json!([]));
    assert_eq!(lib.presets().len(), 6);
}

#[test]
fn import_bounds_are_aggregate_and_never_partially_written() {
    let mut lib = Library::default();
    let mut tool = row(1);
    let profile = tool["start-values"]["presets"][0].clone();
    tool["start-values"]["presets"] = json!(vec![profile; 2496]);
    let excessive = file(&[tool]);
    let many = file(&(0..501).map(row).collect::<Vec<_>>());
    let native = " ".repeat(1024 * 1024) + &lib.backup().tools;
    for (raw, error) in [
        (native, "size"),
        (" ".repeat(10 * 1024 * 1024 + 1), "size"),
        (many, "toolLimit"),
        (excessive, "presetLimit"),
    ] {
        let result = lib.import_file(&raw, String::new, |_| panic!("write before validation"));
        assert_eq!(result.unwrap_err(), error);
        assert_eq!(lib, Library::default());
    }
}

#[test]
fn preview_is_scoped_and_refuses_busy_changed_or_orphaned_inputs() {
    let mut lib = Library::factory().unwrap();
    let p = params(&lib);
    let preview = lib.preview("softwood", &p).unwrap();
    let mut other = p.clone();
    other["step"] = json!(0.2);
    assert!(preview.apply(&lib, &other, false).is_err());
    assert!(preview.apply(&lib, &p, true).is_err());
    let mut changed = lib.presets()[0].clone();
    changed["operations"]["face"]["feed"] = json!(1734);
    lib.save_preset(&changed, changed["id"].as_str(), "").unwrap();
    assert!(preview.apply(&lib, &p, false).is_err());
    let saved = lib.preview("softwood", &p).unwrap().apply(&lib, &p, false).unwrap();
    assert_eq!(saved["feed"], 1734);
    let stored = lib.tools()[0].clone();
    let mut edited = stored.clone();
    edited["diameter"] = json!(5);
    lib.save_tool(&edited, Some(&stored), "").unwrap();
    assert!(lib.copy_tool(stored["id"].as_str().unwrap(), &stored, &p).is_err());
    lib.sync().unwrap();
    assert!(lib.preview("softwood", &params(&lib)).is_err());
    assert_eq!(saved["diameter"], 4);
    assert_eq!(saved["feed"], 1734);
    lib.delete_tool(&edited).unwrap();
    assert!(lib.resolve(&saved).is_none());
}

#[test]
fn exact_mount_and_setup_constraints_remain_mandatory() {
    let lib = Library::factory().unwrap();
    let first = &lib.tools()[0];
    let id = first["id"].as_str().unwrap();
    for patch in [
        json!({"operation":"drill","drillCycle":"chipBreak"}),
        json!({"operation":"drill","drillCycle":"peck","rotaryAngle":0}),
        json!({"operation":"drill","drillCycle":"simple","assemblyIds":[1]}),
        json!({"operation":"thread"}),
        json!({"operation":"chamfer"}),
    ] {
        assert!(lib.copy_tool(id, first, &patch).is_err());
    }
    let drill = lib
        .copy_tool(id, first, &json!({"operation":"drill","drillCycle":"peck"}))
        .unwrap();
    assert_eq!(drill["feed"], first["plunge"]);
    assert_eq!(drill["drillAngle"], 180);
    assert!(drill.get("flatDrillAuthorized").is_none());
    let mut shifted = first.clone();
    shifted["reach"] = json!(39);
    assert!(!same_project_tool(first, &shifted));
    assert!(lib.preview("softwood", &drill).is_err());
    let mut vertical = params(&lib);
    vertical["operation"] = json!("profile2d");
    vertical["profilePassMode"] = json!("vertical");
    assert!(lib.apply_preset("softwood", &vertical, false).is_err());
}

#[test]
fn no_profile_or_motion_capability_is_inferred_from_an_invalid_shape() {
    let lib = Library::factory().unwrap();
    for (kind, field, value) in [
        ("keyhole", "keyholePlunge", json!(true)),
        ("t-slot", "neckLength", json!(0)),
        ("dovetail", "neckDiameter", json!(13)),
        ("tap", "pilotDiameter", json!(6)),
        ("barrel", "barrelRadius", json!(4)),
        ("threadMill", "threadTeeth", json!(65)),
        ("face-mill", "reach", json!(10)),
        ("vbit", "tipDiameter", json!(4)),
        ("tapered-ball", "flute", json!(0.01)),
        ("drill", "drillAngle", json!(1)),
    ] {
        let mut t = lib.tools().iter().find(|v| v["tool"] == kind).unwrap().clone();
        t[field] = value;
        assert!(validate_tool(&t).is_err(), "{kind}");
    }
    let mut form = lib.tools()[0].clone();
    form["tool"] = json!("form");
    form["formProfile"] =
        json!({"reference":"point","point":{"r":1,"z":7.5},"points":[{"r":0,"z":0},{"r":2,"z":15}]});
    assert!(reference_cutter(&form).is_ok());
    form["formProfile"]["point"]["z"] = json!(7.5001);
    assert!(validate_tool(&form).is_err());
    form["formProfile"]["reference"] = json!("center");
    form["formProfile"]["points"][0]["bulge"] = json!(2);
    assert!(validate_tool(&form).is_err());
}

#[test]
fn adaptive_limits_and_unreviewed_taps_are_not_silently_clamped() {
    let mut lib = Library::factory().unwrap();
    let mut p = params(&lib);
    p["operation"] = json!("adaptive3d");
    p["adaptiveEngagement"] = json!(true);
    let mut record = lib.presets()[0].clone();
    record["operations"]["adaptive3d"]["stepPercent"] = json!(51);
    lib.save_preset(&record, record["id"].as_str(), "").unwrap();
    assert!(lib.apply_preset("softwood", &p, false).is_err());
    let tap = lib.default_tool("tap", None).unwrap();
    let t = lib
        .copy_tool(
            tap["id"].as_str().unwrap(),
            &tap,
            &json!({"operation":"tap","tapConfirmed":true}),
        )
        .unwrap();
    assert_eq!(t["tapConfirmed"], false);
    assert!(t["rpm"].is_null());
    assert!(lib.apply_preset("steel", &t, false).is_err());
}

#[cfg(feature = "host")]
#[test]
fn only_the_active_program_entry_receives_the_library_copy() {
    use oficina_project_probe::program::{Guards, Program};
    let lib = Library::factory().unwrap();
    let entries = [1, 2].map(|id| {
        json!({"id":id,"name":"Face","toolNumber":1,"selected":true,
        "parameters":{"operation":"face","tool":"flat","diameter":4}})
    });
    let mut program = Program::<()>::open(&entries, Guards::default()).unwrap();
    program.edit(2).unwrap();
    let t = lib.tools().iter().find(|t| t["toolNumber"] == 25).unwrap();
    let old = program.editor_ticket().unwrap();
    program.edit(1).unwrap();
    assert!(program.use_tool(&old, &lib, t, false).is_err());
    assert_eq!(program.changes().revision, 0);
    program.edit(2).unwrap();
    let key = program.editor_ticket().unwrap();
    program.use_tool(&key, &lib, t, true).unwrap();
    assert_eq!(program.changes().revision, 1);
    let active = program.active().unwrap();
    assert_eq!(active["toolNumber"], 25);
    let next = lib.preview("softwood", &active["parameters"]).unwrap();
    assert!(program.apply_preset(&old, &lib, &next).is_err());
    assert_eq!(program.changes().revision, 1);
    program.apply_preset(&key, &lib, &next).unwrap();
    assert!(program.editing_dirty());
    assert_eq!(program.active().unwrap()["parameters"]["diameter"].as_f64(), Some(6.35));
    assert_eq!(program.operation(1).unwrap(), &entries[0]);
    assert_eq!(program.operation(2).unwrap(), &entries[1]);
    program.discard().unwrap();
    assert_eq!(program.operation(2).unwrap(), &entries[1]);
}
