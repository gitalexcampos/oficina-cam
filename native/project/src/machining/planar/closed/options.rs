//! validateProfile2D for a closed contour, and the plan of its passes.
use super::*;

const DIRECTION: &str = "Confira a direção de corte do Contorno 2D.";
const ROUNDOVER: &str =
    "O arredondamento não cabe nesta região. Confira as medidas da fresa e do contorno.";
const FORM: &str =
    "O perfil personalizado não cabe nesta região. Confira as medidas da fresa e do contorno.";

/// Mills that may go down in a steep ramp.
fn steep(p: &Value) -> bool {
    matches!(p["tool"].as_str(), Some("flat" | "bull" | "tapered-flat"))
}

fn directed(p: &Value) -> bool {
    matches!(
        p["profileDirection"].as_str(),
        Some("climb" | "conventional")
    )
}

/// A value that JavaScript replaces only when the field is absent.
fn absent(p: &Value, key: &str, default: f64) -> f64 {
    p.get(key)
        .map_or(default, |v| v.as_f64().unwrap_or(f64::NAN))
}

fn whole(x: f64, max: f64) -> bool {
    x.fract() == 0. && (1.0..=max).contains(&x)
}

fn continuous(p: &Value) -> Plan<()> {
    if !steep(p) {
        return Err(
            "A rampa contínua exige um contorno fechado e uma fresa compatível com descida axial."
                .into(),
        );
    }
    if !(0.001..=10000.).contains(&absent(p, "profileRampStep", 0.5)) {
        return Err("Informe a descida máxima por volta entre 0,001 mm e 10000 mm.".into());
    }
    let feed = absent(p, "profileRampFeed", num(&p["plunge"])?);
    if !(feed > 0. && feed <= 1e6) {
        return Err("Informe um avanço de rampa positivo de até 1000000 mm/min.".into());
    }
    if !whole(absent(p, "profileFinishTurns", 1.), 10.) {
        return Err("Informe de 1 a 10 voltas inteiras de acabamento.".into());
    }
    Ok(())
}

pub(super) fn validate(p: &Value, job: &Job) -> Plan<()> {
    let limits = &job.limits;
    let listed = ["auto", "climb", "conventional"];
    let known = |v: &Value| v.as_str().is_some_and(|v| listed.contains(&v));
    if p.get("profileDirection").is_some_and(|v| !known(v))
        || p.get("profileDirection").is_some() && !steep(p)
        || directed(p) && p["leads"]["reverse"] == true
    {
        return Err(DIRECTION.into());
    }
    let mode = &p["profilePassMode"];
    let vertical = mode == "vertical";
    if mode == "continuous" {
        continuous(p)?;
    }
    if let Some(cutter) = &job.cutter {
        lines::validate_edge(p, limits, cutter)?;
    }
    if !steep(p) && !matches!(p["tool"].as_str(), Some("roundover" | "form")) {
        return Err("Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.".into());
    }
    let areas = [
        "silhouette",
        "faces",
        "cavity",
        "cad-profile",
        "dxf-profile",
    ];
    let area = &p["areaMode"];
    if !area.is_null() && !area.as_str().is_some_and(|area| areas.contains(&area)) {
        return Err("Selecione um contorno fechado no Contorno 2D.".into());
    }
    if area == "cad-profile" && outline::cad_profiles(p).is_empty() {
        return Err(
            "Em Geometria, selecione uma face e escolha o perfil CAD na lista ou na linha azul."
                .into(),
        );
    }
    let offset = p.get("profileOffsetEnabled");
    if offset.is_some_and(|v| !v.is_boolean()) {
        return Err("Ativação do offset inválida.".into());
    }
    let distance = p["profileOffset"].as_f64();
    if p["profileOffsetEnabled"] == true && !distance.is_some_and(|x| x > 0. && x <= 2000.) {
        return Err(outline::OFFSET.into());
    }
    let side = &p["silhouetteSide"];
    if !side.is_null() && side != "outside" && side != "inside" {
        return Err("Lado da silhueta inválido. Escolha Dentro ou Fora.".into());
    }
    let modes = ["single", "multiple", "continuous"];
    if !vertical && !mode.is_null() && !mode.as_str().is_some_and(|v| modes.contains(&v)) {
        return Err("Escolha passagem única, múltiplas passagens ou rampa contínua.".into());
    }
    within(
        value(p, "profileWidth", 0.),
        "Largura adicional",
        0.,
        10000.,
    )?;
    if !vertical {
        // contourAngleLimit.
        let most = match mode.as_str() {
            Some("continuous") if steep(p) => 45.,
            Some("multiple") if steep(p) => 89.9,
            _ => 10.,
        };
        within(
            value(p, "profileRampAngle", 2.),
            "Ângulo da rampa",
            0.1,
            most,
        )?;
    }
    tabs::validate(p)?;
    depth(p, limits)
}

