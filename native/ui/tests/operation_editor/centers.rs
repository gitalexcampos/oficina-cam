use super::*;

#[test]
fn xyz_centers() {
    replay("centers");
}

#[test]
fn xyz_cycles() {
    replay("cycles");
}
#[test]
fn same_cutter_variants() {
    replay("choices");
}
#[test]
fn thread_pitch_and_tool() {
    replay("threads");
}
#[test]
fn review_origins() {
    replay("origins");
}
#[test]
fn review_ramps() {
    replay("ramps");
}
#[test]
fn review_blocked() {
    replay("blocked");
}
fn replay(group: &str) {
    let cases = placement::scenarios(group);
    let rows = cases.as_array().unwrap();
    assert!(rows.len() >= 10);
    for row in rows {
        let id = row["id"].as_str().unwrap();
        let target = Target {
            project: "A".into(),
            setup: "1".into(),
            revision: 3,
        };
        let lang = Language::parse(row["locale"].as_str().unwrap()).unwrap();
        let editor = Editor::open(
            row["request"].clone(),
            target,
            row["saved"].as_u64(),
            3,
            lang,
        )
        .unwrap();
        let view = View {
            panel: OperationPanel::new(editor),
            work: None,
        };
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(vec2(1180., 820.))
            .build_ui_state(
                |ui, s: &mut View| {
                    if let Some(job) = s.panel.ui(ui) {
                        s.panel.receive(job.run(|| false));
                    }
                },
                view,
            );
        h.run_steps(5);
        for (i, step) in row["steps"].as_array().unwrap().iter().enumerate() {
            let at = format!("{id}.{i}");
            if let Some(key) = step["click"].as_str() {
                click(&mut h, key);
                h.run_steps(3);
            } else if let Some(key) = step["key"].as_str() {
                enter(&mut h, key, step["type"].as_str().unwrap());
            } else if let Some(key) = step["field"].as_str() {
                assert_eq!(
                    h.state().panel.text(key),
                    step["text"].as_str(),
                    "{at}.{key}"
                );
            } else if let Some(error) = step["error"].as_str() {
                assert_eq!(h.state().panel.failure(), Some(error), "{at}");
            } else if let Some(field) = step["disabled"].as_str() {
                assert!(h.state().panel.target(field).is_none(), "{at}.{field}");
            } else if step["invalidated"] == true {
                assert!(h.state().panel.target("save").is_none(), "{at}");
                assert!(h.state().panel.editor().result().is_none(), "{at}");
            } else {
                assert_eq!(h.state().panel.failure(), None, "{at}");
                let output = h.state().panel.editor().result().unwrap();
                for (key, expected) in step["result"].as_object().unwrap() {
                    placement::equal(&output[key], expected, &format!("{at}.{key}"));
                }
            }
        }
        if row["blocked"] == true {
            assert_eq!(group, "blocked");
            let panel = &h.state().panel;
            assert!(panel.failure().is_some() && !panel.editor().busy(), "{id}");
            assert!(
                panel.editor().result().is_none() && panel.target("save").is_none(),
                "{id}"
            );
        } else {
            assert!(h.state().panel.target("edit").is_some(), "{id}");
        }
    }
}
