//! form-lateral.js: a form mill with an undercut, a neck or a bearing. It
//! enters from the side, in a single level, and never rises inside the block.
use super::lateral::{bounds, stock_base, Bounds, Channel, EPS};
use super::*;
use crate::machining::{form_profile::FormProfile, surface::loops::text};

const INVALID_LINE: &str =
    "Use uma linha reta aberta com entrada pela borda do bloco e uma única passagem em Z.";
const UNSAFE: &str =
    "Saída lateral da fresa não comprovada. Recalcule o percurso antes de exportar.";
const COLLISION: &str = "O rolamento, o pescoço ou a haste atingiria o bloco. Use uma borda externa com folga ou reduza a profundidade.";
const MISSES: &str =
    "A aresta de corte não alcança o material nesta posição. Confira a profundidade e a compensação.";
const WRONG_SIDE: &str = "Escolha o lado externo da borda para manter o rolamento fora do bloco.";
const VERTICAL: &str =
    "A ponta deve ficar acima da base do bloco e o porta-ferramenta deve ficar acima do topo.";
pub(super) const REFERENCE: &str = "A profundidade não alcança o ponto de compensação do perfil personalizado. Aumente a profundidade ou escolha outro ponto.";
const CLEARANCE: f64 = 0.001;
const GUIDE_GAP: f64 = 0.002;

/// validateFormLateral. Assemblies and the rotary axis are refused earlier.
pub(super) fn validate(p: &Value) -> Plan<()> {
    let contour = p["operation"] == "profile2d"
        && p["areaMode"] == "model-lines"
        && p["profilePassMode"] == "single";
    let trace = p["operation"] == "trace"
        && matches!(p["areaMode"].as_str(), Some("dxf-profile" | "model-lines"));
    if !(trace || contour)
        || p.get("jointType").is_some()
        || p.get("slotMode").is_some()
        || contour
            && (active(&p["profileWidth"])
                || active(&p["profileTabs"])
                || p["limitBottomRef"] == "spoilboard")
    {
        return Err(INVALID_LINE.into());
    }
    Ok(())
}

/// A real face of the rectangular block, never a border of the drawing
/// inside an uncut margin.
#[derive(Clone, Copy)]
struct Face {
    axis: usize,
    value: f64,
    sign: f64,
}

fn stock_face([a, b]: Channel, bounds: Bounds) -> Plan<Option<Face>> {
    let inside = [a, b].iter().all(|q| {
        bounds
            .iter()
            .zip(q)
            .all(|([lo, hi], &v)| v >= lo - EPS && v <= hi + EPS)
    });
    if !inside || distance(a, b) < 0.001 {
        return Err(INVALID_LINE.into());
    }
    for (axis, faces) in bounds.into_iter().enumerate() {
        for (value, sign) in faces.into_iter().zip([-1., 1.]) {
            if [a, b].iter().all(|q| (q[axis] - value).abs() <= EPS) {
                return Ok(Some(Face { axis, value, sign }));
            }
        }
    }
    Ok(None)
}

/// What the block meets at the depth of the pass.
struct Section {
    cutting: f64,
    keep_out: f64,
}

/// Heights start at the bottom of the whole tool, lower bearing included.
fn section(p: &Value, form: &FormProfile, base: f64, z: f64) -> Plan<Section> {
    let depth = num(&p["top"])? - z;
    if !(z >= base + CLEARANCE && num(&p["reach"])? - depth >= CLEARANCE) {
        return Err(VERTICAL.into());
    }
    if depth <= form.cut_low + CLEARANCE {
        return Err(MISSES.into());
    }
    let center = p["profileLineSide"].is_null() || p["profileLineSide"] == "center";
    if p["operation"] == "profile2d"
        && !center
        && p["formProfile"]["reference"] != "bearing"
        && form.cut_low + form.reference_height > depth + 1e-9
    {
        return Err(REFERENCE.into());
    }
    let mut keep_out = 0_f64;
    if let Some(guide) = &form.bearing {
        if guide.lower || depth + CLEARANCE >= form.cut_high {
            keep_out = guide.part.diameter / 2.;
        }
    }
    if let Some(neck) = &form.neck {
        if depth + CLEARANCE >= form.assembly_height - neck.height {
            keep_out = keep_out.max(neck.diameter / 2.);
        }
    }
    if depth + CLEARANCE >= form.assembly_height {
        keep_out = keep_out.max(num(&p["shankDiameter"])? / 2.);
    }
    let high = form.height.min(depth - form.cut_low - CLEARANCE);
    let cutting = form.max_radius_between(0., high);
    if cutting <= 0. {
        return Err(MISSES.into());
    }
    Ok(Section { cutting, keep_out })
}

