//! engine.js::generateFace with its selected areas. The stock path and its
//! checks are those of `cam::face`. A selection only cuts the finished rows:
//! on the exact boundary by tolerance, or on whole cells with a fixed mesh.
use super::area::{self, Options};
use super::cutter::Cutter;
use super::setup::{origin_json, resolve};
use super::surface::{links, raster};
use super::{holes, planar};
use crate::face_host::{with_fields, Failure};
use oficina_parity::cam::{face::generate_face_until, face_validation::validate_stock_mill};
use serde_json::{json, Value};

/// The parameters as generate() rewrites them, before any check.
fn resolved(p: &Value) -> Result<Value, String> {
    let mut p = p.clone();
    let fields = p.as_object_mut().ok_or("INVALID_ARGUMENT")?;
    for (key, value) in [
        ("faceZRef", json!("stock-top")),
        ("faceZ", json!(0)),
        ("allowance", json!(0)),
    ] {
        fields.insert(key.into(), value);
    }
    Ok(p)
}

/// The same request over the whole stock, which is what the rows come from.
/// A selected area ignores the outer margins of the facing.
fn whole(p: &Value) -> Value {
    let mut p = p.clone();
    let selected = area::mode(&p) != "stock";
    if let Some(fields) = p.as_object_mut() {
        for key in [
            "areaCavities",
            "areaCavity",
            "cavityHeightMode",
            "cavityHeight",
        ] {
            fields.shift_remove(key);
        }
        fields.insert("areaMode".into(), json!("stock"));
        fields.insert("areaFaces".into(), json!([]));
        if selected {
            fields.insert("faceMarginX".into(), json!(0));
            fields.insert("faceMarginY".into(), json!(0));
        }
    }
    p
}

pub(super) fn calculate(input: &Value, cancelled: &dyn Fn() -> bool) -> Result<Value, String> {
    let model = &input["model"];
    if ["dxf", "assemblyParts", "assemblyIssues", "photo"]
        .iter()
        .any(|k| model.get(k).is_some())
    {
        return Err("UNSUPPORTED_OPERATION".into());
    }
    let p = &resolved(&input["p"])?;
    let diameter = p["diameter"].as_f64().ok_or("INVALID_ARGUMENT")?;
    let stock = whole(p);
    let fields = stock.as_object().ok_or("INVALID_ARGUMENT")?;
    let selected = area::mode(p) != "stock";
    let face = with_fields(model, fields, diameter, |request| {
        validate_stock_mill(request, holes::slope_for_angle, selected, area::validate(p))
    })
    .map_err(|e| match e {
        Failure::OutsideFixture => "UNSUPPORTED_OPERATION",
        Failure::Rejected(reason) => reason,
    })?;
    let mill = Cutter::new(p)?;
    let cutter = mill.as_ref().map_or(diameter / 2., Cutter::widest);
    let by_tolerance = p["meshMode"] == "adaptive" || mill.is_some();
    // The cells are refused before the rows, and the exact boundary after them.
    let built = if by_tolerance {
        None
    } else {
        let options = Options {
            cutter,
            ..Default::default()
        };
        area::build(model, p, &options, cancelled)?
    };
    let (origin, limits) = resolve(model, p)?;
    let result = generate_face_until(&face, cancelled)?;
    let mut paths = result.paths;
    let mut cuts = result.cut_passes;
    let mut report = None;
    if let Some(built) = built {
        paths = built.area.restrict(&paths, false, cancelled)?;
        cuts = paths.len();
        report = Some(built.area.json());
    } else if let Some(mut boundary) = area::select(model, p, cancelled)? {
        paths = area::clip(&paths, &mut boundary, cutter + 0.004, cancelled)?;
        cuts = paths.iter().map(|row| row.len() - 1).sum();
        report = Some(area::exact_json(p, &boundary)?);
    }
    raster::compact(&mut paths, &origin);
    let f = result.passes;
    let mut output = json!({"origin":origin_json(&origin),"limits":limits,"paths":paths,
    "modelSize":model["size"],"face":{
        "top":f.top,"target":f.target,"levels":f.levels,"layers":f.levels.len(),
        "extraPasses":f.extra_passes,"stepdown":f.stepdown,"removed":f.removed,
        "marginX":f.margin[0],"marginY":f.margin[1],"roundingLift":f.rounding_lift,
        "reference":"stock-top","offset":result.offset,"lanes":result.lanes,
        "cutPasses":cuts,"extension":result.extension
    }});
    if let Some(report) = report {
        output["area"] = report;
    }
    planar::check_reach(p, &output, cancelled)?;
    // engine.js keeps the safe height for the mills of isSpecialMill.
    if mill.is_none() {
        let limits = &output["limits"];
        let heights = links::planar(model, p, &origin, limits, (&paths, &[]), &[], cancelled)?;
        links::record(&mut output, &heights);
    }
    Ok(output)
}
