//! Directed comparison of typed XYZ parameters, never a project importer.
use oficina_parity::cam::work_origin::{resolve_origin, Parameters};
use serde_json::{json, Value};

fn one(case: &Value) -> Value {
    let size: [f64; 3] = serde_json::from_value(case["size"].clone()).unwrap();
    let point: [f64; 3] = serde_json::from_value(case["point"].clone()).unwrap();
    let p = &case["p"];
    let text = |k: &str| {
        if p[k].is_null() {
            None
        } else {
            Some(p[k].as_str().expect("typed origin name"))
        }
    };
    let number = |k: &str| {
        if p[k].is_null() {
            None
        } else {
            Some(p[k].as_f64().expect("typed origin value"))
        }
    };
    let parameters = Parameters {
        origin_ref: text("originRef"),
        origin_point: number("originPoint"),
        origin_z: text("originZ"),
        origin_axis: text("originAxis"),
        origin_x: number("originX"),
        origin_y: number("originY"),
        origin_z_value: number("originZValue"),
        top: number("top"),
        bottom_margin: number("bottomMargin"),
        margin: number("margin"),
        margin_x: number("marginX"),
        margin_y: number("marginY"),
    };
    match resolve_origin(size, &parameters) {
        Ok(zero) => {
            let work = zero.to_work(point);
            json!({"origin":{
                "position":zero.position, "axes":zero.axes, "axisX":zero.axis_x,
                "xyLabel":zero.xy_label, "zLabel":zero.z_label, "axisLabel":zero.axis_label
            }, "work":work, "restored":zero.from_work(work)})
        }
        Err(reason) => json!({"error":reason.to_string()}),
    }
}

pub fn compare(input: &[u8]) -> Vec<u8> {
    let data: Vec<Value> = serde_json::from_slice(input).expect("comparison fixture");
    let rows: Vec<_> = data.iter().map(one).collect();
    serde_json::to_vec(&rows).unwrap()
}
