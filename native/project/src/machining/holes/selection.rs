//! src/cam/2d/drilling.js. Never replace a stale STEP match with the
//! nearest hole. Two coincident STEP rims may describe one bore.
use super::*;
const CIRCLE: &str = "Escolha um perfil circular fechado para obter o centro.";
const AMBIGUOUS: &str = "Há mais de um perfil neste ponto. Clique em uma aresta exclusiva.";
const MISSING: &str =
    "Selecione somente furos STEP com profundidade identificada para usar a sugestão.";
const DIFFERENT: &str =
    "Separe os furos com diâmetro, altura ou profundidade diferentes em outra operação.";

pub(super) fn pick(hits: &[Value]) -> Result<Value> {
    let mut ordered: Vec<_> = hits.iter().filter(|h| n(h, "distance") <= 10.).collect();
    ordered.sort_by(|a, b| n(a, "distance").total_cmp(&n(b, "distance")));
    let hit = *ordered
        .first()
        .ok_or("Clique na aresta de um círculo para selecionar o centro.")?;
    let mut hole = from_profile(&hit["kind"], &hit["profile"])?;
    let xy = pair(&hole["xy"]).ok_or(CIRCLE)?;
    let radius = n(&hole, "radius");
    let dxf = hit["kind"] == "dxf";
    for other in ordered.into_iter().skip(1) {
        if n(other, "distance") - n(hit, "distance") >= 0.5 {
            break;
        }
        let rim = &other["profile"];
        let c = &rim["circle"];
        check(
            !dxf && other["kind"] == "step"
                && (n(c, "radius") - radius).abs() <= 1e-6
                && distance(pair(&c["center"]).ok_or(AMBIGUOUS)?, xy) <= 1e-6,
            AMBIGUOUS,
        )?;
        if n(rim, "z") > n(&hole, "z") {
            hole["z"] = rim["z"].clone();
            hole["matchKey"] = rim["matchKey"].clone();
        }
    }
    Ok(hole)
}

/// stepDrillCandidate in selection-service.js. Also display unknown depths.
fn step_drill_candidate(profile: &Value, origin: &Origin) -> Result<Value> {
    let hole = from_profile(&json!("step"), profile)?;
    let [x, y] = pair(&hole["xy"]).ok_or(CIRCLE)?;
    let work = origin.to_work([x, y, n(profile, "z")]);
    Ok(json!({"hole":hole,"work":work}))
}

/// updateSTEPDrillingUI, single-part list. The full detection is retained for
/// matching selections even when only the first 1,000 entries fit the list.
pub fn step_drill_list(
    source: &Value,
    original: &Value,
    model: &Value,
    parameters: &Value,
    selected: &[Value],
    cancelled: &dyn Fn() -> bool,
) -> Result<(Vec<StepHole>, Vec<Value>)> {
    let (origin, _) = crate::machining::setup::reference(model, parameters)?;
    let profiles = step_holes_for_model(source, original, model, cancelled)?;
    let rows = drill_rows(
        profiles.iter().map(|entry| &entry.profile),
        &origin,
        selected,
        cancelled,
    )?;
    Ok((profiles, rows))
}

/// The selected machining instances may differ from the active placement.
/// MatchKey retains the owner. The button state follows the JS XY toggle.
pub fn assembly_step_drill_list(
    layout: &Value,
    ids: &[Value],
    parameters: &Value,
    selected: &[Value],
    cancelled: &dyn Fn() -> bool,
) -> Result<(Vec<Value>, Vec<Value>)> {
    let (origin, _) = crate::machining::setup::reference(layout, parameters)?;
    let profiles =
        crate::machining::assembly::assembly_step_profiles(layout, ids, true, cancelled)?;
    let rows = drill_rows(profiles.iter(), &origin, selected, cancelled)?;
    Ok((profiles, rows))
}

