//! Explicit STEP profiles in remapChamfer. A translated selection survives
//! only when its original owner still has exactly one matching CAD wire.
use super::*;

pub(super) fn selected(p: &Value) -> Option<&[Value]> {
    if !p["cadProfiles"].is_null() {
        return p["cadProfiles"].as_array().map(Vec::as_slice);
    }
    if p["cadProfile"].is_null() {
        Some(&[])
    } else {
        Some(std::slice::from_ref(&p["cadProfile"]))
    }
}
pub(super) fn prune(p: &mut Value, changed: &HashSet<String>) -> Option<()> {
    let mut kept = Vec::new();
    for profile in selected(p)? {
        let id = profile["matchKey"].as_str()?.split(':').next()?;
        if !changed.contains(id) {
            kept.push(profile.clone());
        }
    }
    drop_keys(p, &["cadProfile", "cadProfiles"]);
    if kept.is_empty() {
        p["areaMode"] = json!("model-lines");
    }
    set(p, kept);
    Some(())
}
fn set(p: &mut Value, mut profiles: Vec<Value>) {
    if profiles.len() > 1 {
        p["cadProfiles"] = Value::Array(profiles);
    } else if let Some(profile) = profiles.pop() {
        p["cadProfile"] = profile;
    }
}
fn translate(p: &mut Value, d: [f64; 2]) -> Option<()> {
    let mut q: [f64; 2] = serde_json::from_value(p.clone()).ok()?;
    q[0] += d[0];
    q[1] += d[1];
    *p = json!(q);
    Some(())
}
fn near(a: &Value, b: &Value) -> bool {
    a.as_f64()
        .zip(b.as_f64())
        .is_some_and(|(x, y)| (x - y).abs() < 1e-6)
}
fn same_xy(a: &Value, b: &Value) -> bool {
    a.as_array().is_some_and(|p| p.len() == 2) && (0..2).all(|k| near(&a[k], &b[k]))
}
fn matches(profile: &Value, local: &str, pool: &[Value]) -> bool {
    let circle = &profile["circle"];
    // assemblyCAD.validate also distinguishes records marked as STEP holes.
    // A stale entry with that tag cannot inherit a wire's radius or centre.
    let hole = profile["kind"] == "step";
    let radius = if hole {
        &profile["radius"]
    } else {
        &circle["radius"]
    };
    let mut candidates = pool.iter().filter(|p| {
        let shape = if radius.is_null() {
            p["circle"].is_null()
        } else {
            near(&p["circle"]["radius"], radius)
        };
        p["matchKey"] == local && near(&profile["z"], &p["z"]) && shape
    });
    let Some(current) = candidates.next() else {
        return false;
    };
    if candidates.next().is_some() {
        return false;
    }
    if hole {
        return !current["circle"].is_null()
            && same_xy(&profile["xy"], &current["circle"]["center"]);
    }
    if circle.is_null() != current["circle"].is_null()
        || (!circle.is_null() && !same_xy(&circle["center"], &current["circle"]["center"]))
    {
        return false;
    }
    profile["points"]
        .as_array()
        .zip(current["points"].as_array())
        .is_some_and(|(a, b)| a.len() == b.len() && a.iter().zip(b).all(|(p, q)| same_xy(p, q)))
}
/// Drilling subset of assemblyCAD.validate. A count of current STEP references
/// is not an approval of the operation, its other selections or its heights.
pub fn matched_step_centers(
    layout: &Value,
    ids: &[Value],
    holes: &[Value],
    cancelled: &dyn Fn() -> bool,
) -> Check<usize> {
    const STALE: &str = "assembly.cadUnavailable";
    if cancelled() {
        return Err("cancelled".into());
    }
    let geometry = placed(layout, &Value::Null)?;
    let scene = Scene {
        layout,
        previous: layout,
        geometry: &geometry,
        replaced: None,
        legacy: false,
    };
    let mut pools = HashMap::new();
    let mut count = 0;
    for hole in holes.iter().filter(|h| h["kind"] == "step") {
        if cancelled() {
            return Err("cancelled".into());
        }
        let (owner, local) = hole["matchKey"]
            .as_str()
            .and_then(|k| k.split_once(':'))
            .ok_or(STALE)?;
        if !ids.iter().any(|key| key == owner) {
            return Err(STALE.into());
        }
        if !pools.contains_key(owner) {
            let view = edges::view(&scene, owner).map_err(|_| STALE)?;
            let source = &view.source["source"]["step"];
            if source.is_null() {
                return Err(STALE.into());
            }
            // Resolve all STEP wires here, just as for a manually picked rim.
            // A cylindrical wall is required for the list, not for identity.
            let profiles = step::read_source(
                source,
                &view.source["model"],
                view.item,
                view.rows,
                view.size,
                wires::profiles,
            )?;
            pools.insert(owner, profiles);
        }
        if !matches(hole, local, &pools[owner]) {
            return Err(STALE.into());
        }
        count += 1;
    }
    if cancelled() {
        return Err("cancelled".into());
    }
    Ok(count)
}

// A side key includes the exact profile ID, Z and optional radius. In the
// bounded coordinate range only very small numbers use exponent notation.
fn number(x: f64) -> String {
    if x == 0. {
        "0".into()
    } else if x.abs() < 1e-6 {
        format!("{x:e}")
    } else {
        x.to_string()
    }
}
fn side_id(owner: &str, profile: &Value) -> Option<Value> {
    let key = &profile["matchKey"];
    let z = number(profile["z"].as_f64()?);
    let r = profile["circle"]["radius"]
        .as_f64()
        .map(number)
        .unwrap_or_else(|| "null".into());
    Some(json!(format!("{owner}:cad-[{key},{z},{r}]")))
}

pub(super) fn remap(
    scene: &Scene,
    p: &mut Value,
    moves: &HashMap<String, [f64; 2]>,
    accepted: &mut HashSet<Value>,
) -> Option<()> {
    let mut translated = selected(p)?.to_vec();
    for profile in &mut translated {
        let owner = profile["matchKey"].as_str()?.split_once(':')?.0.to_owned();
        let delta = *moves.get(&owner)?;
        for point in profile.get_mut("points")?.as_array_mut()? {
            translate(point, delta)?;
        }
        if !profile["circle"].is_null() {
            translate(profile.get_mut("circle")?.get_mut("center")?, delta)?;
        }
        accepted.insert(side_id(&owner, profile)?);
    }
    set(p, translated);
    let mut pools = HashMap::new();
    for profile in selected(p)? {
        let (owner, local) = profile["matchKey"].as_str()?.split_once(':')?;
        if !pools.contains_key(owner) {
            let view = edges::view(scene, owner).ok()?;
            pools.insert(owner, step::read(&view, wires::profiles)?);
        }
        if !matches(profile, local, &pools[owner]) {
            return None;
        }
    }
    Some(())
}
