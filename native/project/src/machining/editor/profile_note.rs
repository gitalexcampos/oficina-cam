//! Read-only explanation for three P24 refusals. Never called by the
//! calculator, the worker, a validation rule, or the program state machine.
//! The original failure remains visible and is the only status of the job.
use super::*;

const NOTE: &str =
    "O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.";

// This is a description of the first sampled vertex, not a neighbor test
// for admissibility. All the authorized examples here lie on one horizontal
// diameter. The polygons are inscribed with sagitta at most .001 mm. Use a
// full .01 mm interior reserve, far beyond quantization on these drawings.
// A missing observation says nothing about clearance.
fn first_inside(x: [f64; 2], radius: [f64; 2], cutter: f64) -> Option<usize> {
    let start = |i: usize| x[i] + (radius[i] + (cutter + 0.004));
    let inside = |i: usize| (start(i) - x[1 - i]).abs() < radius[1 - i] - 0.01;
    if inside(0) {
        return Some(0);
    }
    // For concentric rings the entire preceding, larger compensated polygon
    // lies more than a cutter radius plus .01 mm outside the smaller disk.
    if x[0] == x[1] && radius[0] - radius[1] > cutter + 0.01 && inside(1) {
        return Some(1);
    }
    None
}

// Do not infer geometry from file names, case identifiers or worker data.
// Match the complete approved stock layout, selection order and settings.
fn scope(model: &Value, p: &Value) -> Option<([f64; 2], [f64; 2], f64)> {
    let strings = [
        ("operation", "profile2d"),
        ("profilePassMode", "multiple"),
        ("tool", "flat"),
        ("direction", "x"),
        ("originRef", "stock"),
        ("originZ", "stock-top"),
        ("areaMode", "dxf-profile"),
        ("limitTopRef", "stock-top"),
        ("limitBottomRef", "custom"),
        ("silhouetteSide", "outside"),
    ];
    let values = [
        ("diameter", 2.),
        ("flute", 12.),
        ("reach", 25.),
        ("flutes", 2.),
        ("feed", 1200.),
        ("plunge", 300.),
        ("rpm", 12000.),
        ("step", 1.),
        ("resolution", 0.15),
        ("depth", 1.5),
        ("safe", 10.),
        ("allowance", 0.),
        ("top", 0.),
        ("marginX", 0.),
        ("marginY", 0.),
        ("bottomMargin", 0.),
        ("originPoint", 0.),
        ("limitBottomOffset", -3.),
        ("profileWidth", 0.),
        ("profileRampAngle", 5.),
    ];
    if p.as_object()?.len() != strings.len() + values.len() + 1
        || strings.iter().any(|&(k, v)| p[k] != v)
        || values.iter().any(|&(k, v)| p[k].as_f64() != Some(v))
        || p["dxfProfileIds"] != json!([4, 5])
    {
        return None;
    }
    let dxf = &model["dxf"];
    let segments = dxf["segments"].as_array()?;
    if model.as_object()?.len() != 4
        || model["size"] != json!([80, 65, 8])
        || model["orientation"] != json!([0, 0, 0])
        || !model["triangles"].as_array()?.is_empty()
        || dxf.as_object()?.len() != 5
        || dxf["unit"] != "mm"
        || dxf["thickness"] != 8
        || dxf["name"] != "pair.dxf"
        || dxf["originMM"] != json!([0, 0])
        || segments.len() != 6
    {
        return None;
    }
    let frame = [[0, 0], [80, 0], [80, 65], [0, 65], [0, 0]];
    for (source, edge) in segments[..4].iter().zip(frame.windows(2)) {
        if source != &json!({"a":edge[0],"b":edge[1],"ring":0,"native":true}) {
            return None;
        }
    }
    let mut x = [0.; 2];
    let mut radius = [0.; 2];
    for (i, entity) in segments[4..].iter().enumerate() {
        let c = &entity["c"];
        x[i] = c[0].as_f64()?;
        radius[i] = entity["r"].as_f64()?;
        if entity.as_object()?.len() != 7
            || entity["full"] != true
            || entity["s"].as_f64() != Some(std::f64::consts::TAU)
            || entity["t"] != 0
            || c.as_array()?.len() != 2
            || c[1] != 20
            || entity["a"].as_array()?.len() != 2
            || entity["a"][0].as_f64() != Some(x[i] + radius[i])
            || entity["a"][1] != c[1]
            // The DXF endpoint uses sin(2π). At radius 10 it differs by
            // one representable step in Y. Require the exact imported value.
            || entity["b"].as_array()?.len()!=2
            || entity["b"][0]!=entity["a"][0]
            || entity["b"][1].as_f64()!=Some(20.+radius[i]*crate::imports::trig(std::f64::consts::TAU).0)
        {
            return None;
        }
    }
    if !(radius == [4., 4.] && (x == [20., 27.] || x == [20., 28.])
        || radius == [10., 4.] && x == [20., 20.])
    {
        return None;
    }
    Some((x, radius, p["diameter"].as_f64()? / 2.))
}

