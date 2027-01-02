//! dovetail-male.js and the joint program of engine.js. The finished tail
//! points up. Its shoulders may be roughed first, by another tool and in a
//! path of its own. Nothing here authorizes an output.
use super::lateral::{slot, stock_base, top_radius, Bounds, Channel, EPS};
use super::*;

const AXIS: &str = "Para o macho, selecione uma única linha central reta em X ou Y que atravesse o bloco de borda a borda.";
const ROUGH: &str = "Escolha uma fresa de topo reto com alcance suficiente e número T diferente para o desbaste do macho.";
const SKIN: f64 = 0.002;
const MAX_ROWS: f64 = 100_000.;

/// The centreline, and the block across it.
struct Frame {
    axis: usize,
    backwards: bool,
    ends: Point,
    center: f64,
    sides: Point,
}

impl Frame {
    fn new(channels: &[Channel], bounds: Bounds) -> Plan<Self> {
        let &[[a, b]] = channels else {
            return Err(AXIS.into());
        };
        let axis = usize::from((a[1] - b[1]).abs() > EPS);
        let cross = 1 - axis;
        let center = a[cross];
        let ends @ [start, end] = bounds[axis];
        // A line that ends on the drawing does not open a margin of stock.
        if (center - b[cross]).abs() > EPS
            || end - start < 0.001
            || (a[axis].min(b[axis]) - start).abs() > EPS
            || (a[axis].max(b[axis]) - end).abs() > EPS
        {
            return Err(AXIS.into());
        }
        Ok(Self {
            axis,
            backwards: a[axis] > b[axis],
            ends,
            center,
            sides: [center - bounds[cross][0], bounds[cross][1] - center],
        })
    }

    /// Starts and ends with the whole head outside the block.
    fn pass(&self, right: bool, distance: f64, radius: f64, z: f64, reverse: bool) -> Vec<Pose> {
        let across = if right {
            self.center + distance
        } else {
            self.center - distance
        };
        let air = radius + 2.;
        let mut row = [self.ends[0] - air, self.ends[1] + air].map(|t| {
            if self.axis == 0 {
                [t, across, z]
            } else {
                [across, t, z]
            }
        });
        if self.backwards != reverse {
            row.reverse();
        }
        row.to_vec()
    }
}

struct Section {
    height: f64,
    top: f64,
    offset: f64,
}

fn positive(v: &Value) -> Option<f64> {
    v.as_f64().filter(|&x| x > 0.)
}

fn rough_tool(tool: &Value, p: &Value, height: f64) -> Option<(f64, f64)> {
    let t = tool["toolNumber"].as_f64()?;
    let [diameter, flute, ..] = ["diameter", "flute", "feed", "plunge", "rpm"]
        .iter()
        .map(|&key| positive(&tool[key]))
        .collect::<Option<Vec<_>>>()?[..]
    else {
        return None;
    };
    let reach = if tool["reach"].is_null() || tool["reach"] == "" {
        flute
    } else {
        positive(&tool["reach"])?
    };
    let narrow = positive(&tool["shankDiameter"]).is_some_and(|d| d <= diameter);
    let fits = tool["tool"] == "flat"
        && t.fract() == 0.
        && (1.0..=999.).contains(&t)
        && Some(t) != p["jointFinishNumber"].as_f64()
        && diameter <= 2000.
        && flute <= 2000.
        && reach >= flute
        && flute >= height - EPS
        && reach > height + EPS
        && (flute > height + EPS || narrow);
    fits.then_some((diameter, flute))
}