fn depth(p: &Value, limits: &Value) -> Plan<()> {
    let (stock, bottom) = (num(&limits["stockTop"])?, num(&limits["bottom"])?);
    let thickness = stock - bottom;
    let mode = &p["profilePassMode"];
    let vertical = mode == "vertical";
    let axial = if vertical || mode.is_null() || mode == "multiple" {
        num(&p["depth"])?.min(thickness)
    } else {
        thickness
    };
    let flute = num(&p["flute"])?;
    if vertical {
        let diameter = num(&p["diameter"])?;
        let margin = |key| {
            if value(p, key, 0.) > diameter {
                0.001
            } else {
                0.
            }
        };
        let reach = p["reach"].as_f64().unwrap_or(flute) - margin("holderDiameter");
        let most = (flute - margin("shankDiameter")).min(reach);
        if limits["assumesClearedAbove"] == true
            || (stock - num(&p["top"])?).abs() > 1e-9
            || thickness > most + 1e-9
        {
            return Err(DEPTH.into());
        }
    }
    if axial > flute + 1e-9 {
        return Err("A profundidade da passagem supera o Corte útil da fresa. Use múltiplas passagens com descida menor ou uma ferramenta adequada.".into());
    }
    let base = value(limits, "spoilboardTop", bottom);
    if p["profileTabs"] == true && value(p, "profileTabHeight", 1.) >= stock - base - 1e-8 {
        return Err("A altura da guia deve ser menor que a espessura entre o topo de usinagem e o limite inferior.".into());
    }
    Ok(())
}

pub(super) struct Options<'a> {
    pub inside: bool,
    /// A plain silhouette, which the mesh itself compensates.
    pub legacy: bool,
    pub vertical: bool,
    pub continuous: bool,
    /// The ramp may end anywhere along the contour.
    pub partial: bool,
    /// The cutter copies its own profile on the edge.
    pub shaped: bool,
    form: bool,
    /// A helix may replace the sampled ramp of a circle.
    pub helix: bool,
    pub spindle: Option<&'a str>,
    /// The direction that the choice of the operator asks for.
    pub clockwise: Option<bool>,
    pub angle: f64,
    pub slope: f64,
    pub ramp_step: f64,
    pub ramp_feed: f64,
    pub finish: usize,
    /// Widest radius at the bottom of the cut.
    pub radius: f64,
    pub allowance: f64,
    pub width: f64,
    pub tolerance: f64,
    pub sample_step: f64,
    pub entry_top: f64,
    pub levels: Vec<f64>,
    pub offsets: Vec<f64>,
}

