//! Regression from the provisional profile note to the main failure.
use super::*;

#[test]
fn refused_pairs_invalidate_previous_preview_and_ignore_late_result() {
    let js = r#"
        import {cases} from './tests/parity/f5/profile-extra.mjs';
        console.log(JSON.stringify(cases().filter(r=>r.error)));
    "#;
    let out = std::process::Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", js])
        .output()
        .unwrap();
    assert!(out.status.success());
    let rows: Vec<Value> = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(rows.len(), 9);
    for row in rows {
        let request = &row["input"];
        let target = Target {
            project: "profile".into(),
            setup: "1".into(),
            revision: 2,
        };
        let mut e = Editor::open(request.clone(), target, None, 3, Language::Pt).unwrap();
        let mut single = request["p"].clone();
        single["dxfProfileIds"] = json!([single["dxfProfileIds"][0]]);
        e.change(single, None).unwrap();
        let ready = e.begin().unwrap().run(|| false);
        e.finish(ready).unwrap();
        assert!(e.preview().is_some());
        let prior = e.begin().unwrap().run(|| false);
        assert!(e.cancel());
        e.change(request["p"].clone(), None).unwrap();
        assert!(e.preview().is_none());
        let current = e.begin().unwrap();
        assert_eq!(e.finish(prior), Err("REQUEST_EXPIRED".into()));
        assert!(e.busy() && e.preview().is_none());
        assert_eq!(
            e.finish(current.run(|| false)).unwrap_err(),
            row["error"].as_str().unwrap()
        );
        assert!(e.result().is_none() && e.commit().is_err());
        assert!(!e.program.eligible(|_| true));
        assert_eq!(e.parameters(), Some(&request["p"]));
        assert_eq!(e.source, json!({"model":request["model"]}));
        assert!(!e.busy() && e.saved().is_none() && e.step.is_none());
        let mut reopened =
            Editor::open(request.clone(), e.target.clone(), Some(6), 3, Language::Pt).unwrap();
        let before = reopened.saved().unwrap().clone();
        for _ in 0..2 {
            let reply = reopened.begin().unwrap().run(|| false);
            assert_eq!(
                reopened.finish(reply).unwrap_err(),
                row["error"].as_str().unwrap()
            );
            assert_eq!(reopened.saved(), Some(&before));
            assert!(reopened.commit().is_err() && reopened.result().is_none());
            assert!(!reopened.program.eligible(|_| true));
        }
    }
}
