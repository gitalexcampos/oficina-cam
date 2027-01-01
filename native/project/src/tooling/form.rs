//! Validate just the editable meridian and mounting. No trajectory or contact solver.
use super::*;
use std::f64::consts::{FRAC_PI_2, PI};

const POINTS: &str = "Defina de 2 a 256 pontos, da ponta em Z0 até o fim do corte útil.";
const SHAPE: &str = "O perfil deve subir sem reentrâncias, cruzamentos ou pontos repetidos.";
const ARC: &str = "Arco inválido. Reduza a curvatura para manter o raio e a altura crescentes.";
const AXIS: &str = "O arco não pode voltar em Z nem cruzar o eixo da fresa.";
const REF: &str = "Escolha um ponto de compensação na aresta de corte.";
const BEARING: &str = "Confira o diâmetro e a altura do rolamento e sua posição acima ou abaixo do corte.";
const CHAMFER: &str = "O Chanfro 2D exige um flanco cônico reto, sem reentrância, pescoço ou rolamento.";
const LENGTH: &str = "O comprimento livre deve cobrir o corte, o pescoço e o rolamento.";

#[derive(Clone, Copy)]
struct Point {
    r: f64,
    z: f64,
    g: f64,
}
impl Point {
    fn read(p: &Value) -> Self {
        Self {
            r: n(&p["r"]),
            z: n(&p["z"]),
            g: p.get("bulge").map(n).unwrap_or(0.0),
        }
    }
    fn save(self) -> Value {
        let mut p = json!({"r":self.r,"z":self.z});
        if self.g != 0.0 {
            p["bulge"] = json!(self.g);
        }
        p
    }
}

fn on_edge(a: Point, b: Point, p: Point, center: Option<Point>) -> bool {
    if !(a.r.min(b.r)..=a.r.max(b.r)).contains(&p.r) || !(a.z..=b.z).contains(&p.z) {
        return false;
    }
    let compare = |x: f64, y: f64, u: f64, v: f64, s: f64, t: f64, radius: bool| {
        if u == x {
            return false;
        }
        let value = if let Some(c) = center {
            let (cx, cy, sign) = if radius {
                (c.r, c.z, -(b.r - a.r).signum() * a.g.signum())
            } else {
                (c.z, c.r, a.g.signum())
            };
            let (x, y) = if (y - cy).abs() <= (v - cy).abs() {
                (x, y)
            } else {
                (u, v)
            };
            let base = (y - cy).abs();
            let delta = s - x;
            let q = (delta * (2.0 * (cx - x) - delta)).max(0.0);
            if q == 0.0 {
                y
            } else {
                y + sign * q / ((base * base + q).sqrt() + base)
            }
        } else {
            y + (v - y) * ((s - x) / (u - x))
        };
        (value - t).abs() <= 1e-7
    };
    compare(a.r, a.z, b.r, b.z, p.r, p.z, true) || compare(a.z, a.r, b.z, b.r, p.z, p.r, false)
}

