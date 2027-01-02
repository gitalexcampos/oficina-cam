//! form-profile.js::formMillProfile, the analytic meridian of a form mill.
//! Heights start at the bottom of the cutting edge. A lower bearing changes
//! the physical tip, never the stored drawing. The display rings, the convex
//! contact of 3D finishing and the chamfer flank belong to later stages.
use super::holes::tan;
use super::indexed::{atan, atan2};
use super::indexed_hypot as hypot;
use serde_json::Value;
use std::f64::consts::FRAC_PI_2;

const POINTS: &str = "Defina de 2 a 256 pontos, da ponta em Z0 até o fim do corte útil.";
const SHAPE: &str = "O perfil deve subir sem reentrâncias, cruzamentos ou pontos repetidos.";
const ARC: &str = "Arco inválido. Reduza a curvatura para manter o raio e a altura crescentes.";
const REFERENCE: &str = "Escolha um ponto de compensação na aresta de corte.";
const BEARING: &str =
    "Confira o diâmetro e a altura do rolamento e sua posição acima ou abaixo do corte.";
const AXIS: &str = "O arco não pode voltar em Z nem cruzar o eixo da fresa.";

type Checked<T> = Result<T, String>;

/// A station of the meridian, in radius and height.
#[derive(Clone, Copy, PartialEq)]
struct Vertex {
    r: f64,
    z: f64,
    bulge: f64,
}

#[derive(Clone, Copy)]
enum Key {
    Radius,
    Height,
}

impl Vertex {
    fn at(&self, key: Key) -> f64 {
        match key {
            Key::Radius => self.r,
            Key::Height => self.z,
        }
    }
    fn across(&self, key: Key) -> f64 {
        match key {
            Key::Radius => self.z,
            Key::Height => self.r,
        }
    }
}

/// One line, or one arc on which both coordinates are monotone.
struct Edge {
    a: Vertex,
    b: Vertex,
    center: Option<Vertex>,
}

// Math.sign, which keeps zero.
fn sign(v: f64) -> f64 {
    if v == 0. {
        v
    } else {
        v.signum()
    }
}

// An odd function of fdlibm from its branch for positive numbers.
fn odd(f: fn(f64) -> f64, v: f64) -> f64 {
    if v == 0. {
        v
    } else {
        f(v.abs()).copysign(v)
    }
}

fn edges(a: Vertex, b: Vertex, allow: bool, out: &mut Vec<Edge>) -> Checked<()> {
    let (dr, dz) = (b.r - a.r, b.z - a.z);
    if !allow && dr < 0. {
        return Err(SHAPE.into());
    }
    if dz < 0. || b.r == 0. || hypot(dr, dz) < 1e-7 {
        return Err(if allow {
            "As alturas devem subir da ponta para a haste, sem pontos repetidos."
        } else {
            SHAPE
        }
        .into());
    }
    if a.bulge == 0. {
        out.push(Edge { a, b, center: None });
        return Ok(());
    }
    // Even a rising chord can conceal a Z reversal, an axial crossing, or a
    // radial extremum. Both tangent directions must have non-negative Z.
    let g = a.bulge;
    let sweep = 4. * odd(atan, g);
    let half = sweep.abs() / 2.;
    let angle = atan2(dz, dr);
    if !allow && (dr == 0. || dz == 0. || half > angle.min(FRAC_PI_2 - angle) + 1e-12) {
        return Err(ARC.into());
    }
    if dz == 0. || half > angle.min(std::f64::consts::PI - angle) + 1e-12 {
        return Err(AXIS.into());
    }
    let k = (1. / g - g) / 4.;
    let center = Vertex {
        r: (a.r + b.r) / 2. - dz * k,
        z: (a.z + b.z) / 2. + dr * k,
        bulge: 0.,
    };
    let radius = hypot(a.r - center.r, a.z - center.z);
    if !(radius > 0. && radius <= 1e8) {
        return Err(if allow { AXIS } else { ARC }.into());
    }
    let center = Some(center);
    // Split only what is evaluated, at the widest or narrowest station.
    if allow && (angle - FRAC_PI_2).abs() < half - 1e-12 {
        let first = FRAC_PI_2 - angle + sweep / 2.;
        let c = center.unwrap_or(a);
        let peak = Vertex {
            r: c.r + sign(g) * radius,
            z: c.z,
            bulge: odd(tan, (sweep - first) / 4.),
        };
        if !(peak.r > 0. && peak.r <= 1000. && peak.z > a.z && peak.z < b.z) {
            return Err(AXIS.into());
        }
        out.push(Edge { a, b: peak, center });
        out.push(Edge { a: peak, b, center });
        return Ok(());
    }
    out.push(Edge { a, b, center });
    Ok(())
}