/// pick-same-holes reads all STEP rims on the machining targets. A successful
/// match conveys neither a cylindrical wall nor a depth for height review.
pub fn assembly_matching_centers(
    layout: &Value,
    ids: &[Value],
    selected: &[Value],
    cancelled: &dyn Fn() -> bool,
) -> Result<Value> {
    check(selected.len() <= 1000, HOLES)?;
    check(selected.iter().all(|h| pair(&h["xy"]).is_some()), CIRCLE)?;
    check(
        selected
            .last()
            .is_some_and(|h| h["kind"] == "step" && n(h, "radius") > 0.),
        "Selecione primeiro um círculo para comparar os diâmetros.",
    )?;
    let profiles =
        crate::machining::assembly::assembly_step_profiles(layout, ids, false, cancelled)?;
    let mut request = json!({"kind":"step","holes":selected,"maxHoles":1000});
    request["profiles"] = Value::Array(profiles);
    let result = matching(&request, cancelled)?;
    check(!cancelled(), "cancelled")?;
    Ok(result)
}

fn drill_rows<'a>(
    profiles: impl Iterator<Item = &'a Value>,
    origin: &Origin,
    selected: &[Value],
    cancelled: &dyn Fn() -> bool,
) -> Result<Vec<Value>> {
    let mut rows = Vec::new();
    for profile in profiles.take(1000) {
        check(!cancelled(), "cancelled")?;
        let mut candidate = step_drill_candidate(profile, origin)?;
        let xy = pair(&candidate["hole"]["xy"]).ok_or(CIRCLE)?;
        let active = selected
            .iter()
            .any(|v| pair(&v["xy"]).is_some_and(|p| distance(p, xy) < 0.0005));
        candidate["selected"] = json!(active);
        rows.push(candidate);
    }
    check(!cancelled(), "cancelled")?;
    Ok(rows)
}

fn from_profile(kind: &Value, p: &Value) -> Result<Value> {
    let dxf = kind == "dxf";
    let circle = if dxf && p["circle"].is_null() {
        &p["drillCircle"]
    } else {
        &p["circle"]
    };
    let xy = pair(&circle["center"]).ok_or(CIRCLE)?;
    let radius = n(circle, "radius");
    check(radius > 0., CIRCLE)?;
    let mut hole = json!({"xy":xy,"kind":kind,"radius":radius});
    if dxf {
        check(p["kind"] == "closed" && n(p, "id").fract() == 0., CIRCLE)?;
        hole["profileId"] = p["id"].clone();
    } else {
        check(
            kind == "step" && enabled(&p["matchKey"]) && p["z"].is_number(),
            CIRCLE,
        )?;
        hole["matchKey"] = p["matchKey"].clone();
        hole["z"] = p["z"].clone();
    }
    Ok(hole)
}

/// matchingHoleCenters in src/ui/hole-milling-ui.js. The upper STEP rim
/// wins when both ends of a through bore project onto the same center.
pub(super) fn matching(input: &Value, cancelled: &dyn Fn() -> bool) -> Result<Value> {
    let first = "Selecione primeiro um círculo para comparar os diâmetros.";
    let mut holes = input["holes"].as_array().ok_or(first)?.clone();
    let reference = n(holes.last().ok_or(first)?, "radius");
    check(reference > 0., first)?;
    let kind = &input["kind"];
    let mut profiles: Vec<_> = input["profiles"]
        .as_array()
        .ok_or(CIRCLE)?
        .iter()
        .filter(|p| {
            let c = if p["circle"].is_null() {
                &p["drillCircle"]
            } else {
                &p["circle"]
            };
            (n(c, "radius") - reference).abs() < 1e-6
        })
        .collect();
    if kind == "step" {
        profiles.sort_by(|a, b| n(b, "z").total_cmp(&n(a, "z")));
    }
    let limit = input["maxHoles"].as_u64().unwrap_or(1000).min(1000) as usize;
    for profile in profiles {
        check(!cancelled(), "cancelled")?;
        let h = from_profile(kind, profile)?;
        let xy = pair(&h["xy"]).ok_or(CIRCLE)?;
        if holes
            .iter()
            .any(|v| pair(&v["xy"]).is_some_and(|center| distance(center, xy) < 0.0005))
        {
            continue;
        }
        check(holes.len() < limit, HOLES)?;
        holes.push(h);
    }
    Ok(Value::Array(holes))
}

