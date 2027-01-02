//! updateAssemblyParameters and the editor's result invalidation on geometry
//! changes. Instance selection for positioning is independent of cutting IDs.
use super::*;
mod bores;
pub(in crate::machining) use bores::{assembly_step_profiles, chamfer_targets, origin_mark, origin_rims, step_profiles_for_model};
pub use bores::{step_holes_for_model, StepHole};
mod cad;
pub use cad::matched_step_centers;
mod edges;
mod part21;
mod step;
mod wires;
const UNSUPPORTED: &str = "UNSUPPORTED_OPERATION";
type Check<T> = Result<T, String>;

pub(super) struct Scene<'a> {
    pub layout: &'a Value,
    pub previous: &'a Value,
    pub geometry: &'a Value,
    pub replaced: Option<&'a str>,
    pub legacy: bool,
}
fn nonempty(v: &Value) -> bool {
    v.as_array().is_some_and(|a| !a.is_empty())
}
fn drop_keys(p: &mut Value, keys: &[&str]) {
    if let Some(fields) = p.as_object_mut() {
        for &key in keys {
            fields.remove(key);
        }
    }
}
fn find<'a>(a: &'a Value, id: &str) -> Option<&'a Value> {
    a["instances"].as_array()?.iter().find(|r| r["id"] == id)
}
fn shift(a: &Value, b: &Value, replaced: Option<&str>, id: &str) -> Option<[f64; 2]> {
    let before = find(a, id)?;
    let after = find(b, id)?;
    if before["sourceId"] != after["sourceId"]
        || replaced == after["sourceId"].as_str()
        || (0..3).any(|k| before["rotation"][k].as_f64() != after["rotation"][k].as_f64())
    {
        return None;
    }
    let p = &before["position"];
    let q = &after["position"];
    let old_z = p[2].as_f64()? - a["size"][2].as_f64()?;
    let new_z = q[2].as_f64()? - b["size"][2].as_f64()?;
    if (old_z - new_z).abs() > EPS {
        return None;
    }
    Some([
        q[0].as_f64()? - p[0].as_f64()?,
        q[1].as_f64()? - p[1].as_f64()?,
    ])
}

