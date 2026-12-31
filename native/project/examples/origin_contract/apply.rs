//! State transition only. Use the prior published frame as an identity,
//! never as an input for calculating the new origin.
use super::origin_row;
use oficina_parity::{
    cam::work_origin::{Parameters, Plane},
    editor::{draft::ProjectChanges, stock_origin::DraftOrigin},
};
use serde_json::{json, Value};

pub(super) fn choose(size: [f64; 3], parameters: Parameters<'_>, pick: &Value) -> Value {
    let projection = pick["previousStock"].as_str().unwrap();
    let version = pick["version"].as_u64().unwrap();
    let mut state = DraftOrigin {
        size,
        parameters,
        geometry: None::<()>,
        preview: Some((version, projection)),
        project: ProjectChanges {
            revision: pick["revision"].as_u64().unwrap(),
            dirty: pick["dirty"].as_bool().unwrap(),
        },
        calculation_version: version,
        picking: pick["active"].as_bool().unwrap(),
    };
    let plane = match pick["plane"].as_str().unwrap() {
        "stock-top" => Plane::Top,
        "stock-bottom" => Plane::Bottom,
        _ => panic!("expected stock handle"),
    };
    let point = u8::try_from(pick["point"].as_u64().unwrap()).unwrap();
    let effect = state
        .choose(point, plane, false, false)
        .expect("available stock button");
    let p = state.parameters;
    json!({
        "origin":origin_row(&effect.origin.unwrap()),
        "revision":state.project.revision, "dirty":state.project.dirty, "version":state.calculation_version,
        "picking":state.picking, "published":state.preview.is_some(), "geometry":state.geometry.is_some(),
        "message":effect.message, "status":effect.status,
        "parameters":{
            "originRef":p.origin_ref,"originPoint":p.origin_point,"originZ":p.origin_z,"originAxis":p.origin_axis,
            "originX":p.origin_x,"originY":p.origin_y,"originZValue":p.origin_z_value,
            "marginX":p.margin_x,"marginY":p.margin_y,"top":p.top,"bottomMargin":p.bottom_margin
        }
    })
}
