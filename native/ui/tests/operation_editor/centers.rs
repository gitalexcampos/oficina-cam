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
fn xyz_step_canvas() {
    replay("step-canvas");
}

#[test]
fn pilot_after_tool_change() {
    replay("tool-pilot");
}

#[test]
fn flat_cycles() {
    replay("flat-cycles");
}

#[test]
fn xyz_tools() {
    replay("tools");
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
    // Includes all original refusals still pending, both B20 controls,
    // and the two JS successes through the original setup edits.
    replay("floor");
}
#[test]
fn profile_refusal_notes() {
    replay("profile-note");
}
#[test]
fn released_pairs_and_roughings() {
    // Interruption, result, discarded edit, recalculation, save and reopening.
    replay("released");
}
#[test]
fn compact_thread_actions() {
    replay("compact");
}
#[test]
fn calculate_after_automatic_changes() {
    replay("setup-paths");
}
#[test]
fn manual_number_and_post_warning() {
    replay("setup-number");
}
#[test]
fn active_library_owns_defaults_and_example_numbers() {
    replay("setup-library");
}
#[test]
fn g54_holes_change_the_whole_setup_without_moving_a_center() {
    replay("setup-centers");
}
#[test]
fn tapping_controller_tracks_the_active_setup() {
    replay("setup-post");
}
#[test]
fn stock_edit_revokes_finishing_clearance_in_the_other_rows() {
    replay("setup-clearance");
}
#[test]
fn stock_face_passes_and_recovery() {
    replay("stock-face");
}
#[test]
fn stock_face_limits_and_refusals() {
    replay("face-limits");
}
#[test]
fn signed_pass_angles_on_fixed_stock() {
    replay("pass-angle");
}

#[test]
fn pass_angle_discards_old_answers_and_does_not_add_leads() -> Result<(), String> {
    use oficina_project_probe::machining::json;
    let cases = placement::scenarios("pass-angle");
    let target = Target { project: "A".into(), setup: "1".into(), revision: 3 };
    let open = |data| Editor::open(data, target.clone(), None, 3, Language::parse("pt").unwrap());
    let mut data = cases[1]["request"].clone();
    let mut editor = open(data.clone())?;
    assert_eq!(editor.stock_pass_angle(), Some(90.));
    let pending = editor.begin()?.run(|| false);
    editor.set_number("parallelAngle", -22.5)?;
    editor.set_number("parallelAngle", 90.)?;
    assert!(editor.finish(pending).is_err());
    assert!(editor.preview().is_none());
    assert!(editor.parameters().unwrap().get("leads").is_none());
    assert!(editor.commit().is_err());
    let current = editor.begin()?.run(|| false);
    editor.finish(current)?;
    assert!(editor.preview().is_some());
    data["p"]["leads"] = json!({"enabled":false, "precleared":true});
    let mut protected = open(data.clone())?;
    protected.set_number("parallelAngle", 37.)?;
    assert_eq!(protected.parameters().unwrap()["leads"], json!({"enabled":false}));
    for (key, value) in [("areaMode", json!("faces")), ("meshMode", json!("invalid")),
        ("parallelMultiLayer", json!(true)), ("smoothPath", json!(true))]
    {
        let mut other = data.clone();
        other["p"][key] = value;
        let mut outside = open(other)?;
        assert!(outside.stock_pass_angle().is_none());
        assert!(outside.set_number("parallelAngle", 37.).is_err());
    }
    Ok(())
}

#[test]
fn editing_a_saved_fixed_parallel_must_drop_the_old_preview() -> Result<(), String> {
    let rows = placement::scenarios("pass-angle");
    let mut editor = Editor::open(
        rows[0]["request"].clone(),
        Target { project: "A".into(), setup: "1".into(), revision: 3 },
        None,
        3,
        Language::parse("pt").unwrap(),
    )?;
    let answer = editor.begin()?.run(|| false);
    editor.finish(answer)?;
    assert!(editor.preview().is_some());
    editor.commit()?;
    editor.edit()?;
    assert_eq!(editor.setting("meshMode"), Some("adaptive"));
    assert_eq!(editor.stock_pass_angle(), Some(0.));
    assert!(editor.preview().is_none(), "fixed preview present in adaptive draft");
    assert!(editor.result().is_none());
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
    let unsupported = editor.begin()?.run(|| false);
    assert_eq!(editor.finish(unsupported), Err("UNSUPPORTED_OPERATION".into()));
    assert!(editor.result().is_none());
    assert_eq!(editor.commit(), Err("CALCULATION_REQUIRED".into()));
    Ok(())
}

