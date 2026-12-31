//! Shared fixture adapter for the Windows test and wasm32 example.
//! No filesystem or oracles. Only Example::from_before admits project bytes.
use oficina_parity::cam::face_validation::{FaceRequest, FaceValue};
use oficina_parity::render::face_preview::flat_face_preview;
use oficina_parity::render::path_preview::Preview;
use oficina_project_probe::{Error, Example, FaceInput};
use serde_json::Value;

pub fn compute(input: FaceInput<'_>) -> Result<Preview, Error> {
    assert_eq!(input.parameters.len(), 48);
    assert_eq!(input.machine["holderDiameter"], 28);
    assert_eq!(input.machine["holderLength"], 35);
    assert!(input.fixtures.is_empty());
    assert_eq!(input.model["triangleCount"], 1152);
    let size = std::array::from_fn(|i| input.model["size"][i].as_f64().unwrap());
    let mut parameters = Vec::new();
    for (key, value) in input.parameters {
        let v = match value {
            Value::Number(n) => FaceValue::Number(n.as_f64().unwrap()),
            Value::String(s) => FaceValue::Text(s),
            Value::Bool(b) => FaceValue::Bool(*b),
            Value::Array(a) if a.is_empty() => FaceValue::EmptyList,
            _ => return Err(Error::OutsideFixture),
        };
        parameters.push((key.as_str(), v));
    }
    let preview = flat_face_preview(&FaceRequest {
        mode: "xyz",
        single_mesh: true,
        fixture_count: input.fixtures.len(),
        size,
        parameters: &parameters,
    })
    .map_err(|_| Error::PreviewRejected)?;
    assert_eq!((preview.motion_count, preview.count), (147, 293));
    Ok(preview)
}

// Decode only the bytes returned by the fresh host. Never fall back to the
// editor draft or supply the expected document or segments to the planner.
fn recalculate(reopened: &[u8]) -> Preview {
    let doc: Value = serde_json::from_slice(reopened).unwrap();
    let op = &doc["operations"][0];
    assert_eq!(op["selected"], true);
    let mut fields = op["parameters"].as_object().unwrap().clone();
    assert_eq!(fields.len(), 50);
    assert_eq!(fields["diameter"], 6.5);
    assert_eq!(fields["operation"], "face");
    // Only the two verified machine dimensions are carried separately.
    // Pass every remaining field to the same strict 48-field validator.
    for key in ["holderDiameter", "holderLength"] {
        assert_eq!(fields.shift_remove(key).unwrap(), doc["machine"][key]);
    }
    compute(FaceInput {
        parameters: &fields,
        model: &doc["model"],
        machine: &doc["machine"],
        fixtures: doc["fixtures"].as_array().unwrap(),
    })
    .unwrap()
}

pub struct Run {
    pub documents: [Vec<u8>; 6],
    pub preview: Preview,
    pub recalculation: Preview,
}

// The only fully qualified project variant is the 6.5 mm command.
// Keep a fresh host for reopen and never restore a cached trajectory.
pub fn run(before: &[u8], diameter: f64) -> Result<Run, Error> {
    let trusted = Example::from_before(before)?;
    if diameter != 6.5 {
        return Err(Error::UnsupportedDiameter);
    }
    let mut draft = trusted.draft();
    let start = draft.bytes()?;
    draft.edit_diameter(diameter)?;
    let typed = draft.bytes()?;
    let mut original = None;
    let preview = draft.preview(|input| {
        original = Some(compute(input)?);
        Ok(())
    })?;
    let calculated = preview.bytes()?;
    let committed = preview.confirm();
    let saved = committed.bytes()?;
    let copy = committed.named_copy("Controle131")?;
    let fresh_host = Example::from_before(before)?;
    let pending = fresh_host.reopen(&copy)?;
    assert_eq!(pending.operation_id(), 1);
    let opened = pending.bytes()?;
    assert!(opened == copy);
    let result = recalculate(&opened);
    let initial = original.ok_or(Error::PreviewRejected)?;
    assert_eq!(result.motion_count, initial.motion_count);
    assert_eq!(result.count, initial.count);
    assert_eq!(result.segments.len(), 293);
    assert_eq!(result.segments, initial.segments);
    let recalculated = pending.bytes()?;
    assert!(saved == committed.bytes()?);
    assert!(start == trusted.draft().bytes()?);
    Ok(Run {
        documents: [start, typed, calculated, saved, opened, recalculated],
        preview: initial,
        recalculation: result,
    })
}
