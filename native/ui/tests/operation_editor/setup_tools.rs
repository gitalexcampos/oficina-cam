use super::*;
use oficina_project_probe::machining::{read_input, Value};

fn same_fields(got: &Value, wanted: &Value, at: &str) {
    if let (Some(a), Some(b)) = (got.as_f64(), wanted.as_f64()) {
        assert_eq!(a.to_bits(), b.to_bits(), "{at}");
    } else if let (Some(a), Some(b)) = (got.as_object(), wanted.as_object()) {
        for (key, value) in b {
            same_fields(
                a.get(key).unwrap_or_else(|| panic!("{at} missing {key}")),
                value,
                &format!("{at}.{key}"),
            );
        }
        for key in a.keys() {
            assert!(b.contains_key(key), "{at} extra {key}");
        }
    } else if let (Some(a), Some(b)) = (got.as_array(), wanted.as_array()) {
        assert_eq!(a.len(), b.len(), "{at}");
        for (index, (x, y)) in a.iter().zip(b).enumerate() {
            same_fields(x, y, &format!("{at}[{index}]"));
        }
    } else {
        assert_eq!(got, wanted, "{at}");
    }
}

#[test]
fn damaged_catalog_cannot_silently_change_the_default() {
    use oficina_project_probe::{machining::json, tooling::Library};
    let data = read_input(include_bytes!(
        "../../../project/tests/editor/setup_tools.json"
    ))
    .unwrap();
    let mut request = data[0]["request"].clone();
    let target = Target {
        project: "example".into(),
        setup: "1".into(),
        revision: 1,
    };
    let backup = Library::factory().unwrap().backup();
    let original =
        json!({"tools":backup.tools,"presets":backup.presets,"migrated":backup.migrated});
    request["editorLibrary"] = original.clone();
    assert!(Editor::open(request.clone(), target.clone(), None, 4, Language::En).is_err());
    assert!(OperationPanel::open(request.clone(), target.clone(), None, 4, Language::En).is_ok());
    for key in ["tools", "presets", "migrated", "flatDrillAuthorized"] {
        request["editorLibrary"] = original.clone();
        request["editorLibrary"][key] = json!("{");
        assert!(
            OperationPanel::open(request.clone(), target.clone(), None, 4, Language::En).is_err(),
            "{key}"
        );
    }
    request["editorLibrary"] = original;
    request.as_object_mut().unwrap().shift_remove("editorSetup");
    assert!(OperationPanel::open(request, target, None, 4, Language::En).is_err());
}

#[test]
fn cycle_and_seat_in_a_five_row_program() {
    let data = read_input(include_bytes!(
        "../../../project/tests/editor/setup_tools.json"
    ))
    .unwrap();
    let mut count = 0;
    for row in data.as_array().unwrap() {
        for lang in Language::ALL {
            let target = Target {
                project: "example".into(),
                setup: "1".into(),
                revision: 1,
            };
            let request = &row["request"];
            let editor = Editor::open(
                request.clone(),
                target,
                None,
                row["number"].as_u64().unwrap(),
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
                .build_ui_state(|ui, s: &mut View| assert!(s.panel.ui(ui).is_none()), view);
            h.run_steps(4);
            for (i, step) in row["steps"].as_array().unwrap().iter().enumerate() {
                let key = step["key"].as_str().unwrap();
                let value = step["value"].as_str().unwrap();
                let at = format!("{} {key} {value}", lang.code());
                if value == "seat-example" {
                    click(&mut h, value);
                } else {
                    click(&mut h, key);
                    click(&mut h, &format!("{key}:{value}"));
                }
                h.run_steps(3);
                let panel = &h.state().panel;
                assert_eq!(panel.failure(), None, "{at}");
                let editor = panel.editor();
                same_fields(editor.parameters().unwrap(), &step["p"], &at);
                assert_eq!(editor.tool_number(), step["number"].as_u64(), "{at}");
                let texts = &row["locales"][lang.code()][i];
                assert_eq!(panel.text("tool-number-warning"), texts[0].as_str(), "{at}");
                assert_eq!(
                    panel.target("seat-example").is_some(),
                    step["example"] == true,
                    "{at}"
                );
                assert_eq!(
                    panel.text("seat-example-note").unwrap_or(""),
                    texts[1].as_str().unwrap(),
                    "{at}"
                );
                assert!(editor
                    .setup_rows()
                    .eq(request["editorSetup"]["rows"].as_array().unwrap()));
                assert!(editor.preview().is_none() && panel.target("save").is_none());
                count += 1;
            }
        }
    }
    assert_eq!(count, 110);
}