#[test]
fn chamfer_side_is_bound_to_the_selected_edge_and_frame() -> Result<(), String> {
    let rows = placement::scenarios("step-edges");
    let arc = rows.as_array().unwrap().iter().find(|row| row["id"] == "edges-reopen-real").unwrap();
    let open = || Editor::open(
        arc["request"].clone(), Target {project: "A".into(), setup: "1".into(), revision:3},
        None, 3, Language::parse("pt").unwrap()
    );
    let mut editor = open()?;
    let edges = editor.step_edges()?;
    let mut other = open()?;
    let rev = editor.step_revision();
    assert!(edges.side(&mut other, rev, Some("left")).is_err());
    assert!(edges.side(&mut editor, rev, Some("outside")).is_err());
    editor.set_number("feed", 710.)?;
    assert!(edges.side(&mut editor, rev, Some("left")).is_err());
    assert_eq!(editor.parameters().unwrap()["chamferSides"][0]["side"], "right");
    let rev = editor.step_revision();
    edges.side(&mut editor, rev, Some("left"))?;
    let p = editor.parameters().unwrap();
    assert_eq!(p["chamferSides"][0]["side"], "left");
    assert_eq!(p["chamferSides"][0]["id"], p["profileLines"][0]["id"]);
    assert_eq!(p["blankConfirmed"], false);
    assert!(editor.result().is_none() && editor.commit().is_err());
    Ok(())
}

#[test]
fn chamfer_edges_and_chains_from_single_step_source() {
    replay("step-edges");
}

#[test]
fn step_zero_after_source_or_xy_change() -> Result<(), String> {
    let rows = placement::scenarios("step-zero");
    let find = |name: &str| {
        rows.as_array().unwrap().iter().find(|r| r["id"] == name).unwrap()["request"].clone()
    };
    let open = |request| {
        Editor::open(
            request,
            Target { project: "example".into(), setup: "1".into(), revision: 1 },
            Some(6),
            1,
            Language::parse("pt").unwrap(),
        )
    };
    let original = find("step-zero-ok-pt");
    let mut current = open(original.clone())?;
    let late = current.begin()?.run(|| false);
    let mut replaced = open(find("step-zero-radius-pt"))?;
    assert!(replaced.origin_issue().is_some());
    assert!(replaced.begin().is_err());
    assert_eq!(replaced.finish(late).unwrap_err(), "REQUEST_EXPIRED");
    assert!(replaced.result().is_none() && replaced.commit().is_err());

    let mut current = open(original.clone())?;
    let late = current.begin()?.run(|| false);
    current.set_number("originX", 25.)?;
    assert!(current.origin_issue().is_some());
    assert!(current.finish(late).is_err() && current.begin().is_err());
    assert!(current.result().is_none() && current.commit().is_err());
    let mut stale = original;
    stale["editorSetup"]["rows"][0]["parameters"]["originY"] = 22.into();
    let mut wrong_setup = open(stale)?;
    assert!(wrong_setup.begin().is_err() && wrong_setup.result().is_none());
    Ok(())
}

#[test]
fn manual_sides_stay_with_the_marked_step_ids() -> Result<(), String> {
    let cases = placement::scenarios("step-sides");
    let row = &cases[0];
    let open = || Editor::open(
        row["request"].clone(),
        Target { project: "A".into(), setup: "1".into(), revision: 3 },
        None, 3, Language::parse("pt").unwrap(),
    );
    let mut draft = open()?;
    let set = draft.step_edges()?;
    let rev = draft.step_revision();
    let mut other = open()?;
    assert!(set.assign_side(&mut other, rev, "step-70", Some("right")).is_err());
    assert!(set.side_mode(&mut other, rev, true, None).is_err());
    assert!(set.clear_sides(&mut other, rev).is_err());
    assert!(set.assign_side(&mut draft, rev, "step-31", Some("left")).is_err());
    assert!(set.assign_side(&mut draft, rev, "step-70", Some("outside")).is_err());
    set.assign_side(&mut draft, rev, "step-70", Some("right"))?;
    assert!(set.clear_sides(&mut draft, rev).is_err());
    let rev = draft.step_revision();
    set.side_mode(&mut draft, rev, true, None)?;
    assert!(set.assign_side(&mut draft, rev, "step-70", None).is_err());
    let rev = draft.step_revision();
    assert!(set.side_mode(&mut draft, rev, false, Some("right")).is_err());
    assert_eq!(draft.parameters().unwrap()["chamferSides"][0]["side"], "right");
    assert_eq!(draft.parameters().unwrap()["blankConfirmed"], false);
    assert!(draft.result().is_none() && draft.commit().is_err());
    Ok(())
}

