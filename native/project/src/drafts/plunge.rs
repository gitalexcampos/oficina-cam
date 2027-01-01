//! src/application/plunge-review.js. Choices are local to one setup, never
//! serialized in parameters, project copies or worker input. Call authorize
//! for the batch preflight and again with the actual inputs on each dispatch.

use serde_json::Value;
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Intent {
    FlatDrill,
    VerticalProfile,
}

/// Events from the trusted host. Map all synthetic events and unrelated
/// actions to Other. Do not expose this enum through a document or plugin API.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Selection {
    Tool,
    LibraryUse,
    OperationLibraryUse,
    PassMode,
    RampAngle(f64),
    Other,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Denied {
    Shape(Intent),
    Limit,
    Feed(Intent),
    Dimensions,
    Flutes,
    Holder(&'static str),
    HoleDiameter,
    Choice(Intent),
}

impl Intent {
    pub fn for_parameters(p: &Value) -> Option<Self> {
        match p["operation"].as_str()? {
            "drill" if p["tool"] == "flat" => Some(Self::FlatDrill),
            "profile2d" if p["profilePassMode"] == "vertical" => Some(Self::VerticalProfile),
            _ => None,
        }
    }

    /// validateFlatDrillIntent / validateVerticalProfileIntent. The separate
    /// CAM calculation remains responsible for depth, free space and collisions.
    fn validate(self, p: &Value) -> Result<(), Denied> {
        let any = |keys: &[&str]| keys.iter().any(|&k| !p[k].is_null());
        let incompatible = p["tool"] != "flat"
            || p.get("rotaryAngle").is_some()
            || enabled(&p["rotaryFinish"])
            || enabled(&p["cylinderTrace"])
            || p.get("assemblyIds").is_some()
            || !p["formProfile"].is_null()
            || [
                "cornerRadius",
                "barrelRadius",
                "vAngle",
                "dovetailAngle",
                "leadAngle",
            ]
            .iter()
            .any(|&key| !p[key].is_null() && p[key].as_f64().is_none_or(|value| value > 0.));
        let drill = self == Self::FlatDrill;
        let invalid = if drill {
            !matches!(p["drillCycle"].as_str(), Some("simple" | "peck"))
                || p.get("drillKind").is_some_and(|k| k != "twist")
                || p.get("drillAngle")
                    .is_some_and(|v| v.as_f64() != Some(180.))
                || any(&["drillTipDiameter", "drillPilotLength", "drillPilotAngle"])
        } else {
            !matches!(
                p["areaMode"].as_str(),
                Some("silhouette" | "faces" | "cavity" | "cad-profile" | "dxf-profile")
            ) || p.get("profileLines").is_some()
                || enabled(&p["leads"]) && p["leads"]["enabled"] != false
                || !p["profileWidth"].is_null() && p["profileWidth"].as_f64() != Some(0.)
                || any(&["profileRampStep", "profileRampFeed", "profileFinishTurns"])
        };
        if incompatible || invalid {
            return Err(Denied::Shape(self));
        }
        let bottom = p["limitBottomRef"].as_str();
        let known = matches!(
            bottom,
            Some("stock-top" | "model-top" | "model-bottom" | "custom")
        ) || !drill
            && (bottom == Some("spoilboard")
                || bottom == Some("stock-bottom") && p["areaMode"] == "dxf-profile");
        if !known
            || (matches!(bottom, Some("custom" | "spoilboard"))
                || p.get("limitBottomOffset").is_some())
                && !p["limitBottomOffset"].is_number()
        {
            return Err(Denied::Limit);
        }
        let valid = |field: &str, max: f64| {
            p[field]
                .as_f64()
                .is_some_and(|v| (0.001..=max).contains(&v))
        };
        if !valid("plunge", 1e6)
            || drill && p["plunge"].as_f64() != p["feed"].as_f64()
            || !drill && (!valid("feed", 1e6) || !valid("depth", 1e6))
        {
            return Err(Denied::Feed(self));
        }
        if !valid("diameter", 2000.) || !valid("flute", 2000.) {
            return Err(Denied::Dimensions);
        }
        if drill
            && p.get("flutes").is_some()
            && !p["flutes"]
                .as_f64()
                .is_some_and(|v| v.fract() == 0. && (1.0..=12.0).contains(&v))
        {
            return Err(Denied::Flutes);
        }
        for key in ["shankDiameter", "holderDiameter", "holderLength"] {
            if !p[key].is_null() && !p[key].as_f64().is_some_and(|v| v > 0. && v <= 2000.) {
                return Err(Denied::Holder(key));
            }
        }
        if drill {
            let radius = p["diameter"].as_f64().ok_or(Denied::Dimensions)? / 2.;
            for hole in p["drillHoles"].as_array().into_iter().flatten() {
                if hole["kind"] == "manual" && hole.get("radius").is_none() {
                    continue;
                }
                if !hole["radius"]
                    .as_f64()
                    .is_some_and(|r| r > 0. && (r - radius).abs() <= 1e-5)
                {
                    return Err(Denied::HoleDiameter);
                }
            }
        }
        Ok(())
    }
}

fn enabled(v: &Value) -> bool {
    !v.is_null() && v != false && v != "" && v.as_f64() != Some(0.)
}

/// Cutter identity is compared as JS numbers (including the sign of zero).
/// Missing dimensions remain distinct from a measurement of zero.
#[derive(Clone, Debug, Eq, PartialEq)]
struct Cutter {
    intent: Intent,
    library: String,
    number: u64,
    dimensions: [Option<u64>; 5],
}

const DIMENSIONS: [&str; 5] = ["diameter", "flute", "flutes", "reach", "shankDiameter"];

impl Cutter {
    fn read(p: &Value, number: u64) -> Option<Self> {
        if p["tool"] != "flat" {
            return None;
        }
        let intent = Intent::for_parameters(p)?;
        let library = match &p["libraryToolId"] {
            Value::Null => String::new(),
            Value::String(s) => s.clone(),
            _ => return None,
        };
        if DIMENSIONS
            .iter()
            .any(|&k| !p[k].is_null() && !p[k].is_number())
        {
            return None;
        }
        let dimensions = DIMENSIONS.map(|k| {
            if k == "flutes" && p[k].is_null() {
                Some(2f64.to_bits())
            } else {
                p[k].as_f64().map(f64::to_bits)
            }
        });
        Some(Self {
            intent,
            library,
            number,
            dimensions,
        })
    }

    fn change_field(&mut self, id: &str, next: &Self) {
        if id == "tool-number" {
            self.number = next.number;
        } else if let Some(i) = DIMENSIONS.iter().position(|&k| k == id) {
            self.dimensions[i] = next.dimensions[i];
        }
    }
}

#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct PlungeChoices {
    saved: BTreeMap<u64, Cutter>,
    draft: Option<Cutter>,
    manual: bool,
}

