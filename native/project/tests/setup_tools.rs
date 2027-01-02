#![cfg(all(feature = "host", not(target_arch = "wasm32")))]
use oficina_parity::editor::{calculation::Target, preferences::Language};
use oficina_project_probe::{
    drafts::plunge::Selection, machining::editor::Editor, tooling::Library,
};
use serde_json::{json, Value};

fn flat() -> Value {
    json!({"operation":"drill","tool":"flat","drillCycle":"peck","areaMode":"stock","diameter":4,
        "flute":10,"reach":16,"shankDiameter":4,"flutes":2,"drillRetract":2,"feed":100,"plunge":100,
        "top":0,"safe":4,"rpm":3000,"resolution":0.2,"drillPeck":1.5,"limitBottomRef":"custom",
        "limitBottomOffset":-4,"drillHoles":[{"kind":"manual","xy":[10,10]}]})
}

fn request() -> Value {
    let rows: Vec<_> = [9, 6, 2].into_iter().map(|id| {
        json!({"id":id,"name":format!("linha {id}"),"parameters":flat(),"selected":id!=9,"toolNumber":3})
    }).collect();
    json!({"model":{"size":[50,40,12],"triangles":[]},"p":flat(),
        "editorSetup":{"project":"A","setup":"s","revision":7,"rows":rows,"post":"mach3","manualPause":false}})
}

fn open(input: Value, id: Option<u64>) -> Result<Editor, String> {
    let target = Target {
        project: "A".into(),
        setup: "s".into(),
        revision: 7,
    };
    Editor::open(input, target, id, 3, Language::Pt)
}

#[test]
fn stale_and_untrusted_snapshots_cannot_replace_a_program() {
    for (pointer, value) in [
        ("/editorSetup/project", json!("B")),
        ("/editorSetup/setup", json!("B")),
        ("/editorSetup/revision", json!(8)),
        ("/editorSetup/rows/0/id", json!(6)),
        ("/editorSetup/rows/1/toolNumber", json!(2)),
        ("/editorSetup/rows/1/parameters/diameter", json!(5)),
        ("/editorSetup/rows/1/id", json!(7)),
    ] {
        let mut data = request();
        *data.pointer_mut(pointer).unwrap() = value;
        assert!(open(data, Some(6)).is_err(), "{pointer}");
    }
    for field in [
        "result",
        "paths",
        "flatDrillAuthorized",
        "verticalProfileAuthorized",
        "externalOperation",
        "stockFrom",
    ] {
        let mut data = request();
        data["editorSetup"]["rows"][2][field] = json!(true);
        assert!(open(data, Some(6)).is_err());
    }
    let mut data = request();
    data["editorSetup"]["rows"][2]["id"] = json!((1u64 << 53) - 1);
    assert!(open(data, None).is_err());
}

#[test]
fn setup_commit_updates_one_id_or_appends_after_maximum() -> Result<(), String> {
    for id in [Some(6), None] {
        let input = request();
        let saved = input["editorSetup"]["rows"].as_array().unwrap();
        let mut ed = open(input.clone(), id)?;
        assert!(ed.commit().is_err() && ed.begin().is_err());
        ed.choose(Selection::Tool)?;
        let pending = ed.begin()?.run(|| false);
        let mut other = open(input.clone(), id)?;
        assert!(other.finish(pending).is_err());
        assert!(other.preview().is_none() && other.begin().is_err());
        assert!(ed.cancel());
        ed.set_number("diameter", 4.)?;
        ed.choose(Selection::Tool)?;
        let late = ed.begin()?.run(|| false);
        assert!(ed.cancel());
        assert!(ed.finish(late).is_err());
        assert!(ed.preview().is_none());
        let reply = ed.begin()?.run(|| false);
        ed.finish(reply)?;
        let target = id.unwrap_or(10);
        assert_eq!(ed.commit()?, target);
        let actual = ed.setup_rows().collect::<Vec<_>>();
        assert_eq!(actual.len(), saved.len() + usize::from(id.is_none()));
        for (before, after) in saved.iter().zip(&actual) {
            assert_eq!(before["id"], after["id"]);
            if before["id"] != target {
                assert_eq!(before, *after);
            }
        }
        assert_eq!(ed.saved().unwrap()["id"], target);
        assert!(ed.result().is_some());
        ed.edit()?;
        assert_eq!(ed.editing_id(), Some(target));
    }
    Ok(())
}

