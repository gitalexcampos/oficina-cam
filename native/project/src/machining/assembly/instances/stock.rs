//! changeStockMode and assemblySetupShift for one unlinked local STL with
//! no saved operations, fixture offsets or geometry-derived work origin.
use super::*;
use crate::imports::{decode_base64, encode_base64, orient_mesh};

const UNSUPPORTED: &str = "assembly.unsupported";
const SIZE: &str = "assembly.size";
const FIELDS: [&str; 4] = ["marginX", "marginY", "top", "bottomMargin"];

fn in_range(v: &Value) -> Edit<f64> {
    v.as_f64()
        .filter(|n| (0.0..=10000.).contains(n))
        .ok_or_else(|| SIZE.into())
}

fn shifted(p: &mut Value, margins: [f64; 4], sign: f64) -> Edit<()> {
    // Work coordinates move when the stock frame moves. The bottom margin
    // changes stock thickness but does not contribute to the Z zero shift.
    for (key, offset) in ["originX", "originY", "originZValue"].into_iter().zip([
        margins[0],
        margins[1],
        -margins[2],
    ]) {
        if !p[key].is_null() && p[key] != "" {
            let n = p[key].as_f64().ok_or(BAD)? + sign * offset;
            if !n.is_finite() {
                return Err(BAD.into());
            }
            p[key] = json!(n);
        }
    }
    for (key, value) in FIELDS.into_iter().zip(margins) {
        p[key] = json!(if sign == 1. { 0. } else { value });
    }
    Ok(())
}

fn clear_selection(p: &mut Value) -> Edit<()> {
    let fields = p.as_object_mut().ok_or(BAD)?;
    for key in [
        "assemblyIds",
        "cadPocket",
        "cadPockets",
        "cadFaces",
        "cadParallelFaces",
        "cadProfiles",
        "cadProfile",
        "areaCavity",
        "areaCavities",
        "zRegion",
        "dxfProfileIds",
    ] {
        fields.shift_remove(key);
    }
    for key in ["areaFaces", "drillHoles", "profileTabPoints"] {
        if fields.contains_key(key) {
            fields.insert(key.into(), json!([]));
        }
    }
    if p["operation"] == "chamfer" {
        let fields = p.as_object_mut().ok_or(BAD)?;
        fields.shift_remove("profileLines");
        fields.shift_remove("chamferSides");
        p["blankConfirmed"] = json!(false);
    }
    p["areaMode"] = json!(
        if matches!(p["operation"].as_str(), Some("profile2d" | "chamfer")) {
            "silhouette"
        } else {
            "stock"
        }
    );
    Ok(())
}

fn oriented(single: &Value) -> Edit<Value> {
    let model = &single["model"];
    let source = &single["source"];
    if source.get("format").is_some_and(|v| v != "stl")
        || ["solidcraft", "step", "reliefEditor"]
            .iter()
            .any(|k| !source[k].is_null())
        || !model["cadFaceRanges"].is_null()
    {
        return Err(UNSUPPORTED.into());
    }
    let angles = vector(&single["rotation"], -360000., 360000., ROTATION)?;
    let orientation = angles.map(|x| ((x % 360.) + 540.) % 360. - 180.);
    let rows = read(single)?;
    if orientation == [0.; 3] {
        return Ok(
            json!({"size":model["size"],"triangles":model["triangles"],"orientation":orientation}),
        );
    }
    // Instance meshes are decoded triangles. Adapt to the existing F4
    // orientation routine rather than rotating an already placed mesh.
    let bytes: Vec<_> = rows
        .iter()
        .flatten()
        .flat_map(|n| n.to_le_bytes())
        .collect();
    let encoded = json!({"encoding":"triangles-f64le-base64","triangleCount":rows.len(),
        "size":model["size"],"data":encode_base64(&bytes)});
    let result = orient_mesh(&encoded, angles).map_err(|_| MODEL)?;
    let raw = result["data"]
        .as_str()
        .and_then(decode_base64)
        .ok_or(MODEL)?;
    if raw.len() != 72 * rows.len() {
        return Err(MODEL.into());
    }
    let triangles: Vec<[f64; 9]> = raw
        .chunks_exact(72)
        .map(|facet| {
            std::array::from_fn(|i| {
                f64::from_le_bytes(facet[i * 8..i * 8 + 8].try_into().expect("facet"))
            })
        })
        .collect();
    Ok(json!({"size":result["size"],"triangles":triangles,"orientation":orientation}))
}