impl Edge {
    /// Relative to the endpoint closest to the centre on the output axis.
    /// This keeps shallow arcs and tangent ends.
    fn coordinate(&self, key: Key, value: f64) -> f64 {
        let (a, b) = (&self.a, &self.b);
        let (start, end) = if a.at(key) <= b.at(key) {
            (a, b)
        } else {
            (b, a)
        };
        if value <= start.at(key) {
            return start.across(key);
        }
        if value >= end.at(key) {
            return end.across(key);
        }
        let Some(center) = &self.center else {
            return a.across(key)
                + (b.across(key) - a.across(key))
                    * ((value - a.at(key)) / (b.at(key) - a.at(key)));
        };
        let turn = match key {
            Key::Radius => -sign(b.r - a.r),
            Key::Height => 1.,
        };
        let side = turn * sign(a.bulge);
        let gap = |p: &Vertex| (p.across(key) - center.across(key)).abs();
        let p = if gap(a) <= gap(b) { a } else { b };
        let base = gap(p);
        let delta = value - p.at(key);
        let n = (delta * (2. * (center.at(key) - p.at(key)) - delta)).max(0.);
        if n == 0. {
            p.across(key)
        } else {
            p.across(key) + side * n / ((base * base + n).sqrt() + base)
        }
    }

    fn holds(&self, r: f64, z: f64) -> bool {
        let (a, b) = (&self.a, &self.b);
        if r < a.r.min(b.r) || r > a.r.max(b.r) || z < a.z || z > b.z {
            return false;
        }
        b.r != a.r && (self.coordinate(Key::Radius, r) - z).abs() <= 1e-7
            || b.z > a.z && (self.coordinate(Key::Height, z) - r).abs() <= 1e-7
    }
}

#[derive(Clone, Copy)]
pub(super) struct Part {
    pub diameter: f64,
    pub height: f64,
}

pub(super) struct Bearing {
    pub part: Part,
    pub lower: bool,
}

pub(super) struct FormProfile {
    edges: Vec<Edge>,
    undercut: bool,
    pub radius: f64,
    pub height: f64,
    pub flat: f64,
    /// It can only enter from the side: an undercut, a neck or a bearing.
    pub lateral: bool,
    pub cut_low: f64,
    pub cut_high: f64,
    pub assembly_height: f64,
    pub assembly_radius: f64,
    pub neck: Option<Part>,
    pub bearing: Option<Bearing>,
    pub reference_radius: f64,
    pub reference_height: f64,
}

fn positive(v: &Value) -> Option<f64> {
    v.as_f64().filter(|&n| n > 0. && n <= 2000.)
}

fn vertices(rows: &[Value], allow: bool) -> Checked<Vec<Vertex>> {
    let mut out = Vec::new();
    for (i, p) in rows.iter().enumerate() {
        let read = |key: &str, max: f64| {
            p[key]
                .as_f64()
                .filter(|v| (0.0..=max).contains(v))
                .ok_or(POINTS)
        };
        let (r, z) = (read("r", 1000.)?, read("z", 2000.)?);
        if i == 0 && z != 0. {
            return Err(POINTS.into());
        }
        let bulge = match p.get("bulge") {
            None => 0.,
            Some(v) => v
                .as_f64()
                .filter(|&g| g == 0. || i + 1 < rows.len())
                .ok_or(if allow { AXIS } else { ARC })?,
        };
        out.push(Vertex { r, z, bulge });
    }
    Ok(out)
}

impl FormProfile {
    pub(super) fn new(input: &Value) -> Checked<Self> {
        let rows = input["points"]
            .as_array()
            .filter(|a| (2..=256).contains(&a.len()))
            .ok_or(POINTS)?;
        let allow = match input.get("allowUndercut") {
            None => false,
            Some(v) => v.as_bool().ok_or(SHAPE)?,
        };
        let points = vertices(rows, allow)?;
        let height = points[points.len() - 1].z;
        if height <= 0. {
            return Err(POINTS.into());
        }
        let mut rows = Vec::new();
        for (i, pair) in points.windows(2).enumerate() {
            let (a, p) = (pair[0], pair[1]);
            // The bottom face already extends from the axis to the first
            // vertex. Going back along it would leave a rim of no thickness.
            let back = a.z == p.z
                && (a.z == 0. && p.r < a.r
                    || i > 0
                        && a.z == points[i - 1].z
                        && (a.r - points[i - 1].r) * (p.r - a.r) < 0.);
            if back {
                return Err("Não inverta o sentido de um degrau na mesma altura.".into());
            }
            edges(a, p, allow, &mut rows)?;
        }
        let radius = rows.iter().fold(0_f64, |r, e| r.max(e.a.r).max(e.b.r));
        let mut form = Self {
            undercut: rows.iter().any(|e| e.a.r > e.b.r),
            edges: rows,
            radius,
            height,
            flat: 0.,
            lateral: false,
            cut_low: 0.,
            cut_high: height,
            assembly_height: height,
            assembly_radius: radius,
            neck: None,
            bearing: None,
            reference_radius: 0.,
            reference_height: 0.,
        };
        form.flat = form.radius_at_height(0.);
        form.mount(input)?;
        form.refer(input)?;
        Ok(form)
    }