pub(super) fn normalize(tool: &Value, chamfer: bool) -> Checked<Value> {
    let input = &tool["formProfile"];
    let points = input["points"]
        .as_array()
        .filter(|p| (2..=256).contains(&p.len()))
        .ok_or(POINTS)?;
    check(input.get("allowUndercut").is_none_or(Value::is_boolean), SHAPE)?;
    let allow = input["allowUndercut"] == true;
    let arc_error = if allow { AXIS } else { ARC };
    let mut vertices = Vec::new();
    for (i, p) in points.iter().enumerate() {
        let a = Point::read(p);
        check(
            (0.0..=1000.0).contains(&a.r) && (0.0..=2000.0).contains(&a.z) && (i > 0 || a.z == 0.0),
            POINTS,
        )?;
        check(a.g.is_finite() && (a.g == 0.0 || i + 1 < points.len()), arc_error)?;
        vertices.push(a);
    }
    let height = vertices[vertices.len() - 1].z;
    check(height > 0.0, POINTS)?;
    let reference = Point::read(&input["point"]);
    let mut on = false;
    let mut radius = vertices[0].r;
    let mut flat = radius;
    let mut lateral = input.get("bearing").is_some() || input.get("neck").is_some();
    for (i, pair) in vertices.windows(2).enumerate() {
        let (a, b) = (pair[0], pair[1]);
        let (dr, dz) = (b.r - a.r, b.z - a.z);
        check(
            dz != 0.0
                || !(a.z == 0.0 && dr < 0.0
                    || i > 0 && a.z == vertices[i - 1].z && (a.r - vertices[i - 1].r) * dr < 0.0),
            "Não inverta o sentido de um degrau na mesma altura.",
        )?;
        check(allow || dr >= 0.0, SHAPE)?;
        check(
            dz >= 0.0 && b.r > 0.0 && dr.hypot(dz) >= 1e-7,
            if allow {
                "As alturas devem subir da ponta para a haste, sem pontos repetidos."
            } else {
                SHAPE
            },
        )?;
        radius = radius.max(b.r);
        if b.z == 0.0 {
            flat = flat.max(b.r);
        }
        lateral |= dr < 0.0;
        if a.g == 0.0 {
            on |= on_edge(a, b, reference, None);
            continue;
        }
        let sweep = 4.0 * a.g.atan();
        let half = sweep.abs() / 2.0;
        let angle = dz.atan2(dr);
        check(
            allow || dr != 0.0 && dz != 0.0 && half <= angle.min(FRAC_PI_2 - angle) + 1e-12,
            ARC,
        )?;
        check(dz != 0.0 && half <= angle.min(PI - angle) + 1e-12, AXIS)?;
        let k = (1.0 / a.g - a.g) / 4.0;
        let c = Point {
            r: (a.r + b.r) / 2.0 - dz * k,
            z: (a.z + b.z) / 2.0 + dr * k,
            g: 0.0,
        };
        let rad = (a.r - c.r).hypot(a.z - c.z);
        check(rad > 0.0 && rad <= 1e8, arc_error)?;
        if allow && (angle - FRAC_PI_2).abs() < half - 1e-12 {
            let peak = Point {
                r: c.r + a.g.signum() * rad,
                z: c.z,
                g: ((sweep / 2.0 - FRAC_PI_2 + angle) / 4.0).tan(),
            };
            check(peak.r > 0.0 && peak.r <= 1000.0 && peak.z > a.z && peak.z < b.z, AXIS)?;
            radius = radius.max(peak.r);
            lateral |= peak.r < a.r || peak.r > b.r;
            on |= on_edge(a, peak, reference, Some(c)) || on_edge(peak, b, reference, Some(c));
        } else {
            on |= on_edge(a, b, reference, Some(c));
        }
    }
    let mut out =
        json!({"points":vertices.iter().map(|p|p.save()).collect::<Vec<_>>(),"reference":input["reference"]});
    match text(&input["reference"]) {
        "tip" | "center" | "max" => {}
        "point" => {
            check(on || reference.z == 0.0 && (0.0..=flat).contains(&reference.r), REF)?;
            out["point"] = json!({"r":reference.r,"z":reference.z});
        }
        "bearing" => check(input.get("bearing").is_some(), BEARING)?,
        _ => return Err(REF.into()),
    }
    if allow {
        out["allowUndercut"] = json!(true);
    }
    let mut assembly = height;
    for key in ["neck", "bearing"] {
        if let Some(t) = input.get(key) {
            let valid = bounded(&t["diameter"], 2000.0) && bounded(&t["height"], 2000.0);
            if key == "neck" {
                check(
                    valid && n(&t["diameter"]) <= 2.0 * radius + 1e-9,
                    "O pescoço deve ter altura positiva e diâmetro de até o diâmetro máximo de corte.",
                )?;
            } else {
                check(
                    valid && (t["position"] == "upper" || t["position"] == "lower" && flat > 0.0),
                    BEARING,
                )?;
                out[key]["position"] = t["position"].clone();
            }
            copy(&mut out[key], t, &["diameter", "height"]);
            assembly += n(&t["height"]);
        }
    }
    check(assembly <= 2000.0, LENGTH)?;
    check(
        (n(&tool["diameter"]) - 2.0 * radius).abs() <= 1e-9 && (n(&tool["flute"]) - height).abs() <= 1e-9,
        "O diâmetro e o corte útil devem corresponder ao perfil.",
    )?;
    if lateral {
        check(
            bounded(&tool["reach"], 2000.0) && bounded(&tool["shankDiameter"], 2000.0),
            "Informe o diâmetro da haste e o comprimento livre reais da fresa.",
        )?;
        check(n(&tool["reach"]) + 1e-9 >= assembly, LENGTH)?;
    }
    if chamfer {
        check(!lateral, CHAMFER)?;
        let mut slope = 0.0;
        for edge in vertices.windows(2) {
            let (a, b) = (edge[0], edge[1]);
            check(a.g == 0.0, CHAMFER)?;
            if b.z == 0.0 || a.r == radius && b.r == radius {
                continue;
            }
            check(b.r > a.r && b.z > a.z, CHAMFER)?;
            if slope == 0.0 {
                slope = (b.r - a.r) / (b.z - a.z);
            }
            check((b.r - flat - b.z * slope).abs() <= 1e-8, CHAMFER)?;
        }
        check(slope > 0.0 && slope.is_finite(), CHAMFER)?;
    }
    Ok(out)
}
pub(super) fn lateral(t: &Value) -> bool {
    let p = &t["formProfile"];
    if p.get("bearing").is_some() || p.get("neck").is_some() {
        return true;
    }
    p["points"].as_array().unwrap().windows(2).any(|edge| {
        let a = Point::read(&edge[0]);
        let b = Point::read(&edge[1]);
        b.r < a.r || ((b.z - a.z).atan2(b.r - a.r) - FRAC_PI_2).abs() < 2.0 * a.g.atan().abs() - 1e-12
    })
}

pub(super) fn convex(t: &Value) -> bool {
    if lateral(t) || empty(&t["shankDiameter"]) || empty(&t["reach"]) {
        return false;
    }
    let mut previous = 0.0;
    for edge in t["formProfile"]["points"].as_array().unwrap().windows(2) {
        let a = Point::read(&edge[0]);
        let b = Point::read(&edge[1]);
        let half = 2.0 * a.g.atan();
        let angle = (b.z - a.z).atan2(b.r - a.r);
        if half < 0.0 || angle - half < previous - 1e-12 || angle + half > FRAC_PI_2 + 1e-12 {
            return false;
        }
        previous = (angle + half).min(FRAC_PI_2).max(previous);
    }
    true
}