#[test]
fn explicit_sides_when_changing_step_mode() {
    replay("step-sides");
}

#[test]
fn step_zero_on_reopening() {
    replay("step-zero");
}

#[test]
fn mesh_origin_on_reopening() {
    replay("step-mesh");
}

#[test]
fn turned_step_origin_on_reopening() {
    replay("step-turn");
}

#[test]
fn step_origin_mark_on_reopening() {
    replay("step-mark");
}

#[test]
fn step_origin_mark_does_not_accept_another_session_at_same_xy() -> Result<(), String> {
    let rows = placement::scenarios("step-mark");
    let input = |id: &str| {
        rows.as_array().unwrap().iter().find(|r| r["id"] == id).unwrap()["request"].clone()
    };
    let open = |request| Editor::open(
        request,
        Target { project: "example".into(), setup: "1".into(), revision: 1 },
        Some(6),
        1,
        Language::parse("pt").unwrap(),
    );
    let circle = input("step-mark-ok-es");
    let mut hole = circle.clone();
    let mark = &mut hole["setup"]["originGeometry"];
    let radius = mark["support"][3].clone();
    mark["kind"] = "hole".into();
    mark["key"] = "rim".into();
    mark["support"] = oficina_project_probe::machining::json!([radius]);
    let mut opened = open(circle)?;
    let late = opened.begin()?.run(|| false);
    let mut replaced = open(hole)?;
    assert!(replaced.origin_issue().is_none());
    assert_eq!(replaced.finish(late).unwrap_err(), "REQUEST_EXPIRED");
    assert!(replaced.result().is_none() && replaced.commit().is_err());
    Ok(())
}

#[test]
fn turned_step_origin_rejects_another_frame_and_changed_model() -> Result<(), String> {
    let rows = placement::scenarios("step-turn");
    let request = |id: &str| {
        rows.as_array().unwrap().iter().find(|r| r["id"] == id).unwrap()["request"].clone()
    };
    let open = |input| {
        Editor::open(
            input,
            Target { project: "example".into(), setup: "1".into(), revision: 1 },
            Some(6),
            1,
            Language::parse("pt").unwrap(),
        )
    };
    let original = request("step-turn-ok-pt");
    let mut editor = open(original.clone())?;
    let reply = editor.begin()?.run(|| false);
    let mut other = open(request("step-turn-ok-en"))?;
    assert!(other.origin_issue().is_none());
    assert_eq!(other.finish(reply).unwrap_err(), "REQUEST_EXPIRED");
    assert!(other.result().is_none() && other.commit().is_err());

    // Host invariants, independent of JS eligibility of a valid rotateModel output.
    let mut size = original.clone();
    size["model"]["size"][0] = 42.into();
    let mut faces = original.clone();
    faces["model"]["cadFaceRanges"] = oficina_project_probe::machining::json!([]);
    let mut tolerance = original.clone();
    tolerance["model"]["cadTessellationToleranceMM"] = 1.into();
    let mut vertex = original.clone();
    let x = vertex["model"]["triangles"][0][0].as_f64().unwrap();
    vertex["model"]["triangles"][0][0] = (x + 0.0000001).into();
    for input in [size, faces, tolerance, vertex] {
        let mut stale = open(input)?;
        assert!(stale.origin_issue().is_some());
        assert!(stale.begin().is_err() && stale.result().is_none() && stale.commit().is_err());
    }
    Ok(())
}

#[test]
fn mesh_origin_rejects_replaced_wall_and_late_answer() -> Result<(), String> {
    let rows = placement::scenarios("step-mesh");
    let open = |id: &str| {
        let row = rows.as_array().unwrap().iter().find(|row| row["id"] == id).unwrap();
        Editor::open(
            row["request"].clone(),
            Target { project: "example".into(), setup: "1".into(), revision: 1 },
            Some(6),
            1,
            Language::parse("pt").unwrap(),
        )
    };
    let mut current = open("step-mesh-ok-stl-pt")?;
    let reply = current.begin()?.run(|| false);
    let mut missing = open("step-mesh-wall-pt")?;
    assert!(missing.origin_issue().is_some() && missing.begin().is_err());
    assert_eq!(missing.finish(reply).unwrap_err(), "REQUEST_EXPIRED");
    assert!(missing.result().is_none() && missing.commit().is_err());
    let mut current = open("step-mesh-ok-stl-pt")?;
    let reply = current.begin()?.run(|| false);
    current.set_number("originX", 26.)?;
    assert!(current.origin_issue().is_some() && current.finish(reply).is_err());
    assert!(current.result().is_none() && current.commit().is_err());
    Ok(())
}