impl PlungeChoices {
    pub fn edit(&mut self, id: Option<u64>) {
        self.manual = false;
        self.draft = id.and_then(|key| self.saved.get(&key).cloned());
    }

    pub fn select(&mut self, event: Selection, p: &Value, number: u64) {
        self.edit(None);
        let Some(cutter) = Cutter::read(p, number) else {
            return;
        };
        let input = match event {
            Selection::Tool => true,
            Selection::PassMode | Selection::RampAngle(90.)
                if cutter.intent == Intent::VerticalProfile =>
            {
                true
            }
            Selection::LibraryUse | Selection::OperationLibraryUse => false,
            _ => return,
        };
        self.manual = input
            && cutter.library.is_empty()
            && ["diameter", "flute"]
                .iter()
                .any(|&k| p[k].as_f64().is_none_or(|v| v <= 0.));
        self.draft = Some(cutter);
    }

    /// A manual cutter may be completed one trusted field at a time until
    /// first use. None denotes any synthetic or programmatic change.
    pub fn change(&mut self, trusted_field: Option<&str>, p: &Value, number: u64) {
        let Some(draft) = &mut self.draft else {
            return;
        };
        if let Some(next) = Cutter::read(p, number) {
            if self.manual {
                if let Some(id) = trusted_field {
                    draft.change_field(id, &next);
                }
            }
            if *draft == next {
                return;
            }
        }
        self.edit(None);
    }