pub(super) fn transition(input: &Value, entries: &[Value]) -> Edit<Value> {
    let cmd = &input["action"];
    let old = &input["layout"];
    let returning = cmd["kind"] == "margins";
    let mut draft = input["draft"].clone();
    if !draft["parameters"].is_object() {
        return Err(BAD.into());
    }
    let p = &mut draft["parameters"];
    let single = if returning {
        placed(old, &Value::Null)?;
        if old["instances"].as_array().map(Vec::len) != Some(1) {
            return Err("oneOnly".into());
        }
        if !entries.is_empty() {
            return Err("returnParts".into());
        }
        let src = &old["sources"][0];
        let mut margins = [0.; 4];
        if let Some(m) = old.get("margins") {
            let values = m.as_array().filter(|a| a.len() == 4).ok_or(SIZE)?;
            for (out, v) in margins.iter_mut().zip(values) {
                *out = in_range(v)?;
            }
        }
        shifted(p, margins, -1.)?;
        clear_selection(p)?;
        json!({"model":src["model"],"source":src["source"],"name":src["name"],"rotation":old["instances"][0]["rotation"]})
    } else {
        if !old.is_null() || !input["single"].is_object() {
            return Err(BAD.into());
        }
        input["single"].clone()
    };
    if !entries.is_empty()
        || !p["operation"].is_string()
        || p["operation"] == "photo"
        || p.get("rotaryAngle").is_some()
        || p["rotaryFinish"] == true
        || [
            input,
            &input["job"],
            &input["jobContext"],
            &input["setup"],
            &*p,
        ]
        .iter()
        .any(|v| {
            !v["originGeometry"].is_null()
                || v.get("fixtures")
                    .is_some_and(|f| f.as_array().is_none_or(|a| !a.is_empty()))
        })
    {
        return Err(UNSUPPORTED.into());
    }
    let geometry = oriented(&single)?;
    let mut changed = returning;
    if cmd["kind"] == "margin" {
        let axis = cmd["axis"].as_u64().filter(|&i| i < 4).ok_or(BAD)? as usize;
        let key = FIELDS[axis];
        let value = in_range(&cmd["value"])?;
        changed = p[key].as_f64() != Some(value);
        p[key] = json!(value);
    }
    let mut margins = [0.; 4];
    for (out, key) in margins.iter_mut().zip(FIELDS) {
        *out = in_range(&p[key])?;
    }
    let dims = vector(&geometry["size"], 0.001, 3000., MODEL)?;
    let [x, y, top, bottom] = margins;
    let stock = [dims[0] + 2. * x, dims[1] + 2. * y, dims[2] + (bottom + top)];
    if cmd["kind"] == "fixed" {
        shifted(p, margins, 1.)?;
        let create = json!({"kind":"create","name":single["name"],"model":single["model"],"source":single["source"],
            "rotation":single["rotation"],"position":[x,y,bottom],"size":stock});
        let mut next = edit(&json!({"action":create,"layout":null,"operations":[],"draft":draft}))?;
        next["layout"]["margins"] = json!(margins);
        return Ok(next);
    }
    if returning && p["operation"] == "chamfer" {
        draft["needsAreaReview"] = json!(true);
    }
    if changed && draft.get("result").is_some() {
        draft["result"] = Value::Null;
    }
    Ok(
        json!({"layout":null,"changed":changed,"single":single,"draft":draft,"operations":[],
        "geometry":geometry,"stockSize":stock}),
    )
}
