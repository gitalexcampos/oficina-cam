//! Experimental project storage and document contracts. The XYZ calculation
//! probe still requires the separate admission checks in fixture.rs.
#![forbid(unsafe_code)]

pub mod configurations;
pub mod dimensions;
pub mod document;
pub mod drafts;
#[cfg(feature = "host")]
pub mod face_host;
mod fixture;
pub mod imports;
#[cfg(feature = "host")]
pub mod machining;
pub mod portable;
#[cfg(feature = "host")]
pub mod program;
pub mod recovery;
pub mod simulation_view;
pub mod tooling;
use simulation_view::SimulationView;

use serde_json::{json, Map, Value};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    InvalidDocument,
    WrongVersion,
    OutsideFixture,
    UnsupportedDiameter,
    NoPendingEdit,
    PreviewRejected,
    InvalidName,
    IncompatibleMachine,
    IncompatibleFixtures,
    UnexpectedTrajectory,
    InconsistentCopy,
}

/// A trusted, unchanged pre-edit document. Only the host gate can create it.
pub struct Example(Value);

/// The editable draft has no committed operations.
pub struct Draft(Value);

/// Values passed to the host for the actual calculation. The holder belongs
/// to the machine, not the library item or the 48 fields of the request.
pub struct FaceInput<'a> {
    pub parameters: &'a Map<String, Value>,
    pub model: &'a Value,
    pub machine: &'a Value,
    pub fixtures: &'a [Value],
}

/// The borrow prevents another edit from invalidating this preview before save.
pub struct Preview<'a> {
    draft: &'a Draft,
    resolved: Map<String, Value>,
}

pub struct Confirmed(Value);

/// No computed result is restored from a project, even if its bytes match.
pub struct PendingRecalculation(Value);

fn encode(document: &Value) -> Result<Vec<u8>, Error> {
    serde_json::to_vec(document).map_err(|_| Error::InvalidDocument)
}

fn check_name(name: &str) -> Result<(), Error> {
    // projectText in src/projects/project.js counts UTF-16 code units.
    if name.encode_utf16().count() > 120
        || name
            .trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
            .is_empty()
        || name
            .chars()
            .any(|c| c < ' ' && !matches!(c, '\t' | '\n' | '\r'))
    {
        return Err(Error::InvalidName);
    }
    Ok(())
}

/// Read-only identity from the verified project. No paths or filesystem handles.
pub struct Identification<'a> {
    pub project: &'a str,
    pub model: &'a str,
    pub processor: &'a str,
    pub units: &'a str,
}

impl Example {
    pub fn identification(&self) -> Result<Identification<'_>, Error> {
        let field = |key: &str| self.0[key].as_str().ok_or(Error::InvalidDocument);
        Ok(Identification {
            project: field("name")?,
            model: field("modelName")?,
            processor: field("postProcessor")?,
            units: self.0["units"]["display"]
                .as_str()
                .ok_or(Error::InvalidDocument)?,
        })
    }

    pub fn draft(&self) -> Draft {
        Draft(self.0.clone())
    }

    /// Require a fresh trusted host reference rather than trusting the
    /// machine, fixture list or embedded mesh supplied by an incoming copy.
    pub fn reopen(&self, bytes: &[u8]) -> Result<PendingRecalculation, Error> {
        let incoming = fixture::parse_v2(bytes)?;
        if incoming["machine"] != self.0["machine"] {
            return Err(Error::IncompatibleMachine);
        }
        if incoming["fixtures"] != self.0["fixtures"] {
            return Err(Error::IncompatibleFixtures);
        }
        let op = &incoming["operations"][0];
        for item in [&incoming, &incoming["draft"], op, &op["parameters"]] {
            if ["paths", "result", "trajectory"]
                .iter()
                .any(|key| item.get(*key).is_some())
            {
                return Err(Error::UnexpectedTrajectory);
            }
        }
        let name = incoming["name"].as_str().ok_or(Error::InvalidName)?;
        let diameter = op["parameters"]["diameter"]
            .as_f64()
            .ok_or(Error::InconsistentCopy)?;

        // Reconstruct only the allowed persisted fields. This validates the
        // copy without calculating, trusting or reviving a saved result.
        let mut draft = self.draft();
        draft.edit_diameter(diameter)?;
        let view = SimulationView::read(&incoming)?;
        let expected = |mut operation: Confirmed| -> Result<Vec<u8>, Error> {
            if op["selected"] == false
                && diameter == 6.5
                && op["parameters"].as_object().is_some_and(|p| p.len() == 50)
            {
                operation.0["operations"][0]["selected"] = Value::Bool(false);
            }
            operation.set_simulation_view(view)?;
            operation.named_copy(name)
        };
        let calculated = expected(draft.committed_document(draft.request_fields()?))?;
        if calculated != bytes {
            // An uncalculated inclusion retains five inactive settings and no
            // machine holder. Admit only that exact alternative document.
            let raw = draft.0["draft"]["parameters"]
                .as_object()
                .ok_or(Error::OutsideFixture)?;
            if expected(draft.insert_operation(raw.clone()))? != bytes {
                return Err(Error::InconsistentCopy);
            }
        }
        Ok(PendingRecalculation(incoming))
    }
}

