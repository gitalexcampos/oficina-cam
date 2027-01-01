//! Project units are independent of storage defaults and the import scale.
//! These checks reproduce the unit selector only. They cannot authorize NC.
use super::Language;
pub use crate::editor::detail_readout::display_unit::DisplayUnit as Unit;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum Output {
    #[default]
    Project,
    Explicit(Unit),
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct ProjectUnits {
    pub display: Unit,
    pub output: Output,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct InvalidUnits;

impl Unit {
    pub fn parse(value: &str) -> Result<Self, InvalidUnits> {
        match value {
            "mm" => Ok(Self::Mm),
            "in" => Ok(Self::In),
            _ => Err(InvalidUnits),
        }
    }
}

impl ProjectUnits {
    /// Only an absent field maps to legacy mm. A supplied field must be
    /// decoded as an object with both string members by the project reader.
    pub fn parse(fields: Option<(&str, &str)>) -> Result<Self, InvalidUnits> {
        let Some((display, output)) = fields else {
            return Ok(Self::default());
        };
        Ok(Self {
            display: Unit::parse(display)?,
            output: match output {
                "project" => Output::Project,
                other => Output::Explicit(Unit::parse(other)?),
            },
        })
    }

    pub fn snapshot(self) -> (&'static str, &'static str) {
        let output = match self.output {
            Output::Project => "project",
            Output::Explicit(unit) => unit.suffix(),
        };
        (self.display.suffix(), output)
    }

    pub fn resolved(self) -> Unit {
        match self.output {
            Output::Project => self.display,
            Output::Explicit(unit) => unit,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Post<'a> {
    BuiltIn(&'a str),
    Profile {
        metric: bool,
        inch: bool,
        indexed: bool,
        simultaneous: bool,
    },
    Cps {
        metric: bool,
        inch: bool,
    },
}

impl Post<'_> {
    pub fn supports_inch(self, rotary: bool) -> bool {
        match self {
            Self::BuiltIn(id) => match id {
                "mach3" | "mach4" | "linuxcnc" | "fluidnc" | "masso" | "ddcs31" => true,
                "grbl" | "estlcam" => !rotary,
                _ => false,
            },
            Self::Cps { inch, .. } => inch && !rotary,
            Self::Profile {
                inch,
                indexed,
                simultaneous,
                ..
            } => inch && (!rotary || indexed || simultaneous),
        }
    }

    pub fn supports_metric(self) -> bool {
        match self {
            Self::BuiltIn(_) => true,
            Self::Cps { metric, .. } | Self::Profile { metric, .. } => metric,
        }
    }
}

/// Confirmation is a transient choice. Never serialize it in ProjectUnits.
#[derive(Debug, Default)]
pub struct UnitControls {
    settings: ProjectUnits,
    estlcam_confirmed: bool,
}

impl UnitControls {
    pub fn snapshot(&self) -> ProjectUnits {
        self.settings
    }

    /// Project open and either unit selector revoke the Estlcam confirmation.
    pub fn restore(&mut self, units: ProjectUnits) {
        self.settings = units;
        self.estlcam_confirmed = false;
    }

    pub fn render_output(&mut self, post: Post<'_>, rotary: bool) -> bool {
        let visible = self.settings.resolved() == Unit::In
            && post == Post::BuiltIn("estlcam")
            && post.supports_inch(rotary);
        if !visible {
            self.estlcam_confirmed = false;
        }
        visible
    }

    pub fn confirm_inches(&mut self, post: Post<'_>, rotary: bool, checked: bool) {
        self.estlcam_confirmed = self.render_output(post, rotary) && checked;
    }

    pub fn check_units(
        &mut self,
        post: Post<'_>,
        rotary: bool,
        language: Language,
    ) -> Result<Unit, &'static str> {
        self.render_output(post, rotary);
        let error = match self.settings.resolved() {
            Unit::Mm if !post.supports_metric() => {
                "Selecione polegadas para exportar com este pós-processador."
            }
            Unit::In if !post.supports_inch(rotary) => {
                "Selecione milímetros para exportar com este pós-processador e tipo de usinagem."
            }
            Unit::In if post == Post::BuiltIn("estlcam") && !self.estlcam_confirmed => {
                "Confirme que o Estlcam está configurado para in e in/min."
            }
            unit => return Ok(unit),
        };
        Err(language.unit_text(error))
    }
}
