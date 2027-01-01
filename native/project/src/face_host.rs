//! Single-example adapter between the persisted draft and the XYZ kernel.
//! Input identity, host setup and supported edits remain strictly bounded.
use super::{Confirmed, Draft, Error, Example};
use oficina_parity::cam::face_validation::{
    validate_resolved_face, FaceRequest, FaceValidationError, FaceValue,
};
#[cfg(feature = "timing")]
use oficina_parity::cam::facing_time::{estimate, Machine};
use oficina_parity::render::{face_preview::flat_face_view, path_preview::Preview};
#[cfg(feature = "timing")]
#[derive(Clone, Copy, Debug)]
pub struct Estimate {
    pub seconds: f64,
    pub start: [f64; 3],
    pub end: [f64; 3],
    pub passes: usize,
    pub points: usize,
}
use serde_json::{Map, Value};

/// A calculation owns its inputs. Dropping it discards the pending result.
pub struct Calculation {
    draft: Draft,
    resolved: Map<String, Value>,
    pub drawing: Preview,
    #[cfg(feature = "timing")]
    pub estimate: Estimate,
}

impl Calculation {
    pub fn confirm(&self) -> Confirmed {
        self.draft.committed_document(self.resolved.clone())
    }
}

#[derive(Debug, PartialEq)]
pub enum Failure {
    OutsideFixture,
    Rejected(&'static str),
}

impl From<Error> for Failure {
    fn from(_: Error) -> Self {
        Self::OutsideFixture
    }
}
impl From<FaceValidationError> for Failure {
    fn from(e: FaceValidationError) -> Self {
        match e {
            FaceValidationError::Unsupported => Self::OutsideFixture,
            FaceValidationError::Rejected(reason) => Self::Rejected(reason),
        }
    }
}

// A numeric value cannot establish that no editor input has occurred.
enum FaceCommand {
    Initial,
    Edit(f64),
}

impl Example {
    fn face_input<T>(
        &self,
        command: FaceCommand,
        run: impl FnOnce(&FaceRequest<'_>) -> Result<T, FaceValidationError>,
    ) -> Result<(Draft, Map<String, Value>, T), Failure> {
        let mut draft = self.draft();
        let d = match command {
            FaceCommand::Initial => {
                // The trusted example is the original source, never an edited draft.
                // Calculating changes only pending. Keep integer 4 and the tool intact.
                let initial = &mut draft.0["draft"];
                if initial["pending"] != false || initial["parameters"]["diameter"] != 4 {
                    return Err(Failure::OutsideFixture);
                }
                initial["pending"] = Value::Bool(true);
                4.
            }
            FaceCommand::Edit(d) => {
                // JSON stringification represents NaN as null, but CAM validation
                // sees the numeric field, not a serialized draft.
                if d.is_nan() || d == 0. {
                    draft.0["draft"]["pending"] = Value::Bool(true)
                } else {
                    draft.edit_diameter(d)?
                }
                d
            }
        };
        let fields = draft.request_fields()?;
        let result = with_fields(&draft.0["model"], &fields, d, run)?;
        if !d.is_finite() || d == 0. {
            return Err(Failure::OutsideFixture);
        }
        Ok((draft, fields, result))
    }

    pub fn calculate(&self, d: f64) -> Result<Calculation, Failure> {
        self.calculate_face(FaceCommand::Edit(d))
    }

    /// All controls outside this pair are immutable in the two-field host.
    /// Compare the numeric parameters, never the localized display strings.
    pub fn matches_cutting(&self, fields: &oficina_parity::cam::cutting::CuttingFields) -> bool {
        let opening = &self.0["draft"]["parameters"];
        [
            ("diameter", &fields.diameter),
            ("flutes", &fields.flutes),
            ("rpm", &fields.rpm),
            ("feed", &fields.feed),
        ]
        .iter()
        .all(|(key, text)| {
            let Ok(value) = text.parse::<f64>() else {
                return false;
            };
            opening[*key].as_f64() == Some(value)
        })
    }

    /// Compute from the trusted opening document only. The host must prove
    /// equivalence of the complete active editor before reusing it after input.
    pub fn calculate_initial(&self) -> Result<Calculation, Failure> {
        self.calculate_face(FaceCommand::Initial)
    }

    fn calculate_face(&self, command: FaceCommand) -> Result<Calculation, Failure> {
        let (draft, resolved, view) = self.face_input(command, flat_face_view)?;
        #[cfg(feature = "timing")]
        let estimate = estimate_view(&draft.0["machine"], &resolved, &view)?;
        Ok(Calculation {
            draft,
            resolved,
            drawing: view.preview,
            #[cfg(feature = "timing")]
            estimate,
        })
    }

    /// saveOperation({allowPending:true}) retains all inactive draft values.
    /// No path generation, machine holder insertion or result restoration.
    pub fn add_pending(&self, d: f64) -> Result<Confirmed, Failure> {
        let (draft, _, _) = self.face_input(FaceCommand::Edit(d), validate_resolved_face)?;
        let raw = draft.0["draft"]["parameters"]
            .as_object()
            .ok_or(Failure::OutsideFixture)?;
        Ok(draft.insert_operation(raw.clone()))
    }

    /// The invalid draft is observable by the comparator only. No operation,
    /// named copy or entry that could be mistaken for calculated toolpaths.
    pub fn invalid_draft(&self) -> Result<Vec<u8>, Error> {
        let mut draft = self.draft();
        draft.0["draft"]["pending"] = Value::Bool(true);
        draft.0["draft"]["parameters"]["diameter"] = Value::Null;
        draft.0["tools"] = Value::Array(Vec::new());
        draft.bytes()
    }
}

// Both the draft and reopened operation use the same numeric conversion.
// The draft may still have a non-JSON editor value (e.g. NaN).
pub(crate) fn with_fields<T>(
    model: &Value,
    fields: &Map<String, Value>,
    d: f64,
    run: impl FnOnce(&FaceRequest<'_>) -> Result<T, FaceValidationError>,
) -> Result<T, Failure> {
    let mut params = Vec::new();
    for (key, value) in fields {
        let v = match value {
            _ if key == "diameter" => FaceValue::Number(d),
            Value::Number(n) => FaceValue::Number(n.as_f64().ok_or(Failure::OutsideFixture)?),
            Value::String(s) => FaceValue::Text(s),
            Value::Bool(b) => FaceValue::Bool(*b),
            Value::Array(a) if a.is_empty() => FaceValue::EmptyList,
            _ => return Err(Failure::OutsideFixture),
        };
        params.push((key.as_str(), v));
    }
    let mut size = [0.; 3];
    for (i, x) in size.iter_mut().enumerate() {
        *x = model["size"][i].as_f64().ok_or(Failure::OutsideFixture)?;
    }
    let result = run(&FaceRequest {
        mode: "xyz",
        single_mesh: true,
        fixture_count: 0,
        size,
        parameters: &params,
    })?;
    Ok(result)
}

#[cfg(feature = "timing")]
fn estimate_view(
    profile: &Value,
    resolved: &Map<String, Value>,
    view: &oficina_parity::render::face_preview::FaceView,
) -> Result<Estimate, Failure> {
    let field = |k: &str| profile[k].as_f64().ok_or(Failure::OutsideFixture);
    let max_feed = field("maxFeed")?;
    let acceleration = field("acceleration")?;
    let machine = Machine {
        max_feed,
        acceleration,
        rapid_feed: field("rapidFeed")?,
        junction_deviation: field("junctionDeviation")?,
        axis_feed: [max_feed; 3],
        axis_acceleration: [acceleration; 3],
    };
    let number = |k: &str| resolved[k].as_f64().ok_or(Failure::OutsideFixture);
    let seconds = estimate(&view.moves, &machine, number("feed")?, number("plunge")?)
        .map_err(|_| Failure::OutsideFixture)?;
    Ok(Estimate {
        seconds,
        start: view.moves.first().ok_or(Failure::OutsideFixture)?.start,
        end: view.moves.last().ok_or(Failure::OutsideFixture)?.end,
        passes: view.passes,
        points: view.points,
    })
}

#[cfg(feature = "timing")]
pub mod client;
mod reopened;
pub use reopened::{Recalculated, SavedFace};
mod session;
pub use session::FaceSession;

#[cfg(test)]
mod initial {
    use super::*;
    use std::path::Path;

    #[test]
    fn untouched_draft_worker_request_and_full_path_match_each_profile() {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131/default-face/reference");
        for mode in ["classic", "landscape", "portrait"] {
            let stage = |name: &str| -> Value {
                let path = dir.join(format!("{mode}-{name}.json"));
                serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap()
            };
            let before = stage("tool");
            let initial = before["document"]["raw"].as_str().unwrap().as_bytes();
            let source = Example::from_before(initial).unwrap();
            let reference = stage("draft");
            let command = source.calculate_initial().unwrap();
            let bytes = reference["document"]["raw"].as_str().unwrap().as_bytes();
            assert!(
                command.draft.bytes().unwrap() == bytes,
                "{mode} pending draft"
            );
            assert!(source.draft().bytes().unwrap() == initial);
            let request = &reference["worker"]["request"];
            assert_eq!(command.resolved.len(), 48);
            assert_eq!(command.resolved, *request["p"].as_object().unwrap());
            assert_eq!(command.draft.0["machine"], request["context"]["machine"]);
            assert_eq!(command.draft.0["fixtures"], request["fixtures"]);
            assert_eq!(command.draft.0["model"]["size"], request["model"]["size"]);

            // Verify endpoints before preview clipping, including tool approach and retract.
            let (_, _, view) = source
                .face_input(FaceCommand::Initial, flat_face_view)
                .unwrap();
            let result = &reference["worker"]["reply"]["result"];
            let paths = result["paths"].as_array().unwrap();
            assert_eq!(paths.len(), 1);
            let path = paths[0].as_array().unwrap();
            assert_eq!(
                view.passes,
                result["face"]["cutPasses"].as_u64().unwrap() as usize
            );
            assert_eq!(view.points, path.len());
            assert_eq!(view.moves.len(), path.len() + 1);
            for (i, step) in view.moves.iter().enumerate() {
                let expected = if i == path.len() {
                    &reference["worker"]["reply"]["estimate"]["end"]
                } else {
                    &path[i]
                };
                let start = if i == 0 {
                    &reference["worker"]["reply"]["estimate"]["start"]
                } else {
                    &path[i - 1]
                };
                for axis in 0..3 {
                    assert_eq!(
                        step.start[axis].to_bits(),
                        start[axis].as_f64().unwrap().to_bits()
                    );
                    assert_eq!(
                        step.end[axis].to_bits(),
                        expected[axis].as_f64().unwrap().to_bits()
                    );
                }
            }
        }
    }
}
