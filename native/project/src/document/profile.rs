//! Archival envelope of a custom revision. Never install the profile, resolve
//! an id in a local library, expand a block or authorize machine output here.
use super::*;

pub(super) fn archived(p: &Value, key: &str) -> Result<()> {
    check(hex(key, 32) && p["id"].as_str().and_then(|v| v.strip_prefix("custom-")) == Some(key))?;
    let mut fields = HashSet::from(["id", "templates", "units", "cps"]);
    for k in "name manufacturer model description version extension axisX axisY axisZ axisA toolNames offsets programName".split_whitespace(){
        fields.insert(k);
        let value=text(&p[k],match k{"description"=>1500,"toolNames"=>16384,_=>120},!matches!(k,"name"|"version"|"extension"|"programName"|"offsets"))?;
        check(!value.contains('\t') && (matches!(k,"toolNames"|"description") || !value.contains(['\n','\r'])))?;
    }
    let ext = p["extension"].as_str().unwrap().to_ascii_lowercase();
    check(ext.len()<=8 && ext.bytes().all(|b|b.is_ascii_alphanumeric()) && !"exe cmd bat ps1 com sh js vbs hta htm html app msi scr lnk url svg reg dll jar py php cpl wsf jse vbe scf pif desktop zip chm mjs iso xml".split_whitespace().any(|x|x==ext))?;
    let mut axes = HashSet::new();
    for k in ["axisX", "axisY", "axisZ", "axisA"] {
        let s = p[k].as_str().unwrap();
        check(
            s.len() == 1
                && s.as_bytes()[0].is_ascii_uppercase()
                && !"GMNFSTIJKR".contains(s)
                && axes.insert(s),
        )?;
    }
    for k in "xyz arcs fullCircles helical xy xz yz linearize modal repeat exact continuous indexed simultaneous inverseTime preselect lengthComp lineNumbers trailing".split_whitespace(){
        fields.insert(k);
        check(p[k].is_boolean())?;
    }
    for (k, choices) in [
        ("arcMode", "incremental absolute radius"),
        ("toolMode", "single manual automatic"),
        ("toolBy", "number name"),
        ("spindle", "cw ccw"),
        ("coolantMode", "off mist flood"),
        ("dwellUnit", "s ms"),
        ("positioning", "absolute"),
        ("separator", "space none"),
        ("comments", "parentheses semicolon none"),
    ] {
        fields.insert(k);
        check(choices.split_whitespace().any(|v| p[k] == v))?;
    }
    for (k, min, max) in [
        ("decimals", 3, 6),
        ("feedDecimals", 0, 6),
        ("angleDecimals", 3, 8),
        ("leading", 1, 8),
        ("lineStart", 0, 99999999),
        ("lineStep", 1, 100000),
        ("maxLength", 16, 1024),
        ("cuttingEdge", 1, 9999),
        ("lengthOffset", 0, 9999),
        ("programNumber", 1, 99999999),
        ("maxSweep", 1, 360),
        ("spinDelay", 0, 600),
    ] {
        fields.insert(k);
        let n = number(&p[k], min as f64, max as f64)?;
        check(matches!(k, "maxSweep" | "spinDelay") || n.fract() == 0.)?;
    }
    check(
        p.as_object()
            .is_some_and(|o| o.keys().all(|k| fields.contains(k.as_str()))),
    )?;
    check(
        p.get("units")
            .is_none_or(|u| u.is_object() && p.get("cps").is_none()),
    )?;
    check(p.get("cps").is_none_or(Value::is_object))?;
    let mut blocks = HashSet::from(["air"]);
    for k in "fileStart fileEnd programStart programEnd operationStart operationEnd setupChange beforeTool toolChange afterTool preselect compOn compOff cutStart beforeIndex index afterIndex rapid linear ramp retract cw ccw dwell continuous exact sync feedOn inverseOn speed spindleCW spindleCCW stop flood mist coolantOff origin planeXY planeXZ planeYZ".split_whitespace(){
        blocks.insert(k);
        check(p["templates"][k].is_string())?;
    }
    for (key, value) in p["templates"].as_object().ok_or(Error::Invalid)? {
        let block = text(value, 2048, true)?;
        check(
            blocks.contains(key.as_str()) && block.bytes().all(|b| matches!(b, 32..=126 | 10 | 13)),
        )?;
    }
    Ok(())
}
