//! P22, only the existing single-piece XYZ stock calculation.
//! No selection, worker or output authority is created by this adapter.
use super::*;
use crate::face_host::{with_fields, Failure};
use oficina_parity::cam::face_validation::validate_stock_mill;

pub struct FaceNote {
    pub extra: usize,
    pub step: f64,
    pub removed: f64,
    pub relative_z: f64,
    pub lift: bool,
}

impl Editor {
    pub fn stock_face(&self) -> bool {
        self.setting("operation") == Some("face")
            && self.setting("areaMode") == Some("stock")
            && self.plain_origin_available()
            && self.parameters().is_some_and(|p| {
                p["faceMultiPass"].is_boolean()
                    && p.get("workbench").is_none_or(|w| w == "xyz")
                    && p["areaFaces"].as_array().is_some_and(Vec::is_empty)
            })
            && ["dxf", "assemblyParts", "assemblyIssues", "photo"]
                .iter()
                .all(|k| self.source["model"].get(k).is_none())
    }

    pub fn change_face_setting(&mut self, key: &str, v: Value) -> Result<(), String> {
        let ok = match key {
            "limitTopRef" | "limitBottomRef" => matches!(
                v.as_str(),
                Some("stock-top" | "model-top" | "model-bottom" | "custom")
            ),
            "limitTopOffset" | "limitBottomOffset" => {
                self.field(key).is_some() && v.as_f64().is_some_and(f64::is_finite)
            }
            "direction" => matches!(v.as_str(), Some("x" | "y")),
            "facePattern" => matches!(v.as_str(), Some("zigzag" | "oneway")),
            "faceMultiPass" => v.is_boolean(),
            "faceExtraPasses" | "faceMarginX" | "faceMarginY" | "faceExtension" | "safe" => {
                self.field(key).is_some()
                    && v.as_f64().is_some_and(f64::is_finite)
                    && (key != "faceExtraPasses"
                        || self
                            .parameters()
                            .is_some_and(|p| p["faceMultiPass"] == true))
            }
            _ => false,
        };
        if !ok || !self.stock_face() {
            return Err("INVALID_ARGUMENT".into());
        }
        let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        if p.get(key).is_none() {
            return Err("INVALID_ARGUMENT".into());
        }
        p[key] = v;
        // readParameters ignores invalid extra counts in a top-only operation.
        if key == "faceMultiPass"
            && p[key] == false
            && self
                .field("faceExtraPasses")
                .is_some_and(|n| n.fract() != 0. || !(1.0..=100000.).contains(&n))
        {
            p["faceExtraPasses"] = json!(1);
        }
        self.change(p, None)
    }

    /// Same references and rounding as the worker, without copying a mesh.
    pub fn stock_face_limits(&self) -> Option<Result<[f64; 2], String>> {
        if !self.stock_face() {
            return None;
        }
        let input = json!({"model":{"size":self.source["model"]["size"]},"p":self.parameters()?});
        Some(setup(&input).and_then(|(origin, limits)| {
            let value = |key: &str| {
                limits[key]
                    .as_f64()
                    .map(|v| v - origin.position[2])
                    .filter(|v| v.is_finite())
                    .ok_or_else(|| "INVALID_ARGUMENT".to_string())
            };
            Ok([value("top")?, value("bottom")?])
        }))
    }

    /// Resolve only the levels for the form. Full calculation still checks
    /// fixtures, the generated sweep and reach before it can produce a preview.
    pub fn face_note(&self) -> Option<Result<FaceNote, &'static str>> {
        if !self.stock_face() {
            return None;
        }
        let fields = self.parameters()?.as_object()?;
        let input = match with_fields(
            &self.source["model"],
            fields,
            self.field("diameter")?,
            |r| validate_stock_mill(r, holes::slope_for_angle, false, Ok(())),
        ) {
            Ok(input) => input,
            Err(Failure::Rejected(message)) => return Some(Err(message)),
            Err(Failure::OutsideFixture) => return None,
        };
        Some(
            oficina_parity::cam::face::resolve_face_passes(&input).map(|f| FaceNote {
                extra: f.extra_passes,
                step: f.stepdown,
                removed: f.removed,
                relative_z: f.target - input.origin_z,
                lift: f.rounding_lift > 1e-8,
            }),
        )
    }
}
