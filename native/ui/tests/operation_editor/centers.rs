use super::*;

#[test]
fn xyz_centers() {
    replay("centers");
}

#[test]
fn xyz_step_holes() {
    replay("step-holes");
}

#[test]
fn xyz_step_matching() {
    replay("step-matching");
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
#[test]
fn compact_thread_actions() {
    replay("compact");
}
fn replay(group: &str) {
    let size = if group == "compact" {
        vec2(860., 570.)
    } else {
        vec2(1180., 820.)
    };
    let cases = placement::scenarios(group);
    let rows = cases.as_array().unwrap();
    assert!(rows.len() >= 10);
    for row in rows {
        let id = row["id"].as_str().unwrap();
        let step_review = row["stepReview"] == true;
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
            .with_size(size)
            .build_ui_state(
                move |ui, s: &mut View| {
                    if let Some(job) = s.panel.ui(ui) {
                        assert!(!step_review, "STEP review must not request a calculation");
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
            } else if step["scroll"] == true {
                h.input_mut()
                    .events
                    .push(Event::PointerMoved(egui::pos2(150., 250.)));
                h.run_steps(2);
                h.input_mut().events.push(Event::MouseWheel {
                    unit: egui::MouseWheelUnit::Point,
                    source: egui::MouseWheelSource::Unknown,
                    phase: egui::TouchPhase::Move,
                    delta: vec2(0., -800.),
                    modifiers: Modifiers::NONE,
                });
                h.run_steps(18);
            } else if let Some(key) = step["visible"].as_str() {
                let p = h
                    .state()
                    .panel
                    .target(key)
                    .unwrap_or_else(|| panic!("{at} {key}"));
                assert!(
                    (0.0..size.x).contains(&p.x) && (0.0..size.y).contains(&p.y),
                    "{at} {key} {p:?}"
                );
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
        if step_review {
            assert!(matches!(group, "step-holes" | "step-matching"));
            let panel = &h.state().panel;
            if group == "step-matching" {
                let holes = &panel.editor().parameters().unwrap()["drillHoles"];
                placement::equal(holes, &row["expected"], id);
            }
            assert_eq!(panel.failure(), row["expectedFailure"].as_str(), "{id}");
            assert!(!panel.editor().busy() && h.state().work.is_none(), "{id}");
            assert!(
                panel.editor().result().is_none() && panel.target("save").is_none(),
                "{id}"
            );
        } else if row["blocked"] == true {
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
