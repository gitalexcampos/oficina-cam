//! cutter.js: the mills of isSpecialMill, by their analytic profiles.
//! Sections for display stay out. Contact of 3D finishing, the chamfer flank
//! and the face mill and barrel profiles wait for the stages that cut with them.
use super::form_profile::FormProfile;
use super::holes::slope_for_angle;
use crate::imports::trig;
use serde_json::Value;

const SIZE: &str = "Confira o diâmetro e o corte útil reais da ferramenta.";
const MOUNT: &str = "Informe o diâmetro da haste e o comprimento livre reais da fresa.";
const TAPER: &str =
    "Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total).";
const WIDE: &str = "O diâmetro máximo de corte não pode ultrapassar 2000 mm.";

type Checked<T> = Result<T, String>;

fn number(v: &Value) -> f64 {
    v.as_f64().unwrap_or(f64::NAN)
}
fn positive(v: &Value) -> bool {
    let n = number(v);
    n > 0. && n <= 2000.
}

pub(super) fn is_special(p: &Value) -> bool {
    matches!(
        p["tool"].as_str(),
        Some("bull" | "tapered-flat" | "face-mill" | "roundover" | "barrel" | "form")
    )
}

/// validateToolReachParameters.
pub(super) fn validate_reach(p: &Value) -> Checked<()> {
    if p["reach"].is_null() || p["reach"] == "" {
        return Ok(());
    }
    if !positive(&p["reach"]) {
        return Err("Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm.".into());
    }
    if number(&p["reach"]) + 1e-9 < number(&p["flute"]) {
        return Err("O Comprimento livre não pode ser menor que o Corte útil da fresa.".into());
    }
    Ok(())
}

enum Shape {
    Bull(f64),
    Roundover(f64),
    Taper(f64),
    Form(Box<FormProfile>),
    /// Only its dimensions are checked. Nothing here may cut with it.
    Checked,
}

pub(super) struct Cutter {
    shape: Shape,
    /// Widest radius of the cutting part.
    radius: f64,
    height: f64,
    /// Radius of the flat base.
    pub flat: f64,
}

impl Cutter {
    /// validateSpecialMill followed by specialMillProfile. `None` is a mill
    /// of another family.
    pub(super) fn new(p: &Value) -> Checked<Option<Self>> {
        if !is_special(p) {
            return Ok(None);
        }
        if !positive(&p["diameter"]) || !positive(&p["flute"]) {
            return Err(SIZE.into());
        }
        validate_reach(p)?;
        let r = number(&p["diameter"]) / 2.;
        let height = number(&p["flute"]);
        let corner = number(&p["cornerRadius"]);
        let mill = |shape, radius, flat| Self {
            shape,
            radius,
            height,
            flat,
        };
        let cutter = match p["tool"].as_str() {
            Some("form") => return form(p).map(Some),
            Some("barrel") => {
                barrel(p)?;
                return Ok(Some(mill(
                    Shape::Checked,
                    r,
                    number(&p["tipDiameter"]) / 2.,
                )));
            }
            Some("bull") => {
                if !positive(&p["cornerRadius"]) || corner >= r || corner > height {
                    return Err("O raio de canto deve ser maior que zero, menor que metade do diâmetro e não superar o corte útil.".into());
                }
                mill(Shape::Bull(corner), r, r - corner)
            }
            Some("roundover") => {
                if !positive(&p["cornerRadius"]) || corner > r || corner > height {
                    return Err("O raio de arredondamento deve ser maior que zero e não superar metade do diâmetro nem o corte útil.".into());
                }
                mill(Shape::Roundover(corner), r, r - corner)
            }
            Some("tapered-flat") => {
                let angle = number(&p["taperAngle"]);
                if !(angle > 0. && angle <= 45.) {
                    return Err(TAPER.into());
                }
                let slope = slope_for_angle(2. * angle);
                mill(Shape::Taper(slope), r + height * slope, r)
            }
            _ => {
                let angle = number(&p["leadAngle"]);
                if !(45.0..=90.).contains(&angle) {
                    return Err(
                        "O ângulo de posição da pastilha deve ficar entre 45° e 90°.".into(),
                    );
                }
                if !positive(&p["bodyDiameter"]) || !positive(&p["bodyLength"]) {
                    return Err(
                        "Informe o diâmetro e o comprimento do corpo da fresa de facear.".into(),
                    );
                }
                if !positive(&p["shankDiameter"]) || !positive(&p["reach"]) {
                    return Err(MOUNT.into());
                }
                if number(&p["reach"]) + 1e-9 < height + number(&p["bodyLength"]) {
                    return Err(
                        "O comprimento livre deve cobrir as pastilhas e o corpo da fresa.".into(),
                    );
                }
                let lead = 90. - angle;
                let slope = if lead == 0. {
                    0.
                } else {
                    slope_for_angle(2. * lead)
                };
                mill(Shape::Checked, r + height * slope, r)
            }
        };
        if cutter.radius > 1000. {
            return Err(WIDE.into());
        }
        Ok(Some(cutter))
    }

    /// cutterProfile(p).radius, the widest part which cuts.
    pub(super) fn widest(&self) -> f64 {
        self.radius
    }

    pub(super) fn form(&self) -> Option<&FormProfile> {
        match &self.shape {
            Shape::Form(form) => Some(form),
            _ => None,
        }
    }