#[test]
fn chamfer_edge_links_and_height_conflicts() {
    replay("step-edge-links");
}

#[test]
fn whole_step_face_on_a_parallel_draft() {
    replay("step-faces");
}
#[test]
fn mapped_faces_are_bound_to_the_session_and_frame() {
    use oficina_project_probe::machining::json;

    let cases = placement::scenarios("step-faces");
    let mut data = cases[0]["request"].clone();
    let mut plain = Editor::open(
        data.clone(), Target { project: "A".into(), setup: "1".into(), revision: 3 },
        None, 3, Language::parse("pt").unwrap(),
    ).unwrap();
    let frame = plain.step_revision();
    plain.mapped_faces().unwrap().toggle(&mut plain, frame, Some(0)).unwrap();
    assert!(plain.parameters().unwrap().get("leads").is_none());
    data["p"]["leads"] = json!({"enabled":false, "precleared":true});
    let open = || {
        Editor::open(
            data.clone(),
            Target { project: "A".into(), setup: "1".into(), revision: 3 },
            None,
            3,
            Language::parse("pt").unwrap(),
        )
        .unwrap()
    };
    let mut editor = open();
    let map = editor.mapped_faces().unwrap();
    let frame = editor.step_revision();
    let mut reopened = open();
    assert!(map.toggle(&mut reopened, frame, Some(0)).is_err());
    assert!(reopened.parameters().unwrap().get("cadFaces").is_none());
    map.toggle(&mut editor, frame, Some(0)).unwrap();
    assert!(editor.parameters().unwrap()["leads"].get("precleared").is_none());
    let kept = map.selected(&editor).unwrap();
    assert_eq!(kept["cadFaces"].as_array().unwrap().len(), 1);
    assert_eq!(map.toggle(&mut editor, frame, Some(0)).unwrap_err(), "REQUEST_EXPIRED");
    let current = editor.step_revision();
    assert!(map.toggle(&mut editor, current, None).is_err());
    assert!(map.toggle(&mut editor, current, Some(usize::MAX)).is_err());
    editor.update_setup(&json!({"marginX":2.5})).unwrap();
    assert_eq!(map.toggle(&mut editor, current, Some(0)).unwrap_err(), "REQUEST_EXPIRED");
    assert_eq!(map.selected(&editor).unwrap(), kept);
    assert!(editor.preview().is_none());
    assert!(editor.commit().is_err());
}

