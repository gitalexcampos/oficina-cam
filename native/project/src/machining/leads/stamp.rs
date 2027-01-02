//! The fingerprints of options.js and lead-motion.js, over the same text that
//! JSON.stringify writes. They find a stale reference or an edited motion and
//! prove nothing about the geometry.
use super::*;
use crate::machining::surface::loops;
use std::fmt::{self, Write};

struct Print {
    length: usize,
    a: u32,
    b: u32,
}

impl Write for Print {
    fn write_str(&mut self, s: &str) -> fmt::Result {
        for c in s.encode_utf16() {
            let c = u32::from(c);
            self.length += 1;
            self.a = (self.a ^ c).wrapping_mul(16_777_619);
            self.b = self.b.wrapping_mul(33) ^ c;
        }
        Ok(())
    }
}

/// leadFingerprint of a list whose absent values are null.
pub(in crate::machining) fn fingerprint(list: &[&Value]) -> String {
    let mut print = Print {
        length: 0,
        a: 2_166_136_261,
        b: 5381,
    };
    for (i, v) in list.iter().enumerate() {
        let _ = print.write_str(if i == 0 { "[" } else { "," });
        let _ = loops::write(v, &mut print);
    }
    let _ = print.write_str("]");
    format!("{}-{}-{}", print.length, print.a, print.b)
}

fn rows(list: &Value, one: &Value, pick: &dyn Fn(&Value) -> Value) -> Value {
    match list.as_array() {
        Some(list) => list.iter().map(pick).collect(),
        None => json!([pick(one)]),
    }
}

/// leadGeometryKey of the 2D operations. A new work zero is not a new geometry.
pub(in crate::machining) fn geometry_key(p: &Value) -> String {
    let pocket = matches!(p["operation"].as_str(), Some("contours2d" | "adaptive2d"));
    let fallback = json!(if pocket { "stock" } else { "silhouette" });
    let mode = if p["areaMode"].is_null() {
        &fallback
    } else {
        &p["areaMode"]
    };
    let loops = |c: &Value| json!([c["planeZ"], c["loops"]]);
    let refs = match mode.as_str() {
        Some("dxf-profile") => p["dxfProfileIds"].clone(),
        Some("model-lines") => match p["profileLines"].as_array() {
            Some(list) => list
                .iter()
                .map(|l| json!([l["id"], l["a"], l["b"]]))
                .collect(),
            None => Value::Null,
        },
        Some("cad-profile") => rows(&p["cadProfiles"], &p["cadProfile"], &|c| {
            let circle = &c["circle"];
            json!([
                c["matchKey"],
                c["z"],
                c["points"],
                circle["center"],
                circle["radius"]
            ])
        }),
        Some("cad-pocket") => rows(&p["cadPockets"], &p["cadPocket"], &|c| {
            json!([c["matchKey"], c["planeZ"], c["loops"]])
        }),
        Some("silhouette") if pocket && p["silhouetteSide"].is_null() => json!("inside"),
        Some("silhouette") if pocket => p["silhouetteSide"].clone(),
        Some("cavity") => rows(&p["areaCavities"], &p["areaCavity"], &loops),
        Some("faces") => p["areaFaces"].clone(),
        _ => Value::Null,
    };
    fingerprint(&[mode, &refs])
}

/// certifyLeadMotion, over the motion that this calculation delivers.
pub(in crate::machining) fn certify(p: &Value, result: &mut Value) -> Plan<()> {
    let lateral = ["dovetailTrace", "formLateral", "jointProgram"];
    if p.get("leads").is_none() || lateral.iter().any(|&key| active(&result[key])) {
        return Ok(());
    }
    let some = |key: &str| result[key].as_array().is_some_and(|list| !list.is_empty());
    if !some("leadMarkers") || !some("paths") {
        return Err(UNSAFE.into());
    }
    let key = json!(geometry_key(p));
    let origin = &result["origin"];
    let mut list = vec![&p["leads"], &key];
    list.extend(
        [
            "operation",
            "tool",
            "diameter",
            "flute",
            "reach",
            "top",
            "safe",
            "feed",
            "plunge",
            "depth",
            "allowance",
            "profileOffsetEnabled",
            "profileOffset",
            "profileLineSide",
            "silhouetteSide",
        ]
        .map(|key| &p[key]),
    );
    list.extend([&origin["position"], &origin["axes"]]);
    list.extend(
        [
            "modelSize",
            "paths",
            "pathArcs",
            "pathRampEnds",
            "pathFeeds",
            "pathContinuations",
            "pathEntryHeights",
            "pathRetractHeights",
        ]
        .map(|key| &result[key]),
    );
    if p["operation"] == "contours2d" {
        list.extend(
            [
                "contourOrder",
                "contourMultiLayer",
                "contourDepthMode",
                "contourDepth",
                "contourHeight",
                "contourPreviousZ",
                "step",
                "meshTolerance",
                "resolution",
                "bottomMargin",
                "shankDiameter",
                "holderDiameter",
                "holderLength",
            ]
            .map(|key| &p[key]),
        );
        list.extend(["pathDirectLinks", "pathSegmentFeeds", "limits"].map(|key| &result[key]));
    }
    let stamp = fingerprint(&list);
    result["leadSignature"] = json!(stamp);
    Ok(())
}
