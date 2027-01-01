use super::*;
use oficina_project_probe::{
    machining::{json, Value},
    tooling::Library,
};

fn open(model: Value, p: Value) -> Editor {
    Editor::open(
        json!({"model":model,"p":p}),
        Target {
            project: "A".into(),
            setup: "1".into(),
            revision: 1,
        },
        None,
        3,
        Language::En,
    )
    .unwrap()
}

#[test]
fn changed_deleted_and_foreign_options_do_not_touch_the_draft() {
    let mut lib = Library::factory().unwrap();
    let p = json!({"operation":"face","tool":"flat","diameter":4});
    let mut editor = open(json!({}), p.clone());
    let row = editor.tool_options(&lib).remove(0);
    let mut other = open(json!({}), p.clone());
    assert_eq!(other.apply_tool(&lib, &row).unwrap_err(), "REQUEST_EXPIRED");
    let original = lib
        .tools()
        .iter()
        .find(|t| t["id"] == row.id())
        .unwrap()
        .clone();
    let mut input = original.clone();
    input["name"] = json!("Aplicar ferramenta");
    let current = lib.save_tool(&input, Some(&original), "").unwrap();
    assert_eq!(
        editor.apply_tool(&lib, &row).unwrap_err(),
        "O cadastro mudou. Selecione a ferramenta novamente."
    );
    assert_eq!(
        editor.tool_options(&lib)[0].label,
        "T1 · Aplicar ferramenta · Ø4"
    );
    lib.delete_tool(&current).unwrap();
    assert_eq!(
        editor.apply_tool(&lib, &row).unwrap_err(),
        "A ferramenta não está mais na biblioteca."
    );
    for draft in [editor, other] {
        assert_eq!(draft.parameters(), Some(&p));
        assert_eq!(draft.tool_number(), Some(3));
    }
}

#[test]
fn cycling_a_flat_cutter_never_infers_the_plunge_or_selects_it() {
    for rate in [None, Some(90.), Some(120.)] {
        let mut p = json!({"operation":"drill","tool":"flat","drillCycle":"simple",
            "diameter":4,"flute":15,"feed":120,"drillHoles":[{"kind":"manual","xy":[10,10]}],
            "areaMode":"stock","limitBottomRef":"custom","limitBottomOffset":-3});
        if let Some(n) = rate {
            p["plunge"] = json!(n);
        }
        let mut editor = open(json!({"size":[50,40,12],"triangles":[]}), p);
        assert_eq!(editor.cycle_options("drillCycle"), ["simple", "peck"]);
        assert!(editor.select_cycle_option("drillCycle", "dwell").is_err());
        editor.select_cycle_option("drillCycle", "peck").unwrap();
        assert_eq!(editor.field("plunge"), rate);
        assert!(editor.begin().is_err());
        editor.edit_cycle("feed", Some(101.)).unwrap();
        assert_eq!(editor.field("plunge"), Some(101.));
        assert!(editor.begin().is_err());
    }
}

#[test]
fn family_filters_keep_the_machining_context() {
    let lib = Library::factory().unwrap();
    let numbers = |model, p| {
        open(model, p)
            .tool_options(&lib)
            .iter()
            .map(|row| {
                lib.tools().iter().find(|t| t["id"] == row.id()).unwrap()["toolNumber"]
                    .as_u64()
                    .unwrap()
            })
            .collect::<Vec<_>>()
    };
    let p = json!({"operation":"drill","drillCycle":"simple","tool":"drill"});
    assert_eq!(
        numbers(json!({}), p.clone()),
        [1, 4, 5, 6, 7, 23, 24, 25, 26, 27]
    );
    assert_eq!(
        numbers(json!({"assemblyParts":[]}), p.clone()),
        [4, 5, 6, 7]
    );
    for (key, value) in [
        ("rotaryAngle", json!(0)),
        ("drillCycle", json!("dwell")),
        ("drillCycle", json!("chipBreak")),
    ] {
        let mut input = p.clone();
        input[key] = value;
        assert_eq!(numbers(json!({}), input), [4, 5, 6, 7]);
    }
    for (op, expected) in [
        ("tap", vec![21, 22]),
        ("thread", vec![19, 20]),
        ("vcarve", vec![8, 9, 10]),
        ("scallop", vec![2, 28, 29]),
        ("zContour", vec![2, 18, 28, 29]),
        ("bore", vec![1, 23, 24, 25, 26, 27]),
        ("chamfer", vec![8, 9, 10, 15]),
    ] {
        let model = if op == "vcarve" {
            json!({"dxf":{}})
        } else {
            json!({})
        };
        assert_eq!(numbers(model, json!({"operation":op})), expected, "{op}");
    }
    let mut vertical = open(
        json!({}),
        json!({"operation":"profile2d","profilePassMode":"vertical","tool":"flat"}),
    );
    let ball = vertical.tool_options(&lib).remove(1);
    assert_eq!(
        vertical.apply_tool(&lib, &ball).unwrap_err(),
        "Ferramenta incompatível com esta operação ou montagem."
    );
    assert_eq!(vertical.setting("tool"), Some("flat"));
}

#[test]
fn changing_a_pilot_drill_clears_approval_and_retains_the_measurements() {
    for (cycle, kind) in [("ream", "reamer"), ("countersink", "countersink")] {
        let mut lib = Library::default();
        let mut sample = lib.default_tool("drill", Some(kind)).unwrap();
        sample["name"] = json!("Measured");
        sample["feed"] = json!(125);
        sample["rpm"] = json!(2500);
        lib.save_tool(&sample, None, "drill-01").unwrap();
        let mut editor = open(
            json!({}),
            json!({"operation":"drill","tool":"drill","drillCycle":cycle,
            "drillHoles":[],"pilotDiameter":5.1,"drillPilotDepth":12,"blankConfirmed":true}),
        );
        let options = editor.tool_options(&lib);
        assert_eq!(options.len(), 1);
        editor.apply_tool(&lib, &options[0]).unwrap();
        assert_eq!(editor.field("pilotDiameter"), Some(5.1));
        assert_eq!(editor.field("drillPilotDepth"), Some(12.));
        assert_eq!(editor.field("plunge"), Some(125.));
        assert!(!editor.pilot_confirmation().unwrap().1);
    }
}

#[test]
fn retain_workpiece_dimensions_and_clear_confirmations() {
    let library = Library::factory().unwrap();
    for (op, kind) in [
        ("bore", "flat"),
        ("thread", "threadMill"),
        ("screwSeat", "flat"),
    ] {
        let mut editor = open(
            json!({}),
            json!({"operation":op,"tool":kind,"pilotDiameter":5.1,
            "threadHand":"left","threadPitch":1.25,"seatType":"counterbore","blankConfirmed":true}),
        );
        let option = editor.tool_options(&library).remove(0);
        editor.apply_tool(&library, &option).unwrap();
        assert_eq!(editor.field("pilotDiameter"), Some(5.1));
        assert_eq!(editor.parameters().unwrap()["blankConfirmed"], false);
        if op == "thread" {
            assert_eq!(editor.field("threadPitch"), Some(1.25));
            assert_eq!(editor.setting("threadHand"), Some("left"));
        }
    }
}