    /// A form mill which may only enter from the side.
    pub(super) fn lateral(&self) -> Option<&FormProfile> {
        self.form().filter(|form| form.lateral)
    }

    pub(super) fn radius_at_height(&self, z: f64) -> f64 {
        let (r, flat) = (self.radius, self.flat);
        match &self.shape {
            Shape::Form(form) => form.radius_at_height(z),
            Shape::Taper(slope) => flat + z.min(self.height).max(0.) * slope,
            Shape::Bull(c) | Shape::Roundover(c) if z >= *c => r,
            Shape::Bull(_) | Shape::Roundover(_) if z <= 0. => flat,
            Shape::Bull(c) => flat + (z * (2. * c - z)).sqrt(),
            Shape::Roundover(c) => flat + z * z / (c + ((c - z) * (c + z)).sqrt()),
            Shape::Checked => r,
        }
    }

    /// planarCutRadius of this mill, for a tip at `z` under the stock top.
    fn planar_radius(&self, p: &Value, z: Option<f64>) -> f64 {
        match &self.shape {
            Shape::Form(form) => form.reference_radius,
            Shape::Roundover(_) => self.flat,
            Shape::Taper(_) => match z.zip(p["top"].as_f64()) {
                // One micrometre covers the rounding of the written height.
                Some((z, top)) => self.radius_at_height((top - z).max(0.) + 0.001),
                None => self.radius,
            },
            _ => number(&p["diameter"]) / 2.,
        }
    }
}

/// planarCutRadius. Other families use half the diameter.
pub(super) fn planar_radius(p: &Value, cutter: Option<&Cutter>, z: Option<f64>) -> f64 {
    cutter.map_or_else(
        || number(&p["diameter"]) / 2.,
        |cutter| cutter.planar_radius(p, z),
    )
}

/// isMillCompatible for the mills above in the 2D operations.
pub(super) fn cuts_plan(p: &Value) -> bool {
    let operation = p["operation"].as_str();
    match p["tool"].as_str() {
        Some("bull") => matches!(operation, Some("trace" | "profile2d" | "contours2d")),
        Some("tapered-flat") => matches!(
            operation,
            Some("trace" | "profile2d" | "contours2d" | "chamfer")
        ),
        Some("roundover") => matches!(operation, Some("trace" | "profile2d")),
        Some("form") => matches!(operation, Some("trace" | "profile2d" | "chamfer")),
        _ => false,
    }
}

fn form(p: &Value) -> Checked<Cutter> {
    let form = FormProfile::new(&p["formProfile"])?;
    let (diameter, flute) = (number(&p["diameter"]), number(&p["flute"]));
    if (form.radius * 2. - diameter).abs() > 1e-9 || (form.height - flute).abs() > 1e-9 {
        return Err("O diâmetro e o corte útil devem corresponder ao perfil.".into());
    }
    if form.lateral {
        if !positive(&p["shankDiameter"]) || !positive(&p["reach"]) {
            return Err(MOUNT.into());
        }
        if number(&p["reach"]) + 1e-9 < form.assembly_height {
            return Err("O comprimento livre deve cobrir o corte, o pescoço e o rolamento.".into());
        }
    }
    Ok(Cutter {
        radius: form.radius,
        height: form.height,
        flat: form.flat,
        shape: Shape::Form(Box::new(form)),
    })
}

/// The checks of barrelProfile. Both arcs must be tangent.
fn barrel(p: &Value) -> Checked<()> {
    let r = number(&p["diameter"]) / 2.;
    let t = number(&p["tipDiameter"]) / 2.;
    let c = number(&p["cornerRadius"]);
    let side = number(&p["barrelRadius"]);
    let height = number(&p["flute"]);
    let run = r - t - c;
    let centres = side - c;
    let dx = centres - run;
    if !(t >= 0. && c > 0. && side > r && side <= 2000. && run > 0. && dx > 0.) {
        return Err("Confira o diâmetro plano da ponta e os raios de canto e lateral do barril. Os dois arcos devem ser tangentes.".into());
    }
    let peak = c + (run * (centres + dx)).sqrt();
    if !(height >= peak && height < peak + (r * (2. * side - r)).sqrt()) {
        return Err("O corte útil deve alcançar o diâmetro máximo do barril e terminar antes de o perfil fechar.".into());
    }
    Ok(())
}

/// validateTaper for the tapered ball, whose diameter is the one of the tip.
pub(super) fn validate_tapered_ball(p: &Value) -> Checked<()> {
    let angle = number(&p["taperAngle"]);
    if !(angle > 0. && angle <= 45.) {
        return Err(TAPER.into());
    }
    let (r, flute) = (number(&p["diameter"]) / 2., number(&p["flute"]));
    let (sin, cos) = trig(angle * std::f64::consts::PI / 180.);
    let join = r * (1. - sin);
    let radius = r * cos + (flute - join) * slope_for_angle(2. * angle);
    if !radius.is_finite() || flute < join || radius > 1000. {
        return Err(concat!(
            "Confira diâmetro da ponta, ângulo e corte útil da fresa cônica. ",
            "O corte útil deve alcançar o cone e o diâmetro máximo deve ser até 2000 mm."
        )
        .into());
    }
    Ok(())
}
