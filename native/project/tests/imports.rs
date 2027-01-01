use oficina_project_probe::imports::{import_model, restore_step_faces, ImportError::*};
use serde_json::{json, Value};

#[test]
fn stl_padding_capacity_and_corruption() {
    let mut bytes = vec![0u8; 134];
    bytes[..5].copy_from_slice(b"solid");
    bytes[80] = 1;
    for (i, x) in [0f32, 0., 0., 1., 0., 0., 0., 2., 3.].iter().enumerate() {
        bytes[96 + 4 * i..100 + 4 * i].copy_from_slice(&x.to_le_bytes());
    }
    let read = |b: &[u8]| import_model("piece.stl", b, "mm", 0., None);
    let first = read(&bytes).unwrap();
    for rest in [vec![0; 512], vec![7; 49], vec![13, 10]] {
        let mut padded = bytes.clone();
        padded.extend(rest);
        let next = read(&padded).unwrap();
        assert_eq!(first.model, next.model);
        assert_ne!(first.fingerprint, next.fingerprint);
    }
    let mut forged = bytes.clone();
    forged.extend([1; 50]);
    assert_eq!(read(&forged).unwrap_err(), InvalidStl);
    bytes[96..100].copy_from_slice(&f32::NAN.to_le_bytes());
    assert_eq!(read(&bytes).unwrap_err(), InvalidStl);
    let mut too_many = vec![0; 84 + 500001 * 50];
    too_many[80..84].copy_from_slice(&500001u32.to_le_bytes());
    assert_eq!(read(&too_many).unwrap_err(), TriangleLimit(500001));
    let ascii = b"SOLID x\r\nVertex 0 0 0\r\nVERTEX 1 0 0\r\nvertex 0 2 3\r\nendsolid x";
    assert_eq!(read(ascii).unwrap().model, first.model);
    assert_eq!(read(&ascii[..ascii.len() - 10]).unwrap_err(), IncompleteStl);
    assert_eq!(
        import_model("piece.stl", ascii, "", 0., None).unwrap_err(),
        Unit
    );
}

#[test]
fn obj_indices_and_admission() {
    let read = |face: &str| {
        import_model(
            "piece.obj",
            format!("v 0 0 0\nv 2 0 0 2\nv 0 2 3\nv 1 2 3\nf {face}").as_bytes(),
            "mm",
            0.,
            None,
        )
    };
    assert_eq!(
        read("1/2/3 2/1/2 3//7").unwrap().model,
        read("-4 -3 -2").unwrap().model
    );
    assert_eq!(read("1 2/ 3").unwrap_err(), InvalidIndex(5));
    assert_eq!(read("1 2 0").unwrap_err(), MissingVertex(5));
    assert_eq!(read("1 2 1").unwrap_err(), RepeatedVertex(5));
    assert_eq!(read("1 2 3 4").unwrap_err(), InvalidFace(5));
    assert_eq!(read("1 2").unwrap_err(), FaceSize);
    assert_eq!(
        import_model("../part.obj", b"", "mm", 0., None).unwrap_err(),
        InvalidName
    );
    assert_eq!(
        import_model("x.obj", b"v 1 2 3 0", "mm", 0., None).unwrap_err(),
        InvalidVertex(1)
    );
    assert_eq!(
        import_model("x.obj", b"v 1 2 3", "mm", 0., None).unwrap_err(),
        Empty
    );
}

#[test]
fn occt_range_remap_and_restore() {
    let read = |data: &Value| import_model("x.step", b"step", "", 0., Some(data));
    let mut data = json!({"success":true,"root":{"children":[{"meshes":[0]}]},"cadTessellationToleranceMM":0.05,
        "meshes":[{"index":{"array":[0,0,0,0,1,2,1,2,3]},"attributes":{"position":{"array":[0,0,0,1,0,0,0,1,1,1,1,1]}},
        "brep_faces":[{"first":0,"last":1},{"first":2,"last":2},{"first":3,"last":2}]}]});
    let original = read(&data).unwrap();
    assert_eq!(original.model["cadFaceRanges"][1]["first"], 1);
    let mut old = original.model.clone();
    old.as_object_mut().unwrap().remove("cadFaceRanges");
    old.as_object_mut()
        .unwrap()
        .remove("cadTessellationToleranceMM");
    let step = &original.source["step"];
    let mut changed = data.clone();
    changed["meshes"][0]["index"]["array"] = json!([0, 0, 0, 3, 2, 1, 2, 1, 0]);
    assert!(!restore_step_faces(&mut old, step, &changed));
    assert!(old.get("cadFaceRanges").is_none());
    assert!(restore_step_faces(&mut old, step, &data));
    assert_eq!(old, original.model);
    data["meshes"][0]["brep_faces"][1]["first"] = json!(1);
    assert!(read(&data).unwrap().model.get("cadFaceRanges").is_none());
    data["meshes"][0]["index"]["array"][0] = json!(5);
    assert_eq!(read(&data).unwrap_err(), InvalidCad);
    data["root"]["children"][0]["meshes"] = json!([0, 1]);
    assert_eq!(read(&data).unwrap_err(), Assembly);
    assert_eq!(
        import_model("x.igs", b"file", "", 0., None).unwrap_err(),
        CadUnavailable
    );
}

