use oficina_project_probe::configurations::{
    check_sequence, pack, unpack, Book, Command, Error, LANGUAGES, OFFSETS,
};
use serde_json::{json, Value};
use std::{process::Command as Process, sync::OnceLock};

#[test]
fn configuration_errors_resolve_in_all_languages() {
    for (code, error) in [
        ("stockOrder", Error::StockOrder),
        ("stockUnsupported", Error::StockUnsupported),
        ("stockIncompatible", Error::StockIncompatible),
        ("stockRecalculate", Error::StockRecalculate),
        ("stockMissing", Error::StockMissing),
        ("incompatibleOffset", Error::IncompatibleOffset),
    ] {
        for (i, lang) in LANGUAGES.iter().enumerate() {
            assert_eq!(
                reference()["messages"][code][i],
                error.stock_message(lang, "B", "R2").unwrap()
            );
        }
    }
}

fn reference() -> &'static Value {
    static DATA: OnceLock<Value> = OnceLock::new();
    DATA.get_or_init(|| {
        let p = Process::new("node")
            .current_dir(env!("CARGO_MANIFEST_DIR"))
            .arg("../../tests/parity/f4/configurations.mjs")
            .output()
            .unwrap();
        assert!(p.status.success(), "{}", String::from_utf8_lossy(&p.stderr));
        serde_json::from_slice(&p.stdout).unwrap()
    })
}
fn id(n: u32) -> String {
    format!("bc07ab82-d8bf-4a7e-b3a7-{n:012}")
}
fn sample(key: &str) -> Value {
    serde_json::from_str(reference()[key].as_str().unwrap()).unwrap()
}
fn book(key: &str) -> Book {
    let doc = sample(key);
    Book::new(
        unpack(&doc, false).unwrap(),
        doc["activeConfigurationId"].as_str().unwrap(),
    )
    .unwrap()
}
fn exact(key: &str, out: &Value) {
    let got = out.to_string();
    let expected = reference()[key].as_str().unwrap();
    if got != expected {
        let i = got
            .bytes()
            .zip(expected.bytes())
            .position(|(a, b)| a != b)
            .unwrap_or(got.len().min(expected.len()));
        let context = |s: &str| {
            String::from_utf8_lossy(&s.as_bytes()[i.saturating_sub(45)..s.len().min(i + 120)])
                .into_owned()
        };
        panic!(
            "{key} differs at {i}: {:?} vs reference {:?}",
            context(&got),
            context(expected)
        );
    }
}
#[test]
fn writer_matches_original_bytes_including_lz4_crc_units_and_wrappers() {
    for (key, version) in [
        ("simple", 34),
        ("packed", 35),
        ("linked", 36),
        ("stock", 37),
        ("drafts", 54),
        ("recipe", 48),
        ("protectedRecipe", 54),
    ] {
        let doc = sample(key);
        let bytes = reference()[key].as_str().unwrap().as_bytes();
        let opened = oficina_project_probe::document::Document::read(bytes, false)
            .unwrap_or_else(|e| panic!("Document::read {key}: {e:?}"));
        assert_eq!(opened.bytes(), bytes);
        assert_eq!(doc["version"], version);
        let rows = unpack(&doc, false).unwrap_or_else(|e| panic!("{key}: {e:?}"));
        exact(key, &pack(&doc, &rows).unwrap());
        if version == 54 {
            assert_eq!(unpack(&doc, true), Err(Error::Permission));
            assert_eq!(rows[1]["state"]["operations"].as_array().unwrap().len(), 20);
            assert_eq!(rows[1]["state"]["drafts"][0]["editingId"], 1);
        }
    }
}
#[test]
fn malformed_reference_inactive_block_or_external_recipe_never_published() {
    assert_eq!(unpack(&sample("invalid"), false), Err(Error::Packed));
    let mut data = sample("packed");
    data["configurationAssets"][1]["packed"]["bytes"] = json!(67108865);
    assert_eq!(unpack(&data, false), Err(Error::Packed));
    for invalid in [json!(-1), json!(1.5), json!(2), json!("0"), json!(null)] {
        let mut data = sample("simple");
        data["configurations"][1]["state"]["model"] = invalid;
        assert!(unpack(&data, false).is_err());
    }
    for key in [
        "opaque",
        "dependencies",
        "schema",
        "values",
        "calculation",
        "extra",
    ] {
        let mut recipe = sample("recipe");
        recipe["configurations"][0]["externalOperation"][key] = Value::Null;
        assert!(unpack(&recipe, false).is_err());
    }
    let mut data = sample("linked");
    data["configurations"][1]["state"]["source"]["name"] = json!("Another.step");
    assert_eq!(unpack(&data, false), Err(Error::Asset));
    let mut doc = sample("stock");
    doc["configurations"][1]["state"]["postProcessor"] = json!("custom-local");
    assert_eq!(unpack(&doc, true), Err(Error::Permission));
}
#[test]
fn commands_reindex_assets_preserve_identity_and_respect_source_order() {
    use Command::*;
    let mut b = book("stock");
    for cmd in [
        Delete(&id(1)),
        Delete(&id(2)),
        Move {
            id: &id(2),
            up: true,
        },
        Move {
            id: &id(3),
            up: true,
        },
        Move {
            id: &id(1),
            up: false,
        },
        Move {
            id: &id(2),
            up: false,
        },
    ] {
        assert_eq!(b.apply(cmd), Err(Error::StockOrder));
        assert_eq!(b.active_id(), id(4));
        exact("stock", &pack(&sample("stock"), b.rows()).unwrap());
    }
    for (key, action) in [
        (
            "moved",
            Move {
                id: &id(4),
                up: true,
            },
        ),
        ("deleted", Delete(&id(3))),
        ("renamed", Rename(&id(3), "  Nova peça  ")),
        (
            "duplicated",
            Copy {
                id: &id(2),
                new_id: &id(5),
                name: "Copy",
                empty: false,
            },
        ),
        (
            "emptyCopy",
            Copy {
                id: &id(2),
                new_id: &id(5),
                name: "Copy",
                empty: true,
            },
        ),
        (
            "setup",
            Setup {
                stock_from: Some(&id(1)),
                work_offset: "G59.2",
                allowed: &OFFSETS,
            },
        ),
    ] {
        let mut b = book("stock");
        b.apply(action).unwrap();
        let mut entry = sample("stock");
        entry["activeConfigurationId"] = json!(b.active_id());
        exact(key, &pack(&entry, b.rows()).unwrap());
    }
    assert_eq!(
        b.apply(Setup {
            stock_from: None,
            work_offset: "G59.2",
            allowed: &OFFSETS[..6]
        }),
        Err(Error::IncompatibleOffset)
    );
    for name in ["setup 2", " \u{feff} ", "a\0b", &"😀".repeat(61)] {
        assert_eq!(b.apply(Rename(&id(1), name)), Err(Error::Invalid));
    }
}
#[test]
fn copy_drops_only_its_parked_edit_and_never_reactivates_a_recipe() {
    let mut b = book("drafts");
    b.apply(Command::Copy {
        id: &id(2),
        new_id: &id(3),
        name: "Copy",
        empty: false,
    })
    .unwrap();
    assert!(b.active()["state"].get("drafts").is_none());
    assert!(b.rows()[1]["state"]["drafts"][0]["editingDirty"] == true);
    let b = book("recipe");
    assert_eq!(b.request(&id(2)).unwrap_err(), Error::StockUnsupported);
}
#[test]
fn assisted_restriction_survives_import_then_deletion() {
    let src = book("drafts");
    let mut dest = book("simple");
    dest.import(&src, &[&id(1)], || id(31)).unwrap();
    dest.apply(Command::Delete(&id(31))).unwrap();
    let saved = pack(&sample("simple"), dest.rows()).unwrap();
    assert_eq!(saved["format"], "oficina-cam-assisted-v2");
    assert!(saved["configurations"][0].get("assisted").is_none());
}
#[test]
fn document_configuration_commands_do_not_publish_a_failed_transition() {
    use oficina_project_probe::document::Document;
    let raw = reference()["stock"].as_str().unwrap().as_bytes();
    let doc = Document::read(raw, false).unwrap();
    assert!(doc.configure(Command::Delete(&id(1))).is_err());
    assert_eq!(doc.bytes(), raw);
    let renamed = doc.configure(Command::Rename(&id(3), "Nova peça")).unwrap();
    assert_eq!(
        renamed.bytes(),
        reference()["renamed"].as_str().unwrap().as_bytes()
    );
    let copied = doc
        .configure(Command::Copy {
            id: &id(2),
            new_id: &id(5),
            name: "Copy",
            empty: false,
        })
        .unwrap();
    assert_eq!(
        copied.bytes(),
        reference()["duplicated"].as_str().unwrap().as_bytes()
    );
    assert_eq!(doc.bytes(), raw);
}
#[test]
fn import_rebinds_stock_group_and_file_keys_without_losing_unrelated_setups() {
    let mut b = book("simple");
    let mut n = 100;
    let mut fresh = || {
        n += 1;
        id(n)
    };
    let src = book("stock");
    assert_eq!(
        b.import(&src, &[&id(2)], &mut fresh),
        Err(Error::StockOrder)
    );
    assert_eq!(b.rows().len(), 2);
    b.import(&src, &[&id(2), &id(1)], &mut fresh).unwrap();
    assert_eq!(b.rows()[3]["stockFrom"], b.rows()[2]["id"]);
    assert_eq!(b.rows()[2]["name"], "Setup 1 (2)");
    assert_ne!(b.rows()[2]["id"], id(1));
    let src = book("linked");
    b.import(&src, &[&id(2), &id(1)], &mut fresh).unwrap();
    let x = &b.rows()[4];
    assert_eq!(x["cadLinks"], b.rows()[5]["cadLinks"]);
    assert_ne!(x["cadLinks"], src.rows()[0]["cadLinks"]);
    assert_eq!(x["state"]["source"]["key"], x["cadLinks"][0]["key"]);
    let key = x["id"].as_str().unwrap().to_owned();
    b.apply(Command::Unlink(&key)).unwrap();
    assert!(b.rows()[5].get("cadLinks").is_none());
}
fn completed(b: &mut Book, n: u32) {
    let request = b.request(&id(n)).unwrap();
    b.observe(request, &[1]).unwrap();
}
#[test]
fn transitive_stock_tracks_physical_inputs_and_result_identity_not_selection_or_wcs() {
    let mut b = book("stock");
    assert_eq!(b.request(&id(2)).unwrap_err(), Error::StockRecalculate);
    for i in 1..=4 {
        completed(&mut b, i);
    }
    let pending = b.request(&id(3)).unwrap();
    assert_eq!(
        pending.inherited(),
        [format!("setup/{}/1", id(1)), format!("setup/{}/1", id(2))]
    );
    assert!(!book("stock").current(&pending));
    b.apply(Command::Rename(&id(1), "Front")).unwrap();
    b.apply(Command::Activate(&id(1))).unwrap();
    b.apply(Command::Setup {
        work_offset: "G57",
        stock_from: None,
        allowed: &OFFSETS,
    })
    .unwrap();
    let mut a = b.active()["state"].clone();
    a["operations"][0]["selected"] = json!(false);
    b.replace_active(a.clone()).unwrap();
    assert!(b.current(&pending));
    completed(&mut b, 1);
    assert!(!b.observed(&id(2)) && !b.observed(&id(3)) && b.observed(&id(4)));
    assert_eq!(b.observe(pending, &[1]), Err(Error::Stale));
    completed(&mut b, 2);
    completed(&mut b, 3);
    a["operations"][0]["parameters"]["diameter"] = json!(3);
    b.replace_active(a.clone()).unwrap();
    assert!(
        !b.observed(&id(1)) && !b.observed(&id(2)) && !b.observed(&id(3)) && b.observed(&id(4))
    );
    completed(&mut b, 1);
    a["setup"]["marginX"] = json!(10);
    b.replace_active(a).unwrap();
    completed(&mut b, 1);
    assert_eq!(b.request(&id(2)).unwrap_err(), Error::StockIncompatible);
}
#[test]
fn parked_edit_excludes_its_source_while_new_pending_operation_does_not() {
    let mut b = book("stock");
    completed(&mut b, 1);
    b.apply(Command::Activate(&id(1))).unwrap();
    let mut state = b.active()["state"].clone();
    let mut draft = state["draft"].clone();
    draft["editingDirty"] = json!(true);
    draft["editingId"] = json!(1);
    state["drafts"] = json!([draft]);
    b.replace_active(state.clone()).unwrap();
    assert_eq!(b.request(&id(2)).unwrap_err(), Error::StockRecalculate);
    state["drafts"][0]["editingId"] = Value::Null;
    state["drafts"][0]["editingDirty"] = json!(false);
    state["drafts"][0]["pending"] = json!(true);
    b.replace_active(state).unwrap();
    assert!(b.request(&id(2)).is_ok());
}
#[test]
fn stock_grid_and_exact_prefix_required_even_when_predecessor_unchecked() {
    let ext = "setup/A/1".to_string();
    let prev = [ext.clone()];
    let a = json!({"id":1,"result":{"p":{"operation":"face"},"paths":[[[1,2],[2,3]]],"setupStockIds":prev}});
    let b = json!({"id":2,"result":{"p":{"operation":"adaptive3d","restMachining":true},"paths":[[[1,2],[2,3]]],
        "setupStockIds":prev,"restMachining":{"sourceOperationIds":[ext,1]},"restStock":{"nx":2,"ny":1,"heights":[1,2],"h":0.1}}});
    let mut entries = [a, b];
    assert_eq!(check_sequence(&entries, &prev, &[1, 2]), Ok(()));
    assert_eq!(
        check_sequence(&entries, &prev, &[2]),
        Err(Error::StockMissing)
    );
    assert_eq!(
        check_sequence(&entries, &prev, &[2, 1]),
        Err(Error::StockOrder)
    );
    entries[1]["result"]["restStock"]["ny"] = json!(2);
    assert_eq!(
        check_sequence(&entries, &prev, &[1, 2]),
        Err(Error::StockMissing)
    );
}