/// matchSTEPProfile in src/importers/step-profiles.js. A radius change
/// may follow a known hole/rim role only when there is a unique candidate.
pub(super) fn rematch(input: &Value) -> Result<Value> {
    let previous = &input["previous"];
    if previous.is_null() {
        return Ok(Value::Null);
    }
    let key = &previous["matchKey"];
    let same: Vec<_> = input["profiles"]
        .as_array()
        .ok_or(CIRCLE)?
        .iter()
        .filter(|p| &p["matchKey"] == key)
        .collect();
    if previous["circle"].is_null() {
        return Ok(if same.len() == 1 {
            same[0].clone()
        } else {
            Value::Null
        });
    }
    let radius = n(&previous["circle"], "radius");
    let mut exact = same
        .iter()
        .filter(|p| (n(&p["circle"], "radius") - radius).abs() < 1e-6);
    if let Some(profile) = exact.next() {
        if exact.next().is_none() {
            return Ok((*profile).clone());
        }
    }
    let role = key
        .as_str()
        .is_some_and(|k| k.starts_with("circle:hole:") || k.starts_with("circle:rim:"));
    if role && same.len() == 1 && !same[0]["circle"].is_null() {
        return Ok(same[0].clone());
    }
    Ok(Value::Null)
}

fn detected(h: &Value, p: &Value) -> bool {
    let c = &p["circle"];
    h["kind"] == "step"
        && h["matchKey"] == p["matchKey"]
        && (n(p, "z") - n(h, "z")).abs() <= 1e-5
        && (n(c, "radius") - n(h, "radius")).abs() <= 1e-5
        && pair(&c["center"])
            .zip(pair(&h["xy"]))
            .is_some_and(|(a, b)| distance(a, b) <= 1e-5)
}

pub(super) fn suggest(input: &Value, cancelled: &dyn Fn() -> bool) -> Result<Value> {
    let profiles = input["profiles"].as_array().ok_or(MISSING)?;
    let mut selected = vec![];
    for h in input["holes"].as_array().ok_or(MISSING)? {
        check(!cancelled(), "cancelled")?;
        let mut matching = profiles.iter().filter(|p| detected(h, p));
        let p = matching.next().ok_or(MISSING)?;
        check(
            matching.next().is_none() && enabled(&p["drilling"]["type"]),
            MISSING,
        )?;
        selected.push(p);
    }
    let first = selected.first().ok_or(MISSING)?;
    let kind = &first["drilling"]["type"];
    let entry = n(&first["drilling"], "entryZ");
    let bottom = n(&first["drilling"], "bottomZ");
    let radius = n(&first["circle"], "radius");
    for p in &selected {
        let d = &p["drilling"];
        check(
            &d["type"] == kind
                && (n(d, "entryZ") - entry).abs() <= 1e-5
                && (n(d, "bottomZ") - bottom).abs() <= 1e-5
                && (n(&p["circle"], "radius") - radius).abs() <= 1e-5,
            DIFFERENT,
        )?;
    }
    let oz = n(input, "originZ");
    let top = n(input, "stockTop");
    check(oz.is_finite() && top.is_finite(), MISSING)?;
    Ok(
        json!({"type":kind,"diameter":2.*radius,"entryZ":entry-oz,"bottomZ":bottom-oz,"depth":entry-bottom,
        "topOffset":(entry-top).max(0.),"travelTop":top.max(entry)-oz}),
    )
}