    pub fn matches(&self, p: &Value, number: u64, id: Option<u64>) -> bool {
        let choice = match id {
            Some(key) => self.saved.get(&key),
            None => self.draft.as_ref(),
        };
        choice.is_some() && choice == Cutter::read(p, number).as_ref()
    }

    pub fn save(&mut self, id: u64, p: &Value, number: u64) {
        if let Some(draft) = self
            .draft
            .as_ref()
            .filter(|_| self.matches(p, number, None))
        {
            self.saved.insert(id, draft.clone());
        } else {
            self.saved.remove(&id);
        }
    }

    /// For removal only. Use retain_matching if any operation contents changed.
    pub fn retain(&mut self, ids: &[u64]) {
        self.saved.retain(|id, _| ids.contains(id));
    }

    pub fn retain_matching<'a>(&mut self, rows: impl IntoIterator<Item = (u64, &'a Value, u64)>) {
        let valid: Vec<_> = rows
            .into_iter()
            .filter_map(|(id, p, t)| self.matches(p, t, Some(id)).then_some(id))
            .collect();
        self.retain(&valid);
    }

    pub fn authorize(
        &mut self,
        p: &Value,
        number: u64,
        id: Option<u64>,
    ) -> Result<Option<Intent>, Denied> {
        let Some(intent) = Intent::for_parameters(p) else {
            return Ok(None);
        };
        intent.validate(p)?;
        if !self.matches(p, number, id) {
            return Err(Denied::Choice(intent));
        }
        if id.is_none() {
            self.manual = false;
        }
        Ok(Some(intent))
    }
}

#[cfg(feature = "host")]
impl Denied {
    /// Preserve the reason returned by the original intent checks. These are
    /// source keys in src/i18n, including the two halves of the holder message.
    pub fn message(self, language: oficina_parity::editor::preferences::Language) -> String {
        let key=match self {
            Self::Shape(Intent::FlatDrill) =>
                "Use uma fresa reta de ponta plana em furação simples ou por etapas, em uma única peça XYZ.",
            Self::Shape(Intent::VerticalProfile) => concat!(
                "A descida vertical exige um perfil fechado, fresa de topo plana e uma peça XYZ, ",
                "sem largura adicional nem entradas e saídas."),
            Self::Limit => "Referências e deslocamentos dos limites de usinagem inválidos.",
            Self::Feed(Intent::FlatDrill) => "Informe o avanço axial da fresa para a furação.",
            Self::Feed(Intent::VerticalProfile) => "Informe a descida por camada e os avanços axial e lateral para a descida vertical.",
            Self::Dimensions => "Confira o diâmetro e o corte útil da fresa.",
            Self::Flutes => "Número de cortes da ferramenta: informe um inteiro de 1 a 12.",
            Self::Holder(field) => return format!("{} {field} {}",
                language.text("Geometria da montagem:"),
                language.text("deve ser maior que zero e até 2000 mm, ou ficar em branco.")),
            Self::HoleDiameter => "O diâmetro do furo deve ser igual ao da fresa reta.",
            Self::Choice(Intent::FlatDrill) =>
                "Para furar com fresa plana, escolha a ferramenta nesta operação ou reaplique a fresa da biblioteca.",
            Self::Choice(Intent::VerticalProfile) =>
                "Para descer na vertical, escolha esse modo com a fresa plana ou reaplique a fresa da biblioteca.",
        };
        language.text(key).to_owned()
    }
}