impl<'a> Options<'a> {
    pub(super) fn new(input: &'a Value, job: &Job) -> Plan<Self> {
        let p = &input["p"];
        let inside = p["silhouetteSide"] == "inside";
        let mode = &p["profilePassMode"];
        let (vertical, continuous) = (mode == "vertical", mode == "continuous");
        let mut spindle = None;
        if directed(p) {
            spindle = Some(match input["job"].get("profileSpindle") {
                None => "cw",
                Some(v) => v
                    .as_str()
                    .filter(|v| matches!(*v, "cw" | "ccw"))
                    .ok_or(DIRECTION)?,
            });
        }
        let climb = p["profileDirection"] == "climb";
        let shaped = matches!(p["tool"].as_str(), Some("roundover" | "form"));
        let silhouette = p["areaMode"].is_null() || p["areaMode"] == "silhouette";
        let angle = value(p, "profileRampAngle", 2.);
        let plunge = num(&p["plunge"])?;
        let bottom = num(&job.limits["bottom"])?;
        let radius = cutter::planar_radius(p, job.cutter.as_ref(), Some(bottom));
        let finest = if shaped {
            num(&p["diameter"])? / 8.
        } else {
            radius / 4.
        };
        let tab = if p["profileTabs"] == true {
            value(p, "profileTabWidth", 4.) / 8.
        } else {
            f64::INFINITY
        };
        let tolerance = value(p, "meshTolerance", 0.1);
        let sample_step = 0.25_f64.min(finest).min(tab);
        if !tolerance.is_finite() || !(radius.is_finite() && sample_step > 0.) {
            return Err(UNSUPPORTED.into());
        }
        let stock = num(&job.limits["stockTop"])?;
        Ok(Self {
            inside,
            legacy: !shaped && silhouette && p["profileOffsetEnabled"] != true,
            vertical,
            continuous,
            partial: mode == "multiple" && angle > 10.,
            shaped,
            form: p["tool"] == "form",
            helix: continuous && p.get("profileDirection").is_some() && p["profileTabs"] != true,
            clockwise: spindle.map(|spindle| (climb != inside) == (spindle == "cw")),
            spindle,
            angle,
            slope: if vertical {
                0.
            } else {
                slope_for_angle(2. * angle)
            },
            ramp_step: value(p, "profileRampStep", 0.5),
            ramp_feed: if continuous {
                value(p, "profileRampFeed", plunge)
            } else {
                plunge
            },
            finish: if continuous {
                value(p, "profileFinishTurns", 1.) as usize
            } else {
                1
            },
            radius,
            allowance: num(&p["allowance"])?,
            width: value(p, "profileWidth", 0.),
            tolerance,
            sample_step,
            entry_top: ceil_z(stock + 0.002, job.origin.position[2]),
            levels: Vec::new(),
            offsets: Vec::new(),
        })
    }

    pub(super) fn fit_error(&self) -> &'static str {
        if self.form {
            FORM
        } else {
            ROUNDOVER
        }
    }

    /// A mill that copies its profile only takes edges at the top of the stock.
    pub(super) fn check_edges(&self, p: &Value, profiles: &[Profile]) -> Plan<()> {
        let top = num(&p["top"])?;
        let away = |row: &Profile| !row.z.is_some_and(|z| (z - top).abs() <= 0.001);
        if !self.shaped || p["areaMode"] != "cad-profile" || !profiles.iter().any(away) {
            return Ok(());
        }
        Err(if self.form {
            "Selecione arestas horizontais no topo do bloco para usar o perfil personalizado."
        } else {
            "Para arredondar, selecione arestas horizontais no topo do bloco."
        }
        .into())
    }

    /// Radial offsets and levels, for `loops` contours in each pass.
    pub(super) fn measure(&mut self, p: &Value, job: &Job, loops: usize) -> Plan<()> {
        let limits = &job.limits;
        let (stock, bottom) = (num(&limits["stockTop"])?, num(&limits["bottom"])?);
        if p["tool"] == "roundover" {
            let cutter = job.cutter.as_ref().ok_or(INVALID)?;
            let moved = if p["profileOffsetEnabled"] == true {
                num(&p["profileOffset"])?
            } else {
                0.
            };
            // A shallow pass only reaches part of the concave profile.
            let most = cutter.radius_at_height(num(&p["top"])? - bottom);
            if self.radius + self.allowance + moved >= most {
                return Err(ROUNDOVER.into());
            }
        }
        let radial = if self.width > 0. {
            num(&p["step"])?
        } else {
            1.
        };
        let passes = (self.width / radial).ceil() + 1.;
        let thickness = stock - bottom;
        let oz = job.origin.position[2];
        let top_tick = ((stock - oz) * 1000. - 1e-8).ceil();
        let bottom_tick = outline::rounded((bottom - oz) * 1000.);
        let full = self.continuous || p["profilePassMode"] == "single";
        let step = if full { thickness } else { num(&p["depth"])? };
        let step_tick = (step * 1000. + 1e-8).floor();
        let count = if self.vertical {
            ((top_tick - bottom_tick) / step_tick).ceil()
        } else if full {
            1.
        } else {
            (thickness / step).ceil()
        };
        if !(passes * count * loops as f64 <= 100_000.) {
            return Err(SIZE.into());
        }
        let level = |i: usize| {
            let i = i as f64;
            if self.vertical {
                oz + bottom_tick.max(top_tick - i * step_tick) / 1000.
            } else {
                bottom.max(stock - i * step)
            }
        };
        self.levels = (1..=count.max(0.) as usize).map(level).collect();
        self.offsets = (0..passes as usize)
            .map(|i| 0_f64.max(self.width - i as f64 * radial))
            .collect();
        Ok(())
    }
}