    fn mount(&mut self, input: &Value) -> Checked<()> {
        if let Some(n) = input.get("neck") {
            let size = positive(&n["diameter"])
                .filter(|&d| d <= self.radius * 2. + 1e-9)
                .zip(positive(&n["height"]))
                .ok_or("O pescoço deve ter altura positiva e diâmetro de até o diâmetro máximo de corte.")?;
            self.neck = Some(Part {
                diameter: size.0,
                height: size.1,
            });
        }
        if let Some(b) = input.get("bearing") {
            let size = positive(&b["diameter"])
                .zip(positive(&b["height"]))
                .ok_or(BEARING)?;
            let lower = match b["position"].as_str() {
                Some("lower") if self.flat > 0. => true,
                Some("upper") => false,
                _ => return Err(BEARING.into()),
            };
            self.bearing = Some(Bearing {
                part: Part {
                    diameter: size.0,
                    height: size.1,
                },
                lower,
            });
        }
        let guide = |lower: bool| {
            self.bearing
                .as_ref()
                .filter(|b| b.lower == lower)
                .map_or(0., |b| b.part.height)
        };
        self.cut_low = guide(true);
        self.cut_high = self.cut_low + self.height;
        self.assembly_height =
            self.cut_high + guide(false) + self.neck.as_ref().map_or(0., |n| n.height);
        if self.assembly_height > 2000. {
            return Err("O comprimento livre deve cobrir o corte, o pescoço e o rolamento.".into());
        }
        let wide = |part: Option<&Part>| part.map_or(0., |p| p.diameter) / 2.;
        self.assembly_radius = self
            .radius
            .max(wide(self.bearing.as_ref().map(|b| &b.part)))
            .max(wide(self.neck.as_ref()));
        self.lateral = self.undercut || self.neck.is_some() || self.bearing.is_some();
        Ok(())
    }

    fn refer(&mut self, input: &Value) -> Checked<()> {
        let (r, z) = match input["reference"].as_str() {
            Some("center") => (0., 0.),
            Some("tip") => (self.flat, 0.),
            Some("max") => (self.radius, self.offset(self.radius)),
            Some("bearing") => {
                let b = self.bearing.as_ref().ok_or(BEARING)?;
                (b.part.diameter / 2., if b.lower { 0. } else { self.height })
            }
            Some("point") => {
                let point = input["point"]["r"]
                    .as_f64()
                    .zip(input["point"]["z"].as_f64())
                    .filter(|&(r, z)| r >= 0. && z >= 0.)
                    .ok_or(REFERENCE)?;
                let (r, z) = point;
                if !(z == 0. && r <= self.flat) && !self.edges.iter().any(|e| e.holds(r, z)) {
                    return Err(REFERENCE.into());
                }
                point
            }
            _ => return Err(REFERENCE.into()),
        };
        self.reference_radius = r;
        self.reference_height = z;
        Ok(())
    }

    /// The widest station between two heights, both radii of a step included.
    pub(super) fn max_radius_between(&self, low: f64, high: f64) -> f64 {
        if low > high || high < 0. || low > self.height {
            return 0.;
        }
        let mut current = 0_f64;
        for edge in &self.edges {
            let (a, b) = (&edge.a, &edge.b);
            if b.z < low {
                continue;
            }
            if a.z > high {
                break;
            }
            if a.z == b.z {
                current = current.max(a.r).max(b.r);
            } else {
                let at = if b.r >= a.r {
                    high.min(b.z)
                } else {
                    low.max(a.z)
                };
                current = current.max(edge.coordinate(Key::Height, at));
            }
        }
        current
    }

    fn lookup(&self, key: Key, value: f64) -> f64 {
        let (mut lo, mut hi) = (0, self.edges.len() - 1);
        while lo < hi {
            let mid = (lo + hi) / 2;
            let end = self.edges[mid].b.at(key);
            if value > end || matches!(key, Key::Height) && value == end {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        self.edges[lo].coordinate(key, value)
    }

    pub(super) fn radius_at_height(&self, z: f64) -> f64 {
        let h = self.height.min(z).max(0.);
        if self.undercut || h == self.height {
            self.max_radius_between(h, h)
        } else {
            self.lookup(Key::Height, h)
        }
    }

    /// Lowest metal at a radius. It never gives permission to rise.
    fn offset(&self, d: f64) -> f64 {
        if d <= self.flat {
            return 0.;
        }
        let d = d.min(self.radius);
        if !self.undercut {
            return self.lookup(Key::Radius, d);
        }
        self.edges
            .iter()
            .find(|e| d <= e.a.r || d <= e.b.r)
            .map_or(f64::INFINITY, |e| {
                if d > e.a.r {
                    e.coordinate(Key::Radius, d)
                } else {
                    e.a.z
                }
            })
    }
}
