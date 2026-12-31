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

impl Example {
    fn face_input<T>(
        &self,
        d: f64,
        run: impl FnOnce(&FaceRequest<'_>) -> Result<T, FaceValidationError>,
    ) -> Result<(Draft, Map<String, Value>, T), Failure> {
        let mut draft = self.draft();
        // JSON stringification represents NaN as null, but CAM validation
        // sees the numeric field, not a serialized draft.
        if d.is_nan() || d == 0. {
            draft.0["draft"]["pending"] = Value::Bool(true)
        } else {
            draft.edit_diameter(d)?
        }
        let fields = draft.request_fields()?;
        let mut params = Vec::new();
        for (key, value) in &fields {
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
            *x = draft.0["model"]["size"][i]
                .as_f64()
                .ok_or(Failure::OutsideFixture)?;
        }
        let result = run(&FaceRequest {
            mode: "xyz",
            single_mesh: true,
            fixture_count: 0,
            size,
            parameters: &params,
        })?;
        if !d.is_finite() || d == 0. {
            return Err(Failure::OutsideFixture);
        }
        Ok((draft, fields, result))
    }

    pub fn calculate(&self, d: f64) -> Result<Calculation, Failure> {
        let (draft, resolved, view) = self.face_input(d, flat_face_view)?;
        #[cfg(feature = "timing")]
        let estimate = {
            // The admitted example has global feed/acceleration limits only.
            let profile = &draft.0["machine"];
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
            Estimate {
                seconds,
                start: view.moves.first().ok_or(Failure::OutsideFixture)?.start,
                end: view.moves.last().ok_or(Failure::OutsideFixture)?.end,
                passes: view.passes,
                points: view.points,
            }
        };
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
        let (draft, _, _) = self.face_input(d, validate_resolved_face)?;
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