impl Draft {
    pub fn bytes(&self) -> Result<Vec<u8>, Error> {
        encode(&self.0)
    }

    /// Only the two metric inputs from this command probe are in scope.
    pub fn edit_diameter(&mut self, diameter: f64) -> Result<(), Error> {
        if diameter != 6.5 && diameter != 6.35 {
            return Err(Error::UnsupportedDiameter);
        }
        let doc = &mut self.0;
        doc["draft"]["parameters"]["diameter"] = json!(diameter);
        doc["draft"]["pending"] = json!(true);

        // collectProjectTools, src/app/app.js:4507–4513. One flat cutter.
        // Keep the operation's library ID separate from the project snapshot.
        doc["tools"][0]["diameter"] = json!(diameter);
        doc["tools"][0]["name"] = json!(format!("Plana Ø{diameter}"));
        Ok(())
    }

    fn request_fields(&self) -> Result<Map<String, Value>, Error> {
        if self.0["draft"]["pending"] != true {
            return Err(Error::NoPendingEdit);
        }
        let mut fields = self.0["draft"]["parameters"]
            .as_object()
            .ok_or(Error::OutsideFixture)?
            .clone();
        // Only this admitted face draft has these five inactive controls.
        for key in [
            "adaptiveFineStep",
            "adaptiveHelixDiameter",
            "adaptiveLoad",
            "adaptiveRampAngle",
            "contourHeight",
        ] {
            fields.shift_remove(key).ok_or(Error::OutsideFixture)?;
        }
        Ok(fields)
    }

    /// The host callback reports a successful calculation for these exact inputs.
    /// No trajectory or command output becomes part of the project document.
    pub fn preview(
        &self,
        calculate: impl FnOnce(FaceInput<'_>) -> Result<(), Error>,
    ) -> Result<Preview<'_>, Error> {
        let resolved = self.request_fields()?;
        calculate(FaceInput {
            parameters: &resolved,
            model: &self.0["model"],
            machine: &self.0["machine"],
            fixtures: self.0["fixtures"].as_array().ok_or(Error::OutsideFixture)?,
        })?;
        Ok(Preview {
            draft: self,
            resolved,
        })
    }

    fn committed_document(&self, mut parameters: Map<String, Value>) -> Confirmed {
        // withMachineHolder supplies dimensions. projectFaceReferences sorts the
        // parameter map. Preserve order everywhere else.
        for field in ["holderDiameter", "holderLength"] {
            parameters.insert(field.into(), self.0["machine"][field].clone());
        }
        parameters.sort_keys();
        self.insert_operation(parameters)
    }

    fn insert_operation(&self, parameters: Map<String, Value>) -> Confirmed {
        let mut doc = self.0.clone();
        let draft = &doc["draft"];
        let operation = json!({
            "id": 1,
            "name": "Faceamento",
            "toolNumber": draft["toolNumber"],
            "parameters": parameters,
            "needsAreaReview": draft["needsAreaReview"],
            "selected": true
        });
        doc["operations"] = Value::Array(vec![operation]);
        doc["draft"]["pending"] = json!(false);
        Confirmed(doc)
    }
}

impl Preview<'_> {
    pub fn bytes(&self) -> Result<Vec<u8>, Error> {
        self.draft.bytes()
    }

    pub fn confirm(self) -> Confirmed {
        self.draft.committed_document(self.resolved)
    }
}

impl Confirmed {
    #[cfg(feature = "host")]
    pub fn operation_selection(&self) -> (u64, bool) {
        let op = &self.0["operations"][0];
        (
            op["id"].as_u64().expect("inserted operation"),
            op["selected"] == true,
        )
    }
    pub fn bytes(&self) -> Result<Vec<u8>, Error> {
        encode(&self.0)
    }

    pub fn named_copy(&self, name: &str) -> Result<Vec<u8>, Error> {
        check_name(name)?;
        // F0 covers adding the initial cutter in memory only. File copies
        // remain restricted to the two already measured edited diameters.
        if !matches!(
            self.0["operations"][0]["parameters"]["diameter"].as_f64(),
            Some(6.5 | 6.35)
        ) {
            return Err(Error::UnsupportedDiameter);
        }
        let mut copy = self.0.clone();
        copy["name"] = Value::String(name.into());
        encode(&copy)
    }
}

impl PendingRecalculation {
    pub fn operation_id(&self) -> u64 {
        // The only accepted record matched the freshly constructed operation.
        self.0["operations"][0]["id"]
            .as_u64()
            .expect("validated operation ID")
    }

    pub fn bytes(&self) -> Result<Vec<u8>, Error> {
        encode(&self.0)
    }
}