/// roughPasses. Shoulders from the edge inwards, at the exact final height.
fn rough_passes(
    frame: &Frame,
    section: &Section,
    p: &Value,
    z: f64,
    head: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Vec<Vec<Pose>>> {
    let &Section {
        height,
        top,
        offset,
    } = section;
    let (diameter, flute) = rough_tool(&p["jointRoughTool"], p, height).ok_or(ROUGH)?;
    let down = positive(&p["jointStepdown"]).filter(|&d| (0.001..=flute).contains(&d));
    let step =
        positive(&p["jointStepover"]).filter(|&s| (0.001..=diameter * 0.8 + EPS).contains(&s));
    let (down, step) = down
        .zip(step)
        .ok_or("Confira o passo vertical e o passo lateral do desbaste do macho.")?;
    let band_error = if slot(p) {
        "A faixa deve comportar a fresa reta e a cabeça inteira da fresa de acabamento."
    } else {
        concat!(
            "A faixa lateral precisa comportar a fresa reta e toda a cabeça ",
            "da fresa rabo de andorinha."
        )
    };
    let band = if p["jointRoughing"] == "limited" {
        positive(&p["jointBand"]).ok_or(band_error)?
    } else {
        f64::INFINITY
    };
    let radius = diameter / 2.;
    let lip = top / 2.;
    // The finish removes this skin and the slope. A smooth neck cannot.
    let skin = if slot(p) && p["neckCutting"] != true {
        0.
    } else {
        SKIN
    };
    let inner = lip + skin + radius;
    let mut strips = Vec::new();
    for distance in frame.sides {
        let width = distance - lip;
        if band >= width - EPS {
            let count = ((width - skin) / step).ceil();
            strips.push((count, (width - skin) / count));
            continue;
        }
        // The far corner of the finish cutter must fit in the band too.
        if lip + band < offset + head + SKIN || band < diameter + 2. * SKIN {
            return Err(band_error.into());
        }
        let span = (band - diameter - 2. * SKIN).max(0.);
        let intervals = (span / step).ceil();
        let spacing = if intervals > 0. { span / intervals } else { 0. };
        strips.push((intervals + 1., spacing));
    }
    // Multiples of a micrometre from the final height, within the step.
    let layer = (down * 1000. + 1e-9).floor() / 1000.;
    let layers = ((height - 1e-9) / layer).ceil();
    let wide = strips.iter().map(|s| s.0).sum::<f64>();
    if layers * wide > MAX_ROWS {
        return Err("Desbaste do macho muito extenso. Aumente os passos ou reduza a faixa.".into());
    }
    let mut rows: Vec<Vec<Pose>> = Vec::new();
    for k in 1..=layers as usize {
        check(cancelled)?;
        let level = if k == layers as usize {
            z
        } else {
            z + ((height - k as f64 * layer) * 1000. - 1e-8).ceil() / 1000.
        };
        for (i, &(count, spacing)) in strips.iter().enumerate() {
            for j in (0..count as usize).rev() {
                let distance = inner + spacing * j as f64;
                rows.push(frame.pass(i == 1, distance, radius, level, rows.len() % 2 == 1));
            }
        }
    }
    Ok(rows)
}

/// planDovetailMale. The heights and the tool were checked by the caller.
pub(super) fn generate(
    input: &Value,
    job: &Job,
    channels: &[Channel],
    z: f64,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let p = &input["p"];
    let size: Pose = finite(&input["model"]["size"], INVALID)?;
    if !matches!(
        p["jointRoughing"].as_str(),
        Some("none" | "full" | "limited")
    ) {
        return Err("Escolha desbaste completo, limitado ou nenhum para o macho.".into());
    }
    let frame = Frame::new(channels, lateral::bounds(p, size)?)?;
    let height = num(&p["top"])? - z;
    let clear = p
        .get("jointClearance")
        .map_or(0., |v| v.as_f64().unwrap_or(f64::NAN));
    let r = num(&p["diameter"])? / 2.;
    let flute = num(&p["flute"])?;
    let mouth = if slot(p) {
        num(&p[if p["neckCutting"] == true {
            "neckDiameter"
        } else {
            "slotWidth"
        }])? / 2.
    } else {
        let end = top_radius(p)?;
        if height >= flute {
            end
        } else {
            r + (end - r) * height / flute
        }
    };
    let top = 2. * (r - clear);
    let root = 2. * (mouth - clear);
    let offset = top / 2. + mouth;
    if !clear.is_finite() || clear < 0. || root < 2. * SKIN {
        return Err("Confira a folga por lado e a altura do macho. O pé do encaixe precisa ter largura positiva.".into());
    }
    if z <= stock_base(p, size) + 0.001 || frame.sides.iter().any(|&d| d <= top / 2. + SKIN) {
        return Err(
            "O macho precisa caber no bloco e deixar material na base e nos dois lados.".into(),
        );
    }
    let mut section =
        json!({"height":height,"topWidth":top,"rootWidth":root,"clearance":clear,"offset":offset});
    let mut rows = Vec::new();
    let mut layer = |h: f64| {
        rows.push(frame.pass(false, offset, r, h, false));
        rows.push(frame.pass(true, offset, r, h, true));
    };
    if slot(p) {
        // The head cuts under the cap. Overlapping levels leave no rib.
        let first = 2. * flute;
        let step = (flute * 1000. - 2.).floor() / 1000.;
        if step <= 0.
            || height < first - EPS
            || ((height - first) / step).ceil() > MAX_ROWS / 2. - 1.
        {
            return Err("O macho em T precisa de profundidade de pelo menos duas vezes a espessura da cabeça.".into());
        }
        section["capHeight"] = json!(flute);
        let mut i = 0_f64;
        while first + i * step < height - EPS {
            check(cancelled)?;
            layer(num(&p["top"])? - first - i * step);
            i += 1.;
        }
    }
    layer(z);
    let trace = json!({"channels":channels,"section":section});
    if p["jointRoughing"] == "none" {
        let (rows, found) = lateral_leads::apply(p, channels, rows)?;
        let mut result = json!({"paths":rows,"dovetailTrace":trace,"pathControl":"exact"});
        lateral_leads::record(&mut result, found);
        return Ok(result);
    }
    let measures = Section {
        height,
        top,
        offset,
    };
    let rough = rough_passes(&frame, &measures, p, z, r, cancelled)?;
    let (rows, found) = lateral_leads::apply(p, channels, rows)?;
    program(input, job, [rough, rows], trace, found)
}

/// jointRoughParameters. Only the fields of the tool come from the library.
fn rough_parameters(p: &Value) -> Plan<Value> {
    let tool = &p["jointRoughTool"];
    let mut rough = p.as_object().ok_or(INVALID)?.clone();
    rough.retain(|key, _| {
        !key.starts_with("joint")
            && !key.starts_with("slot")
            && !matches!(
                key.as_str(),
                "leads"
                    | "flatDrillAuthorized"
                    | "verticalProfileAuthorized"
                    | "neckCutting"
                    | "keyholePlunge"
                    | "neckDiameter"
                    | "neckLength"
                    | "dovetailAngle"
            )
    });
    let mut rough = Value::Object(rough);
    rough["tool"] = json!("flat");
    rough["depth"] = p["jointStepdown"].clone();
    rough["step"] = p["jointStepover"].clone();
    rough["pathControl"] = json!("exact");
    for key in [
        "diameter",
        "flute",
        "flutes",
        "shankDiameter",
        "reach",
        "rpm",
        "feed",
        "plunge",
        "toolNumber",
        "name",
        "id",
    ] {
        if !tool[key].is_null() {
            rough[key] = tool[key].clone();
        } else if let Some(fields) = rough.as_object_mut() {
            fields.shift_remove(key);
        }
    }
    if rough["flutes"].is_null() {
        rough["flutes"] = json!(2);
    }
    Ok(rough)
}

/// generateJoint and createProgram. Two cutters, never the finish alone.
fn program(
    input: &Value,
    job: &Job,
    rows: [Vec<Vec<Pose>>; 2],
    trace: Value,
    found: Option<[Value; 2]>,
) -> Plan<Value> {
    let (model, p) = (&input["model"], &input["p"]);
    let rough = rough_parameters(p)?;
    let cutter = validate::family(model, &rough)?;
    validate::common(model, &rough, cutter)?;
    let number = &p["jointFinishNumber"];
    if !number
        .as_f64()
        .is_some_and(|n| n.fract() == 0. && (1.0..=999.).contains(&n))
    {
        return Err("Número da ferramenta deve ser inteiro de 1 a 999.".into());
    }
    let mut limits = job.limits.clone();
    from_stock(&mut limits, p);
    let orientation = if model["orientation"].is_null() {
        json!([0, 0, 0])
    } else {
        model["orientation"].clone()
    };
    let mut finish = p.clone();
    finish["pathControl"] = json!("exact");
    // A project never carries the permission to plunge.
    if let Some(fields) = finish.as_object_mut() {
        fields.shift_remove("flatDrillAuthorized");
        fields.shift_remove("verticalProfileAuthorized");
    }
    if finish["flutes"].is_null() {
        finish["flutes"] = json!(2);
    }
    let stage = |index: usize, t: &Value, p: Value, paths: &[Vec<Pose>]| {
        json!({"toolNumber":t,"name":"Gravação em Linha","index":index,"result":{
            "origin":super::super::origin_json(&job.origin),"limits":limits,
            "modelSize":model["size"],"orientation":orientation,"paths":paths,"p":p,
            "jointStage":(["rough","finish"][index])}})
    };
    let mut operations = [
        stage(0, &p["jointRoughTool"]["toolNumber"], rough, &rows[0]),
        stage(1, number, finish, &rows[1]),
    ];
    operations[1]["result"]["dovetailTrace"] = trace;
    let marks = found.as_ref().map(|[marks, _]| marks.clone());
    lateral_leads::record(&mut operations[1]["result"], found);
    let mut result = json!({"paths":rows.concat(),"operations":operations,"toolChanges":1,
        "jointProgram":true,"pathControl":"exact"});
    if let Some(marks) = marks {
        result["leadMarkers"] = marks;
    }
    Ok(result)
}
