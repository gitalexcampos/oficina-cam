//! Drive the live editor with canvas clicks only. No toolpath requests.
use oficina_parity::{
    editor::{calculation::Target, preferences::Language},
    render::guides::{Frame, Rotation},
};
use oficina_project_probe::machining::{editor::Editor, json, Value};

pub fn inspect(input: Value) -> Result<Value, String> {
    let target = Target {
        project: "rim".into(),
        setup: "1".into(),
        revision: 1,
    };
    let open = || {
        Editor::open(
            input["request"].clone(),
            target.clone(),
            None,
            3,
            Language::Pt,
        )
    };
    let mut editor = open()?;
    let size =
        serde_json::from_value(input["request"]["model"]["size"].clone()).map_err(|_| "size")?;
    let first = editor.step_rims()?;
    if first.current(&open()?) {
        return Err("foreign session".into());
    }
    let mut results = vec![];
    for click in input["clicks"].as_array().ok_or("clicks")? {
        let [yaw, pitch, roll, zoom]: [f64; 4] =
            serde_json::from_value(click["view"].clone()).map_err(|_| "view")?;
        let seed = serde_json::from_value(click["seed"].clone()).map_err(|_| "seed")?;
        let bounds: Vec<[f64; 3]> =
            serde_json::from_value(input["bounds"].clone()).map_err(|_| "bounds")?;
        let frame = Frame::fit(
            size,
            [960., 660.],
            Rotation::from_angles(yaw, pitch, roll, f64::sin_cos),
            [7., -9.],
            zoom,
            bounds,
        )?;
        let frame = (click["absent"] != true).then_some(&frame);
        let before = editor.parameters().unwrap().clone();
        let rims = editor.step_rims()?;
        let err = editor.pick_step_at(&rims, frame, pitch, seed).err();
        if err.is_some() {
            assert_eq!(editor.parameters(), Some(&before));
            assert!(rims.current(&editor));
        } else {
            assert!(!rims.current(&editor));
            let after = editor.parameters().unwrap().clone();
            assert!(editor.pick_step_at(&rims, frame, pitch, seed).is_err());
            assert_eq!(editor.parameters(), Some(&after));
        }
        assert!(!editor.busy() && editor.preview().is_none() && editor.saved().is_none());
        let p = editor.parameters().unwrap();
        results.push(json!({"error":err,"holes":p["drillHoles"],"confirmed":p["blankConfirmed"]}));
    }
    Ok(Value::Array(results))
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        let input = serde_json::from_str(&line.unwrap()).unwrap();
        println!("{}", inspect(input).unwrap());
    }
}