impl Scene<'_> {
    pub(super) fn revise(&self, entry: &Value, stored: bool) -> Check<Value> {
        let original = &entry["parameters"];
        if !original.is_object()
            || !original["operation"].is_string()
            || entry
                .get("needsAreaReview")
                .is_some_and(|v| !v.is_boolean())
        {
            return Err(BAD.into());
        }
        let mut result = entry.clone();
        let (mut p, review) = self.update(original)?;
        if !stored && self.legacy && p["operation"] != "face" {
            p["assemblyIds"] = json!([self.layout["instances"][0]["id"]]);
        }
        result["parameters"] = p;
        result["needsAreaReview"] = json!(entry["needsAreaReview"] == true || review);
        if stored || entry.get("result").is_some() {
            result["result"] = Value::Null;
        }
        Ok(result)
    }

    fn update(&self, p: &Value) -> Check<(Value, bool)> {
        let ids: Vec<Value> = self.layout["instances"]
            .as_array()
            .ok_or(BAD)?
            .iter()
            .map(|i| i["id"].clone())
            .collect();
        let face = p["operation"] == "face";
        let old = if p["assemblyIds"].is_null() {
            if self.legacy {
                vec![ids[0].clone()]
            } else {
                vec![]
            }
        } else {
            p["assemblyIds"].as_array().ok_or(BAD)?.clone()
        };
        let selected = if face {
            ids
        } else {
            old.iter().filter(|id| ids.contains(id)).cloned().collect()
        };
        let mut review =
            !face && (selected.is_empty() || selected.len() != old.len() || self.legacy);
        let mut param = p.clone();
        param["assemblyIds"] = Value::Array(selected);
        for key in ["marginX", "marginY", "top", "bottomMargin"] {
            param[key] = json!(0);
        }
        if p["areaMode"] != "faces" {
            param["areaFaces"] = json!([]);
        }
        if p["operation"] == "chamfer" {
            if !review && !self.legacy {
                if let Some(updated) = self.chamfer(param.clone())? {
                    return Ok(updated);
                }
                review = true;
            }
            review |= nonempty(&p["chamferSides"]) || nonempty(&p["profileLines"]);
            if review {
                param["blankConfirmed"] = json!(false);
            }
            drop_keys(&mut param, &["chamferSides", "profileLines"]);
        }
        let simple = p.get("areaMode").is_none()
            || matches!(p["areaMode"].as_str(), Some("stock" | "silhouette"));
        if face
            || !simple
            || (!p["zRegion"].is_null() && p["zRegion"] != false)
            || nonempty(&p["drillHoles"])
            || nonempty(&p["profileTabPoints"])
        {
            review |= !face;
            drop_keys(
                &mut param,
                &[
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
                ],
            );
            param["areaMode"] = json!(if matches!(
                p["operation"].as_str(),
                Some("profile2d" | "chamfer")
            ) {
                "silhouette"
            } else {
                "stock"
            });
            param["areaFaces"] = json!([]);
            for key in ["drillHoles", "profileTabPoints"] {
                if !p[key].is_null() && p[key] != false {
                    param[key] = json!([]);
                }
            }
        }
        Ok((param, review))
    }

    // Keep the siblings of an explicitly selected mesh or STEP edge only when
    // each can be resolved in its own original instance. A review remains
    // mandatory after a partial loss, even with a valid surviving sibling.
    fn chamfer(&self, mut p: Value) -> Check<Option<(Value, bool)>> {
        let explicit = matches!(p["areaMode"].as_str(), Some("cad-profile" | "model-lines"));
        let mut moves = HashMap::new();
        let mut changed = HashSet::new();
        let mut moved = false;
        for id in p["assemblyIds"].as_array().ok_or(BAD)? {
            let id = id.as_str().ok_or(BAD)?;
            if let Some(delta) = shift(self.previous, self.layout, self.replaced, id) {
                moved |= delta != [0., 0.];
                moves.insert(id.to_owned(), delta);
            } else if explicit {
                changed.insert(id.to_owned());
            } else {
                return Ok(None);
            }
        }
        if moves.is_empty() {
            return Ok(None);
        }
        if moved || !changed.is_empty() {
            p["blankConfirmed"] = json!(false);
        }
        if p["areaMode"] == "silhouette" && !nonempty(&p["chamferSides"]) {
            return Ok(Some((p, false)));
        }
        if !explicit {
            // Rim and cavity bindings require the separate contour engine.
            if matches!(
                p["areaMode"].as_str(),
                Some("silhouette" | "cavity" | "faces")
            ) {
                return Err(UNSUPPORTED.into());
            }
            return Ok(None);
        }
        if !changed.is_empty() {
            if cad::prune(&mut p, &changed).is_none() {
                return Ok(None);
            }
            for key in ["profileLines", "chamferSides"] {
                if let Some(rows) = p.get_mut(key).and_then(Value::as_array_mut) {
                    rows.retain(|r| {
                        r["id"].as_str().is_some_and(|key| {
                            !changed.contains(key.split(':').next().unwrap_or(""))
                        })
                    });
                    if rows.is_empty() {
                        drop_keys(&mut p, &[key]);
                    }
                }
            }
        }
        let Some(profiles) = cad::selected(&p).map(|rows| !rows.is_empty()) else {
            return Ok(None);
        };
        if !nonempty(&p["profileLines"]) && !profiles {
            return Ok(None);
        }
        let mut lines = Vec::new();
        let mut accepted = HashSet::new();
        let mut pools = HashMap::new();
        let selected = match p.get("profileLines") {
            Some(Value::Array(rows)) => rows.as_slice(),
            Some(Value::Null) | None => &[],
            _ => return Ok(None),
        };
        for line in selected {
            let Some((id, _)) = line["id"].as_str().and_then(|k| k.split_once(':')) else {
                return Ok(None);
            };
            let Some(delta) = moves.get(id) else {
                return Ok(None);
            };
            if !pools.contains_key(id) {
                pools.insert(id, edges::pool(self, id, selected)?);
            }
            let Some(edge) = pools[id].get(line["id"].as_str().ok_or(BAD)?) else {
                return Ok(None);
            };
            if !edges::translated(line, edge, *delta) {
                return Ok(None);
            }
            accepted.insert(line["id"].clone());
            lines.push(edge.clone());
        }
        if profiles {
            // Mixed operations with additional CAD selections require the
            // corresponding floor, face or drilling resolver as well.
            if nonempty(&p["cadFaces"])
                || nonempty(&p["cadParallelFaces"])
                || !p["cadPocket"].is_null()
                || p.get("cadPockets").is_some()
                || p["drillHoles"]
                    .as_array()
                    .is_some_and(|holes| holes.iter().any(|h| h["kind"] == "step"))
            {
                return Err(UNSUPPORTED.into());
            }
            if cad::remap(self, &mut p, &moves, &mut accepted).is_none() {
                return Ok(None);
            }
        }
        if let Some(sides) = p.get_mut("chamferSides").and_then(Value::as_array_mut) {
            for side in sides {
                if !accepted.contains(&side["id"]) {
                    return Ok(None);
                }
                *side = json!({"id":side["id"],"side":side["side"]});
            }
        }
        if !lines.is_empty() {
            p["profileLines"] = Value::Array(lines);
        }
        Ok(Some((p, !changed.is_empty())))
    }
}