/// The line keeps the displacement of its choice, and the guide its gap.
fn shift(face: Option<Face>, p: &Value, form: &FormProfile, chosen: Point) -> Plan<Point> {
    let mut shift = chosen;
    let guide = form.bearing.as_ref().map(|b| b.part.diameter / 2.);
    let Some((face, radius)) = face.zip(guide) else {
        return Ok(shift);
    };
    let center = p["profileLineSide"].is_null() || p["profileLineSide"] == "center";
    if p["operation"] != "profile2d" || center {
        shift = [0.; 2];
        shift[face.axis] = face.sign * (radius + GUIDE_GAP);
        return Ok(shift);
    }
    if shift[face.axis] * face.sign <= 0. {
        return Err(WRONG_SIDE.into());
    }
    if p["formProfile"]["reference"] == "bearing" {
        shift[face.axis] += face.sign * GUIDE_GAP;
    }
    Ok(shift)
}

/// Feeds in and out across the face. On a whole edge it continues along the
/// line, so that the cutter also leaves the corners before it rises.
fn edge_pass(
    channel: Channel,
    face: Face,
    bounds: Bounds,
    envelope: f64,
    z: f64,
    shift: Point,
) -> Vec<Pose> {
    let along = 1 - face.axis;
    let free = envelope + 2.;
    let contact = channel.map(|q| [q[0] + shift[0], q[1] + shift[1], z]);
    let outside = contact.map(|q| {
        let mut air = q;
        let [lo, hi] = bounds[along];
        if (q[along] - lo).abs() < EPS {
            air[along] = lo - free;
        } else if (q[along] - hi).abs() < EPS {
            air[along] = hi + free;
        } else {
            air[face.axis] = face.value + face.sign * free;
        }
        air
    });
    vec![outside[0], contact[0], contact[1], outside[1]]
}

/// A displaced channel can lie completely outside the block.
fn crosses([a, b]: [Pose; 2], bounds: Bounds) -> bool {
    let (mut start, mut end) = (0_f64, 1_f64);
    for (axis, [lo, hi]) in bounds.into_iter().enumerate() {
        let step = b[axis] - a[axis];
        if step.abs() < EPS {
            if a[axis] <= lo || a[axis] >= hi {
                return false;
            }
            continue;
        }
        let u = (lo - a[axis]) / step;
        let v = (hi - a[axis]) / step;
        start = start.max(u.min(v));
        end = end.min(u.max(v));
    }
    end - start > EPS
}

fn prove_pass(
    row: &[Pose],
    face: Option<Face>,
    bounds: Bounds,
    envelope: f64,
    section: &Section,
) -> Plan<()> {
    let [first, .., last] = row else {
        return Err(UNSAFE.into());
    };
    if row
        .iter()
        .any(|q| !q.iter().all(|v| v.is_finite()) || q[2] != first[2])
    {
        return Err(UNSAFE.into());
    }
    for q in [first, last] {
        let free = bounds
            .iter()
            .zip(q)
            .any(|([lo, hi], &v)| (lo - v).max(v - hi) >= envelope + 1.99);
        if !free {
            return Err(UNSAFE.into());
        }
    }
    let Some(face) = face else {
        if section.keep_out > 0. {
            return Err(COLLISION.into());
        }
        if !crosses([row[0], row[1]], bounds) {
            return Err(MISSES.into());
        }
        return Ok(());
    };
    // A half-space is convex. With every end outside the same plane, every
    // point of every feed clears the guide.
    let gap = |q: &Pose| (q[face.axis] - face.value) * face.sign;
    if section.keep_out > 0. && row.iter().any(|q| gap(q) < section.keep_out + CLEARANCE) {
        return Err(COLLISION.into());
    }
    if row[1..row.len() - 1]
        .iter()
        .any(|q| gap(q) >= section.cutting - CLEARANCE)
    {
        return Err(MISSES.into());
    }
    Ok(())
}

fn envelope(p: &Value, form: &FormProfile) -> f64 {
    let half = |key: &str| p[key].as_f64().unwrap_or(0.) / 2.;
    form.assembly_radius
        .max(half("shankDiameter"))
        .max(half("holderDiameter"))
}