use oficina_project_probe::{
    document::Document,
    imports::{drawing_paths, drawing_size, validate_drawing_selection},
};

fn equivalent(a: &Value, b: &Value, at: &str) {
    match (a, b) {
        (Value::Number(x), Value::Number(y)) => assert_eq!(x.as_f64(), y.as_f64(), "{at}"),
        (Value::Array(x), Value::Array(y)) => {
            assert_eq!(x.len(), y.len(), "{at}");
            for (i, (l, r)) in x.iter().zip(y).enumerate() {
                equivalent(l, r, &format!("{at}[{i}]"))
            }
        }
        (Value::Object(x), Value::Object(y)) => {
            assert_eq!(x.len(), y.len(), "{at}");
            for (key, l) in x {
                equivalent(
                    l,
                    y.get(key).unwrap_or_else(|| panic!("{at}.{key} missing")),
                    &format!("{at}.{key}"),
                )
            }
        }
        (Value::String(x), Value::String(y)) => {
            assert_eq!(x.len(), y.len(), "{at}");
            assert!(
                x == y,
                "{at}: different byte {:?}",
                x.bytes().zip(y.bytes()).position(|(l, r)| l != r)
            );
        }
        _ => assert_eq!(a, b, "{at}"),
    }
}

#[test]
fn legacy_project_documents_and_imports() {
    let result = std::process::Command::new("node")
        .current_dir(std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."))
        .arg("tests/parity/f4/imports.mjs")
        .output()
        .expect("Node and occt-import-js are needed for the differential oracle");
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
            .chars()
            .take(800)
            .collect::<String>()
    );
    let data: Value = serde_json::from_slice(&result.stdout).unwrap();
    let rows = data["rows"].as_array().unwrap();
    assert_eq!(rows.len(), 26);
    let mut failed = Vec::new();
    for row in rows {
        let name = row["name"].as_str().unwrap();
        let raw = row["raw"].as_str().unwrap().as_bytes();
        let doc = Document::read(raw, false);
        if let Err(err) = doc {
            eprintln!("{name}: read failed {err:?}");
            failed.push(name);
        } else {
            assert_eq!(doc.unwrap().bytes(), raw);
        }
    }
    assert!(failed.is_empty(), "{failed:?}");
    let mut step: Vec<Value> = rows
        .iter()
        .filter(|r| r["name"].as_str().unwrap().ends_with(".step"))
        .map(|r| {
            let file: Value = serde_json::from_str(r["raw"].as_str().unwrap()).unwrap();
            file["source"]["step"].clone()
        })
        .collect();
    step.push(data["renamed"].clone());
    assert_eq!(data["stepComparisons"][0][5], true);
    for (i, left) in step.iter().enumerate() {
        for (j, right) in step.iter().enumerate() {
            let same = oficina_project_probe::imports::same_step_geometry(left, right);
            assert_eq!(same, data["stepComparisons"][i][j], "{i} vs {j}");
        }
    }
    for row in rows {
        let name = row["name"].as_str().unwrap();
        let raw = row["raw"].as_str().unwrap().as_bytes();
        let file: Value = serde_json::from_slice(raw).unwrap();
        let bytes: Vec<u8> = serde_json::from_value(row["bytes"].clone()).unwrap();
        let unit = row["unit"].as_str().unwrap();
        {
            let parsed = if name.ends_with(".svg") {
                oficina_project_probe::imports::import_svg(name, &bytes, 3., 1., &row["tree"])
            } else {
                import_model(name, &bytes, unit, 3., row.get("worker"))
            }
            .unwrap_or_else(|e| panic!("{name} {e:?}"));
            assert_eq!(parsed.fingerprint, row["fingerprint"]);
            if let Some(stl) = row.get("stl") {
                let expected: Vec<u8> = serde_json::from_value(stl.clone()).unwrap();
                let output = oficina_project_probe::imports::binary_stl(&file["model"]).unwrap();
                assert!(output == expected, "{name}: binary STL");
            }
            if file["model"].is_null() {
                equivalent(&parsed.model, &file["drawing"], name);
                equivalent(&parsed.skipped, &row["skipped"], name);
            } else {
                equivalent(&parsed.model, &file["model"], name);
                for pose in row["poses"].as_array().unwrap() {
                    let angles = serde_json::from_value(pose["angles"].clone()).unwrap();
                    let rotated =
                        oficina_project_probe::imports::orient_mesh(&parsed.model, angles).unwrap();
                    equivalent(&rotated["size"], &pose["size"], name);
                    equivalent(&rotated["data"], &pose["data"], name);
                    equivalent(
                        &rotated["cadFaceRanges"],
                        &parsed.model["cadFaceRanges"],
                        name,
                    );
                }
                assert!(oficina_project_probe::imports::same_mesh_geometry(
                    &parsed.model,
                    &file["model"]
                ));
                let mut source = parsed.source;
                source["key"] = json!("probe");
                source["lastModified"] = json!(0);
                equivalent(&source, &file["source"], name);
            }
        }
        if file["model"].is_null() {
            let paths = drawing_paths(&file["drawing"]).unwrap();
            let expected = row["paths"].as_array().unwrap();
            assert_eq!(paths.len(), expected.len(), "{name}");
            for (p, q) in paths.iter().zip(expected) {
                let c = p
                    .circle
                    .as_ref()
                    .map(|a| json!({"center":a.center,"radius":a.radius}));
                equivalent(&json!(c), &q["circle"], name);
                equivalent(&json!(p.id), &q["id"], name);
                equivalent(&json!(p.kind), &q["kind"], name);
                equivalent(&json!(p.segment_ids), &q["segmentIds"], name);
                equivalent(&json!(p.chains), &q["chains"], name);
            }
            validate_drawing_selection(&paths, &file["operations"][0]["parameters"]).unwrap();
        }
    }
}