impl Editor {
    /// Optional display text after delivery of an existing failed draft.
    /// Does not change the failure, editable parameters or validity.
    pub fn profile_refusal_note(&self, failure: &str) -> Option<&'static str> {
        if !self.plain_request
            || failure != "unsupported planar context"
            || self.busy()
            || self.result().is_some()
            || self.saved().is_some()
            || self.step.is_some()
            || self.source.as_object()?.len() != 1
        {
            return None;
        }
        let (x, radius, cutter) = scope(&self.source["model"], self.parameters()?)?;
        first_inside(x, radius, cutter)?;
        Some(self.language.text(NOTE))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    #[cfg(not(target_arch = "wasm32"))]
    fn first_vertex_after_actual_failure() {
        let js = r#"
          import {cases} from './tests/parity/f5/profile-extra.mjs';
          console.log(JSON.stringify(cases().filter(row=>row.error).map(({id,input,error})=>({id,input,error}))));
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
            let id = row["id"].as_str().unwrap();
            let request = &row["input"];
            let index = match id {
                "profile-extra-crossing" | "profile-extra-tangent" => Some(0),
                "profile-extra-nested" => Some(1),
                _ => None,
            };
            let witness =
                scope(&request["model"], &request["p"]).and_then(|(x, r, t)| first_inside(x, r, t));
            assert_eq!(witness, index, "{id} raw input");
            let target = Target {
                project: "profile".into(),
                setup: "1".into(),
                revision: 2,
            };
            let mut e = Editor::open(request.clone(), target, None, 3, Language::Pt).unwrap();
            let prior = e.begin().unwrap().run(|| false);
            assert!(e.cancel());
            let current = e.begin().unwrap();
            assert_eq!(e.finish(prior), Err("REQUEST_EXPIRED".into()));
            assert_eq!(e.profile_refusal_note("REQUEST_EXPIRED"), None);
            let reply = current.run(|| false);
            let error = e.finish(reply).unwrap_err();
            assert_eq!(error, "unsupported planar context");
            assert!(e.result().is_none());
            assert!(e.commit().is_err());
            assert_eq!(e.parameters(), Some(&request["p"]), "{id} params");
            assert_eq!(e.source, json!({"model":request["model"]}), "{id} source");
            assert!(e.plain_request && !e.busy() && e.saved().is_none() && e.step.is_none());
            assert_eq!(
                e.profile_refusal_note(&error),
                index.map(|_| row["error"].as_str().unwrap()),
                "{id} current"
            );
        }
    }

    #[test]
    fn only_definite_first_vertex_inclusion() {
        assert_eq!(first_inside([20., 27.], [4., 4.], 1.), Some(0));
        assert_eq!(first_inside([20., 28.], [4., 4.], 1.), Some(0));
        assert_eq!(first_inside([20., 20.], [10., 4.], 1.), Some(1));
        assert_eq!(first_inside([20., 30.005499999], [4., 4.], 1.), None);
        assert_eq!(first_inside([20., 29.004], [4., 4.], 1.), None);
        assert_eq!(first_inside([28., 20.], [4., 4.], 1.), None);
        assert_eq!(first_inside([20., 20.], [5.01, 4.], 1.), None);
    }
}