/// proofInputs: what a saved motion must still agree with.
fn fingerprint(p: &Value, size: &Value) -> Plan<String> {
    let bottom = if p["bottomMargin"].is_null() {
        json!(0)
    } else {
        p["bottomMargin"].clone()
    };
    let choice = if p["areaMode"] == "model-lines" {
        "profileLines"
    } else {
        "dxfProfileIds"
    };
    Ok(text(&json!([
        size,
        margins(p)?,
        p["top"],
        bottom,
        p["formProfile"],
        p["reach"],
        p["shankDiameter"],
        p["holderDiameter"],
        p["holderLength"],
        p["operation"],
        p[choice]
    ])))
}

/// planFormLateral, from the selected lines or chains.
pub(super) fn generate(
    input: &Value,
    form: &FormProfile,
    cutter: Option<&Cutter>,
    z: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    let mut channels: Vec<Channel> = Vec::new();
    let mut chosen = Vec::new();
    if p["areaMode"] == "model-lines" {
        let lines = lines::verified(input, cutter, z, cancelled)?;
        if p["operation"] == "trace" || input["model"]["dxf"].is_null() {
            lines::check_top(p, cutter)?;
        }
        for line in lines {
            channels.push(line.xy);
            chosen.push(line.shift);
        }
    } else {
        for edge in drawing_edges(input, true, cancelled)? {
            channels.push(lateral::as_channel(&edge)?);
            chosen.push([0.; 2]);
        }
    }
    let size: Pose = finite(&input["model"]["size"], INVALID)?;
    let bounds = bounds(p, size)?;
    let section = section(p, form, stock_base(p, size), z)?;
    let envelope = envelope(p, form);
    let mut shifts = Vec::new();
    let mut paths = Vec::new();
    for (&channel, &chosen) in channels.iter().zip(&chosen) {
        check(cancelled)?;
        let face = stock_face(channel, bounds)?;
        let shift = shift(face, p, form, chosen)?;
        let row = match face {
            None if section.keep_out > 0. => return Err(COLLISION.into()),
            None => lateral::lateral(channel, bounds, envelope, z, shift, section.cutting)?,
            Some(face) => {
                if shift[face.axis] * face.sign < -EPS {
                    return Err(if form.bearing.is_some() {
                        WRONG_SIDE
                    } else {
                        INVALID_LINE
                    }
                    .into());
                }
                edge_pass(channel, face, bounds, envelope, z, shift)
            }
        };
        prove_pass(&row, face, bounds, envelope, &section)?;
        shifts.push(shift);
        paths.push(row);
    }
    let (paths, found) = lateral_leads::apply(p, &channels, paths)?;
    let mut result = json!({"paths":paths,"pathControl":"exact","formLateral":{
        "channels":channels,"shifts":shifts,
        "proof":fingerprint(p, &input["model"]["size"])?,"minSafe":p["safe"]}});
    lateral_leads::record(&mut result, found);
    Ok(result)
}

/// assertFormLateral on the motion just planned, in the coordinates that the
/// writer rounds. The plan itself is not repeated.
pub(super) fn prove(p: &Value, origin: &Origin, form: &FormProfile, result: &Value) -> Plan<()> {
    let round = |q: Pose| origin.from_work(origin.to_work(q).map(fixed3));
    let size: Pose = finite(&result["modelSize"], INVALID)?;
    let rows: Vec<Vec<Pose>> =
        serde_json::from_value(result["paths"].clone()).map_err(|_| UNSAFE)?;
    let channels: Vec<Channel> =
        serde_json::from_value(result["formLateral"]["channels"].clone()).map_err(|_| UNSAFE)?;
    let z = rows.first().and_then(|row| row.first()).ok_or(UNSAFE)?[2];
    let (limits, top) = (&result["limits"], num(&p["top"])?);
    if z < num(&limits["bottom"])? - 1e-9
        || z > num(&limits["top"])? + 1e-9
        || z >= top
        || round([0., 0., num(&p["safe"])?])[2] <= top
    {
        return Err(UNSAFE.into());
    }
    let bounds = bounds(p, size)?;
    let section = section(p, form, stock_base(p, size), round([0., 0., z])[2])?;
    for (row, &channel) in rows.iter().zip(&channels) {
        let row = row.iter().map(|&q| round(q)).collect::<Vec<_>>();
        let face = stock_face(channel, bounds)?;
        prove_pass(&row, face, bounds, envelope(p, form), &section)?;
    }
    Ok(())
}