#[test]
fn dxf_selection_and_integrity() {
    let read = |entity: &str, unit: &str| {
        import_model(
            "gap.dxf",
            format!("0\nSECTION\n2\nENTITIES\n{entity}\n0\nENDSEC\n0\nEOF").as_bytes(),
            unit,
            3.,
            None,
        )
    };
    let lines = "0\nLINE\n10\n0\n20\n0\n11\n10\n21\n0\n0\nLINE\n10\n10\n20\n0\n11\n0.001\n21\n0";
    let drawing = read(lines, "cm").unwrap().model;
    assert_eq!(drawing_size(&drawing).unwrap(), [100., 0.001, 3.]);
    let paths = drawing_paths(&drawing).unwrap();
    assert_eq!(paths[0].kind, "open");
    let mut p = json!({"operation":"profile2d","areaMode":"dxf-profile","dxfProfileIds":[0]});
    assert_eq!(validate_drawing_selection(&paths, &p), Err(OpenContour));
    p["operation"] = json!("trace");
    p["dxfProfileIds"] = json!(["s1"]);
    validate_drawing_selection(&paths, &p).unwrap();
    for ids in [json!(["s2"]), json!(["s01"]), json!([0, 0]), json!([1])] {
        p["dxfProfileIds"] = ids;
        assert_eq!(validate_drawing_selection(&paths, &p), Err(Selection));
    }
    assert_eq!(read(lines, "").unwrap_err(), Unit);
    let mixed = format!("{lines}\n0\nLINE\n10\n1\n20\n1\n11\n2\n21\n2\n30\n1\n31\n1");
    assert_eq!(read(&mixed, "mm").unwrap_err(), MultiplePlanes);
    let mut forged = drawing;
    forged["segments"][0]["a"] = json!([1., 0.]);
    assert_eq!(drawing_paths(&forged).unwrap_err(), Dimensions);
}