#[test]
fn warn_in_order_for_all_other_rows_and_recheck_post_and_geometry() -> Result<(), String> {
    let mut data = request();
    let mut ed = open(data.clone(), Some(6))?;
    let plain = ed.tool_warning().unwrap();
    assert!(plain.contains("“linha 9”, “linha 2”"));
    assert!(!plain.contains("linha 6") && !plain.contains("Tn M6") && !plain.contains("diferente"));
    ed.metadata("novo", 4)?;
    assert!(ed.tool_warning().is_none());
    assert!(ed.begin().is_err());
    data["editorSetup"]["rows"][2]["parameters"]["reach"] = json!(17);
    for (post, pause, macro_note) in [
        ("mach3", false, true),
        ("mach3", true, false),
        ("mach4", false, false),
    ] {
        data["editorSetup"]["post"] = json!(post);
        data["editorSetup"]["manualPause"] = json!(pause);
        let ed = open(data.clone(), None)?;
        let w = ed.tool_warning().unwrap();
        assert!(w.contains("“linha 9”, “linha 6”, “linha 2”"));
        assert_eq!(w.contains("Tn M6"), macro_note);
        assert_eq!(w.contains("Use um número"), !macro_note);
    }
    Ok(())
}

#[test]
fn automatic_switch_revokes_the_old_choice_and_never_preserves_a_pilot_approval(
) -> Result<(), String> {
    let lib = Library::factory().unwrap();
    let mut ed = open(request(), Some(6))?;
    let saved: Vec<_> = ed.setup_rows().cloned().collect();
    ed.choose(Selection::Tool)?;
    let work = ed.begin()?;
    assert!(ed.select_variant("drillCycle", "center", &lib).is_err());
    ed.finish(work.run(|| false))?;
    assert!(ed.preview().is_some());
    assert!(ed.select_variant("drillCycle", "center", &lib)?);
    assert!(ed.preview().is_none() && ed.commit().is_err());
    assert!(ed.select_variant("drillCycle", "ream", &lib)?);
    ed.edit_cycle("pilotDiameter", Some(5.8))?;
    ed.edit_cycle("drillPilotDepth", Some(9.))?;
    ed.set_pilot_confirmation(true)?;
    assert!(ed.select_variant("drillCycle", "countersink", &lib)?);
    assert_eq!(ed.parameters().unwrap()["blankConfirmed"], false);
    assert_eq!(ed.field("pilotDiameter"), None);
    assert_eq!(ed.field("drillPilotDepth"), None);
    assert!(ed.select_variant("drillCycle", "simple", &lib)?);
    assert!(ed.select_variant("seat-example", "", &lib).is_err());
    ed.change(flat(), None)?;
    ed.metadata("linha 6", 3)?;
    assert!(ed.begin().is_err());
    assert!(ed.setup_rows().eq(saved.iter()));
    Ok(())
}

