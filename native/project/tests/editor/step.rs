use super::*;

#[test]
fn assembly_height_confirmation_requires_the_live_session_targets_holes_and_suggestion() {
    use oficina_parity::editor::commands::Ticket;
    use oficina_project_probe::machining::editor::StepReview;
    let script = r#"
        import {scenarios} from './tests/parity/f5/assembly-heights-panel.mjs';
        process.stdout.write(JSON.stringify((await scenarios())[0].request));
    "#;
    let out = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", script])
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let request: Value = serde_json::from_slice(&out.stdout).unwrap();
    let layout = &request["layout"];
    let p = &request["draft"]["parameters"];
    let ids = [json!("i1"), json!("i2")];
    let session = Ticket::issue();
    let review = StepReview::for_assembly(&session, layout, p, &ids).unwrap();
    let tip = review.tip().to_string();
    let stale = |ticket: &Ticket, draft: &Value, owners: &[Value]| {
        assert_eq!(
            review.apply_assembly(ticket, layout, draft, owners, &tip),
            Err("O modelo ou a seleção mudou. Revise as alturas novamente.".into())
        );
    };
    stale(&Ticket::issue(), p, &ids);
    stale(&session, p, &ids[1..]);
    let mut reversed = p.clone();
    reversed["drillHoles"].as_array_mut().unwrap().reverse();
    stale(&session, &reversed, &ids);
    let mut shifted = p.clone();
    shifted["originZ"] = json!("custom");
    shifted["originZValue"] = json!(0.0001);
    stale(&session, &shifted, &ids);
    let next = review
        .apply_assembly(&session, layout, p, &ids, &tip)
        .unwrap();
    assert_eq!(next["limitBottomOffset"].as_f64(), Some(review.tip()));
    assert_eq!(next["drillPrepared"], true);
}

fn request() -> Value {
    static FIRST: OnceLock<Value> = OnceLock::new();
    FIRST
        .get_or_init(|| {
            let script = r#"
        import {scenarios} from './tests/parity/f5/step-holes-panel.mjs';
        process.stdout.write(JSON.stringify((await scenarios())[0].request));
        "#;
            let out = Command::new("node")
                .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
                .args(["--input-type=module", "-e", script])
                .output()
                .unwrap();
            assert!(
                out.status.success(),
                "{}",
                String::from_utf8_lossy(&out.stderr)
            );
            serde_json::from_slice(&out.stdout).unwrap()
        })
        .clone()
}

fn selected(request: &Value) -> Editor {
    let mut editor = open(request).unwrap();
    let list = editor.step_list().unwrap();
    assert_eq!(list.rows().len(), 1);
    editor.toggle_step(&list, 0).unwrap();
    assert!(!list.current(&editor));
    assert!(editor.toggle_step(&list, 0).is_err());
    editor
}

#[test]
fn identity_and_live_values_are_required() {
    let input = request();
    let mut editor = selected(&input);
    let review = editor.review_step().unwrap();
    assert_eq!(review.tip(), -8.);
    let stale = "O modelo ou a seleção mudou. Revise as alturas novamente.";
    let mut reopened = selected(&input);
    assert_eq!(reopened.apply_step(&review, "-7.").unwrap_err(), stale);
    assert_eq!(reopened.field("limitBottomOffset"), Some(-3.));
    editor.remove_center(0).unwrap();
    assert_eq!(editor.apply_step(&review, "-7.").unwrap_err(), stale);
    let mut editor = selected(&input);
    let review = editor.review_step().unwrap();
    editor
        .update_setup(&json!({"originZ":"custom","originZValue":1.25}))
        .unwrap();
    assert_eq!(editor.apply_step(&review, "-7.").unwrap_err(), stale);
    assert_eq!(editor.field("limitBottomOffset"), Some(-3.));
    assert!(editor.preview().is_none() && !editor.busy());
}

#[test]
fn limits_are_atomic_and_checked_after_rounding() {
    let mut input = request();
    input["p"]["flute"] = json!(8);
    let mut editor = selected(&input);
    let review = editor.review_step().unwrap();
    let before = editor.parameters().unwrap().clone();
    for s in ["", "NaN", "-inf", "1", "-8.001"] {
        let error = editor.apply_step(&review, s).unwrap_err();
        if s == "-8.001" {
            assert_eq!(
                error,
                "A profundidade da ponta excede o comprimento útil da broca."
            );
        }
        assert_eq!(editor.parameters(), Some(&before));
    }
    editor.apply_step(&review, "-8.0004").unwrap();
    assert_eq!(editor.setting("limitTopRef"), Some("stock-top"));
    assert_eq!(editor.field("limitTopOffset"), Some(0.));
    assert_eq!(editor.setting("limitBottomRef"), Some("custom"));
    assert_eq!(editor.field("limitBottomOffset"), Some(-8.0004));
    let applied = editor.step_revision();
    editor.remove_center(0).unwrap();
    assert_ne!(editor.step_revision(), applied);
    assert!(editor.preview().is_none() && !editor.busy());
    input["p"]["safe"] = json!(0);
    let mut editor = selected(&input);
    let review = editor.review_step().unwrap();
    assert_eq!(
        editor.apply_step(&review, "-7").unwrap_err(),
        "Z seguro deve ficar acima do limite superior de usinagem."
    );
    assert_eq!(editor.field("limitBottomOffset"), Some(-3.));
}