#[test]
fn changed_auxiliary_profile_is_unique_or_unselected() {
    use oficina_project_probe::imports::match_step_profile;
    let circle = |role: &str, radius: f64| {
        json!({
            "matchKey":format!("circle:{role}:0,0,0:0,0,1"),"circle":{"radius":radius}
        })
    };
    let before = circle("hole", 5.);
    assert_eq!(
        match_step_profile(&before, &[circle("rim", 5.), circle("hole", 6.)]),
        Some(1)
    );
    assert_eq!(
        match_step_profile(&before, &[circle("hole", 6.), circle("hole", 5.)]),
        Some(1)
    );
    assert_eq!(
        match_step_profile(&before, &[circle("hole", 5.), circle("hole", 5.)]),
        None
    );
    assert_eq!(match_step_profile(&before, &[circle("rim", 5.)]), None);
    assert_eq!(match_step_profile(&before, &[]), None);
    assert_eq!(
        match_step_profile(&circle("unknown", 5.), &[circle("unknown", 6.)]),
        None
    );
}

#[test]
fn vector_rules_reject_gaps_forged_groups_and_incorrect_holes() {
    use oficina_project_probe::imports::{import_svg, orient_mesh};
    let root = json!({"localName":"svg","namespaceURI":"http://www.w3.org/2000/svg",
        "attributes":{"viewBox":"0 0 30 30","width":"30mm","height":"30mm"},
        "children":[{"localName":"circle","namespaceURI":"http://www.w3.org/2000/svg",
            "attributes":{"cx":"12","cy":"12","r":"10","fill-rule":"evenodd"},"children":[]}]});
    let read = |tree: &Value| import_svg("hole.svg", b"<svg/>", 3., 1., tree);
    let drawing = read(&root).unwrap().model;
    let paths = drawing_paths(&drawing).unwrap();
    let circle = paths[0].circle.as_ref().unwrap();
    let mut drill = json!({"operation":"drill","drillHoles":[
        {"kind":"dxf","profileId":0,"radius":circle.radius,"xy":circle.center}
    ]});
    validate_drawing_selection(&paths, &drill).unwrap();
    drill["drillHoles"][0]["radius"] = json!(circle.radius + 0.000001);
    assert_eq!(validate_drawing_selection(&paths, &drill), Err(Selection));
    let mut invalid = drawing.clone();
    invalid["vectorPaths"][0]["first"] = json!(1);
    assert_eq!(drawing_paths(&invalid).unwrap_err(), InvalidDrawing);
    let mut shape = root.clone();
    shape["children"][0]["attributes"]["fill"] = json!("url(#local)");
    assert_eq!(read(&shape).unwrap_err(), InvalidDrawing);
    shape = root.clone();
    shape["children"][0]["attributes"]["transform"] = json!("scale(0)");
    assert_eq!(read(&shape).unwrap_err(), InvalidDrawing);
    assert_eq!(
        orient_mesh(&drawing, [0., 0., 90.]).unwrap_err(),
        InvalidDrawing
    );
    let mut gap = json!({"name":"v","unit":"mm","thickness":1,"originMM":[0,0],"sourceFormat":"bitmap",
        "segments":[{"a":[0,0],"b":[2,0]},{"a":[2,0],"b":[0.001,0]}],
        "vectorPaths":[{"first":0,"count":2,"closed":true,"group":0,"rule":"nonzero"}]});
    assert_eq!(drawing_paths(&gap).unwrap_err(), InvalidDrawing);
    gap["vectorPaths"][0]["closed"] = json!(false);
    assert_eq!(drawing_paths(&gap).unwrap()[0].kind, "open");
}

#[test]
fn stl_sheet_extent_does_not_raise_the_obj_limit() {
    let sheet = b"solid sheet\nvertex 0 0 0\nvertex 2440 0 0\nvertex 0 1220 10\nendsolid";
    let model = import_model("sheet.stl", sheet, "mm", 0., None)
        .unwrap()
        .model;
    assert_eq!(model["size"][0].as_f64(), Some(2440.));
    let obj = b"v 0 0 0\nv 2440 0 0\nv 0 1220 10\nf 1 2 3";
    assert_eq!(
        import_model("sheet.obj", obj, "mm", 0., None).unwrap_err(),
        Dimensions
    );
    let tiny = b"solid x\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0.0005\nendsolid";
    assert_eq!(
        import_model("tiny.stl", tiny, "mm", 0., None).unwrap_err(),
        Dimensions
    );
    let scaled = import_model("tiny.stl", tiny, "in", 0., None).unwrap();
    assert_eq!(scaled.source["stlUnit"], "in");
    assert_eq!(scaled.model["size"][2].as_f64(), Some(0.0005 * 25.4));
}