#[test]
fn resolved_warning_signatures_follow_the_js_postprocessor() -> Result<(), String> {
    // Use the production JS function as the oracle even on fields that do not affect the warning.
    let js = r#"
        import {toolSignature} from './src/postprocessors/program.js'
        const base = {operation:'face', diameter:6, flute:15}
        const tests = []
        function compare(a,b) {
          tests.push({a,b,different:toolSignature(a)!==toolSignature(b)})
        }
        const families = {
          flat:[], ball:[], bull:['cornerRadius','shankDiameter'], roundover:['cornerRadius','shankDiameter'],
          'tapered-flat':['taperAngle','shankDiameter'], 'tapered-ball':['taperAngle'], vbit:['tipDiameter','vAngle'],
          tap:['tapKind','threadPitch','threadHand','tapLeadLength','shankDiameter'],
          threadMill:['neckDiameter','neckLength','shankDiameter','threadAngle','threadTeeth','threadPitchMin','threadPitchMax'],
          barrel:['cornerRadius','barrelRadius','tipDiameter','shankDiameter'],
          'face-mill':['leadAngle','bodyDiameter','bodyLength','shankDiameter'],
          't-slot':['neckDiameter','neckLength','shankDiameter','neckCutting','keyholePlunge'],
          keyhole:['neckDiameter','neckLength','shankDiameter','neckCutting','keyholePlunge'],
          dovetail:['dovetailAngle','neckDiameter','neckLength','shankDiameter'],
          drill:['drillKind','drillAngle','drillTipDiameter','drillPilotAngle','drillPilotLength','shankDiameter'],
          form:['shankDiameter']
        }
        for (const [tool,fields] of Object.entries(families)) {
          const a = {...base,tool}
          if (tool==='drill') Object.assign(a,{drillKind:'center',drillAngle:90})
          if (tool==='form') a.formProfile={points:[{r:1,z:0},{r:3,z:5}]}
          for (const key of [...fields,'feed','rpm','libraryToolId','diameter','flute','flutes','reach']) {
            const values = {neckCutting:true,keyholePlunge:true,drillKind:'twist',threadHand:'right',tapKind:'cut',libraryToolId:'abc'}
            compare(a,{...a,[key]:values[key]??4})
          }
          compare(a,{...a,reach:15,flutes:2})
          compare(a,{...a,reach:''})
          if (tool==='form') {
            for (const bulge of [0,0.001]) compare(a,{...a,formProfile:{points:[{r:1,z:0,bulge},{r:3,z:5}]}})
            compare(a,{...a,formProfile:{...a.formProfile,neck:{height:2,diameter:4}}})
            compare(a,{...a,formProfile:{...a.formProfile,bearing:{height:1,diameter:4,position:'bottom'}}})
          }
        }
        console.log(JSON.stringify(tests))
    "#;
    let result = std::process::Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", js])
        .output()
        .unwrap();
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let cases: Vec<Value> = serde_json::from_slice(&result.stdout).unwrap();
    assert!(cases.len() >= 180);
    for case in cases {
        let mut req = request();
        req["editorSetup"]["rows"] =
            json!([{"id":5,"name":"Outra","toolNumber":3,"parameters":case["a"]}]);
        req["p"] = case["b"].clone();
        let text = open(req, None)?.tool_warning().unwrap();
        assert_eq!(text.contains("Tn M6"), case["different"] == true, "{case}");
    }
    Ok(())
}

#[test]
fn partial_t_cannot_revive_the_previous_authorization() -> Result<(), String> {
    let mut data = request();
    data["editorSetup"]["rows"][1]["coolant"] = json!("mist");
    let mut ed = open(data, Some(6))?;
    ed.choose(Selection::Tool)?;
    let reply = ed.begin()?.run(|| false);
    assert!(ed.type_tool_number("7").is_err());
    ed.finish(reply)?;
    for text in ["", "0", "3.5", "-1", "1000", "NaN", "inf"] {
        ed.type_tool_number(text)?;
        assert!(!ed.number_complete());
        assert_eq!(ed.tool_number(), None);
        assert!(ed.preview().is_none() && ed.tool_warning().is_none());
        assert!(ed.commit().is_err() && ed.begin().is_err());
    }
    ed.type_tool_number("3")?;
    assert!(ed.number_complete() && ed.begin().is_err());
    ed.type_tool_number("999")?;
    ed.choose(Selection::Tool)?;
    let reply = ed.begin()?.run(|| false);
    ed.finish(reply)?;
    assert_eq!(ed.commit()?, 6);
    let row = ed.saved().unwrap();
    assert_eq!(row["name"], "linha 6");
    assert_eq!(row["coolant"], "mist");
    assert_eq!(row["toolNumber"], 999);
    Ok(())
}

// Synthetic holes-tap-right from tests/parity/f5/holes.mjs.
fn tapping() -> Value {
    let mut input = request();
    input["p"] = json!({
        "top":0,"safe":6,"areaMode":"stock","originRef":"stock","limitBottomRef":"custom","limitBottomOffset":-8,
        "resolution":0.5,"step":1,"feed":400,"rpm":400,"drillHoles":[{"kind":"manual","xy":[10,10]},{"kind":"manual","xy":[30,20]}],
        "tool":"tap","tapKind":"cut","threadHand":"right","diameter":6,"threadPitch":1,"pilotDiameter":5,"tapLeadLength":2,
        "flute":15,"flutes":3,"shankDiameter":6,"reach":25,"operation":"tap","blankConfirmed":true,"drillRetract":3,
        "drillPilotDepth":10,"plunge":400,"originPoint":4,"originAxis":"x+","originZ":"model-top"
    });
    input["machine"] = json!({
        "name":"CNC 3 eixos","maxFeed":3000,"acceleration":150,"rapidFeed":3000,"junctionDeviation":0.02,
        "toolChangeSeconds":0,"id":"rigid-test","tapping":{"controller":"linuxcnc","synchronized":true,"positionFeedback":true,
        "reversible":true,"minRPM":100,"maxRPM":800,"overrun":0.8}
    });
    input["editorSetup"]["post"] = json!("linuxcnc");
    input
}