#[test]
fn height_controls_follow_cycle_and_selection() {
    for op in ["drill", "bore", "thread", "tap", "screwSeat"] {
        let mut input = request();
        input["p"]["operation"] = json!(op);
        let mut editor = selected(&input);
        let hidden = matches!(op, "tap" | "screwSeat");
        assert_eq!(editor.step_heights_available(), !hidden, "{op}");
        if hidden {
            assert!(editor.review_step().is_err());
            continue;
        }
        if op != "drill" {
            editor.set_pilot_confirmation(true).unwrap();
            let review = editor.review_step().unwrap();
            editor.apply_step(&review, "-7.75").unwrap();
            assert_eq!(editor.parameters().unwrap()["blankConfirmed"], false);
        }
        editor.add_center(["2", "4"]).unwrap();
        assert!(editor.step_heights_available());
        assert!(editor.review_step().is_err());
    }
    for cycle in ["ream", "center", "countersink"] {
        let mut input = request();
        input["p"]["drillCycle"] = json!(cycle);
        let editor = selected(&input);
        assert!(!editor.step_heights_available());
        assert!(editor.review_step().is_err());
    }
}

#[test]
fn full_list_can_remove_but_never_append() {
    let mut input = request();
    let fills = vec![json!({"kind":"manual","xy":[1,2]}); 1000];
    input["p"]["drillHoles"] = json!(fills);
    let mut editor = open(&input).unwrap();
    let list = editor.step_list().unwrap();
    assert_eq!(
        editor.toggle_step(&list, 0).unwrap_err(),
        "Selecione de 1 a 1000 centros para furar."
    );
    input["p"]["drillHoles"][999]["xy"] = json!([27.00049, 17]);
    let mut editor = open(&input).unwrap();
    let list = editor.step_list().unwrap();
    assert!(list.rows()[0].selected);
    editor.toggle_step(&list, 0).unwrap();
    assert_eq!(
        editor.parameters().unwrap()["drillHoles"]
            .as_array()
            .unwrap()
            .len(),
        999
    );
}

#[test]
fn same_diameter_does_not_partially_extend_a_full_selection() {
    let mut input = request();
    input["p"]["operation"] = json!("bore");
    let list = open(&input).unwrap().step_list().unwrap();
    assert_eq!(list.rows().len(), 1);
    let mut values = vec![json!({"kind":"manual","xy":[1,2]}); 999];
    values.push(json!({"kind":"step","xy":[2,2],"radius":10,"matchKey":"other","z":0}));
    input["p"]["drillHoles"] = Value::Array(values);
    let mut editor = open(&input).unwrap();
    let before = editor.parameters().unwrap().clone();
    assert_eq!(
        editor.select_same_diameter().unwrap_err(),
        "Selecione de 1 a 1000 centros para furar."
    );
    assert_eq!(editor.parameters(), Some(&before));
    editor.remove_center(999).unwrap();
    assert_eq!(editor.same_diameter_available(), Some(false));
    assert!(editor.select_same_diameter().is_err());
}

#[test]
fn detection_keeps_the_first_thousand_rows_without_suggesting_an_ambiguous_depth() {
    let script = r#"
        import {scenarios} from './tests/parity/f5/step-holes-panel.mjs';
        import {stepHolesForModel} from './src/importers/step-profiles.js';
        const {request}= (await scenarios())[0];
        const {projectSource,model,originalModel}=request;
        const file=Buffer.from(projectSource.step.data,'base64').toString();
        const extra=Array.from({length:1000},(_,i)=>'#'+(i+500)+'=ADVANCED_FACE(\'\',(#97,#119),#24,.T.);').join('\n');
        // The JS importer caches decoded records by source object identity.
        const data=Buffer.from(file.replace('ENDSEC;\nEND-ISO',extra+'\nENDSEC;\nEND-ISO')).toString('base64');
        projectSource.step={...projectSource.step,data};
        const profiles=stepHolesForModel(projectSource,originalModel,model);
        if(profiles.length!==1001)throw Error('Expected 1001 openings');
        process.stdout.write(JSON.stringify(request));
    "#;
    let out = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", script])
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let mut editor = open(&serde_json::from_slice(&out.stdout).unwrap()).unwrap();
    let list = editor.step_list().unwrap();
    assert!(list.truncated);
    assert_eq!(list.rows().len(), 1000);
    assert!(editor.toggle_step(&list, 1000).is_err());
    editor.toggle_step(&list, 999).unwrap();
    assert!(editor.review_step().is_err());
}