fn replay(group: &str) {
    let renderer = group.starts_with("step-").then(|| {
        pollster::block_on(egui_wgpu::RenderState::create(
            &Default::default(),
            &wgpu::Instance::default(),
            None,
            Default::default(),
        ))
        .unwrap()
    });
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
        let target = if matches!(
            group,
            "setup-paths" | "setup-number" | "setup-library" | "setup-centers" | "setup-post" | "setup-clearance"
                | "step-zero" | "step-mesh" | "step-turn" | "step-mark"
        ) {
            Target {project: "example".into(), setup: "1".into(), revision: 1}
        } else {
            Target {project: "A".into(), setup: "1".into(), revision: 3}
        };
        let lang = Language::parse(row["locale"].as_str().unwrap()).unwrap();
        let reopen = row["reopen"].is_object();
        let opened = OperationPanel::open(
            if reopen {
                row["reopen"]["request"].clone()
            } else {
                row["request"].clone()
            },
            target.clone(),
            row["saved"].as_u64(),
            row["number"].as_u64().unwrap_or(3),
            lang,
        );
        if let Some(reason) = row["openError"].as_str() {
            assert_eq!(opened.err().as_deref(), Some(reason), "{id}");
            continue;
        }
        let mut panel = opened.unwrap();
        if let Some(state) = &renderer {
            panel
                .bind_step_canvas(state, f64::sin_cos, f64::exp)
                .unwrap();
        }
        let view = View { panel, work: None };
        let hold = std::rc::Rc::new(std::cell::Cell::new(false));
        let defer = hold.clone();
        let mut h = Harness::builder()
            .with_context_setup(fonts)
            .with_size(size)
            .build_ui_state(
                move |ui, s: &mut View| {
                    if let Some(job) = s.panel.ui(ui) {
                        assert!(!step_review, "STEP review must not request a calculation");
                        if defer.get() {
                            s.work = Some(job);
                        } else {
                            s.panel.receive(job.run(|| false));
                        }
                    }
                },
                view,
            );
        h.run_steps(5);
        let canvas_point =
            |panel: &OperationPanel, coords: &[oficina_project_probe::machining::Value]| {
                let min = panel.target("step-canvas-min").unwrap();
                let max = panel.target("step-canvas-max").unwrap();
                let [x, y, w, d]: [f64; 4] = std::array::from_fn(|i| coords[i].as_f64().unwrap());
                let scale = ((f64::from(max.x - min.x) - 80.) / w)
                    .min((f64::from(max.y - min.y) - 65.) / d);
                let point = min + (max - min) * 0.5 + vec2((x * scale) as f32, (y * scale) as f32);
                assert!(egui::Rect::from_min_max(min, max).contains(point));
                point
            };
        if reopen {
            click(&mut h, "pick-drill-holes");
            let pos = canvas_point(&h.state().panel, row["reopen"]["held"].as_array().unwrap());
            let button = |pressed| Event::PointerButton {
                pos,
                button: PointerButton::Primary,
                pressed,
                modifiers: Modifiers::NONE,
            };
            h.input_mut()
                .events
                .extend([Event::PointerMoved(pos), button(true)]);
            h.run_steps(2);
            let next = Editor::open(row["request"].clone(), target.clone(), None, 3, lang).unwrap();
            let mut panel = OperationPanel::new(next);
            panel
                .bind_step_canvas(renderer.as_ref().unwrap(), f64::sin_cos, f64::exp)
                .unwrap();
            h.state_mut().panel = panel;
            h.run_steps(3);
            h.input_mut().events.push(button(false));
            h.run_steps(3);
            assert_eq!(h.state().panel.failure(), None);
        }
        for (i, step) in row["steps"].as_array().unwrap().iter().enumerate() {
            let at = format!("{id}.{i}");
            if step["restart"] == true {
                let next = Editor::open(row["request"].clone(), target.clone(), None, 3, lang).unwrap();
                h.state_mut().panel = OperationPanel::new(next);
                h.run_steps(5);
            } else if let Some(key) = step["click"].as_str() {
                if group == "profile-note" && step["interrupt"] == true {
                    hold.set(true);
                    click(&mut h, "calculate");
                    h.run_steps(3);
                    let pending = h.state_mut().work.take().unwrap();
                    click(&mut h, "cancel");
                    hold.set(false);
                    h.state_mut().panel.receive(pending.run(|| false));
                    h.run_steps(3);
                    let panel = &h.state().panel;
                    assert!(!panel.editor().busy() && panel.editor().result().is_none(), "{at}");
                    assert!(panel.target("save").is_none() && panel.failure().is_none(), "{at}");
                }
                click(&mut h, key);
                h.run_steps(3);
            } else if let Some(coords) = step["canvas"].as_array() {
                let point = canvas_point(&h.state().panel, coords);
                if let Some(delta) = step["wheelWhileHeld"].as_f64() {
                    h.input_mut().events.push(Event::PointerMoved(point));
                    for pressed in [true, false] {
                        h.input_mut().events.push(Event::PointerButton {
                            pos: point,
                            button: PointerButton::Primary,
                            pressed,
                            modifiers: Modifiers::NONE,
                        });
                        h.run_steps(2);
                        if pressed {
                            h.input_mut().events.push(Event::MouseWheel {
                                unit: egui::MouseWheelUnit::Point,
                                source: egui::MouseWheelSource::Unknown,
                                phase: egui::TouchPhase::Move,
                                delta: vec2(0., delta as f32),
                                modifiers: Modifiers::NONE,
                            });
                            h.run_steps(3);
                        }
                    }
                } else {
                    click_at(&mut h, point);
                }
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
            } else if step["noError"] == true {
                assert_eq!(h.state().panel.failure(), None, "{at}");
            } else if let Some(error) = step["error"].as_str() {
                assert_eq!(h.state().panel.failure(), Some(error), "{at}");
            } else if let Some(field) = step["disabled"].as_str() {
                assert!(h.state().panel.target(field).is_none(), "{at}.{field}");
            } else if step["edgeSelection"].is_object() {
                let got = h.state().panel.edge_selection().unwrap();
                placement::equal(&got, &step["edgeSelection"], &at);
            } else if step["faceSelection"].is_object() {
                let got = h.state().panel.mapped_selection().unwrap();
                placement::equal(&got, &step["faceSelection"], &at);
            } else if step["program"].is_array() {
                let rows = h.state().panel.editor().setup_rows().cloned().collect();
                placement::equal(&oficina_project_probe::machining::Value::Array(rows), &step["program"], &at);
            } else if step["invalidated"] == true {
                assert!(h.state().panel.target("save").is_none(), "{at}");
                assert!(h.state().panel.editor().result().is_none(), "{at}");
            } else {
                assert_eq!(h.state().panel.failure(), None, "{at}");
                let output = h.state().panel.editor().result().unwrap();
                if step["result"]["adaptive3d"].is_object() && group == "floor" {
                    placement::equal(output, &step["result"], &at);
                    continue;
                }
                for (key, expected) in step["result"].as_object().unwrap() {
                    placement::equal(&output[key], expected, &format!("{at}.{key}"));
                }
            }
        }
        if step_review {
            assert!(matches!(
                group,
                "step-holes" | "step-matching" | "step-canvas"
            ));
            let panel = &h.state().panel;
            if matches!(group, "step-matching" | "step-canvas") {
                let holes = &panel.editor().parameters().unwrap()["drillHoles"];
                placement::equal(holes, &row["expected"], id);
            }
            assert_eq!(panel.failure(), row["expectedFailure"].as_str(), "{id}");
            assert!(!panel.editor().busy() && h.state().work.is_none(), "{id}");
            assert!(
                panel.editor().result().is_none() && panel.target("save").is_none(),
                "{id}"
            );
        } else if group == "step-faces" {
            let panel = &h.state().panel;
            assert!(!panel.editor().busy() && h.state().work.is_none(), "{id}");
            assert!(panel.editor().result().is_none() && panel.target("save").is_none(), "{id}");
        } else if matches!(group, "step-zero" | "step-mesh" | "step-turn" | "step-mark") {
            let panel = &h.state().panel;
            assert!(!panel.editor().busy() && h.state().work.is_none(), "{id}");
            let valid = id.starts_with("step-zero-ok-") || id == "step-zero-mesh-pt"
                || id.starts_with("step-mesh-ok-") || id.starts_with("step-turn-ok-") || id.starts_with("step-mark-ok-");
            assert_eq!(panel.editor().result().is_some(), valid, "{id}");
            assert_eq!(panel.target("save").is_some(), valid, "{id}");
            assert_eq!(panel.failure().is_none(), valid, "{id}");
        } else if group == "setup-library" {
            let panel = &h.state().panel;
            let original = row["request"]["editorSetup"]["rows"].as_array().unwrap();
            assert!(panel.editor().setup_rows().eq(original.iter()), "{id}");
            assert!(panel.failure().is_none() && !panel.editor().busy(), "{id}");
            assert!(panel.editor().preview().is_none() && panel.target("save").is_none(), "{id}");
        } else if group == "setup-number" {
            let panel = &h.state().panel;
            assert!(panel.failure().is_none() && !panel.editor().busy());
            assert_eq!(panel.editor().tool_number(), Some(31));
            assert_eq!(panel.editor().setup_rows().count(), 5);
            assert!(panel.editor().preview().is_none() && panel.target("save").is_none());
        } else if matches!(group, "step-edges" | "step-edge-links" | "step-sides") {
            let panel = &h.state().panel;
            assert!(!panel.editor().busy() && panel.editor().result().is_none());
            assert!(panel.target("edit").is_none() && panel.target("save").is_none());
        } else if group == "pass-angle" {
            // Reopening changes the resolution. Preserve this JS success as an
            // unresolved calculation, never an accepted re-save of the fixed result.
            let panel = &h.state().panel;
            assert!(row["adaptiveReference"]["paths"].as_array().is_some_and(|v| !v.is_empty()));
            assert_eq!(panel.editor().setting("meshMode"), Some("adaptive"));
            assert_eq!(panel.failure(), Some("UNSUPPORTED_OPERATION"), "{id}");
            assert!(!panel.editor().busy() && panel.editor().result().is_none());
            assert!(panel.target("edit").is_none() && panel.target("save").is_none());
            assert!(panel.target("calculate").is_some());
        } else if row["blocked"] == true {
            assert!(matches!(group, "floor" | "blocked" | "profile-note" | "setup-post"));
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