#[test]
fn tapping_rejects_stale_posts_in_every_envelope() -> Result<(), String> {
    for (post, other) in [("mach3", "linuxcnc"), ("linuxcnc", "mach3")] {
        for key in ["root", "job", "jobContext"] {
            for bad in [json!(other), json!(""), Value::Null, json!(true)] {
                let mut input = tapping();
                input["editorSetup"]["post"] = json!(post);
                input["postProcessor"] = json!(post);
                let context = if key == "root" { &mut input } else { &mut input[key] };
                context["postProcessor"] = bad;
                assert!(matches!(open(input, None), Err(e) if e == "INVALID_ARGUMENT"));
            }
        }
    }
    let mut isolated = tapping();
    isolated.as_object_mut().unwrap().shift_remove("editorSetup");
    let mut ed = open(isolated, None)?;
    assert!(ed.tapping_posts().is_none());
    assert!(ed.change_tapping_post("mach3").is_err());
    let reply = ed.begin()?.run(|| false);
    ed.finish(reply)?;
    assert!(ed.preview().is_some());
    for field in ["rotaryAngle", "assemblyIds", "rotaryFinish", "cylinderTrace", "workbench"] {
        let mut mixed = tapping();
        mixed["editorSetup"]["rows"][0]["parameters"][field] = match field {
            "rotaryAngle" => json!(0),
            "assemblyIds" => json!([1]),
            "workbench" => json!("indexed"),
            _ => json!({"enabled":true}),
        };
        if let Ok(mut ed) = open(mixed, None) {
            assert!(ed.tapping_posts().is_none(), "{field}");
            assert!(ed.change_tapping_post("mach3").is_err());
        }
    }
    Ok(())
}

#[test]
fn changed_controller_expires_pending_tap_and_requires_a_new_calculation() -> Result<(), String> {
    let mut input = tapping();
    input["job"]["postProcessor"] = json!("linuxcnc");
    input["jobContext"]["postProcessor"] = json!("linuxcnc");
    let mut ed = open(input, None)?;
    let late = ed.begin()?.run(|| false);
    ed.change_tapping_post("mach3")?;
    assert!(!ed.busy());
    assert!(ed.tool_warning().unwrap().contains("Tn M6"));
    ed.change_tapping_post("linuxcnc")?;
    assert!(!ed.tool_warning().unwrap().contains("Tn M6"));
    let current = ed.begin()?;
    assert_eq!(ed.finish(late), Err("REQUEST_EXPIRED".into()));
    assert!(ed.busy() && ed.preview().is_none());
    ed.finish(current.run(|| false))?;
    ed.change_tapping_post("linuxcnc")?;
    assert!(ed.change_tapping_post("unknown").is_err());
    assert!(ed.preview().is_some());
    ed.commit()?;
    ed.edit()?;
    ed.change_tapping_post("mach3")?;
    assert!(ed.result().is_none() && ed.commit().is_err());
    let reply = ed.begin()?.run(|| false);
    assert_eq!(ed.finish(reply), Err("Rosqueamento com macho exige o pós LinuxCNC com G33.1.".into()));
    assert!(ed.commit().is_err() && ed.preview().is_none());
    ed.change_tapping_post("linuxcnc")?;
    let retry = ed.begin()?.run(|| false);
    ed.finish(retry)?;
    ed.commit()?;
    assert!(ed.result().is_some());
    Ok(())
}

#[test]
fn incomplete_context_does_not_offer_automatic_tools() -> Result<(), String> {
    let lib = Library::factory().unwrap();
    let mut req = request();
    req.as_object_mut().unwrap().shift_remove("editorSetup");
    let mut ed = open(req, None)?;
    assert_eq!(ed.variant_options("drillCycle"), ["simple", "peck"]);
    assert!(ed.select_variant("drillCycle", "center", &lib).is_err());
    assert!(!ed.seat_example_available());
    assert!(ed.begin().is_err());
    Ok(())
}
